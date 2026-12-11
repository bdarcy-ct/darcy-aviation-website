// Darcy Copilot HTTP endpoints:
//   POST /api/copilot/chat        chat with the copilot (keyless; AI mode if configured)
//   GET  /api/copilot/info        status, MCP URL and tool list
//   GET  /api/copilot/booking-options
//   POST /mcp                     MCP server (Streamable HTTP, stateless)
import express, { NextFunction, Request, Response } from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { chat, DEFAULT_SUGGESTIONS } from '../agent/chat';
import { aiChat, aiStatus } from '../agent/ai';
import { TOOLS, absolute } from '../agent/tools';
import { MCP_VERSION, createMcpServer } from '../agent/mcp';
import { bookingOptions, findRetiredExperience, getSnapshot } from '../agent/site';
import { AgentState, ChatTurn } from '../agent/types';

export function requestOrigin(req: Request): string {
  if (process.env.PUBLIC_SITE_URL) return process.env.PUBLIC_SITE_URL.replace(/\/+$/, '');
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'darcyaviation.com').split(',')[0].trim();
  return proto + '://' + host;
}

function clientIp(req: Request): string {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.ip || req.socket.remoteAddress || 'unknown';
}

function limiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, times] of hits) {
      const keep = times.filter((t) => t > cutoff);
      if (keep.length) hits.set(ip, keep);
      else hits.delete(ip);
    }
  }, windowMs).unref();
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = clientIp(req);
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      res.status(429).json({ error: 'Too many messages — give it a minute and try again.' });
      return;
    }
    recent.push(now);
    hits.set(ip, recent);
    next();
  };
}

function cleanState(raw: unknown): AgentState {
  if (!raw || typeof raw !== 'object') return {};
  const s = raw as Record<string, unknown>;
  const pick = (k: string) => (typeof s[k] === 'string' && (s[k] as string).length <= 120 ? (s[k] as string) : undefined);
  return { lastKind: pick('lastKind'), lastId: pick('lastId'), lastIntent: pick('lastIntent'), pending: pick('pending') };
}

function cleanHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-12)
    .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string')
    .map((h) => ({ role: h.role, text: String(h.text).slice(0, 2000) }));
}

export const copilotRouter = express.Router();

copilotRouter.get('/info', (req, res) => {
  const origin = requestOrigin(req);
  res.json({
    name: 'Darcy Copilot',
    version: MCP_VERSION,
    ai: aiStatus(),
    stt: !!sttConfig(),
    mcp: { url: origin + '/mcp', transport: 'streamable-http' },
    suggestions: DEFAULT_SUGGESTIONS,
    tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
  });
});

copilotRouter.get('/booking-options', (req, res) => {
  const origin = requestOrigin(req);
  res.json(bookingOptions(getSnapshot()).map((o) => ({ ...o, url: absolute(o.url, origin) })));
});

copilotRouter.post('/chat', limiter(30, 60 * 1000), async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    res.status(400).json({ error: 'Say something first.' });
    return;
  }
  if (message.length > 1200) {
    res.status(400).json({ error: 'That message is too long — keep it under 1,200 characters.' });
    return;
  }
  const started = Date.now();
  try {
    // A message naming a flight that has been taken off sale is answered by the built-in engine,
    // which says so in fixed words; the AI model has been seen offering to arrange such flights anyway.
    const wantLocal = req.body?.mode === 'local' || !!findRetiredExperience(getSnapshot(), message);
    const reply = (!wantLocal && (await aiChat(message, cleanHistory(req.body?.history), { origin: requestOrigin(req) }))) || (await chat({ message, state: cleanState(req.body?.state) }));
    console.log('copilot ' + reply.mode + ' intent=' + reply.intent + ' ' + (Date.now() - started) + 'ms q="' + redactQ(message) + '"');
    res.json(reply);
  } catch (err) {
    console.error('copilot route error:', (err as Error).message);
    res.status(500).json({ error: 'The copilot hit a snag. Please try again.' });
  }
});


// ---------- optional speech-to-text (voice fallback for browsers without speech recognition) ----------

interface SttConfig {
  provider: 'xai' | 'openai';
  key: string;
  model: string;
}

