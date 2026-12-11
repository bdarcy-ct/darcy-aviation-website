// One tool registry, shared by the MCP server and the optional AI (LLM) mode.
// Every tool is read-only: booking happens when the person opens the Flight Circle link.
import { z } from 'zod';
import { AgentCard, AgentState } from './types';
import { bookingOptions, findAircraft, findExperience, findInstructors, findProgram, getSnapshot, Program } from './site';
import {
  TAF_NEIGHBORS,
  densityAltitude,
  getAirportInfo,
  getMetars,
  getTafs,
  metarCard,
  metarLines,
  normalizeStation,
  parseRawMetar,
  runwayWinds,
  stationsInText,
  tafCard,
  tafPeriodText,
  windText,
} from './weather';
import { getFarSection, matchFarQuick, normalizeSection, searchFar, sectionUrl } from './ecfr';
import { search } from './search';
import { chat, cardsToMarkdown } from './chat';
import { truncate } from './util';

export interface ToolParam {
  type: 'string' | 'number' | 'boolean';
  description: string;
  optional?: boolean;
  enum?: string[];
}

export interface ToolContext {
  /** Public origin of this site (https://darcyaviation.com) for absolute links. */
  origin: string;
}

export interface ToolResult {
  text: string;
  data: Record<string, unknown>;
  cards?: AgentCard[];
}

export interface DarcyTool {
  name: string;
  title: string;
  description: string;
  params: Record<string, ToolParam>;
  /** Calls an outside service (weather, eCFR). */
  openWorld: boolean;
  /** Offered to the AI mode (ask_darcy_copilot is MCP-only). */
  ai: boolean;
  run: (args: Record<string, unknown>, ctx: ToolContext) => Promise<ToolResult>;
}

const str = (v: unknown): string => (v === undefined || v === null ? '' : String(v)).trim();

export function absolute(href: string, origin: string): string {
  if (!href) return href;
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  return origin.replace(/\/+$/, '') + (href.startsWith('/') ? href : '/' + href);
}

function absCards(cards: AgentCard[] | undefined, origin: string): AgentCard[] {
  return (cards || []).map((c) => ({ ...c, actions: (c.actions || []).map((a) => ({ ...a, href: absolute(a.href, origin) })) }));
}

export function zodShape(params: Record<string, ToolParam>): Record<string, z.ZodTypeAny> {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const [key, p] of Object.entries(params)) {
    let s: z.ZodTypeAny;
    if (p.enum && p.enum.length) s = z.enum(p.enum as [string, ...string[]]);
    else if (p.type === 'number') s = z.number();
    else if (p.type === 'boolean') s = z.boolean();
    else s = z.string().max(2000);
    s = s.describe(p.description);
    shape[key] = p.optional ? s.optional() : s;
  }
  return shape;
}

export function jsonSchema(params: Record<string, ToolParam>): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const [key, p] of Object.entries(params)) {
    properties[key] = { type: p.type, description: p.description, ...(p.enum ? { enum: p.enum } : {}) };
    if (!p.optional) required.push(key);
  }
  return { type: 'object', properties, required, additionalProperties: false };
}

function programSummary(p: Program, origin: string) {
  return {
    slug: p.slug,
    name: p.name,
    subtitle: p.subtitle,
    description: p.description,
    typical_duration: p.duration,
    recommended_schedule: p.frequency,
    requirements: p.requirements,
    curriculum: p.curriculum,
    timeline_details: p.timelineDetails,
    cost_note: p.costNote,
    faqs: p.faqs,
    url: absolute(p.link, origin),
  };
}

