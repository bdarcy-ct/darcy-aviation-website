// Darcy Copilot's conversation engine. Works with no AI key: it routes each message
// to live answers from the CMS, aviationweather.gov and the eCFR, and hands people
// the exact Flight Circle checkout link when they want to book.
import { AgentCard, AgentReply, AgentState, CardAction, ChatTurn } from './types';
import {
  Aircraft,
  Experience,
  Instructor,
  MaintenanceService,
  Program,
  SiteSnapshot,
  SopChunk,
  findAircraft,
  findExperience,
  findInstructors,
  findMaintenance,
  findProgram,
  getSnapshot,
} from './site';
import {
  Metar,
  TAF_NEIGHBORS,
  densityAltitude,
  findRawMetar,
  getAirportInfo,
  getMetars,
  getTafs,
  metarCard,
  metarLines,
  metarSpeech,
  metarSummary,
  parseRawMetar,
  runwayWinds,
  stationsInText,
  tafCard,
  tafPeriodText,
} from './weather';
import { FarHit, farQuickById, farQuickBySection, getFarSection, matchFarQuick, searchFar, sectionRefInText, sectionUrl } from './ecfr';
import { FarQuickRef } from './farQuick';
import { FUN_FACTS, JOKES, Topic, matchTopics, toPhonetic, topicById } from './knowledge';
import { SearchHit, search } from './search';
import { pick, toSpeech, truncate } from './util';

export interface ChatInput {
  message: string;
  history?: ChatTurn[];
  state?: AgentState;
}

interface Ctx {
  raw: string;
  t: string;
  snap: SiteSnapshot;
  state: AgentState;
}

interface Out {
  intent: string;
  reply: string;
  cards?: AgentCard[];
  suggestions?: string[];
  state?: AgentState;
  speech?: string;
}

export const DEFAULT_SUGGESTIONS = ['Book a Discovery Flight', 'Weather at Danbury', 'How do I become a pilot?', 'VFR weather minimums'];

