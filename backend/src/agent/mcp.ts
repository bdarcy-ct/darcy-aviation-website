// Darcy Aviation's MCP server: the same tools the copilot uses, so Claude, ChatGPT,
// Cursor or any MCP client can book, check weather and look up FARs through Darcy.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TOOLS, ToolContext, absolute, runTool, zodShape } from './tools';
import { getSnapshot } from './site';
import { FAR_QUICK } from './farQuick';
import { sectionUrl } from './ecfr';

export const MCP_VERSION = '1.0.0';

export const MCP_INSTRUCTIONS = [
  'Darcy Aviation is a flight school and aircraft maintenance shop at Danbury Municipal Airport (KDXR), Danbury, Connecticut.',
  'Use these tools for facts about Darcy: prices and experiences (list_experiences), booking links (get_booking_link), training programs, fleet, instructors, maintenance, the SOP, and school info.',
  'Bookings are completed by the person on Flight Circle using the link from get_booking_link — never say a booking was made.',
  'get_weather and get_airport_info return live aviationweather.gov data; it is not an official weather briefing.',
  'far_quick_reference, get_far_section and search_fars cover 14 CFR (the FARs) with official eCFR links; summaries are not legal advice.',
  'ask_darcy_copilot answers any question in plain English and keeps context when you pass back its state.',
].join(' ');

const md = (text: string) => ({ mimeType: 'text/markdown', text });

function schoolMarkdown(origin: string): string {
  const snap = getSnapshot();
  const s = snap.school;
  return [
    '# Darcy Aviation',
    s.about.join('\n\n'),
    '- Phone: ' + s.phone,
    '- Email: ' + s.email,
    '- Address: ' + s.address + ' (' + s.airport + ', ' + s.airportCode + ')',
    '- Hours: ' + s.hours,
    '- Founded ' + s.established + ' · ' + s.students + ' students trained · rated ' + s.rating,
    '- Website: ' + origin,
  ].join('\n');
}

function experiencesMarkdown(origin: string): string {
  const snap = getSnapshot();
  return (
    '# Flight experiences\n\n' +
    snap.experiences.map((e) => '## ' + e.title + ' — ' + e.price + '\n' + e.description + '\n' + e.highlights.map((h) => '- ' + h).join('\n') + '\n\nBook: ' + absolute(e.bookingUrl, origin)).join('\n\n') +
    '\n\n## Gift cards\nBuy: ' + snap.school.giftLink
  );
}

function trainingMarkdown(origin: string): string {
  const snap = getSnapshot();
  return (
    '# Training programs\n\n' +
    snap.programs
      .map((p) =>
        [
          '## ' + p.name + (p.subtitle ? ' — ' + p.subtitle : ''),
          p.description,
          p.duration ? '- Typical time: ' + p.duration + (p.frequency ? ' (' + p.frequency + ')' : '') : '',
          p.requirements.length ? '### Requirements\n' + p.requirements.map((r) => '- ' + r).join('\n') : '',
          p.curriculum.length ? '### Curriculum\n' + p.curriculum.map((c) => '- **' + c.title + ':** ' + c.items.join(', ')).join('\n') : '',
          p.costNote ? '### Cost\n' + p.costNote : '',
          p.faqs.length ? '### FAQ\n' + p.faqs.map((f) => '- **' + f.q + '** ' + f.a).join('\n') : '',
          'Page: ' + absolute(p.link, origin),
        ].filter(Boolean).join('\n\n'),
      )
      .join('\n\n')
  );
}

function fleetMarkdown(origin: string): string {
  const snap = getSnapshot();
  return (
    '# Fleet\n\n' +
    snap.fleet
      .map((a) => '## ' + a.name + '\n' + [a.seats ? a.seats + ' seats' : '', a.horsepower ? a.horsepower + ' hp' : '', a.cruise ? 'cruise ' + a.cruise : '', a.range ? 'range ' + a.range : ''].filter(Boolean).join(' · ') + (a.description ? '\n\n' + a.description : ''))
      .join('\n\n') +
    '\n\nFleet page: ' + absolute('/fleet', origin)
  );
}

function teamMarkdown(): string {
  const snap = getSnapshot();
  return '# Instructors\n\n' + snap.instructors.map((i) => '## ' + i.name + ' — ' + i.role + '\n' + i.bio).join('\n\n');
}

function sopMarkdown(origin: string): string {
  const snap = getSnapshot();
  let current = '';
  const parts: string[] = ['# Darcy Aviation Standard Operating Procedures', 'Source: ' + absolute('/sop', origin)];
  for (const c of snap.sop) {
    if (c.section !== current) {
      current = c.section;
      parts.push('## ' + c.sectionNumber + ' ' + c.section);
    }
    if (c.heading !== c.section) parts.push('### ' + c.heading);
    parts.push(c.text);
  }
  return parts.join('\n\n');
}

function faqMarkdown(): string {
  const snap = getSnapshot();
  return '# Frequently asked questions\n\n' + snap.faqs.map((f) => '## ' + f.question + '\n' + f.answer).join('\n\n');
}

function farMarkdown(): string {
  return (
    '# FAR quick reference (plain English — not legal advice)\n\n' +
    FAR_QUICK.map((r) => '## ' + r.title + ' (' + r.cite + ')\n' + r.summary + '\n\nOfficial text: ' + r.sections.map(sectionUrl).join(' ')).join('\n\n')
  );
}