export const TOOLS: DarcyTool[] = [
  {
    name: 'ask_darcy_copilot',
    title: 'Ask Darcy Copilot',
    description:
      'Chat with Darcy Copilot, Darcy Aviation’s assistant, in plain English: bookings, prices, training, fleet, instructors, maintenance, live weather, FARs and the school SOP. Returns the reply plus booking links and other cards. Pass back the returned state to keep context for follow-ups such as "yes, book it".',
    params: {
      message: { type: 'string', description: 'What the person asked, e.g. "How much is the Discovery Flight?"' },
      state: { type: 'string', description: 'The "state" JSON returned by the previous call, to continue the same conversation.', optional: true },
    },
    openWorld: true,
    ai: false,
    run: async (args, ctx) => {
      let state: AgentState = {};
      try {
        state = args.state ? (JSON.parse(str(args.state)) as AgentState) : {};
      } catch {
        state = {};
      }
      const r = await chat({ message: str(args.message), state });
      const cards = absCards(r.cards, ctx.origin);
      const md = cardsToMarkdown(cards);
      return {
        text: r.reply.replace(/\]\((\/[^)]*)\)/g, (_m, p: string) => '](' + absolute(p, ctx.origin) + ')') + (md ? '\n\n' + md : '') + '\n\n(state for follow-ups: ' + JSON.stringify(r.state) + ')',
        data: { reply: r.reply, intent: r.intent, cards, suggestions: r.suggestions, state: JSON.stringify(r.state) },
        cards,
      };
    },
  },
  {
    name: 'get_school_info',
    title: 'School info',
    description: 'Darcy Aviation basics: phone, email, address, hours, home airport (KDXR), founding year, students trained, rating, and the school story.',
    params: {},
    openWorld: false,
    ai: true,
    run: async (_args, ctx) => {
      const s = getSnapshot().school;
      const data = {
        name: s.name,
        phone: s.phone,
        email: s.email,
        address: s.address,
        hours: s.hours,
        airport: s.airport + ' (' + s.airportCode + ')',
        established: s.established,
        students_trained: s.students,
        rating: s.rating,
        about: s.about,
        website: ctx.origin,
        directions: s.mapsUrl,
        facebook: s.facebook,
        instagram: s.instagram,
      };
      return {
        text: [
          '**' + s.name + '** — flight school and maintenance shop at ' + s.airport + ' (' + s.airportCode + '), ' + s.address + '.',
          'Phone ' + s.phone + ' · Email ' + s.email + ' · Hours ' + s.hours,
          'Founded ' + s.established + ' · ' + s.students + ' students trained · rated ' + s.rating,
          ...s.about,
        ].join('\n'),
        data,
      };
    },
  },
  {
    name: 'list_experiences',
    title: 'Flight experiences and prices',
    description: 'All flight experiences on sale right now (such as the Discovery Flight, scenic tours and the simulator) with prices, highlights and their Flight Circle booking links.',
    params: {},
    openWorld: false,
    ai: true,
    run: async (_args, ctx) => {
      const snap = getSnapshot();
      const items = snap.experiences.map((e) => ({ slug: e.slug, title: e.title, price: e.price, highlights: e.highlights, description: e.description, booking_url: absolute(e.bookingUrl, ctx.origin) }));
      return {
        text: items.map((e) => '- **' + e.title + '** — ' + e.price + ' (' + e.highlights.join(' · ') + ') — book: ' + e.booking_url).join('\n') + '\n- **Gift cards** — ' + snap.school.giftLink,
        data: { experiences: items, gift_card_url: snap.school.giftLink },
      };
    },
  },
  {
    name: 'get_booking_link',
    title: 'Get a booking link',
    description:
      'Returns the exact checkout link for what the person wants to book: a flight experience on sale ("Discovery Flight", "Candlewood Lake tour", "simulator"), "gift card", "training" (starts with a Discovery Flight) or "maintenance" (phone/email). The person completes the booking on Flight Circle; nothing is booked by this tool.',
    params: { item: { type: 'string', description: 'What to book, in the person’s words or a slug, e.g. "discovery flight", "candlewood lake tour", "gift card", "training".' } },
    openWorld: false,
    ai: true,
    run: async (args, ctx) => {
      const snap = getSnapshot();
      const item = str(args.item);
      const options = bookingOptions(snap);
      const lower = item.toLowerCase();
      let opt = options.find((o) => o.id === lower);
      if (!opt) {
        if (/gift|voucher|certificate/.test(lower)) opt = options.find((o) => o.id === 'gift-card');
        else if (/mainten|annual|inspection|oil|overhaul|avionics|pre-?buy|mechanic/.test(lower)) opt = options.find((o) => o.id === 'maintenance');
        else {
          const e = findExperience(snap, item);
          if (e) opt = options.find((o) => o.id === e.slug);
          else if (/train|lesson|license|licence|learn|pilot|ppl|instrument|commercial|multi/.test(lower)) opt = options.find((o) => o.id === 'training');
        }
      }
      if (!opt) {
        return {
          text: 'No exact match for "' + item + '". Bookable options:\n' + options.map((o) => '- ' + o.label + (o.price ? ' (' + o.price + ')' : '') + ': ' + absolute(o.url, ctx.origin)).join('\n'),
          data: { match: null, options: options.map((o) => ({ ...o, url: absolute(o.url, ctx.origin) })) },
        };
      }
      const url = absolute(opt.url, ctx.origin);
      const card: AgentCard = {
        kind: 'booking',
        title: 'Book: ' + opt.label,
        badge: opt.price,
        tone: 'gold',
        bullets: opt.note ? [opt.note] : undefined,
        actions: [
          { label: opt.kind === 'contact' ? 'Call ' + snap.school.phone : 'Book now', href: url, kind: opt.kind === 'contact' ? 'call' : 'book' },
          ...(opt.kind === 'contact' ? [{ label: 'Email Darcy', href: 'mailto:' + snap.school.email, kind: 'email' as const }] : [{ label: 'Call ' + snap.school.phone, href: snap.school.phoneHref, kind: 'call' as const }]),
        ],
        footnote: opt.kind === 'contact' ? undefined : 'Secure checkout on Flight Circle, Darcy’s booking system.',
      };
      return {
        text:
          opt.kind === 'contact'
            ? opt.label + ': call ' + snap.school.phone + ' or email ' + snap.school.email + '.'
            : opt.label + (opt.price ? ' (' + opt.price + ')' : '') + ' — booking link: ' + url + '\nThe person completes checkout on Flight Circle. Questions about dates: ' + snap.school.phone + '.',
        data: { match: { ...opt, url }, phone: snap.school.phone },
        cards: [card],
      };
    },
  },
  {
    name: 'get_training_program',
    title: 'Training programs',
    description: 'Darcy’s training programs (private pilot, instrument, commercial, multi-engine, discovery, simulator). With a program, returns requirements, curriculum, typical timeline, cost notes and FAQs; without one, lists all programs.',
    params: { program: { type: 'string', description: 'Optional program, e.g. "private pilot", "instrument", "commercial", "multi-engine".', optional: true } },
    openWorld: false,
    ai: true,
    run: async (args, ctx) => {
      const snap = getSnapshot();
      const q = str(args.program);
      const p = q ? snap.programs.find((x) => x.slug === q.toLowerCase()) || findProgram(snap, q) : null;
      if (p) {
        const d = programSummary(p, ctx.origin);
        return {
          text: [
            '**' + p.name + '** — ' + (p.subtitle || p.title),
            p.description,
            p.duration ? 'Typical time: ' + p.duration + (p.frequency ? ' (' + p.frequency + ')' : '') : '',
            p.requirements.length ? 'Requirements:\n' + p.requirements.map((r) => '- ' + r).join('\n') : '',
            p.curriculum.length ? 'Curriculum:\n' + p.curriculum.map((c) => '- ' + c.title + ': ' + c.items.join(', ')).join('\n') : '',
            p.costNote ? 'Cost: ' + p.costNote : '',
            'Details: ' + d.url,
          ].filter(Boolean).join('\n\n'),
          data: d,
        };
      }
      const list = snap.programs.map((x) => ({ slug: x.slug, name: x.name, subtitle: x.subtitle, typical_duration: x.duration, url: absolute(x.link, ctx.origin) }));
      return { text: list.map((x) => '- **' + x.name + '** (' + x.slug + ')' + (x.typical_duration ? ' — ' + x.typical_duration : '')).join('\n'), data: { programs: list } };
    },
  },
  {
    name: 'list_fleet',
    title: 'Fleet',
    description: 'Darcy’s aircraft and simulator with tail numbers and specs (seats, horsepower, cruise speed). Optionally filter by tail number or model, e.g. "N6475D", "172", "Piper".',
    params: { query: { type: 'string', description: 'Optional tail number or model to filter by.', optional: true } },
    openWorld: false,
    ai: true,
    run: async (args, ctx) => {
      const snap = getSnapshot();
      const q = str(args.query);
      const list = q ? findAircraft(snap, q) : snap.fleet;
      const items = (list.length ? list : snap.fleet).map((a) => ({
        name: a.name,
        model: a.model,
        tail: a.tail,
        type: a.type,
        seats: a.seats,
        horsepower: a.horsepower,
        cruise: a.cruise,
        range: a.range,
        description: a.description,
        photo: a.image ? absolute(a.image, ctx.origin) : null,
      }));
      return {
        text: (q && !list.length ? 'No aircraft matched "' + q + '"; full fleet:\n' : '') + items.map((a) => '- **' + a.name + '** — ' + [a.seats ? a.seats + ' seats' : '', a.horsepower ? a.horsepower + ' hp' : '', a.cruise ? 'cruise ' + a.cruise : ''].filter(Boolean).join(', ')).join('\n') + '\nFleet page: ' + absolute('/fleet', ctx.origin),
        data: { aircraft: items, url: absolute('/fleet', ctx.origin) },
      };
    },
  },
  {
    name: 'list_instructors',
    title: 'Instructors',
    description: 'Darcy’s flight instructors with their ratings (CFI, CFI-I) and bios. Optionally filter by name.',
    params: { name: { type: 'string', description: 'Optional instructor name.', optional: true } },
    openWorld: false,
    ai: true,
    run: async (args, ctx) => {
      const snap = getSnapshot();
      const q = str(args.name);
      const list = q ? findInstructors(snap, q) : snap.instructors;
      const items = (list.length ? list : snap.instructors).map((i) => ({ name: i.name, role: i.role, bio: i.bio, photo: i.photo ? absolute(i.photo, ctx.origin) : null }));
      return { text: items.map((i) => '- **' + i.name + '** (' + i.role + ')' + (q ? ': ' + i.bio : '')).join('\n'), data: { instructors: items, url: absolute('/about', ctx.origin) } };
    },
  },
  {
    name: 'get_maintenance_services',
    title: 'Maintenance services',
    description: 'Darcy’s maintenance shop services (annuals, 100-hour inspections, oil changes, overhauls, avionics, pre-buys) and how to schedule.',
    params: {},
    openWorld: false,
    ai: true,
    run: async (_args, ctx) => {
      const snap = getSnapshot();
      const items = snap.maintenance.map((m) => ({ title: m.title, description: m.description, includes: m.includes, note: m.note }));
      return {
        text: items.map((m) => '- **' + m.title + '** — ' + m.description).join('\n') + '\nTo schedule: ' + snap.school.phone + ' or ' + snap.school.email + '. Page: ' + absolute('/maintenance', ctx.origin),
        data: { services: items, phone: snap.school.phone, email: snap.school.email },
      };
    },
  },
  {
    name: 'search_darcy_knowledge',
    title: 'Search Darcy’s knowledge',
    description: 'Full-text search across the Darcy website, FAQ, SOP, aviation explainers and the FAR quick reference. Use it for anything the other tools don’t cover.',
    params: {
      query: { type: 'string', description: 'Search words, e.g. "no show policy", "financing", "night currency".' },
      limit: { type: 'number', description: 'Max results (1-8, default 5).', optional: true },
    },
    openWorld: false,
    ai: true,
    run: async (args, ctx) => {
      const limit = Math.min(8, Math.max(1, Number(args.limit) || 5));
      const hits = search(str(args.query), { limit });
      const items = hits.map((h) => ({ title: h.doc.title, kind: h.doc.kind, url: h.doc.link ? absolute(h.doc.link, ctx.origin) : null, text: truncate(h.doc.text, 700), score: Math.round(h.score * 100) / 100 }));
      return { text: items.length ? items.map((i) => '### ' + i.title + ' (' + i.kind + ')\n' + i.text + (i.url ? '\n' + i.url : '')).join('\n\n') : 'No results.', data: { results: items } };
    },
  },
  {
    name: 'get_sop',
    title: 'Darcy SOP',
    description: 'Looks up Darcy’s Standard Operating Procedures (dispatch, scheduling, no-show policy, solo rules, weather minimums, fuel, night, cross-country, emergencies).',
    params: { topic: { type: 'string', description: 'SOP topic, e.g. "solo weather minimums", "no show", "fuel reserve".' } },
    openWorld: false,
    ai: true,
    run: async (args, ctx) => {
      const snap = getSnapshot();
      const hits = search(str(args.topic), { kinds: ['sop'], limit: 3 });
      const chunks = hits.map((h) => snap.sop.find((c) => 'sop-' + c.id === h.doc.id)).filter((c): c is NonNullable<typeof c> => !!c);
      return {
        text: chunks.length ? chunks.map((c) => '### ' + c.section + ' — ' + c.heading + '\n' + truncate(c.text, 1500) + '\n' + absolute(c.link, ctx.origin)).join('\n\n') : 'No SOP section matched.',
        data: { sections: chunks.map((c) => ({ section: c.section, heading: c.heading, text: c.text, url: absolute(c.link, ctx.origin) })) },
      };
    },
  },
  {
    name: 'get_weather',
    title: 'Live airport weather',
    description:
      'Current METAR (and optionally TAF forecast) for one or more airports from aviationweather.gov, decoded: flight category, wind, visibility, ceiling, temperature, altimeter, density altitude. Danbury (KDXR) has no TAF, so nearby forecasts are used. Not an official weather briefing.',
    params: {
      airports: { type: 'string', description: 'ICAO codes or names, comma-separated, e.g. "KDXR" or "Danbury, White Plains". Defaults to KDXR.', optional: true },
      include_forecast: { type: 'boolean', description: 'Also return TAF forecasts.', optional: true },
    },
    openWorld: true,
    ai: true,
    run: async (args) => {
      const input = str(args.airports);
      let ids = input ? stationsInText(input) : [];
      if (!ids.length && input) ids = input.split(/[,\s]+/).map((x) => normalizeStation(x)).filter((x): x is string => !!x);
      if (!ids.length) ids = ['KDXR'];
      const metars = await getMetars(ids);
      const cards: AgentCard[] = metars.map((m) => metarCard(m, { density: densityAltitude(m) }));
      const lines = metars.map((m) => {
        const da = densityAltitude(m);
        return '**' + m.station + ' ' + (m.name || '') + '** — ' + (m.category || '?') + ', observed ' + (m.ageMinutes ?? '?') + ' min ago\n' + metarLines(m).map((l) => '- ' + l).join('\n') + (da ? '\n- Density altitude ' + da.densityAltitude + ' ft' : '') + '\nRaw: ' + m.raw;
      });
      const data: Record<string, unknown> = {
        metars: metars.map((m) => ({ ...m, wind: windText(m), density_altitude_ft: densityAltitude(m)?.densityAltitude ?? null })),
        missing: ids.filter((id) => !metars.some((m) => m.station === id)),
      };
      if (args.include_forecast) {
        let tafs = await getTafs(ids);
        const extra = ids.filter((id) => !tafs.some((t) => t.station === id)).flatMap((id) => TAF_NEIGHBORS[id] || []);
        if (extra.length) tafs = tafs.concat((await getTafs(extra)).filter((x) => !tafs.some((y) => y.station === x.station)));
        data.tafs = tafs;
        for (const t of tafs) {
          lines.push('**Forecast ' + t.station + ' ' + (t.name || '') + '**\n' + t.periods.map((p) => '- ' + tafPeriodText(p)).join('\n') + '\nRaw: ' + t.raw);
          cards.push(tafCard(t));
        }
      }
      return { text: (lines.join('\n\n') || 'No current reports for ' + ids.join(', ')) + '\n\nSource: aviationweather.gov — not an official briefing.', data, cards };
    },
  },
  {
    name: 'get_airport_info',
    title: 'Airport info',
    description: 'Runways (length, width, surface), frequencies, elevation and tower status for an airport, plus headwind/crosswind on each runway from the current METAR.',
    params: { airport: { type: 'string', description: 'ICAO code or name, e.g. "KDXR" or "Danbury".' } },
    openWorld: true,
    ai: true,
    run: async (args) => {
      const id = normalizeStation(str(args.airport)) || 'KDXR';
      const ap = await getAirportInfo(id);
      if (!ap) return { text: 'No airport data for ' + id + '.', data: { airport: null } };
      const [m] = await getMetars([ap.id]).catch(() => []);
      const winds = m ? runwayWinds(m, ap) : [];
      return {
        text: [
          '**' + ap.name + ' (' + ap.id + ')** — ' + (ap.towered ? 'towered' : 'non-towered') + (ap.elevationFt !== null ? ', elevation ' + ap.elevationFt + ' ft' : ''),
          ...ap.runways.map((r) => '- Runway ' + r.id + ': ' + (r.lengthFt ? r.lengthFt + ' × ' + r.widthFt + ' ft' : '?') + (r.surface ? ', ' + r.surface : '')),
          ap.frequencies.length ? '- Frequencies: ' + ap.frequencies.map((f) => f.label + ' ' + f.mhz).join(', ') : '',
          winds.length ? 'Current wind ' + (m ? windText(m) : '') + ': ' + winds.slice(0, 4).map((w) => 'Rwy ' + w.runway + ' ' + w.headwind + ' kt head / ' + w.crosswind + ' kt cross from the ' + w.from).join('; ') : '',
          'Verify in the current Chart Supplement before flight.',
        ].filter(Boolean).join('\n'),
        data: { airport: ap, runway_winds: winds },
      };
    },
  },
  {
    name: 'decode_metar',
    title: 'Decode a METAR',
    description: 'Decodes a raw METAR string into plain English with flight category, e.g. "KDXR 081453Z 29008KT 10SM CLR 18/06 A2984".',
    params: { metar: { type: 'string', description: 'The raw METAR text.' } },
    openWorld: false,
    ai: true,
    run: async (args) => {
      const m = parseRawMetar(str(args.metar));
      if (!m) return { text: 'That doesn’t look like a METAR (expected something like "KDXR 081453Z 29008KT 10SM CLR 18/06 A2984").', data: { metar: null } };
      return { text: '**' + m.station + '** — ' + (m.category || 'category unknown') + '\n' + metarLines(m).map((l) => '- ' + l).join('\n'), data: { metar: m }, cards: [metarCard(m)] };
    },
  },
  {
    name: 'far_quick_reference',
    title: 'FAR quick reference',
    description:
      'Plain-English summaries of the FAA regulations student and private pilots ask about most (VFR minimums, fuel, currency, medicals, solo rules, certificate requirements, alcohol, right-of-way, airspace, equipment, inspections…), each with its 14 CFR citation and official eCFR link.',
    params: { question: { type: 'string', description: 'The rule or question, e.g. "night passenger currency" or "how long is a medical valid".' } },
    openWorld: false,
    ai: true,
    run: async (args) => {
      const refs = matchFarQuick(str(args.question), 3);
      if (!refs.length) return { text: 'No curated summary matched. Try search_fars or get_far_section.', data: { matches: [] } };
      return {
        text: refs.map((r) => r.ref.summary + '\nCitation: ' + r.ref.cite + ' — ' + r.ref.sections.map(sectionUrl).join(' ')).join('\n\n---\n\n') + '\n\nPlain-English summary, not legal advice.',
        data: { matches: refs.map((r) => ({ id: r.ref.id, title: r.ref.title, cite: r.ref.cite, summary: r.ref.summary, links: r.ref.sections.map(sectionUrl) })) },
        cards: [
          {
            kind: 'far',
            title: refs[0].ref.title,
            subtitle: refs[0].ref.cite,
            tone: 'blue',
            actions: refs[0].ref.sections.slice(0, 2).map((s) => ({ label: '§ ' + s + ' on eCFR', href: sectionUrl(s), kind: 'external' as const })),
            footnote: 'Plain-English summary, not legal advice.',
          },
        ],
      };
    },
  },
  {
    name: 'get_far_section',
    title: 'Official FAR text',
    description: 'The current official text of a 14 CFR section from the eCFR, e.g. "91.155", "61.57", "91.103".',
    params: { section: { type: 'string', description: 'Section number like "91.155" (Title 14).' } },
    openWorld: true,
    ai: true,
    run: async (args) => {
      const sec = normalizeSection(str(args.section));
      if (!sec) return { text: 'Give a section number like 91.155 or 61.57.', data: { section: null } };
      const s = await getFarSection(sec);
      if (!s) return { text: '14 CFR § ' + sec + ' was not found.', data: { section: null } };
      return {
        text: '**14 CFR § ' + s.section + ' ' + s.heading.replace(/^[\d.]+\s*/, '') + '**\n\n' + truncate(s.text, 6000) + '\n\nSource: ' + s.url,
        data: { section: s.section, heading: s.heading, text: s.text, url: s.url },
        cards: [{ kind: 'far', title: '§ ' + s.section + ' ' + s.heading.replace(/^[\d.]+\s*/, ''), subtitle: 'Title 14 CFR · current', tone: 'blue', actions: [{ label: 'Open on eCFR', href: s.url, kind: 'external' }] }],
      };
    },
  },
  {
    name: 'search_fars',
    title: 'Search the FARs',
    description: 'Searches the current Title 14 CFR (FARs) on the eCFR and returns matching sections with links.',
    params: {
      query: { type: 'string', description: 'Search words, e.g. "student pilot cross-country".' },
      part: { type: 'string', description: 'Optional part to search within, e.g. "61" or "91".', optional: true },
    },
    openWorld: true,
    ai: true,
    run: async (args) => {
      const hits = await searchFar(str(args.query), str(args.part) || undefined, 8);
      return { text: hits.length ? hits.map((h) => '- § ' + h.section + ' ' + h.heading + ' — ' + h.url + (h.excerpt ? '\n  ' + h.excerpt : '')).join('\n') : 'No matching sections.', data: { results: hits } };
    },
  },
];

export function toolByName(name: string): DarcyTool | undefined {
  return TOOLS.find((t) => t.name === name);
}

export async function runTool(name: string, args: Record<string, unknown>, ctx: ToolContext): Promise<ToolResult> {
  const tool = toolByName(name);
  if (!tool) return { text: 'Unknown tool ' + name, data: { error: 'unknown_tool' } };
  try {
    const r = await tool.run(args || {}, ctx);
    return { ...r, cards: absCards(r.cards, ctx.origin) };
  } catch (err) {
    return { text: 'The ' + tool.title + ' tool failed: ' + (err as Error).message + '. Try again shortly.', data: { error: (err as Error).message } };
  }
}