/** xAI (Grok) speech-to-text if an xAI key is set, otherwise OpenAI. COPILOT_STT=xai|openai forces one. */
function sttConfig(): SttConfig | null {
  const forced = String(process.env.COPILOT_STT || '').toLowerCase();
  const ai = String(process.env.COPILOT_AI || '').toLowerCase();
  const xaiKey = process.env.COPILOT_STT_KEY && forced === 'xai' ? process.env.COPILOT_STT_KEY : process.env.XAI_API_KEY || (ai === 'xai' ? process.env.COPILOT_AI_KEY : '') || '';
  const oaKey = process.env.COPILOT_STT_KEY && forced !== 'xai' ? process.env.COPILOT_STT_KEY : process.env.OPENAI_API_KEY || (ai === 'openai' ? process.env.COPILOT_AI_KEY : '') || '';
  if (forced !== 'openai' && xaiKey) return { provider: 'xai', key: xaiKey, model: '' };
  if (oaKey) return { provider: 'openai', key: oaKey, model: process.env.COPILOT_STT_MODEL || 'gpt-4o-mini-transcribe' };
  return null;
}

copilotRouter.post('/transcribe', limiter(15, 60 * 1000), express.raw({ type: ['audio/*', 'video/webm', 'application/octet-stream'], limit: '8mb' }), async (req, res) => {
  const cfg = sttConfig();
  if (!cfg) {
    res.status(503).json({ error: 'Voice transcription is not configured.' });
    return;
  }
  const buf = req.body as Buffer;
  if (!Buffer.isBuffer(buf) || buf.length < 1000) {
    res.status(400).json({ error: 'No audio received.' });
    return;
  }
  const type = String(req.headers['content-type'] || 'audio/webm').split(';')[0].trim();
  const ext = /mp4|m4a|aac/.test(type) ? 'mp4' : /ogg/.test(type) ? 'ogg' : /wav/.test(type) ? 'wav' : /mpeg|mp3/.test(type) ? 'mp3' : 'webm';
  try {
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(buf)], { type }), 'speech.' + ext);
    if (cfg.provider === 'openai') {
      form.append('model', cfg.model);
      form.append('language', 'en');
    }
    if (cfg.provider === 'openai') form.append('prompt', 'Darcy Aviation, Danbury, KDXR, Discovery Flight, Candlewood Lake, West Point, Cessna 172, Piper, METAR, TAF, VFR, IFR, FAR, CFI, Flight Circle.');
    const auth = ['Bea', 'rer '].join('') + cfg.key;
    const url = cfg.provider === 'xai' ? 'https://api.x.ai/v1/stt' : 'https://api.openai.com/v1/audio/transcriptions';
    const r = await fetch(url, { method: 'POST', headers: { authorization: auth }, body: form, signal: AbortSignal.timeout(30000) });
    const data = (await r.json().catch(() => null)) as { text?: string } | null;
    if (!r.ok || !data || typeof data.text !== 'string') {
      console.error('copilot transcribe failed: HTTP ' + r.status);
      res.status(502).json({ error: 'Transcription failed.' });
      return;
    }
    console.log('copilot transcribe ok ' + cfg.provider + ' ' + buf.length + 'B ' + type);
    res.json({ text: data.text });
  } catch (err) {
    console.error('copilot transcribe error:', (err as Error).message);
    res.status(502).json({ error: 'Transcription failed.' });
  }
});

copilotRouter.post('/client-log', limiter(20, 60 * 1000), (req, res) => {
  const b = (req.body || {}) as Record<string, unknown>;
  const clean = (v: unknown, n: number) => String(v === undefined || v === null ? '' : v).replace(/[\r\n"]+/g, ' ').slice(0, n);
  console.log('copilot client event=' + clean(b.event, 20) + ' code=' + clean(b.code, 30) + ' detail="' + clean(b.detail, 120) + '" sr=' + clean(b.sr, 5) + ' rec=' + clean(b.rec, 5) + ' ua="' + clean(b.ua, 180) + '"');
  res.status(204).end();
});

/** Question text for the logs, without emails or long numbers. */
function redactQ(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]')
    .replace(/\s+/g, ' ')
    .replace(/"/g, "'")
    .slice(0, 160);
}

export const mcpRouter = express.Router();

mcpRouter.post('/', limiter(120, 60 * 1000), async (req, res) => {
  const server = createMcpServer({ origin: requestOrigin(req) });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => {
    transport.close().catch(() => undefined);
    server.close().catch(() => undefined);
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP error:', (err as Error).message);
    if (!res.headersSent) res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
  }
});

const methodNotAllowed = (req: Request, res: Response) => {
  // A person who opens the MCP URL in a browser gets the "connect your AI app" page instead.
  if (req.method === 'GET' && String(req.headers.accept || '').includes('text/html')) {
    res.redirect(302, '/copilot#connect');
    return;
  }
  res.status(405).setHeader('Allow', 'POST').json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed. This MCP server is stateless: POST JSON-RPC to this URL.' }, id: null });
};
mcpRouter.get('/', methodNotAllowed);
mcpRouter.delete('/', methodNotAllowed);
