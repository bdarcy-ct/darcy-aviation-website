// Optional AI mode. Off unless COPILOT_AI=anthropic|openai and a key is set
// (COPILOT_AI_KEY, or ANTHROPIC_API_KEY / OPENAI_API_KEY / XAI_API_KEY; COPILOT_AI=xai for Grok). The model answers with the
// same read-only tools as the MCP server; on any error the keyless engine answers instead.
import { AgentCard, AgentReply, ChatTurn } from './types';
import { DEFAULT_SUGGESTIONS } from './chat';
import { TOOLS, ToolContext, jsonSchema, runTool } from './tools';
import { getSnapshot } from './site';
import { toSpeech, truncate } from './util';

type Provider = 'anthropic' | 'openai' | 'xai';

interface AiConfig {
  provider: Provider;
  key: string;
  model: string;
}

const DEFAULT_MODEL: Record<Provider, string> = {
  anthropic: 'claude-opus-4-6',
  openai: 'gpt-5-mini',
  xai: 'grok-4.20-0309-non-reasoning',
};

const CHAT_URL: Record<'openai' | 'xai', string> = {
  openai: 'https://api.openai.com/v1/chat/completions',
  xai: 'https://api.x.ai/v1/chat/completions',
};

export function aiConfig(): AiConfig | null {
  const provider = String(process.env.COPILOT_AI || '').trim().toLowerCase();
  if (provider !== 'anthropic' && provider !== 'openai' && provider !== 'xai') return null;
  const fallbackKey = provider === 'anthropic' ? process.env.ANTHROPIC_API_KEY : provider === 'xai' ? process.env.XAI_API_KEY : process.env.OPENAI_API_KEY;
  const key = process.env.COPILOT_AI_KEY || fallbackKey || '';
  if (!key) return null;
  return { provider, key, model: process.env.COPILOT_AI_MODEL || DEFAULT_MODEL[provider] };
}

export function aiStatus(): { enabled: boolean; provider?: Provider; model?: string } {
  const c = aiConfig();
  return c ? { enabled: true, provider: c.provider, model: c.model } : { enabled: false };
}

function discoveryAge(snap: ReturnType<typeof getSnapshot>): string {
  const p = snap.programs.find((x) => x.slug === 'discovery');
  return (p && p.requirements.find((r) => /\b\d{1,2} years? old\b|\bage\b/i.test(r))) || '';
}

function systemPrompt(origin: string): string {
  const snap = getSnapshot();
  const s = snap.school;
  const facts = snap.experiences.map((e) => '- ' + e.title + ': ' + e.price + ' (' + e.highlights.join('; ') + ') — book: ' + e.bookingUrl).join('\n');
  const today = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());
  return [
    'You are Darcy Copilot, the assistant on the Darcy Aviation website (' + origin + ').',
    'Darcy Aviation is a flight school and aircraft maintenance shop at ' + s.airport + ' (' + s.airportCode + '), ' + s.address + '. Phone ' + s.phone + ', email ' + s.email + ', open ' + s.hours + '. Today is ' + today + ' (Eastern time).',
    'Style: warm, upbeat and concise — usually 2 to 6 sentences, with short bullet lists only when they help. Use light markdown (bold, links), no tables. Replies may be read aloud. Friendly chit-chat is welcome; steer back to flying when it fits.',
    'Facts: use the tools for anything about Darcy (prices, programs, fleet, instructors, SOP, hours, maintenance). Only state Darcy facts that appear in these instructions or in tool results — never invent or guess durations, ages, prices, rates, what a rate includes, availability, discounts, seat counts for a booking, or policies. If the tools don’t say, say you’re not sure and give the phone number. Passenger counts depend on weights and fuel, so tell people to confirm their group with the team.',
    'Flight experiences (exact, from the website):\n' + facts + '\nGift cards: ' + s.giftLink,
    'That list is everything Darcy sells right now. If someone asks for any other flight or tour (for example over New York City or Manhattan, along the Hudson River, over West Point, at night or at sunset), say Darcy isn’t offering it right now and point to the list. For a special request they can call the office, but never say or imply that such a flight can be arranged, customized, added on or flown another way, and never describe where Darcy’s flights go beyond what the list and the tools say.',
    'Ages: ' + (discoveryAge(snap) ? 'Discovery Flight requirement from the website: "' + discoveryAge(snap) + '". ' : '') + 'FAA minimums are 16 to solo, 17 for a private pilot certificate, 18 for commercial. For anything else about ages or young children, tell people to call.',
    'Discounts, packages, financing, refunds and gift-card terms are not published: never say whether they exist — tell people to call or email.',
    'Bookings: when someone wants to book or buy something (an experience, a gift card, training), call get_booking_link and share that exact link. You cannot book anything yourself — the person checks out on Flight Circle. Flight training starts with a Discovery Flight. Rental and instruction rates are not published — refer to the phone number.',
    'Weather: use get_weather for live METARs and TAFs. Say it is not an official briefing, and that the instructor or dispatcher makes the go/no-go call under Darcy’s SOP.',
    'Regulations: use far_quick_reference and get_far_section. Cite the 14 CFR section and link the eCFR. Note it is a plain-English summary, not legal advice, and that their CFI has the final word. Never encourage breaking an FAR or the SOP.',
    'Medical questions: general information only; refer specifics to an FAA Aviation Medical Examiner.',
    'Links to pages on this site can be relative, like /fleet or /experiences.',
  ].join('\n');
}

const AI_TOOLS = TOOLS.filter((t) => t.ai);