const RX = {
  greeting: /^\s*(hi|hello|hey|hiya|howdy|yo|good (morning|afternoon|evening)|greetings|what'?s up|sup)( there| darcy| copilot)?\b[\s!.,]*/,
  thanks: /\b(thanks|thank you|thank u|thx|ty|appreciate it|cheers|much appreciated)\b/g,
  bye: /\b(bye|goodbye|good bye|see you|see ya|cya|good night|talk later|that'?s all)\b/g,
  howAreYou: /\bhow (are|r) (you|u)\b|\bhow'?s it going\b|\bhow are things\b|\bhow you doing\b/,
  whoAreYou: /^\s*(who|what) (are|r) (you|u)\b|\byour name\b|\bare you (a |an )?(bot|robot|ai|human|real|person|machine)\b|\bwho (made|built|created) you\b|\bwhat are you\b/,
  help: /^\s*(help|help me|what can you do|what do you do|what can i ask( you)?|how does this work|what are your (features|capabilities)|menu|options)\s*[?!.]*\s*$/,
  joke: /\b(joke|jokes|make me laugh|something funny|funny one)\b/,
  fact: /\b(fun fact|fun facts|random fact|interesting fact|trivia|surprise me|tell me something (cool|interesting))\b/,
  compliment: /^\s*(you'?re (awesome|great|cool|amazing|the best|smart|funny)|good bot|nice( job| work| one)?|love (it|this|you)|awesome|cool|great|perfect|sweet|wow)\s*[!.]*\s*$/,
  affirm: /^\s*(yes|yeah|yea|yep|yup|sure|ok|okay|please|yes please|do it|let'?s do it|let'?s go|absolutely|definitely|sounds good|go ahead|book it|send it|why not|of course|i do|i would)\b/,
  negate: /^\s*(no|nope|nah|not now|maybe later|no thanks|not yet|never ?mind)\b/,
  price: /\b(price|prices|pricing|cost|costs|costing|how much|expensive|cheap|afford|affordable|fee|fees|rates?|dollars?)\b|\$/,
  book: /\b(book|booking|schedule|reserve|reservation|sign (me )?up|signup|buy|purchase|checkout|enroll|register|get started|start training|start flying|start lessons|how do i start|where do i start|book (my|a) first lesson)\b/,
  gift: /\bgifts?\b|\bgifting\b|\bvouchers?\b|\bgift ?cards?\b|\bgift certificates?\b|\bpresent for\b/,
  wx: /\b(weather|wx|metars?|tafs?|forecast|winds?|windy|gusts?|gusty|ceilings?|visibility|flight category|density altitude|pressure altitude|crosswinds?|cross winds?|headwinds?|active runway|runway in use|altimeter setting|temperature|raining|rain|snowing|snow|foggy|fog|cloudy|clouds|overcast|storms?|thunderstorms?|flyable|vfr|ifr|mvfr|lifr)\b|\b(can|could|should) (i|we|you) (go )?fly(ing)? (today|now|tomorrow|tonight|later|this (morning|afternoon|evening|weekend)|on (saturday|sunday|the weekend))\b|\bgood day (to|for) fly(ing)?\b|\bgo(ing)? flying (today|tomorrow|tonight|this (morning|afternoon|evening|weekend))\b|\bfly today\b|\bflying weather\b/,
  liveWx: /\b(today|now|right now|currently|current|this (morning|afternoon|evening)|tonight|tomorrow|outside|at the moment|later|this weekend|live)\b/,
  airport: /\b(airport info|airport information|airport details|runways?|frequenc(y|ies)|atis|tower freq\w*|ctaf|unicom|field elevation|airport elevation|how long is the runway)\b/,
  windish: /\b(crosswinds?|cross winds?|headwinds?|winds?|runway in use|active runway|which runway)\b/,
  farWords: /\b(fars?|cfr|faa rules?|faa regulations?|faa requirements?|regs?|regulations?|regulatory|legal(ly)?|illegal|allowed to|is it legal|required|requirements?|rules? (say|for|on|about))\b/,
  schoolIntent: /\b(book|schedule|reserve|price|prices|how much does|how much is|do you (guys )?(offer|have|do|teach)|does darcy|at darcy|darcy'?s|your school|you guys)\b/,
  fleet: /\b(fleet|aircraft|airplanes?|planes?|what (do|does) (you|darcy) fly|tail numbers?|rent(al|als|ing)?|cessnas?|pipers?|skyhawks?|warriors?|cherokees?|172s?|152s?|pa-?28s?)\b/,
  train: /\b(train|training|lessons?|learn(ing)? to fly|learn how to fly|become a pilot|becoming a pilot|be a pilot|flight school|pilot'?s? licen[cs]e|get (my|a|your) licen[cs]e|ground school|private pilot|instrument rating|commercial pilot|multi[- ]?engine|programs?|courses?|ratings?|student pilot)\b/,
  exp: /\b(tours?|scenic|sightseeing|experiences?|date night|joy ?rides?|anniversary|birthday|proposal|propose|ride along|ride in a plane|fly over|go up in a plane|candlewood|west ?point|hudson|nyc|new york|manhattan|skyline|city lights|night tour|statue of liberty)\b/,
  team: /\b(instructors?|cfis?|cfiis?|teachers?|staff|team|who (will|would|can|is going to) teach|chief pilot|meet the|owner|founder|who runs)\b/,
  mx: /\b(maintenance|mechanics?|a ?& ?p|a and p|annual inspections?|annuals|100[- ]?hour|oil changes?|overhauls?|avionics|pre-?buy|prebuy|repairs?|squawks?)\b/,
  contact: /\b(hours|open|opening|closed?|closing|phone|phone number|email|e-mail|address|where (are|is) (you|darcy|the school|it)|located|location|directions|how do i get there|parking|contact|reach you|get in touch|call you)\b/,
  about: /\b(about (you guys|darcy|the school|the company|your school|your company)|history|founded|founder|who owns|your story|reviews?|ratings?|testimonials?|how many students|why (choose|pick) darcy|why darcy|safety record|is darcy (good|legit))\b/,
  sop: /\b(sop|standard operating|polic(y|ies)|no[- ]?show|cancel(lation|ling|ing)?|reschedul(e|ing)|flight ?circle|dispatch(er|ing)?|keys?|renters?|checkout flight|stage check|dress code)\b/,
  site: /\b(weight (and|&) balance|w ?& ?b|w and b|wb calculator|jeopardy|the game|quiz game|trivia game|website|web site|faq page)\b/,
  explain: /\b(what is|what'?s a|what'?s an|what are|what does|explain|how does|how do (planes|airplanes|i read|you read)|teach me|meaning of|define|tell me about)\b/,
  phonetic: /\b(spell|phonetic(ally)?|how do (i|you) say)\b/,
  more: /^\s*(more|tell me more|more (info|details|information)|go on|details|what else|keep going|full text|show (me )?(the )?(full|official|whole|complete) (text|regulation|rule|reg|section)|(the )?official text|read (me )?the (rule|reg|regulation))\b/,
  age: /\b(how old|minimum age|age (limit|requirement)|too old|too young|age to (fly|start|solo)|years old|y\/?o)\b|\bi'?m \d{1,2}\b|\bi am \d{1,2}\b|\b(son|daughter|kid|child|grandson|granddaughter) is \d{1,2}\b|\bat (age )?\d{2}\b/,
};

const words = (t: string): number => t.trim().split(/\s+/).filter(Boolean).length;
const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];
const isUrl = (u: string): boolean => /^https?:/i.test(u);
const firstSentence = (s: string): string => {
  const m = /^[\s\S]*?[.!?](\s|$)/.exec(String(s || '').trim());
  return (m ? m[0] : String(s || '')).trim();
};

function normalize(s: string): string {
  return (
    ' ' +
    s
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[^a-z0-9&$.'\/ -]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() +
    ' '
  );
}

const SHORT_NAME: Record<string, string> = {
  ppl: 'Private Pilot',
  instrument: 'Instrument Rating',
  commercial: 'Commercial',
  'multi-engine': 'Multi-Engine',
  discovery: 'Discovery Flight',
  simulator: 'Simulator',
};

// ---------- card builders ----------

const callAction = (snap: SiteSnapshot): CardAction => ({ label: 'Call ' + snap.school.phone, href: snap.school.phoneHref, kind: 'call' });
const emailAction = (snap: SiteSnapshot): CardAction => ({ label: 'Email Darcy', href: 'mailto:' + snap.school.email, kind: 'email' });

function experienceCard(e: Experience, snap: SiteSnapshot, booking = false): AgentCard {
  const checkout = isUrl(e.bookingUrl);
  return {
    kind: booking ? 'booking' : 'experience',
    title: (booking ? 'Book: ' : '') + e.title,
    badge: e.price || undefined,
    tone: 'gold',
    body: booking ? undefined : truncate(e.description, 240),
    bullets: e.highlights,
    actions: [{ label: checkout ? 'Book now' : 'See experiences', href: e.bookingUrl, kind: checkout ? 'book' : 'page' }, callAction(snap)],
    footnote: checkout ? 'Secure checkout on Flight Circle, Darcy’s booking system.' : undefined,
  };
}

function programCard(p: Program, snap: SiteSnapshot): AgentCard {
  const fields: { label: string; value: string }[] = [];
  if (p.duration) fields.push({ label: 'Typical time', value: p.duration });
  if (p.frequency) fields.push({ label: 'Schedule', value: p.frequency });
  const actions: CardAction[] = [{ label: 'Program details', href: p.link, kind: 'page' }];
  const disc = snap.experiences.find((e) => e.slug === 'discovery-flight');
  if (disc && (p.slug === 'ppl' || p.slug === 'discovery')) actions.push({ label: 'Book a Discovery Flight', href: disc.bookingUrl, kind: 'book' });
  else actions.push(callAction(snap));
  return {
    kind: 'program',
    title: p.name,
    subtitle: p.subtitle || p.title,
    tone: 'blue',
    body: truncate(p.description || p.overview, 260),
    fields,
    bullets: p.requirements.slice(0, 3),
    actions,
    footnote: p.costNote ? truncate(p.costNote, 200) : undefined,
  };
}

function aircraftCard(a: Aircraft): AgentCard {
  const fields: { label: string; value: string }[] = [];
  if (a.simulator) fields.push({ label: 'Type', value: 'Full-motion simulator' });
  else if (a.engine) fields.push({ label: 'Engine', value: a.engine });
  else if (a.type) fields.push({ label: 'Type', value: a.type });
  if (a.seats) fields.push({ label: 'Seats', value: String(a.seats) });
  if (a.horsepower) fields.push({ label: 'Horsepower', value: a.horsepower + ' hp' });
  if (a.cruise) fields.push({ label: 'Cruise', value: a.cruise });
  if (a.range) fields.push({ label: 'Range', value: a.range });
  return {
    kind: 'aircraft',
    title: a.model + (a.tail ? ' · ' + a.tail : ''),
    image: a.image,
    badge: a.simulator ? 'Simulator' : undefined,
    tone: 'blue',
    fields,
    body: a.description ? truncate(a.description, 220) : undefined,
    actions: [{ label: 'See the fleet', href: '/fleet', kind: 'page' }],
  };
}

function instructorCard(i: Instructor): AgentCard {
  return {
    kind: 'instructor',
    title: i.name,
    subtitle: i.role,
    image: i.photo,
    tone: 'blue',
    body: i.bio ? truncate(i.bio, 320) : undefined,
    actions: [{ label: 'Meet the team', href: '/about', kind: 'page' }],
  };
}

function contactCard(snap: SiteSnapshot): AgentCard {
  const s = snap.school;
  return {
    kind: 'contact',
    title: 'Darcy Aviation',
    subtitle: s.airport + ' (' + s.airportCode + ')',
    tone: 'gold',
    fields: [
      { label: 'Phone', value: s.phone },
      { label: 'Email', value: s.email },
      { label: 'Hours', value: s.hours },
      { label: 'Address', value: s.address },
    ],
    actions: [callAction(snap), emailAction(snap), { label: 'Directions', href: s.mapsUrl, kind: 'external' }],
  };
}

function farCard(ref: FarQuickRef): AgentCard {
  return {
    kind: 'far',
    title: ref.title,
    subtitle: ref.cite,
    tone: 'blue',
    actions: ref.sections.slice(0, 2).map((s) => ({ label: '§ ' + s + ' on eCFR', href: sectionUrl(s), kind: 'external' as const })),
    footnote: 'Plain-English summary, not legal advice — the eCFR text and your CFI have the final word.',
  };
}

function sopCard(c: SopChunk): AgentCard {
  return {
    kind: 'sop',
    title: c.heading,
    subtitle: 'Darcy SOP · ' + c.section,
    tone: 'neutral',
    body: truncate(c.text, 420),
    actions: [{ label: 'Read in the SOP', href: c.link, kind: 'page' }],
  };
}

function maintenanceCard(m: MaintenanceService, snap: SiteSnapshot): AgentCard {
  return {
    kind: 'maintenance',
    title: m.title,
    tone: 'neutral',
    body: truncate(m.description, 240),
    bullets: m.includes.slice(0, 5),
    footnote: m.note || undefined,
    actions: [callAction(snap), emailAction(snap)],
  };
}

function linkCard(title: string, body: string, href: string, label: string): AgentCard {
  return { kind: 'link', title, body, tone: 'neutral', actions: [{ label, href, kind: isUrl(href) ? 'external' : 'page' }] };
}

// ---------- lookups ----------

const expBySlug = (snap: SiteSnapshot, slug?: string): Experience | undefined => snap.experiences.find((e) => e.slug === slug);
const progBySlug = (snap: SiteSnapshot, slug?: string): Program | undefined => snap.programs.find((p) => p.slug === slug);

function sopChunks(ctx: Ctx, query: string, n: number): SopChunk[] {
  return search(query, { kinds: ['sop'], limit: n })
    .map((h) => ctx.snap.sop.find((c) => 'sop-' + c.id === h.doc.id))
    .filter((c): c is SopChunk => !!c);
}

function faqAnswer(snap: SiteSnapshot, re: RegExp): string | null {
  const f = snap.faqs.find((x) => re.test(x.question));
  return f ? f.answer : null;
}

// ---------- smalltalk ----------

async function smalltalk(ctx: Ctx, kind: string): Promise<Out> {
  const s = ctx.snap.school;
  switch (kind) {
    case 'greeting':
      return {
        intent: 'greeting',
        reply: pick([
          'Hey! I’m Darcy Copilot. Ask me about flights, training, the fleet, live weather or the FARs — or I can pull up a booking link.',
          'Hi there! I’m Darcy Copilot, Darcy Aviation’s assistant. Want to book a flight, check the weather at Danbury, or talk aviation?',
        ]),
      };
    case 'howAreYou': {
      let wx = '';
      try {
        const [m] = await getMetars(['KDXR']);
        if (m && m.category) wx = ' Danbury is ' + m.category + ' right now' + (m.windSpeed === 0 ? ' with calm winds' : '') + '.';
      } catch {
        /* weather is a bonus here */
      }
      return { intent: 'smalltalk', reply: 'Flying high, thanks for asking!' + wx + ' What can I help you with?' };
    }
    case 'whoAreYou':
      return {
        intent: 'about-bot',
        reply:
          'I’m **Darcy Copilot**, Darcy Aviation’s AI assistant. I know the school’s training programs, fleet, flight experiences, instructors, maintenance shop and SOP, I can pull live METARs and TAFs, and I can explain the FARs with links to the official text. I’m not a person — for anything I can’t handle, call ' +
          s.phone +
          '.',
      };
    case 'help':
      return {
        intent: 'help',
        reply: [
          'Here’s what I can do:',
          '- **Book**: Discovery Flights, scenic tours, the simulator and gift cards — I’ll hand you the right checkout link',
          '- **Train**: private, instrument, commercial and multi-engine — timelines, requirements and costs',
          '- **Weather**: live METARs and TAFs for Danbury or any airport, plus crosswind and density altitude',
          '- **FARs**: plain-English answers with the official eCFR text',
          '- **Darcy**: fleet, instructors, maintenance, hours, the SOP',
          'You can also talk to me — tap the mic.',
        ].join('\n'),
        suggestions: ['Book a Discovery Flight', 'Weather at Danbury', 'When can I solo?', 'Tell me about the fleet'],
      };
    case 'joke':
      return { intent: 'joke', reply: pick(JOKES), suggestions: ['Another joke', 'Fun fact', 'Book a Discovery Flight'], state: { lastKind: 'joke' } };
    case 'fact':
      return { intent: 'fact', reply: pick(FUN_FACTS), suggestions: ['Another fun fact', 'Tell me a joke', 'How do planes fly?'], state: { lastKind: 'fact' } };
    case 'thanks':
      return { intent: 'thanks', reply: pick(['Anytime! Blue skies.', 'You got it — happy flying!', 'My pleasure. Anything else?']) };
    case 'bye':
      return { intent: 'bye', reply: pick(['Blue skies and tailwinds!', 'Talk soon — clear skies!', 'See you at Danbury!']) };
    case 'compliment':
      return { intent: 'smalltalk', reply: pick(['Thanks! That made my day.', 'Appreciate it! Want to go fly?', 'Right back at you.']) };
    default:
      return { intent: 'smalltalk', reply: 'Happy to help. What would you like to know?' };
  }
}

// ---------- weather ----------

async function weatherHandler(ctx: Ctx, opts: { taf?: boolean; station?: string } = {}): Promise<Out> {
  const { raw, t } = ctx;
  let ids = opts.station ? [opts.station] : stationsInText(raw);
  if (!ids.length) ids = ['KDXR'];
  const wantTaf = opts.taf || /\b(tafs?|forecast|later|tonight|tomorrow|this (afternoon|evening)|outlook|weekend)\b/.test(t);
  const wantDensity = /\b(density altitude|pressure altitude|hot)\b/.test(t);
  const wantRunway = /\b(runways?|crosswinds?|cross winds?|headwinds?|active)\b/.test(t);
  const goNoGo = /\b(can (i|we|you) (go )?fly|good day (to|for) fly|flyable|go flying|safe to fly|fly today|good flying weather|should i fly)\b/.test(t);
  let metars: Metar[] = [];
  let failed = false;
  try {
    metars = await getMetars(ids);
  } catch {
    failed = true;
  }
  if (!metars.length && !wantTaf) {
    return {
      intent: 'weather',
      reply: failed
        ? 'I couldn’t reach aviationweather.gov just now. Try again in a minute, or get a briefing at 1800wxbrief.com.'
        : 'I couldn’t find a current report for ' + ids.join(', ') + '. Double-check the airport code, or try Danbury (KDXR).',
      suggestions: ['Weather at Danbury', 'Forecast for Danbury'],
    };
  }
  const lines: string[] = [];
  const cards: AgentCard[] = [];
  let speech = '';
  const primary = metars[0];
  if (primary) {
    const density = wantDensity || (primary.tempC !== null && primary.tempC >= 27) ? densityAltitude(primary) : null;
    let best: string | null = null;
    let runwayNote = '';
    if (wantRunway) {
      try {
        const ap = await getAirportInfo(primary.station);
        if (ap) {
          const rw = runwayWinds(primary, ap);
          if (rw.length) {
            const r0 = rw[0];
            best = r0.runway;
            runwayNote =
              'Runway ' + r0.runway + ' lines up best: about ' + Math.max(0, r0.headwind) + ' kt headwind and ' + r0.crosswind + ' kt crosswind from the ' + r0.from +
              (r0.gustCrosswind && r0.gustCrosswind > r0.crosswind ? ' (up to ' + r0.gustCrosswind + ' kt in gusts)' : '') + '.';
            const others = rw
              .slice(1)
              .filter((x) => x.headwind >= 0)
              .slice(0, 2)
              .map((x) => 'Runway ' + x.runway + ': ' + x.headwind + ' kt head, ' + x.crosswind + ' kt cross');
            if (others.length) runwayNote += ' ' + others.join('; ') + '.';
            runwayNote += ' The tower assigns the runway — listen to the ATIS.';
          } else {
            runwayNote = primary.windSpeed === 0 ? 'Winds are calm, so any runway works — the tower will assign one.' : 'The wind is variable, so no runway is clearly favored — listen to the ATIS for the one in use.';
          }
        }
      } catch {
        /* runway data is optional */
      }
    }
    lines.push(metarSummary(primary));
    if (density) lines.push('Density altitude is about **' + density.densityAltitude.toLocaleString('en-US') + ' ft** (pressure altitude ' + density.pressureAltitude.toLocaleString('en-US') + ' ft).');
    if (runwayNote) lines.push(runwayNote);
    cards.push(metarCard(primary, { density, runway: best ? 'Runway ' + best : null }));
    speech = metarSpeech(primary) + (best ? ' Runway ' + best + ' lines up best with the wind.' : '') + (density && wantDensity ? ' Density altitude is about ' + density.densityAltitude + ' feet.' : '');
    for (const m of metars.slice(1, 3)) {
      lines.push(metarSummary(m));
      cards.push(metarCard(m));
    }
  }
  if (wantTaf) {
    try {
      // One request covers the airport and its TAF-issuing neighbors (Danbury has no TAF).
      const neighbors = uniq(ids.flatMap((id) => TAF_NEIGHBORS[id] || [])).filter((id) => !ids.includes(id));
      const all = await getTafs([...ids, ...neighbors]);
      const missing = ids.filter((id) => !all.some((x) => x.station === id));
      const extra = neighbors.filter((id) => missing.some((m) => (TAF_NEIGHBORS[m] || []).includes(id)));
      const tafs = [...all.filter((x) => ids.includes(x.station)), ...all.filter((x) => extra.includes(x.station))];
      if (missing.length) {
        lines.push(
          missing.map((id) => (id === 'KDXR' ? 'Danbury doesn’t issue a TAF' : id + ' doesn’t issue a TAF')).join('; ') + (extra.length && tafs.length ? ' — here are the nearest forecasts.' : '.'),
        );
      }
      for (const taf of tafs.slice(0, 2)) {
        lines.push('**Forecast for ' + (taf.name || taf.station) + ' (' + taf.station + '):**\n' + taf.periods.slice(0, 4).map((p) => '- ' + tafPeriodText(p)).join('\n'));
        cards.push(tafCard(taf));
      }
      if (!speech && tafs[0] && tafs[0].periods[0]) speech = 'Forecast for ' + (tafs[0].name || tafs[0].station) + ': ' + toSpeech(tafPeriodText(tafs[0].periods[0]), 200);
    } catch {
      lines.push('I couldn’t reach the forecast service just now — try again in a minute.');
    }
  }
  if (goNoGo) {
    const sop = sopChunks(ctx, 'weather minimums dual solo discovery flights', 1)[0];
    lines.push(
      'Whether your flight is a go depends on the flight: Darcy’s SOP has weather minimums for dual, solo and Discovery flights, and your instructor or dispatcher makes the final call.' +
        (sop ? ' See [' + sop.heading + '](' + sop.link + ').' : ''),
    );
  }
  lines.push('Live data from aviationweather.gov — not an official weather briefing.' + (wantTaf ? '' : ' Want the forecast too?'));
  const id = primary ? primary.station : ids[0];
  const where = id === 'KDXR' ? 'Danbury' : id;
  return {
    intent: 'weather',
    reply: lines.join('\n\n'),
    cards,
    speech: speech ? speech + (wantTaf ? '' : ' Want the forecast too?') : undefined,
    suggestions: [wantTaf ? '' : 'Forecast for ' + where, wantRunway ? '' : 'Crosswind at ' + where, wantDensity ? '' : 'Density altitude at ' + where, 'Book a Discovery Flight'].filter(Boolean),
    state: { lastKind: 'weather', lastId: id, pending: wantTaf ? undefined : 'taf:' + id },
  };
}

function decodeHandler(ctx: Ctx, rawMetar: string): Out {
  const m = parseRawMetar(rawMetar);
  if (!m) return { intent: 'decode', reply: 'That doesn’t look like a METAR I can read. Paste the whole report, starting with the airport code (like KDXR 081453Z ...).' };
  const card = metarCard(m);
  card.subtitle = 'Decoded METAR';
  return {
    intent: 'decode',
    reply: 'Here’s that report decoded — **' + m.station + '** is **' + (m.category || 'reporting') + '**:\n' + metarLines(m).map((l) => '- ' + l).join('\n'),
    cards: [card],
    suggestions: ['Live weather at ' + m.station, 'What is a TAF?', 'Flight categories'],
    state: { lastKind: 'weather', lastId: m.station },
  };
}

async function airportHandler(ctx: Ctx): Promise<Out> {
  const id = stationsInText(ctx.raw)[0] || 'KDXR';
  let ap = null;
  try {
    ap = await getAirportInfo(id);
  } catch {
    /* handled below */
  }
  if (!ap) return { intent: 'airport', reply: 'I couldn’t find airport data for ' + id + ' right now.', suggestions: ['Danbury airport info'] };
  const rw = ap.runways.map((r) => 'Runway ' + r.id + (r.lengthFt ? ' — ' + r.lengthFt.toLocaleString('en-US') + ' × ' + r.widthFt + ' ft' : '') + (r.surface ? ', ' + r.surface : ''));
  const fq = ap.frequencies.map((f) => f.label + ' ' + f.mhz);
  const elev = ap.elevationFt !== null ? 'about ' + (Math.round(ap.elevationFt / 10) * 10).toLocaleString('en-US') + ' ft' : null;
  const lines = [
    '**' + ap.name + ' (' + ap.id + ')** — ' + (ap.towered ? 'a towered airport' : 'a non-towered airport') + (elev ? ', field elevation ' + elev : '') + '.',
    ...rw.map((r) => '- ' + r),
  ];
  if (fq.length) lines.push('- Frequencies: ' + fq.join(' · '));
  lines.push('FAA data via aviationweather.gov — always verify in the current Chart Supplement before you fly.');
  return {
    intent: 'airport',
    reply: lines.join('\n'),
    cards: [
      {
        kind: 'airport',
        title: ap.name + ' · ' + ap.id,
        subtitle: ap.towered ? 'Towered airport' : 'Non-towered airport',
        tone: 'blue',
        fields: [
          ...(elev ? [{ label: 'Elevation', value: elev }] : []),
          ...ap.runways.map((r) => ({ label: 'Rwy ' + r.id, value: (r.lengthFt ? r.lengthFt.toLocaleString('en-US') + ' × ' + r.widthFt + ' ft' : '—') + (r.surface ? ' · ' + r.surface : '') })),
          ...ap.frequencies.map((f) => ({ label: f.label, value: f.mhz })),
        ],
        footnote: 'Verify in the current Chart Supplement.',
      },
    ],
    suggestions: ['Weather at ' + (ap.id === 'KDXR' ? 'Danbury' : ap.id), 'Crosswind at ' + (ap.id === 'KDXR' ? 'Danbury' : ap.id), 'Radio calls'],
    state: { lastKind: 'airport', lastId: ap.id },
  };
}

// ---------- FARs ----------

const FAR_PROGRAM: Record<string, string> = {
  'private-pilot-requirements': 'ppl',
  'instrument-rating-requirements': 'instrument',
  'commercial-requirements': 'commercial',
};

function farQuickHandler(ctx: Ctx, refs: { ref: FarQuickRef; score: number }[]): Out {
  const ref = refs[0].ref;
  const cards: AgentCard[] = [farCard(ref)];
  let reply = ref.summary;
  if (ref.sopHint) {
    const sop = sopChunks(ctx, ref.sopHint + ' ' + ctx.raw, 1)[0];
    if (sop) {
      const schoolCtx = /\b(darcy|darcy's|sop|school|your|you guys|solo|dual|discovery flights?|renters?)\b/.test(ctx.t) && !/\bpassengers?\b/.test(ctx.t);
      if (schoolCtx) {
        reply = '**Darcy’s SOP — ' + sop.heading + ':**\n' + truncate(sop.text, 520) + '\n\n**The FAA baseline:**\n' + ref.summary;
        cards.unshift(sopCard(sop));
      } else {
        reply += '\n\nDarcy’s SOP has its own, stricter rules on this — see [' + sop.heading + '](' + sop.link + ').';
        cards.push(sopCard(sop));
      }
    }
  }
  const progSlug = FAR_PROGRAM[ref.id];
  const prog = progSlug ? progBySlug(ctx.snap, progSlug) : undefined;
  if (prog) {
    reply += '\n\nAt Darcy, most students finish the ' + prog.name + ' in ' + (prog.duration || 'a few months') + '.';
    cards.push(programCard(prog, ctx.snap));
  }
  const others = refs.slice(1).filter((r) => r.score >= refs[0].score * 0.5).map((r) => r.ref.title);
  return {
    intent: 'far',
    reply,
    cards,
    speech: ref.title + '. ' + toSpeech(ref.summary.split('\n')[0], 360),
    suggestions: ['Show the official text', ...others, 'Passenger currency', 'Medical certificates'].filter((s) => s !== ref.title),
    state: { lastKind: 'far', lastId: ref.sections[0] },
  };
}

async function farSectionHandler(ctx: Ctx, section: string): Promise<Out> {
  const quick = farQuickBySection(section);
  let sec = null;
  let failed = false;
  try {
    sec = await getFarSection(section);
  } catch {
    failed = true;
  }
  if (!sec) {
    if (quick) return { ...farQuickHandler(ctx, [{ ref: quick, score: 1 }]), intent: 'far-section' };
    return {
      intent: 'far-section',
      reply: failed
        ? 'I couldn’t reach the eCFR just now. You can read § ' + section + ' directly at ' + sectionUrl(section) + '.'
        : 'I couldn’t find § ' + section + ' in Title 14. Double-check the number — for example 91.155 or 61.57.',
      suggestions: ['VFR weather minimums', 'Passenger currency', 'Fuel requirements'],
    };
  }
  const excerpt = truncate(sec.text, quick ? 700 : 1100);
  const lines = [];
  if (quick) lines.push('**In plain English:** ' + quick.summary);
  lines.push('**14 CFR § ' + sec.section + ' — ' + sec.heading.replace(/^[\d.]+\s*/, '') + '** (official text, eCFR):\n' + excerpt);
  if (excerpt.length < sec.text.length) lines.push('[Read the full section on eCFR](' + sec.url + ')');
  return {
    intent: 'far-section',
    reply: lines.join('\n\n'),
    cards: [
      {
        kind: 'far',
        title: '§ ' + sec.section + ' ' + sec.heading.replace(/^[\d.]+\s*/, ''),
        subtitle: 'Title 14 CFR · current',
        tone: 'blue',
        actions: [{ label: 'Open on eCFR', href: sec.url, kind: 'external' }],
        footnote: 'Official text from the eCFR. Summaries are not legal advice.',
      },
    ],
    speech: quick ? quick.title + '. ' + toSpeech(quick.summary.split('\n')[0], 320) : 'Here is section ' + sec.section + ', ' + sec.heading.replace(/^[\d.]+\s*/, '') + '. I put the official text on screen.',
    suggestions: ['VFR weather minimums', 'Fuel requirements', 'Passenger currency'],
    state: { lastKind: 'far', lastId: sec.section },
  };
}

const FAR_FILLER = /\b(what|whats|what's|is|are|the|a|an|far|fars|faa|cfr|rule|rules|regulation|regulations|regs|reg|say|says|said|about|for|on|do|does|i|can|legal|legally|allowed|to|need|needed|required|requirement|requirements|of|in|my|me|tell|please|there|any|when|how|you|it)\b/g;

async function farSearchHandler(ctx: Ctx): Promise<Out | null> {
  const q = ctx.t.replace(FAR_FILLER, ' ').replace(/[?.!,]/g, ' ').replace(/\s+/g, ' ').trim() || ctx.raw;
  let hits: FarHit[] = [];
  try {
    hits = await searchFar(q, undefined, 5);
  } catch {
    return null;
  }
  if (!hits.length) return null;
  return {
    intent: 'far-search',
    reply:
      'Here’s what matches “' + q + '” in the FARs (14 CFR):\n' +
      hits.slice(0, 4).map((h) => '- [§ ' + h.section + '](' + h.url + ') ' + h.heading).join('\n') +
      '\nSay “show ' + hits[0].section + '” and I’ll read you the official text.',
    suggestions: hits.slice(0, 3).map((h) => 'Show ' + h.section),
    state: { lastKind: 'far-search', lastId: hits[0].section },
  };
}

// ---------- booking & prices ----------

function bookExperience(ctx: Ctx, e: Experience): Out {
  const s = ctx.snap.school;
  const checkout = isUrl(e.bookingUrl);
  const extra = e.highlights.slice(0, 2).join(' · ');
  return {
    intent: 'book',
    reply: checkout
      ? 'Here’s the checkout for the **' + e.title + '** (' + e.price + (extra ? ' · ' + extra : '') + '). Tap **Book now** to check out on Flight Circle, Darcy’s booking system. Questions about dates? Call ' + s.phone + '.'
      : 'The **' + e.title + '** (' + e.price + ') is booked through the team — call ' + s.phone + ' or email ' + s.email + '.',
    cards: [experienceCard(e, ctx.snap, true)],
    speech: 'Here’s the booking link for the ' + e.title + ', ' + e.price + '. Tap Book now to check out on Flight Circle.',
    suggestions: ['Buy it as a gift', 'Weather at Danbury', 'Other experiences'],
    state: { lastKind: 'experience', lastId: e.slug, lastIntent: 'book' },
  };
}

function giftHandler(ctx: Ctx): Out {
  const e = findExperience(ctx.snap, ctx.raw) || (ctx.state.lastKind === 'experience' ? expBySlug(ctx.snap, ctx.state.lastId) : undefined);
  const disc = expBySlug(ctx.snap, 'discovery-flight');
  const cards: AgentCard[] = [
    {
      kind: 'booking',
      title: 'Darcy Aviation gift card',
      tone: 'gold',
      body: 'Give the gift of flight — buy it online and it’s ready to share.',
      actions: [{ label: 'Buy a gift card', href: ctx.snap.school.giftLink, kind: 'book' }, callAction(ctx.snap)],
      footnote: 'Checkout on Flight Circle, Darcy’s booking system.',
    },
  ];
  const featured = e || disc;
  if (featured) cards.push(experienceCard(featured, ctx.snap, true));
  return {
    intent: 'gift',
    reply:
      'Gift cards are sold online through Flight Circle, Darcy’s booking system — great for birthdays, holidays and anniversaries.' +
      (e ? ' You can also buy the **' + e.title + '** (' + e.price + ') directly as a gift.' : featured ? ' The **' + featured.title + '** (' + featured.price + ') is the most popular gift.' : ''),
    cards,
    suggestions: ['NYC Skyline Tour', 'City Lights Night Tour', 'Weather at Danbury'],
    state: { lastKind: 'gift', lastId: featured ? featured.slug : undefined },
  };
}

function trainingStart(ctx: Ctx, p?: Program): Out {
  const disc = expBySlug(ctx.snap, 'discovery-flight');
  const cards: AgentCard[] = [];
  if (disc) cards.push(experienceCard(disc, ctx.snap, true));
  if (p && p.slug !== 'discovery') cards.push(programCard(p, ctx.snap));
  return {
    intent: 'book-training',
    reply:
      'Training at Darcy starts with a **Discovery Flight**' + (disc ? ' (' + disc.price + ')' : '') + ' — it’s your first lesson, with you at the controls and an instructor beside you. After that, your instructor schedules your lessons in Flight Circle.' +
      (p && p.slug !== 'discovery' && p.slug !== 'ppl' ? ' For the ' + p.name + ', call ' + ctx.snap.school.phone + ' to set up a plan with an instructor.' : ''),
    cards,
    suggestions: ['How do I become a pilot?', 'How much does a private pilot license cost?', 'Meet the instructors'],
    state: { lastKind: 'program', lastId: p ? p.slug : 'ppl', lastIntent: 'book' },
  };
}

function rentalHandler(ctx: Ctx): Out {
  const sop = sopChunks(ctx, 'aircraft rentals obtaining keys renters', 1)[0];
  const s = ctx.snap.school;
  const lines = ['Darcy rents its Cessnas and Pipers to qualified pilots. Rates aren’t published on the website — call ' + s.phone + ' or email ' + s.email + ' for current rates and to set up a checkout.'];
  if (sop) lines.push('**From Darcy’s SOP — ' + sop.heading + ':**\n' + truncate(sop.text, 480));
  return {
    intent: 'rental',
    reply: lines.join('\n\n'),
    cards: [...(sop ? [sopCard(sop)] : []), contactCard(ctx.snap)],
    suggestions: ['Tell me about the fleet', 'Weight & balance calculator', 'Passenger currency'],
    state: { lastKind: 'rental' },
  };
}

function maintenanceContact(ctx: Ctx): Out {
  const s = ctx.snap.school;
  const faq = faqAnswer(ctx.snap, /schedule a maintenance/i);
  return {
    intent: 'book-maintenance',
    reply: (faq || 'Call ' + s.phone + ' or email ' + s.email + ' to schedule maintenance.') + ' Have your tail number handy and tell them what the airplane needs.',
    cards: [contactCard(ctx.snap)],
    suggestions: ['What maintenance do you offer?', 'Annual vs 100-hour inspection', 'Pre-buy inspections'],
    state: { lastKind: 'maintenance' },
  };
}

function bookingHandler(ctx: Ctx): Out {
  const { raw, t, snap, state } = ctx;
  if (RX.gift.test(t)) return giftHandler(ctx);
  if (RX.mx.test(t) || findMaintenance(snap, raw).length) return maintenanceContact(ctx);
  if (/\b(rent|rental|renting|checkout flight)\b/.test(t)) return rentalHandler(ctx);
  const e = findExperience(snap, raw);
  const p = findProgram(snap, raw);
  const trainingWords = /\b(training|lessons?|learn|license|licence|private pilot|instrument|commercial|multi)\b/.test(t);
  if (e && !(trainingWords && p && p.slug !== 'discovery' && p.slug !== 'simulator')) return bookExperience(ctx, e);
  if (p || trainingWords || /\b(start|get started)\b/.test(t)) return trainingStart(ctx, p || undefined);
  if (state.lastKind === 'experience' && state.lastId) {
    const last = expBySlug(snap, state.lastId);
    if (last) return bookExperience(ctx, last);
  }
  if (state.lastKind === 'program') return trainingStart(ctx, progBySlug(snap, state.lastId));
  if (state.lastKind === 'maintenance') return maintenanceContact(ctx);
  return {
    intent: 'book-menu',
    reply:
      'What would you like to book?\n' +
      snap.experiences.map((x) => '- **' + x.title + '** — ' + x.price).join('\n') +
      '\n- **Gift card** — for any of the above\n- **Flight training** — starts with a Discovery Flight\nTell me which one and I’ll pull up the checkout.',
    cards: snap.experiences.slice(0, 3).map((x) => experienceCard(x, snap, true)),
    suggestions: [...snap.experiences.slice(0, 3).map((x) => 'Book the ' + x.title), 'Gift card'],
    state: { lastKind: 'book-menu' },
  };
}

function priceHandler(ctx: Ctx): Out {
  const { raw, t, snap, state } = ctx;
  const s = snap.school;
  const trainingWords = RX.train.test(t) || /\b(license|licence|become a pilot|lessons?)\b/.test(t);
  let e: Experience | null | undefined = findExperience(snap, raw);
  let p: Program | null | undefined = findProgram(snap, raw) || (trainingWords ? progBySlug(snap, 'ppl') : undefined);
  if (!e && !p) {
    if (state.lastKind === 'experience') e = expBySlug(snap, state.lastId);
    else if (state.lastKind === 'program') p = progBySlug(snap, state.lastId);
  }
  if (!e && !p && /\b(rent|rental|renting|per hour|hourly|wet rate|instruction rate|instructor rate)\b/.test(t)) {
    return {
      intent: 'price',
      reply: 'Darcy doesn’t publish rental or instruction rates on the website. Call ' + s.phone + ' or email ' + s.email + ' for current rates.',
      cards: [contactCard(snap)],
      suggestions: ['Tell me about the fleet', 'How much does a private pilot license cost?'],
      state: { lastKind: 'rental' },
    };
  }
  if (!e && !p && RX.mx.test(t)) {
    return {
      intent: 'price',
      reply: 'Maintenance is quoted per airplane and job. Call ' + s.phone + ' or email ' + s.email + ' with your tail number and what it needs.',
      cards: [contactCard(snap)],
      suggestions: ['What maintenance do you offer?', 'Pre-buy inspections'],
      state: { lastKind: 'maintenance' },
    };
  }
  if (e && !(p && trainingWords && p.slug !== 'discovery' && p.slug !== 'simulator')) {
    return {
      intent: 'price',
      reply: 'The **' + e.title + '** is **' + e.price + '**' + (e.highlights.length ? ' (' + e.highlights.slice(0, 2).join(' · ') + ')' : '') + '. Want the booking link?',
      cards: [experienceCard(e, snap)],
      speech: 'The ' + e.title + ' is ' + e.price + '. Want the booking link?',
      suggestions: ['Book it', 'Buy it as a gift', 'Other experiences'],
      state: { lastKind: 'experience', lastId: e.slug, pending: 'book:' + e.slug },
    };
  }
  if (p) {
    const lines: string[] = [];
    if (p.slug === 'discovery') {
      const d = expBySlug(snap, 'discovery-flight');
      if (d) lines.push('A **Discovery Flight** is **' + d.price + '** — about 30 minutes, and you fly the plane.');
    }
    if (p.costNote) lines.push(p.costNote);
    if (p.slug === 'ppl') {
      const f = faqAnswer(snap, /how much does flight training cost/i);
      if (f) lines.push(f);
    }
    if (!lines.length) lines.push('Darcy quotes the ' + p.name + ' based on your experience and goals — call ' + s.phone + ' for an estimate.');
    return {
      intent: 'price',
      reply: lines.join('\n\n'),
      cards: [programCard(p, snap)],
      suggestions: ['Do you offer financing?', 'How long does it take?', 'Book a Discovery Flight'],
      state: { lastKind: 'program', lastId: p.slug },
    };
  }
  const f = faqAnswer(snap, /how much does flight training cost/i);
  return {
    intent: 'price',
    reply:
      'Here are Darcy’s published prices:\n' +
      snap.experiences.map((x) => '- **' + x.title + '** — ' + x.price).join('\n') +
      (f ? '\n\n**Flight training:** ' + f : '') +
      '\n\nRental and instruction rates aren’t on the website — call ' + s.phone + '.',
    suggestions: ['Book a Discovery Flight', 'Gift card', 'Do you offer financing?'],
    state: { lastKind: 'price' },
  };
}

// ---------- school knowledge ----------

const POLICY_Q = /\b(can i bring|bring (my|a|our)|allowed to bring|pets?|dogs?|cats?|weight limit|how much weight|how many (people|passengers|of us)|max(imum)? (weight|passengers|people)|wheelchair|pregnan\w*|motion sick\w*|air ?sick\w*|refund\w*|cancel\w*|reschedul\w*|rain check)\b/;

function experienceDetail(ctx: Ctx, e: Experience, full = false): Out {
  const policy = POLICY_Q.test(ctx.t)
    ? 'Good question for the team — call **' + ctx.snap.school.phone + '** or email ' + ctx.snap.school.email + ' and they’ll sort it out. Here’s the flight:\n\n'
    : '';
  return {
    intent: 'experience',
    reply:
      policy + '**' + e.title + '** — ' + e.price + '. ' + (full ? e.description : truncate(e.description, 260)) + '\n' + e.highlights.map((h) => '- ' + h).join('\n') + '\nWant me to pull up the booking link?',
    cards: [experienceCard(e, ctx.snap)],
    speech: e.title + ', ' + e.price + '. ' + firstSentence(e.description) + ' Want the booking link?',
    suggestions: ['Book it', 'Buy it as a gift', 'Weather at Danbury', 'Other experiences'],
    state: { lastKind: 'experience', lastId: e.slug, pending: 'book:' + e.slug },
  };
}

function experienceHandler(ctx: Ctx): Out {
  const { raw, t, snap } = ctx;
  const e = findExperience(snap, raw);
  if (e) return experienceDetail(ctx, e);
  let list = snap.experiences.slice();
  let intro = 'Darcy’s flight experiences — no experience needed for any of them:';
  if (/\b(date night|anniversary|proposal|propose|romantic|valentine)\b/.test(t)) {
    const order = ['city-lights-night-tour', 'nyc-skyline-tour'];
    list.sort((a, b) => (order.indexOf(b.slug) >= 0 ? 1 : 0) - (order.indexOf(a.slug) >= 0 ? 1 : 0));
    intro = 'For a special occasion, the **City Lights Night Tour** and the **NYC Skyline Tour** are the showstoppers. Everything Darcy offers:';
  } else if (/\b(kids?|family|families|children|son|daughter)\b/.test(t)) {
    intro = 'For families, the **Candlewood Lake Tour** is a favorite. Everything Darcy offers:';
  }
  return {
    intent: 'experiences',
    reply: intro + '\n' + list.map((x) => '- **' + x.title + '** — ' + x.price + (x.highlights[0] ? ' (' + x.highlights[0] + ')' : '')).join('\n'),
    cards: list.slice(0, 3).map((x) => experienceCard(x, snap)),
    suggestions: list.slice(0, 3).map((x) => x.title).concat(['Gift card']),
    state: { lastKind: 'experiences' },
  };
}

function ageHandler(ctx: Ctx): Out {
  const { t, snap } = ctx;
  const m = /\b(\d{1,2})\b/.exec(t.replace(/\b\d{1,2}(:\d{2})? ?(am|pm)\b/g, ' '));
  const age = m ? Number(m[1]) : null;
  const disc = expBySlug(snap, 'discovery-flight');
  let reply: string;
  if (age !== null && age >= 8 && age < 16) {
    reply =
      'At ' + age + ', you can start flight lessons now — there’s no minimum age to train, and the time you log counts toward your certificate. You can **solo at 16** and earn your **private pilot certificate at 17** (14 CFR 61.83 and 61.103).';
  } else if (age === 16) {
    reply = 'At 16 you can train **and solo** once your instructor signs you off; the **private pilot certificate** comes at **17** (14 CFR 61.83 and 61.103).';
  } else if (age !== null && age >= 17 && age < 100) {
    reply =
      'At ' + age + ' you meet the age minimum for a private pilot certificate (17' + (age >= 18 ? ', and 18 for commercial' : '; commercial is 18') + '). There’s **no upper age limit** — people start flying in their 60s and 70s. You just need to pass an FAA medical.';
  } else if (/\btoo old\b/.test(t)) {
    reply = 'You’re not too old! There’s **no upper age limit** to learn to fly — you just need to pass an FAA medical exam.';
  } else {
    reply =
      'There’s **no minimum age to start lessons**. You need to be **16 to solo**, **17 for a private pilot certificate** and **18 for commercial** (14 CFR 61.83, 61.103 and 61.123). There’s no maximum age — you just need to pass an FAA medical.';
  }
  reply += disc ? ' The easiest way to start is a **Discovery Flight** (' + disc.price + ').' : '';
  return {
    intent: 'age',
    reply,
    cards: disc ? [experienceCard(disc, snap, true)] : [],
    suggestions: ['How do I become a pilot?', 'Do I need a medical?', 'Book a Discovery Flight'],
    state: { lastKind: 'program', lastId: 'ppl', pending: disc ? 'book:' + disc.slug : undefined },
  };
}

function roadmap(ctx: Ctx): Out {
  const { snap } = ctx;
  const disc = expBySlug(snap, 'discovery-flight');
  const ppl = progBySlug(snap, 'ppl');
  const cost = faqAnswer(snap, /how much does flight training cost/i);
  const steps = [
    '1. **Take a Discovery Flight**' + (disc ? ' (' + disc.price + ')' : '') + ' — fly with an instructor and see if you love it.',
    '2. **Get your FAA medical** (third class) from an Aviation Medical Examiner — you’ll need it before you solo.',
    '3. **Get your student pilot certificate** — your instructor helps you apply through the FAA’s IACRA system.',
    '4. **Fly and study** — ' + (ppl && ppl.frequency ? ppl.frequency.toLowerCase() : '2–3 flights a week') + '; ground school gets you ready for the FAA knowledge test.',
    '5. **Solo, cross-countries and night flying**, then checkride prep.',
    '6. **Checkride** with an FAA examiner — and you’re a private pilot.',
  ];
  return {
    intent: 'roadmap',
    reply:
      'Here’s the path to your private pilot certificate at Darcy:\n' + steps.join('\n') +
      '\n\nMost students finish in ' + (ppl && ppl.duration ? ppl.duration : '3 to 6 months') + '. The FAA minimum is 40 hours, but most people need 60–70.' +
      (cost ? ' ' + firstSentence(cost.replace(/^[^.]*?varies[^.]*\.\s*/, '')) : '') +
      (disc ? '\n\nWant me to pull up the Discovery Flight booking link?' : ''),
    cards: [...(disc ? [experienceCard(disc, snap, true)] : []), ...(ppl ? [programCard(ppl, snap)] : [])],
    speech: 'Start with a Discovery Flight, then get your FAA medical and student pilot certificate, fly two or three times a week, solo, and take your checkride. Most students finish in ' + (ppl && ppl.duration ? ppl.duration : 'three to six months') + '.',
    suggestions: ['Book a Discovery Flight', 'How much does it cost?', 'Private pilot requirements', 'Meet the instructors'],
    state: { lastKind: 'program', lastId: 'ppl', pending: disc ? 'book:' + disc.slug : undefined },
  };
}

function programDetail(ctx: Ctx, p: Program): Out {
  const { t, snap } = ctx;
  const cards: AgentCard[] = [programCard(p, snap)];
  let reply: string;
  if (/\b(requirements?|need to|eligib\w*|qualif\w*|prerequisites?|how old|age)\b/.test(t) && p.requirements.length) {
    reply = '**' + p.name + ' — what you need:**\n' + p.requirements.map((r) => '- ' + r).join('\n');
  } else if (/\b(how long|timeline|duration|weeks?|months?|how fast|how quickly)\b/.test(t)) {
    reply = 'Most students finish the **' + p.name + '** in **' + (p.duration || 'a few months') + '**' + (p.frequency ? ' (' + p.frequency.toLowerCase() + ')' : '') + '. ' + (p.timelineDetails || '');
  } else if (/\b(curriculum|syllabus|what will i learn|what do i learn|ground school|lessons? cover)\b/.test(t) && p.curriculum.length) {
    reply = '**' + p.name + ' — what you’ll learn:**\n' + p.curriculum.map((c) => '- **' + c.title + ':** ' + c.items.slice(0, 3).join(', ') + (c.items.length > 3 ? ', and more' : '')).join('\n');
  } else {
    reply =
      '**' + p.name + '** — ' + (p.subtitle || p.title) + '. ' + truncate(p.description || p.overview, 300) +
      (p.duration ? '\n\nTypical time: **' + p.duration + '**' + (p.frequency ? ' · ' + p.frequency : '') + '.' : '');
  }
  if (p.slug === 'discovery') {
    const d = expBySlug(snap, 'discovery-flight');
    if (d) cards.push(experienceCard(d, snap, true));
  }
  const short = SHORT_NAME[p.slug] || p.name;
  return {
    intent: 'program',
    reply: reply.trim(),
    cards,
    suggestions: [short + ' requirements', 'How long is ' + short + ' training?', short + ' cost', 'Book a Discovery Flight'],
    state: { lastKind: 'program', lastId: p.slug },
  };
}

function programHandler(ctx: Ctx): Out {
  const { raw, t, snap, state } = ctx;
  const p = findProgram(snap, raw) || (state.lastKind === 'program' && words(t) <= 8 && /\b(requirements?|how long|curriculum|syllabus)\b/.test(t) ? progBySlug(snap, state.lastId) : undefined);
  if (p) return programDetail(ctx, p);
  if (/\b(become|becoming|be) a pilot\b|\blearn(ing)? (how )?to fly\b|\bget (my|a) (pilot'?s? )?licen[cs]e\b|\bstart flying\b|\bpilot'?s? licen[cs]e\b|\bwhere do i (start|begin)\b/.test(t)) return roadmap(ctx);
  return {
    intent: 'programs',
    reply:
      'Darcy’s training programs:\n' +
      snap.programs.map((x) => '- **' + x.name + '**' + (x.subtitle ? ' — ' + x.subtitle : '') + (x.duration ? ' (' + x.duration + ')' : '')).join('\n') +
      '\nMost people start with a Discovery Flight.',
    suggestions: snap.programs.slice(0, 3).map((x) => 'Tell me about ' + (SHORT_NAME[x.slug] || x.name)).concat(['How do I become a pilot?']),
    state: { lastKind: 'programs' },
  };
}

function aircraftLine(a: Aircraft): string {
  const specs = [a.seats ? a.seats + ' seats' : '', a.horsepower ? a.horsepower + ' hp' : '', a.cruise ? 'cruises about ' + a.cruise : '', a.range ? 'range ' + a.range : ''].filter(Boolean).join(', ');
  return '**' + a.model + (a.tail ? ' (' + a.tail + ')' : '') + '**' + (specs ? ' — ' + specs : '') + '.';
}

function fleetHandler(ctx: Ctx): Out {
  const { raw, t, snap } = ctx;
  if (/\b(rent|rental|rentals|renting)\b/.test(t) && !findAircraft(snap, raw).length) return rentalHandler(ctx);
  const hits = findAircraft(snap, raw);
  if (hits.length === 1) {
    const a = hits[0];
    return {
      intent: 'aircraft',
      reply: aircraftLine(a) + (a.description ? ' ' + truncate(a.description, 300) : ''),
      cards: [aircraftCard(a)],
      suggestions: ['Weight & balance calculator', 'Tell me about the fleet', 'Book a Discovery Flight'],
      state: { lastKind: 'aircraft', lastId: String(a.id) },
    };
  }
  if (hits.length > 1) {
    return {
      intent: 'aircraft',
      reply: 'Darcy has ' + hits.length + ' of those:\n' + hits.map((a) => '- ' + aircraftLine(a)).join('\n'),
      cards: hits.slice(0, 4).map(aircraftCard),
      suggestions: hits.filter((a) => a.tail).slice(0, 3).map((a) => 'Tell me about ' + a.tail),
      state: { lastKind: 'aircraft', lastId: String(hits[0].id) },
    };
  }
  const groups = new Map<string, Aircraft[]>();
  for (const a of snap.fleet) groups.set(a.model, [...(groups.get(a.model) || []), a]);
  const planes = snap.fleet.filter((a) => !a.simulator).length;
  const sims = snap.fleet.length - planes;
  return {
    intent: 'fleet',
    reply:
      'Darcy flies **' + planes + ' aircraft**' + (sims ? ' plus a full-motion simulator' : '') + ':\n' +
      [...groups.entries()].map(([model, list]) => '- **' + model + '**' + (list.length > 1 ? ' ×' + list.length : '') + (list.some((a) => a.tail) ? ' — ' + list.map((a) => a.tail).filter(Boolean).join(', ') : '')).join('\n') +
      '\nAsk me about any tail number for specs and photos.',
    cards: [linkCard('The Darcy fleet', 'Photos and specs for every airplane.', '/fleet', 'See the fleet')],
    suggestions: [...snap.fleet.filter((a) => a.tail).slice(0, 2).map((a) => 'Tell me about ' + a.tail), 'Cessna vs Piper', 'Do you rent planes?'],
    state: { lastKind: 'fleet' },
  };
}

function teamHandler(ctx: Ctx): Out {
  const { raw, snap } = ctx;
  const found = findInstructors(snap, raw);
  if (found.length) {
    const i = found[0];
    return {
      intent: 'instructor',
      reply: '**' + i.name + '** — ' + i.role + '.' + (i.bio ? ' ' + truncate(i.bio, 300) : '') + (found.length > 1 ? '\n\nAlso: ' + found.slice(1).map((x) => x.name + ' (' + x.role + ')').join(', ') + '.' : ''),
      cards: found.slice(0, 3).map(instructorCard),
      suggestions: ['Meet the instructors', 'Book a Discovery Flight', 'How do I become a pilot?'],
      state: { lastKind: 'instructor', lastId: String(i.id) },
    };
  }
  return {
    intent: 'team',
    reply: 'Darcy’s instructors:\n' + snap.instructors.map((x) => '- **' + x.name + '** — ' + x.role).join('\n') + '\nAsk me about anyone by name.',
    cards: [linkCard('Meet the team', 'Bios and photos for every Darcy instructor.', '/about', 'Meet the team')],
    suggestions: snap.instructors.slice(0, 3).map((x) => 'Who is ' + x.name + '?'),
    state: { lastKind: 'team' },
  };
}

function maintenanceHandler(ctx: Ctx): Out {
  const { raw, snap } = ctx;
  const s = snap.school;
  const found = findMaintenance(snap, raw);
  if (found.length) {
    const m = found[0];
    return {
      intent: 'maintenance',
      reply:
        '**' + m.title + '** — ' + truncate(m.description, 260) +
        (m.includes.length ? '\n' + m.includes.slice(0, 5).map((x) => '- ' + x).join('\n') : '') +
        '\nTo schedule, call ' + s.phone + ' or email ' + s.email + '.',
      cards: found.slice(0, 2).map((x) => maintenanceCard(x, snap)),
      suggestions: ['What maintenance do you offer?', 'Annual inspection rules', 'Schedule maintenance'],
      state: { lastKind: 'maintenance', lastId: m.id },
    };
  }
  const faq = faqAnswer(snap, /types of aircraft do you service/i);
  return {
    intent: 'maintenance',
    reply:
      'Darcy’s maintenance shop handles:\n' + snap.maintenance.map((m) => '- **' + m.title + '**' + (m.description ? ' — ' + truncate(m.description, 90) : '')).join('\n') +
      (faq ? '\n\n' + faq : '') +
      '\n\nTo schedule, call ' + s.phone + ' or email ' + s.email + '.',
    cards: [linkCard('Maintenance at Darcy', 'Annuals, 100-hours, oil changes, overhauls, avionics and pre-buys.', '/maintenance', 'Maintenance page'), contactCard(snap)],
    suggestions: ['Annual inspections', 'Pre-buy inspections', 'Schedule maintenance'],
    state: { lastKind: 'maintenance' },
  };
}

function contactHandler(ctx: Ctx): Out {
  const { t, snap } = ctx;
  const s = snap.school;
  const lines: string[] = [];
  const hoursQ = /\b(hours|open|opening|close|closing|closed|sunday|saturday|weekends?|holidays?)\b/.test(t);
  const whereQ = /\b(where|address|located|location|directions|get there|parking|map)\b/.test(t);
  const phoneQ = /\b(phone|number|call)\b/.test(t);
  const emailQ = /\b(email|e-mail)\b/.test(t);
  if (hoursQ) {
    const faq = faqAnswer(snap, /hours of operation/i);
    lines.push('Darcy is open **' + s.hours + '**.' + (faq && /arrangement/i.test(faq) ? ' Early morning or evening flights can sometimes be arranged.' : ''));
  }
  if (whereQ) lines.push('Darcy is at **' + s.address + '**, on ' + s.airport + ' (' + s.airportCode + '). [Get directions](' + s.mapsUrl + ').');
  if (phoneQ) lines.push('Call **' + s.phone + '**.');
  if (emailQ) lines.push('Email **' + s.email + '**.');
  if (!lines.length) lines.push('You can reach Darcy at **' + s.phone + '** or **' + s.email + '**. The school is at ' + s.address + ' (' + s.airport + ') and open ' + s.hours + '.');
  return { intent: 'contact', reply: lines.join(' '), cards: [contactCard(snap)], suggestions: ['Book a Discovery Flight', 'Weather at Danbury', 'Meet the instructors'], state: { lastKind: 'contact' } };
}

function aboutHandler(ctx: Ctx): Out {
  const { t, snap } = ctx;
  const s = snap.school;
  if (/\b(reviews?|ratings?|rated|testimonials?)\b/.test(t)) {
    const featured = snap.reviews.featured.filter((r) => r.text);
    return {
      intent: 'reviews',
      reply: 'Darcy is rated **' + (s.rating || snap.reviews.average + '★') + '**. A few things students say:\n' + featured.map((r) => '- “' + truncate(r.text, 170) + '” — ' + r.name).join('\n'),
      cards: [linkCard('About Darcy Aviation', 'The story, the team and more reviews.', '/about', 'About Darcy')],
      suggestions: ['Meet the instructors', 'Book a Discovery Flight', 'Tell me about the fleet'],
      state: { lastKind: 'about' },
    };
  }
  return {
    intent: 'about',
    reply:
      (s.about[0] || 'Darcy Aviation is a flight school at ' + s.airport + '.') +
      (s.about[1] ? ' ' + truncate(s.about[1], 240) : '') +
      '\n- Founded ' + s.established + ' · ' + s.students + ' students trained · rated ' + s.rating,
    cards: [linkCard('About Darcy Aviation', s.about[2] ? truncate(s.about[2], 160) : 'The story and the team.', '/about', 'About Darcy'), contactCard(snap)],
    suggestions: ['Meet the instructors', 'Reviews', 'Tell me about the fleet'],
    state: { lastKind: 'about' },
  };
}

function sopHandler(ctx: Ctx, chunk?: SopChunk): Out {
  const chunks = chunk ? [chunk] : sopChunks(ctx, ctx.raw, 2);
  if (!chunks.length) {
    return {
      intent: 'sop',
      reply: 'Darcy’s Standard Operating Procedures cover dispatch, scheduling, solo rules, weather minimums, fuel, night and cross-country flights, and emergencies. Read them on the [SOP page](/sop), or ask me something specific.',
      suggestions: ['No-show policy', 'Fuel requirements', 'Solo weather minimums'],
    };
  }
  const c = chunks[0];
  return {
    intent: 'sop',
    reply: 'From Darcy’s **Standard Operating Procedures** — ' + c.heading + ':\n' + truncate(c.text, 650) + (chunks[1] ? '\n\nRelated: [' + chunks[1].heading + '](' + chunks[1].link + ')' : ''),
    cards: [sopCard(c)],
    speech: 'From Darcy’s standard operating procedures, ' + c.heading + '. ' + toSpeech(c.text, 320),
    suggestions: ['No-show policy', 'Fuel requirements', 'Solo weather minimums', 'Flight Circle'].filter((x) => x.toLowerCase() !== c.heading.toLowerCase()),
    state: { lastKind: 'sop', lastId: c.id },
  };
}

function siteHandler(ctx: Ctx): Out {
  const { t } = ctx;
  if (/\b(weight|w ?& ?b|w and b|wb)\b/.test(t)) {
    return {
      intent: 'site',
      reply: 'Darcy has a weight & balance calculator for its own airplanes — enter people, bags and fuel to work out your weight and balance: [open the W&B calculator](/wb).',
      cards: [linkCard('Weight & balance calculator', 'Built for the Darcy fleet.', '/wb', 'Open calculator')],
      suggestions: ['What is density altitude?', 'Tell me about the fleet'],
    };
  }
  if (/\b(jeopardy|game|trivia|quiz)\b/.test(t)) {
    return {
      intent: 'site',
      reply: 'Try the [Darcy Aviation Jeopardy game](/thegame) — aviation trivia made for Darcy students.',
      cards: [linkCard('Darcy Jeopardy', 'Aviation trivia for students.', '/thegame', 'Play')],
      suggestions: ['Fun fact', 'Tell me a joke'],
    };
  }
  return {
    intent: 'site',
    reply: 'The main pages: [Training](/training), [Experiences](/experiences), [Fleet](/fleet), [Maintenance](/maintenance), [About](/about), [FAQ](/faq), [SOP](/sop) and [Contact](/contact). There’s also a [W&B calculator](/wb) and a [Jeopardy game](/thegame).',
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

function topicHandler(ctx: Ctx, topic: Topic): Out {
  const related = (topic.related || []).map((id) => topicById(id)).filter((x): x is Topic => !!x).map((x) => x.title);
  return {
    intent: 'topic',
    reply: '**' + topic.title + '**\n' + topic.body + (topic.link ? '\n[' + topic.link.label + '](' + topic.link.href + ')' : ''),
    cards: topic.link ? [linkCard(topic.link.label, topic.title, topic.link.href, topic.link.label)] : [],
    speech: toSpeech(topic.body, 400),
    suggestions: [...related, 'Book a Discovery Flight', 'Weather at Danbury'],
    state: { lastKind: 'topic', lastId: topic.id },
  };
}

function phoneticHandler(ctx: Ctx): Out | null {
  const tail = /\bN[0-9][0-9A-Z]{0,4}\b/i.exec(ctx.raw);
  let target = tail ? tail[0] : '';
  if (!target) {
    const m = /\b(?:spell|say)\s+(?:the\s+word\s+)?["“]?([A-Za-z0-9-]{1,12})["”]?/i.exec(ctx.raw);
    target = m ? m[1] : '';
  }
  if (!target || /^(it|that|this|my|me|out|in|a|an|the)$/i.test(target)) return null;
  const spoken = toPhonetic(target.replace(/-/g, ''));
  if (!spoken) return null;
  return {
    intent: 'phonetic',
    reply: '**' + target.toUpperCase() + '** → ' + spoken + '.',
    speech: spoken,
    suggestions: ['Phonetic alphabet', 'Radio calls', 'Tell me about the fleet'],
    state: { lastKind: 'phonetic' },
  };
}

// ---------- fallback ----------

function answerFromHit(ctx: Ctx, hit: SearchHit, rest: SearchHit[]): Out {
  const { snap } = ctx;
  const d = hit.doc;
  const more = rest.filter((h) => h.score > hit.score * 0.45 && h.doc.kind === 'faq').map((h) => h.doc.title).slice(0, 2);
  const withMore = (o: Out): Out => ({ ...o, suggestions: uniq([...more, ...(o.suggestions || [])]) });
  switch (d.kind) {
    case 'faq': {
      let answer = '';
      const m = /^faq-(\d+)$/.exec(d.id);
      const pm = /^pfaq-(.+)-(\d+)$/.exec(d.id);
      if (m) answer = snap.faqs[Number(m[1])] ? snap.faqs[Number(m[1])].answer : '';
      else if (pm) {
        const prog = progBySlug(snap, pm[1]);
        answer = prog && prog.faqs[Number(pm[2])] ? prog.faqs[Number(pm[2])].a : '';
      }
      return withMore({
        intent: 'faq',
        reply: '**' + d.title + '**\n' + (answer || truncate(d.text, 400)),
        cards: [linkCard('More answers', 'Darcy’s FAQ covers training, pricing, booking and maintenance.', d.link || '/faq', 'Open the FAQ')],
        suggestions: ['Book a Discovery Flight', 'Contact Darcy'],
      });
    }
    case 'program': {
      const p = progBySlug(snap, d.refId);
      return p ? withMore(programDetail(ctx, p)) : unknown(ctx);
    }
    case 'experience': {
      const e = expBySlug(snap, d.refId);
      return e ? withMore(experienceDetail(ctx, e)) : unknown(ctx);
    }
    case 'aircraft': {
      const a = snap.fleet.find((x) => String(x.id) === d.refId);
      return a
        ? withMore({ intent: 'aircraft', reply: aircraftLine(a) + (a.description ? ' ' + truncate(a.description, 300) : ''), cards: [aircraftCard(a)], state: { lastKind: 'aircraft', lastId: String(a.id) } })
        : unknown(ctx);
    }
    case 'instructor': {
      const i = snap.instructors.find((x) => String(x.id) === d.refId);
      return i ? withMore({ intent: 'instructor', reply: '**' + i.name + '** — ' + i.role + '. ' + truncate(i.bio, 300), cards: [instructorCard(i)] }) : unknown(ctx);
    }
    case 'maintenance': {
      const m = snap.maintenance.find((x) => x.id === d.refId);
      return m
        ? withMore({ intent: 'maintenance', reply: '**' + m.title + '** — ' + truncate(m.description, 300) + '\nTo schedule, call ' + snap.school.phone + '.', cards: [maintenanceCard(m, snap)] })
        : unknown(ctx);
    }
    case 'sop': {
      const c = snap.sop.find((x) => 'sop-' + x.id === d.id);
      return c ? withMore(sopHandler(ctx, c)) : unknown(ctx);
    }
    case 'topic': {
      const tp = topicById(d.refId || '');
      return tp ? withMore(topicHandler(ctx, tp)) : unknown(ctx);
    }
    case 'far': {
      const ref = farQuickById(d.refId || '');
      return ref ? withMore(farQuickHandler(ctx, [{ ref, score: 1 }])) : unknown(ctx);
    }
    case 'about':
      return aboutHandler(ctx);
    case 'contact':
      return contactHandler(ctx);
    default:
      return withMore({ intent: 'page', reply: '**' + d.title + '** — ' + truncate(d.text, 260), cards: d.link ? [linkCard(d.title, truncate(d.text, 120), d.link, 'Open page')] : [] });
  }
}

function unknown(ctx: Ctx): Out {
  return {
    intent: 'unknown',
    reply:
      'I’m not sure about that one. I can help with booking flights and gift cards, training programs, the fleet, live weather and the FARs — or you can reach the Darcy team at ' + ctx.snap.school.phone + '.',
    cards: [contactCard(ctx.snap)],
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

// ---------- follow-ups ----------

async function followUp(ctx: Ctx): Promise<Out | null> {
  const { t, state, snap } = ctx;
  const n = words(t);
  if (state.pending && n <= 6) {
    if (RX.affirm.test(t)) {
      const idx = state.pending.indexOf(':');
      const kind = idx >= 0 ? state.pending.slice(0, idx) : state.pending;
      const id = idx >= 0 ? state.pending.slice(idx + 1) : '';
      if (kind === 'book') {
        const e = findExperience(snap, ctx.raw) || expBySlug(snap, id);
        if (e) return bookExperience(ctx, e);
      }
      if (kind === 'far' && id) return farSectionHandler(ctx, id);
      if (kind === 'taf' && id) return weatherHandler(ctx, { taf: true, station: id });
    }
    if (RX.negate.test(t) && n <= 3) return { intent: 'decline', reply: pick(['No problem.', 'Sure thing.', 'All good.']) + ' Anything else I can help with?' };
  }
  if (RX.more.test(t) && n <= 8) {
    if ((state.lastKind === 'far' || state.lastKind === 'far-search') && state.lastId) return farSectionHandler(ctx, state.lastId);
    if (state.lastKind === 'experience') {
      const e = expBySlug(snap, state.lastId);
      if (e) return experienceDetail(ctx, e, true);
    }
    if (state.lastKind === 'program') {
      const p = progBySlug(snap, state.lastId);
      if (p) return programDetail({ ...ctx, t: ' curriculum ' }, p);
    }
    if (state.lastKind === 'weather' && state.lastId) return weatherHandler(ctx, { taf: true, station: state.lastId });
    if (state.lastKind === 'topic') {
      const tp = topicById(state.lastId || '');
      const rel = tp && tp.related ? topicById(tp.related[0]) : undefined;
      if (rel) return topicHandler(ctx, rel);
    }
  }
  if (n <= 6 && state.lastKind === 'program' && state.lastId && /\b(requirements?|how long|curriculum|syllabus)\b/.test(t)) {
    const p = progBySlug(snap, state.lastId);
    if (p) return programDetail(ctx, p);
  }
  if (n <= 5 && /^\s*(another|one more|again)\b/.test(t)) {
    if (/joke/.test(t) || (state.lastKind === 'joke' && !/fact/.test(t))) return smalltalk(ctx, 'joke');
    if (/fact/.test(t) || state.lastKind === 'fact') return smalltalk(ctx, 'fact');
  }
  return null;
}

// ---------- router ----------

async function route(ctx: Ctx): Promise<Out> {
  const { raw, snap } = ctx;
  let t = ctx.t;
  if (!t.trim()) return smalltalk(ctx, 'greeting');

  const rawMetar = findRawMetar(raw);
  if (rawMetar) return decodeHandler(ctx, rawMetar);

  const fu = await followUp(ctx);
  if (fu) return fu;

  // Greetings: answer alone, or strip and keep routing ("hi, what's the weather?").
  const afterGreeting = t.replace(RX.greeting, ' ');
  if (!afterGreeting.trim()) return smalltalk(ctx, 'greeting');
  t = ' ' + afterGreeting.trim() + ' ';
  ctx = { ...ctx, t };
  const n = words(t);

  // A bare "ok" / "no thanks" with nothing pending.
  if (n <= 3 && (RX.affirm.test(t) || RX.negate.test(t)) && !RX.book.test(t)) {
    return {
      intent: 'ack',
      reply: pick(['Got it.', 'Okay!', 'Sounds good.']) + ' What else can I help you with?',
      state: ctx.state.lastKind ? { lastKind: ctx.state.lastKind, lastId: ctx.state.lastId } : {},
    };
  }

  if (RX.phonetic.test(t) && !/\bphonetic alphabet\b/.test(t)) {
    const ph = phoneticHandler(ctx);
    if (ph) return ph;
  }

  const section = sectionRefInText(raw);
  if (section) return farSectionHandler(ctx, section);

  // Pure small talk.
  if (n <= 7) {
    if (!t.replace(RX.thanks, ' ').replace(/\b(so much|a lot|again|very much|buddy|man|darcy|copilot)\b/g, ' ').trim()) return smalltalk(ctx, 'thanks');
    if (!t.replace(RX.bye, ' ').replace(/\b(thanks|thank you|for now|then)\b/g, ' ').trim()) return smalltalk(ctx, 'bye');
    if (RX.help.test(t)) return smalltalk(ctx, 'help');
    if (RX.compliment.test(t)) return smalltalk(ctx, 'compliment');
    if (RX.howAreYou.test(t)) return smalltalk(ctx, 'howAreYou');
    if (RX.whoAreYou.test(t)) return smalltalk(ctx, 'whoAreYou');
  }
  if (RX.joke.test(t)) return smalltalk(ctx, 'joke');
  if (RX.fact.test(t)) return smalltalk(ctx, 'fact');

  const topics = matchTopics(raw);
  const topicScore = topics[0] ? topics[0].score : 0;
  const fars = matchFarQuick(raw);
  const farScore = fars[0] ? fars[0].score : 0;
  const stations = stationsInText(raw);
  const schoolIntent = RX.schoolIntent.test(t);

  if (/\b(calculator|jeopardy|the game|quiz game)\b/.test(t)) return siteHandler(ctx);

  // "What is a METAR?" / "explain density altitude" -> teach.
  if (
    topicScore >= 12 &&
    topicScore > farScore &&
    (RX.explain.test(t) || RX.farWords.test(t) || (topicScore >= 18 && !schoolIntent && !RX.book.test(t) && !RX.price.test(t)))
  ) {
    return topicHandler(ctx, topics[0].topic);
  }

  if (RX.age.test(t) && !RX.wx.test(t)) return ageHandler(ctx);

  const farStrong = farScore >= 15 && (RX.farWords.test(t) || !schoolIntent || !!fars[0].ref.sopHint);

  if (RX.wx.test(t) && (RX.liveWx.test(t) || stations.length > 0 || !farStrong)) {
    if (RX.airport.test(t) && !RX.windish.test(t) && !/\b(weather|metar|taf|forecast|visibility|ceiling)\b/.test(t)) return airportHandler(ctx);
    const wx = await weatherHandler(ctx);
    if (RX.book.test(t) && !RX.gift.test(t)) {
      const b = bookingHandler(ctx);
      return { ...wx, reply: wx.reply + '\n\n' + b.reply, cards: [...(wx.cards || []), ...(b.cards || [])].slice(0, 6), state: b.state };
    }
    return wx;
  }
  if (RX.airport.test(t) && (stations.length > 0 || /\bairport\b/.test(t))) return airportHandler(ctx);

  if (farStrong) return farQuickHandler(ctx, fars);

  if (RX.gift.test(t)) return giftHandler(ctx);
  if (RX.book.test(t)) return bookingHandler(ctx);
  if (RX.price.test(t)) return priceHandler(ctx);
  if (RX.mx.test(t) || findMaintenance(snap, raw).length) return maintenanceHandler(ctx);
  if (RX.team.test(t) || findInstructors(snap, raw).length) return teamHandler(ctx);
  const exp = findExperience(snap, raw);
  const prog = findProgram(snap, raw);
  if ((RX.exp.test(t) || exp) && !(prog && prog.slug !== 'discovery' && prog.slug !== 'simulator' && RX.train.test(t))) return experienceHandler(ctx);
  if (RX.train.test(t) || prog) return programHandler(ctx);
  if (RX.fleet.test(t) || findAircraft(snap, raw).length) return fleetHandler(ctx);
  if (RX.sop.test(t)) return sopHandler(ctx);
  if (RX.contact.test(t)) return contactHandler(ctx);
  if (RX.about.test(t) || /^\s*darcy( aviation)?\s*\??\s*$/.test(t)) return aboutHandler(ctx);
  if (RX.site.test(t)) return siteHandler(ctx);
  if (topicScore >= 8) return topicHandler(ctx, topics[0].topic);
  if (farScore >= 8) return farQuickHandler(ctx, fars);
  if (RX.whoAreYou.test(t)) return smalltalk(ctx, 'whoAreYou');
  if (RX.help.test(t)) return smalltalk(ctx, 'help');

  // Last resort: full-text search, but only when most of the question's words match.
  const hits = search(raw, { limit: 5 });
  const top = hits[0];
  if (top && top.score >= 2.4 && (top.coverage >= 0.6 || top.score >= 5)) return answerFromHit(ctx, top, hits.slice(1));
  if (RX.farWords.test(t)) {
    const fs = await farSearchHandler(ctx);
    if (fs) return fs;
  }
  if (top && top.score >= 1.4 && top.coverage >= 0.6) return answerFromHit(ctx, top, hits.slice(1));
  return unknown(ctx);
}

function finalize(out: Out, ctx: Ctx): AgentReply {
  const said = ctx.raw.trim().toLowerCase();
  const suggestions = uniq((out.suggestions && out.suggestions.length ? out.suggestions : DEFAULT_SUGGESTIONS).filter((s) => s && s.trim().toLowerCase() !== said)).slice(0, 4);
  const reply = out.reply.trim();
  return {
    reply,
    speech: out.speech || toSpeech(reply),
    cards: (out.cards || []).slice(0, 6),
    suggestions,
    state: out.state || {},
    mode: 'local',
    intent: out.intent,
  };
}

export async function chat(input: ChatInput): Promise<AgentReply> {
  const raw = String(input.message || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
  const snap = getSnapshot();
  const state: AgentState = input.state && typeof input.state === 'object' ? input.state : {};
  const ctx: Ctx = { raw, t: normalize(raw), snap, state };
  try {
    return finalize(await route(ctx), ctx);
  } catch (err) {
    console.error('copilot chat error:', (err as Error).message);
    return finalize(
      {
        intent: 'error',
        reply: 'Something went wrong on my end. Try again, or call Darcy at ' + snap.school.phone + '.',
        cards: [contactCard(snap)],
      },
      ctx,
    );
  }
}

/** Plain markdown version of a reply's cards, for MCP and API clients that can't render cards. */
export function cardsToMarkdown(cards: AgentCard[], absolute: (href: string) => string = (h) => h): string {
  return cards
    .map((c) => {
      const lines = ['**' + c.title + '**' + (c.badge ? ' — ' + c.badge : '') + (c.subtitle ? ' (' + c.subtitle + ')' : '')];
      for (const f of c.fields || []) lines.push('- ' + f.label + ': ' + f.value);
      for (const b of c.bullets || []) lines.push('- ' + b);
      for (const a of c.actions || []) lines.push('- ' + a.label + ': ' + absolute(a.href));
      if (c.footnote) lines.push(c.footnote);
      return lines.join('\n');
    })
    .join('\n\n');
}