type PromptArgs = Record<string, string | undefined>;
type PromptResult = { messages: { role: 'user' | 'assistant'; content: { type: 'text'; text: string } }[] };

/** The SDK's zod-generic overloads are too deep for tsc ("excessively deep" TS2589), so tools and
 * prompts are registered through this narrow view. The SDK still validates every call at runtime. */
interface Registrar {
  registerTool(
    name: string,
    config: { title: string; description: string; inputSchema: Record<string, unknown>; annotations: Record<string, unknown> },
    cb: (args: Record<string, unknown>) => Promise<{ content: { type: 'text'; text: string }[]; structuredContent: Record<string, unknown> }>,
  ): unknown;
  registerPrompt(name: string, config: { title: string; description: string; argsSchema?: Record<string, unknown> }, cb: (args: PromptArgs) => PromptResult): unknown;
}

export function createMcpServer(ctx: ToolContext): McpServer {
  const server = new McpServer({ name: 'darcy-aviation', title: 'Darcy Aviation Copilot', version: MCP_VERSION }, { instructions: MCP_INSTRUCTIONS });
  const reg = server as unknown as Registrar;

  for (const tool of TOOLS) {
    reg.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: zodShape(tool.params),
        annotations: { title: tool.title, readOnlyHint: true, destructiveHint: false, idempotentHint: !tool.openWorld, openWorldHint: tool.openWorld },
      },
      async (args: Record<string, unknown>) => {
        const r = await runTool(tool.name, args, ctx);
        return { content: [{ type: 'text' as const, text: r.text }], structuredContent: r.data };
      },
    );
  }

  const resources: [string, string, string, string, () => string][] = [
    ['school', 'darcy://school', 'Darcy Aviation — school info', 'Contact details, hours, location and the school story.', () => schoolMarkdown(ctx.origin)],
    ['experiences', 'darcy://experiences', 'Flight experiences and prices', 'Every bookable experience with price and booking link.', () => experiencesMarkdown(ctx.origin)],
    ['training', 'darcy://training-programs', 'Training programs', 'Private, instrument, commercial and multi-engine programs in detail.', () => trainingMarkdown(ctx.origin)],
    ['fleet', 'darcy://fleet', 'Fleet', 'Aircraft and simulator with tail numbers and specs.', () => fleetMarkdown(ctx.origin)],
    ['instructors', 'darcy://instructors', 'Instructors', 'Darcy’s flight instructors and their bios.', () => teamMarkdown()],
    ['sop', 'darcy://sop', 'Standard Operating Procedures', 'Darcy’s full SOP for students and renters.', () => sopMarkdown(ctx.origin)],
    ['faq', 'darcy://faq', 'FAQ', 'Frequently asked questions from the website.', () => faqMarkdown()],
    ['far-quick-reference', 'darcy://far-quick-reference', 'FAR quick reference', 'Plain-English summaries of the most-asked FARs with citations.', () => farMarkdown()],
  ];
  for (const [name, uri, title, description, render] of resources) {
    server.registerResource(name, uri, { title, description, mimeType: 'text/markdown' }, async (u: URL) => ({ contents: [{ uri: u.href, ...md(render()) }] }));
  }

  reg.registerPrompt(
    'plan_discovery_flight',
    { title: 'Plan a Discovery Flight', description: 'Plan a first flight at Darcy: weather, what to bring, and the booking link.', argsSchema: { date: z.string().optional().describe('When you’d like to fly, e.g. "Saturday morning"') } },
    ({ date }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text:
              'I’d like to take a Discovery Flight at Darcy Aviation' + (date ? ' ' + date : '') + '. Tell me what it includes and costs (list_experiences), check the current weather at KDXR (get_weather with include_forecast), tell me what to bring, and give me the booking link (get_booking_link).',
          },
        },
      ],
    }),
  );
  reg.registerPrompt(
    'preflight_weather_check',
    { title: 'Preflight weather check', description: 'Current METAR/TAF, crosswind and density altitude for an airport.', argsSchema: { airport: z.string().optional().describe('Airport code or name; defaults to KDXR') } },
    ({ airport }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text:
              'Give me a quick weather picture for ' + (airport || 'KDXR (Danbury)') + ': use get_weather with include_forecast and get_airport_info. Summarize flight category, wind and crosswind on the best runway, ceiling, visibility and density altitude, and remind me it is not an official briefing.',
          },
        },
      ],
    }),
  );
  reg.registerPrompt(
    'explain_regulation',
    { title: 'Explain an FAR', description: 'Explain a regulation in plain English with the official citation.', argsSchema: { topic: z.string().describe('Rule or question, e.g. "night currency" or "91.155"') } },
    ({ topic }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text:
              'Explain the FAA regulation about "' + (topic || 'the rule I’m asking about') + '" in plain English. Use far_quick_reference first and get_far_section for the official text, cite the 14 CFR section with its eCFR link, and mention any stricter Darcy SOP rule (get_sop).',
          },
        },
      ],
    }),
  );
  reg.registerPrompt(
    'become_a_pilot',
    { title: 'Become a pilot at Darcy', description: 'Steps, timeline, costs and requirements for a private pilot certificate.' },
    () => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text:
              'Walk me through becoming a private pilot at Darcy Aviation: the steps, typical timeline and cost (get_training_program "private pilot"), the FAA requirements (far_quick_reference "private pilot requirements"), the medical, and how to start (get_booking_link "discovery flight").',
          },
        },
      ],
    }),
  );
  return server;
}