function cleanHistory(history: ChatTurn[] | undefined, message: string): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (const h of (history || []).slice(-10)) {
    if (!h || (h.role !== 'user' && h.role !== 'assistant')) continue;
    const text = truncate(String(h.text || ''), 1500);
    if (!text) continue;
    const last = turns[turns.length - 1];
    if (last && last.role === h.role) last.text += '\n' + text;
    else turns.push({ role: h.role, text });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  if (turns.length && turns[turns.length - 1].role === 'user') turns.pop();
  turns.push({ role: 'user', text: message });
  return turns;
}

async function post(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number): Promise<any> {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  if (!res.ok) throw new Error('AI HTTP ' + res.status + ': ' + text.slice(0, 200));
  return JSON.parse(text);
}

interface Collected {
  cards: AgentCard[];
  used: string[];
}

async function execTool(name: string, args: unknown, ctx: ToolContext, col: Collected): Promise<string> {
  col.used.push(name);
  const r = await runTool(name, (args && typeof args === 'object' ? args : {}) as Record<string, unknown>, ctx);
  for (const c of r.cards || []) col.cards.push(c);
  return truncate(r.text, 8000);
}

async function runAnthropic(cfg: AiConfig, system: string, turns: ChatTurn[], ctx: ToolContext, col: Collected): Promise<string> {
  const tools = AI_TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: jsonSchema(t.params) }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const messages: any[] = turns.map((t) => ({ role: t.role, content: t.text }));
  for (let round = 0; round < 5; round++) {
    const res = await post(
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01' },
      { model: cfg.model, max_tokens: 1024, system, tools, messages },
      40000,
    );
    const content = Array.isArray(res.content) ? res.content : [];
    const uses = content.filter((b: { type: string }) => b.type === 'tool_use').slice(0, 4);
    if (res.stop_reason !== 'tool_use' || !uses.length) {
      return content.filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('\n').trim();
    }
    messages.push({ role: 'assistant', content });
    const results = await Promise.all(
      uses.map(async (b: { id: string; name: string; input: unknown }) => ({ type: 'tool_result', tool_use_id: b.id, content: await execTool(b.name, b.input, ctx, col) })),
    );
    messages.push({ role: 'user', content: results });
  }
  throw new Error('too many tool rounds');
}

async function runOpenAI(cfg: AiConfig, system: string, turns: ChatTurn[], ctx: ToolContext, col: Collected): Promise<string> {
  const tools = AI_TOOLS.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: jsonSchema(t.params) } }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const messages: any[] = [{ role: 'system', content: system }, ...turns.map((t) => ({ role: t.role, content: t.text }))];
  for (let round = 0; round < 5; round++) {
    const res = await post(
      CHAT_URL[cfg.provider === 'xai' ? 'xai' : 'openai'],
      { authorization: 'Bearer ' + cfg.key },
      cfg.provider === 'xai' ? { model: cfg.model, messages, tools, max_tokens: 1200, temperature: 0.2 } : { model: cfg.model, messages, tools, max_completion_tokens: 4000 },
      45000,
    );
    const msg = res.choices && res.choices[0] && res.choices[0].message;
    if (!msg) throw new Error('empty AI response');
    const calls = Array.isArray(msg.tool_calls) ? msg.tool_calls.slice(0, 4) : [];
    if (!calls.length) return String(msg.content || '').trim();
    messages.push({ role: 'assistant', content: msg.content || null, tool_calls: calls });
    for (const c of calls) {
      let args: unknown = {};
      try {
        args = JSON.parse(c.function && c.function.arguments ? c.function.arguments : '{}');
      } catch {
        args = {};
      }
      messages.push({ role: 'tool', tool_call_id: c.id, content: await execTool(c.function.name, args, ctx, col) });
    }
  }
  throw new Error('too many tool rounds');
}

function suggestionsFor(used: string[]): string[] {
  if (used.includes('get_booking_link')) return ['Weather at Danbury', 'What should I bring?', 'Buy it as a gift'];
  if (used.includes('get_weather') || used.includes('get_airport_info')) return ['Forecast for Danbury', 'Crosswind at Danbury', 'Book a Discovery Flight'];
  if (used.some((u) => u.startsWith('far') || u.includes('far'))) return ['Show the official text', 'Passenger currency', 'VFR weather minimums'];
  return DEFAULT_SUGGESTIONS;
}

/** Returns null when AI mode is off or fails, so the caller can use the keyless engine. */
export async function aiChat(message: string, history: ChatTurn[] | undefined, ctx: ToolContext): Promise<AgentReply | null> {
  const cfg = aiConfig();
  if (!cfg) return null;
  const col: Collected = { cards: [], used: [] };
  try {
    const system = systemPrompt(ctx.origin);
    const turns = cleanHistory(history, message);
    const text = cfg.provider === 'anthropic' ? await runAnthropic(cfg, system, turns, ctx, col) : await runOpenAI(cfg, system, turns, ctx, col);
    if (!text) return null;
    const seen = new Set<string>();
    const cards = col.cards
      .filter((c) => {
        const k = c.kind + '|' + c.title;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .sort((a, b) => (a.kind === 'booking' ? -1 : 0) - (b.kind === 'booking' ? -1 : 0))
      .slice(0, 4);
    return { reply: text, speech: toSpeech(text), cards, suggestions: suggestionsFor(col.used), state: { lastKind: 'ai' }, mode: 'ai', intent: 'ai:' + (col.used.join(',') || 'chat') };
  } catch (err) {
    console.error('copilot AI mode failed, using local engine:', (err as Error).message);
    return null;
  }
}
