// Live knowledge about Darcy Aviation, read straight from the CMS database so the
// agent always matches what is on the website. Cached for a few seconds.
import db from '../database';
import { parseJson, stripHtml } from './util';

export interface Aircraft {
  id: number;
  name: string;
  model: string;
  tail: string | null;
  family: string;
  type: string;
  engine: string | null;
  seats: number | null;
  horsepower: number | null;
  cruise: string | null;
  range: string | null;
  description: string;
  image: string | null;
  simulator: boolean;
  available: boolean;
}

export interface Program {
  slug: string;
  name: string;
  title: string;
  subtitle: string;
  description: string;
  overview: string;
  requirements: string[];
  curriculum: { title: string; items: string[] }[];
  duration: string;
  frequency: string;
  timelineDetails: string;
  costNote: string;
  fleetUsed: string;
  faqs: { q: string; a: string }[];
  ctaText: string;
  link: string;
}

export interface Experience {
  slug: string;
  title: string;
  price: string;
  description: string;
  highlights: string[];
  bookingUrl: string;
  featured: boolean;
}

export interface Instructor {
  id: number;
  name: string;
  role: string;
  bio: string;
  photo: string | null;
}

export interface Faq {
  question: string;
  answer: string;
  category: string;
}

export interface MaintenanceService {
  id: string;
  title: string;
  description: string;
  details: string;
  includes: string[];
  note: string;
}

export interface SopChunk {
  id: string;
  section: string;
  sectionNumber: string;
  heading: string;
  text: string;
  link: string;
}

export interface Review {
  name: string;
  rating: number;
  text: string;
  date: string;
  source: string;
}

export interface School {
  name: string;
  tagline: string;
  phone: string;
  phoneHref: string;
  email: string;
  address: string;
  hours: string;
  mapsUrl: string;
  facebook: string;
  instagram: string;
  airport: string;
  airportCode: string;
  established: string;
  students: string;
  rating: string;
  about: string[];
  giftLink: string;
}

export interface BookingOption {
  id: string;
  label: string;
  price?: string;
  url: string;
  note?: string;
  kind: 'checkout' | 'contact' | 'page';
}

export interface SiteSnapshot {
  school: School;
  fleet: Aircraft[];
  programs: Program[];
  experiences: Experience[];
  instructors: Instructor[];
  faqs: Faq[];
  maintenance: MaintenanceService[];
  sop: SopChunk[];
  reviews: { count: number; average: number; featured: Review[] };
  pages: Record<string, { title: string; description: string }>;
  loadedAt: number;
}

// Same FlightCircle checkout links the Experiences page uses.
const SHOP = 'https://www.flightcircle.com/shop/97822f668fb9/';
export const BOOKING_LINKS: Record<string, string> = {
  'discovery-flight': SHOP + '4000001759',
  'candlewood-lake-tour': SHOP + '4000001846',
  'west-point-hudson-river-tour': SHOP + '4000001848',
  'nyc-skyline-tour': SHOP + '4000001849',
  'city-lights-night-tour': SHOP + '4000001850',
  'simulator-intro': SHOP + '4000001845',
};
const GIFT_LINK = SHOP + '4000001831';

type Row = Record<string, unknown>;

function rows(sql: string): Row[] {
  try {
    return db.prepare(sql).all() as Row[];
  } catch {
    return [];
  }
}

const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v)).trim();
const clean = (v: unknown): string | null => {
  const s = str(v);
  return !s || /^n\/?a$/i.test(s) || s === '0' ? null : s;
};

export function aircraftFamily(name: string, type = ''): string {
  const n = (name + ' ' + type).toLowerCase();
  if (/sim/.test(n)) return 'sim';
  if (/172/.test(n)) return '172';
  if (/152/.test(n)) return '152';
  if (/pa-?28|piper/.test(n)) return 'pa28';
  if (/sr-?20|cirrus/.test(n)) return 'sr20';
  return 'other';
}

function loadFleet(): Aircraft[] {
  return rows('SELECT * FROM fleet ORDER BY sort_order, id').map((r) => {
    const name = str(r.name);
    const parts = name.split(/\s+-\s+/);
    const last = parts.length > 1 ? parts[parts.length - 1].trim() : '';
    const tail = /^N[0-9][0-9A-Z]{0,4}$/i.test(last) ? last.toUpperCase() : null;
    const model = tail ? parts.slice(0, -1).join(' - ') : name;
    const images = parseJson<string[]>(r.images, []);
    const type = str(r.type);
    const cruiseRaw = clean(r.cruise_speed);
    const cruise = cruiseRaw ? (/^\d+(\.\d+)?$/.test(cruiseRaw) ? cruiseRaw + ' kt' : cruiseRaw) : null;
    return {
      id: Number(r.id),
      name,
      model,
      tail,
      family: aircraftFamily(name, type),
      type,
      engine: clean(r.engine),
      seats: Number(r.seats) > 0 ? Number(r.seats) : null,
      horsepower: Number(r.horsepower) > 0 ? Number(r.horsepower) : null,
      cruise,
      range: clean(r.range),
      description: str(r.description),
      image: clean(r.image_url) || (Array.isArray(images) && images[0] ? String(images[0]) : null),
      simulator: /sim/i.test(type) || /simulator/i.test(name),
      available: Number(r.available) !== 0,
    };
  });
}

function loadPrograms(): Program[] {
  return rows('SELECT * FROM training_programs WHERE is_active = 1 ORDER BY sort_order, id').map((r) => ({
    slug: str(r.slug),
    name: str(r.program_name) || str(r.hero_title),
    title: str(r.hero_title),
    subtitle: str(r.hero_subtitle),
    description: str(r.hero_description),
    overview: stripHtml(str(r.overview)),
    requirements: parseJson<string[]>(r.requirements, []).map(String),
    curriculum: parseJson<{ title: string; items: string[] }[]>(r.curriculum, []),
    duration: str(r.timeline_duration),
    frequency: str(r.timeline_frequency),
    timelineDetails: str(r.timeline_details),
    costNote: Number(r.hide_cost_quote) ? '' : str(r.cost_note),
    fleetUsed: str(r.fleet_used),
    faqs: parseJson<{ q: string; a: string }[]>(r.faqs, []),
    ctaText: str(r.cta_text),
    link: '/training/' + str(r.slug),
  }));
}

function loadExperiences(): Experience[] {
  return rows('SELECT * FROM experiences WHERE is_active = 1 ORDER BY sort_order, id').map((r) => {
    const slug = str(r.slug);
    return {
      slug,
      title: str(r.title),
      price: str(r.price),
      description: str(r.description),
      highlights: parseJson<string[]>(r.highlights, []).map(String),
      bookingUrl: str(r.booking_url) || BOOKING_LINKS[slug] || '/experiences',
      featured: Number(r.featured) === 1,
    };
  });
}

function chunkSop(r: Row): SopChunk[] {
  const html = str(r.content_html);
  const section = str(r.title);
  const anchor = str(r.anchor);
  return html
    .split(/(?=<h3\b)/i)
    .map((part, i) => {
      const m = part.match(/^<h3\b([^>]*)>([\s\S]*?)<\/h3>/i);
      const id = m ? (m[1].match(/id="([^"]+)"/i) || [])[1] : undefined;
      return {
        id: (anchor || 'sop') + '-' + i,
        section,
        sectionNumber: str(r.section_number),
        heading: m ? stripHtml(m[2]) : section,
        text: stripHtml(m ? part.slice(m[0].length) : part),
        link: '/sop#' + (id || anchor),
      };
    })
    .filter((c) => c.text.length > 40);
}

function loadSnapshot(): SiteSnapshot {
  const content: Record<string, Record<string, string>> = {};
  for (const r of rows('SELECT section, key, content FROM site_content')) {
    const section = str(r.section);
    if (!content[section]) content[section] = {};
    content[section][str(r.key)] = str(r.content);
  }
  const c = (section: string, key: string, fallback = ''): string => (content[section] && content[section][key]) || fallback;

  const phone = c('contact', 'phone', '(203) 617-0645');
  const digits = phone.replace(/\D/g, '').slice(-10);
  const school: School = {
    name: 'Darcy Aviation',
    tagline: c('hero', 'subheadline'),
    phone,
    phoneHref: 'tel:+1' + digits,
    email: c('contact', 'email', 'admin@darcyaviation.com'),
    address: c('contact', 'address', '1 Wallingford Rd, Danbury, CT 06810'),
    hours: c('contact', 'hours', '7 Days/Week, 9AM–5PM'),
    mapsUrl: c('contact', 'google_maps', 'https://www.google.com/maps?q=Darcy+Aviation+Danbury+CT'),
    facebook: c('contact', 'facebook'),
    instagram: c('contact', 'instagram'),
    airport: 'Danbury Municipal Airport',
    airportCode: 'KDXR',
    established: c('hero', 'stat_established', '2019'),
    students: c('hero', 'stat_students'),
    rating: c('hero', 'stat_rating'),
    about: ['story_p1', 'story_p2', 'story_p3'].map((k) => c('about', k)).filter(Boolean),
    giftLink: c('cta', 'gift_link') || GIFT_LINK,
  };

  const reviewsAll: Review[] = rows('SELECT * FROM testimonials ORDER BY featured DESC, date DESC').map((r) => ({
    name: str(r.name),
    rating: Number(r.rating) || 0,
    text: str(r.text),
    date: str(r.date),
    source: str(r.source),
  }));
  const rated = reviewsAll.filter((r) => r.rating > 0);
  const average = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : 0;

  const pages: Record<string, { title: string; description: string }> = {};
  for (const r of rows('SELECT page_slug, title, description FROM pages_meta')) {
    pages[str(r.page_slug)] = { title: str(r.title), description: str(r.description) };
  }

  return {
    school,
    fleet: loadFleet(),
    programs: loadPrograms(),
    experiences: loadExperiences(),
    instructors: rows('SELECT * FROM team_members WHERE is_active = 1 ORDER BY sort_order, id').map((r) => ({
      id: Number(r.id),
      name: str(r.name),
      role: str(r.role),
      bio: str(r.bio),
      photo: clean(r.photo_url),
    })),
    faqs: rows('SELECT question, answer, category FROM faqs WHERE is_active = 1 ORDER BY sort_order, id').map((r) => ({
      question: str(r.question),
      answer: stripHtml(str(r.answer)),
      category: str(r.category),
    })),
    maintenance: rows('SELECT * FROM maintenance_services WHERE is_active = 1 ORDER BY sort_order, id').map((r) => ({
      id: String(r.id),
      title: str(r.title),
      description: str(r.description),
      details: stripHtml(str(r.details)),
      includes: parseJson<string[]>(r.includes, []).map(String),
      note: str(r.note),
    })),
    sop: rows('SELECT * FROM sop_sections WHERE is_active = 1 ORDER BY sort_order, id').flatMap(chunkSop),
    reviews: { count: reviewsAll.length, average: Math.round(average * 10) / 10, featured: reviewsAll.slice(0, 3) },
    pages,
    loadedAt: Date.now(),
  };
}

let cached: SiteSnapshot | null = null;

export function getSnapshot(): SiteSnapshot {
  if (cached && Date.now() - cached.loadedAt < 30000) return cached;
  cached = loadSnapshot();
  return cached;
}

// ---------- finders ----------

const lower = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9.&\- ]+/g, ' ').replace(/\s+/g, ' ') + ' ';

export function findAircraft(snap: SiteSnapshot, text: string): Aircraft[] {
  const t = lower(text);
  const compact = t.replace(/[\s-]/g, '');
  const byTail = snap.fleet.filter((a) => {
    if (!a.tail) return false;
    const tail = a.tail.toLowerCase();
    return compact.includes(tail) || new RegExp('\\b' + tail.slice(1) + '\\b').test(t);
  });
  if (byTail.length) return byTail;
  const wants = new Set<string>();
  if (/\b(c-?)?172[nsprm]?s?\b|skyhawks?/.test(t)) wants.add('172');
  if (/\b(c-?)?152s?\b/.test(t)) wants.add('152');
  if (/\bpa-?28s?\b|\bpipers?\b|cherokee|warrior|archer/.test(t)) wants.add('pa28');
  if (/\bsr-?20\b|\bcirrus\b/.test(t)) wants.add('sr20');
  if (/\bcessnas?\b/.test(t) && !wants.size) {
    wants.add('172');
    wants.add('152');
  }
  return snap.fleet.filter((a) => wants.has(a.family));
}

const PROGRAM_PATTERNS: [string, RegExp][] = [
  ['multi-engine', /\bmulti[- ]?engine\b|\bmulti\b|\btwin\b|\bamel\b|\bme rating\b/],
  ['commercial', /\bcommercial\b|\bcpl\b|\bcareer\b|\bairlines?\b|\bprofessional pilot\b/],
  ['instrument', /\binstrument (rating|training|course|program|license|ticket)\b|\bifr (rating|training|course)\b|\b(get|getting|earn|earning) (my |an |the |your )?instrument\b|\binstrument rated\b/],
  ['discovery', /\bdiscovery\b|\bintro(ductory)? (flight|lesson)\b|\bdemo flight\b|\btrial (flight|lesson)\b|\bfirst (flight|lesson)\b/],
  ['simulator', /\bsim(ulator)?s?\b|\bredbird\b|\bmcx\b|\baatd\b/],
  ['ppl', /\bppl\b|\bprivate pilot\b|\bprivate (license|licence|certificate|ticket)\b|\bpilot'?s? (license|licence)\b|\bpilot certificate\b/],
];

export function findProgram(snap: SiteSnapshot, text: string): Program | null {
  const t = lower(text);
  for (const [slug, re] of PROGRAM_PATTERNS) {
    if (re.test(t)) {
      const p = snap.programs.find((x) => x.slug === slug);
      if (p) return p;
    }
  }
  return null;
}

const EXPERIENCE_PATTERNS: [string, RegExp][] = [
  ['candlewood-lake-tour', /\bcandlewood\b|\blake tour\b/],
  ['west-point-hudson-river-tour', /\bwest ?point\b|\bhudson\b/],
  ['city-lights-night-tour', /\bcity lights\b|\bnight tours?\b|\bnight (sightseeing|scenic)\b/],
  ['nyc-skyline-tour', /\bnyc\b|\bnew york\b|\bmanhattan\b|\bskyline\b|\bstatue of liberty\b/],
  ['cirrus-discovery', /\bcirrus (discovery|flight|experience|ride)\b|\bsr-?20 (discovery|flight|experience|ride)\b/],
  ['discovery-flight', /\bdiscovery\b|\bintro(ductory)? (flight|lesson)\b|\bdemo flight\b|\btrial (flight|lesson)\b|\bfirst (flight|lesson)\b/],
  ['simulator-intro', /\bsim(ulator)?s?\b|\bredbird\b|\bmcx\b/],
];

export function findExperience(snap: SiteSnapshot, text: string): Experience | null {
  const t = lower(text);
  for (const [slug, re] of EXPERIENCE_PATTERNS) {
    if (re.test(t)) {
      const e = snap.experiences.find((x) => x.slug === slug);
      if (e) return e;
    }
  }
  return null;
}

const EXPERIENCE_NAMES: Record<string, string> = {
  'candlewood-lake-tour': 'Candlewood Lake Discovery Flight',
  'west-point-hudson-river-tour': 'West Point & Hudson River Tour',
  'city-lights-night-tour': 'City Lights Night Tour',
  'nyc-skyline-tour': 'NYC Skyline Tour',
  'cirrus-discovery': 'Cirrus Discovery Flight',
  'discovery-flight': 'Discovery Flight',
  'simulator-intro': 'simulator session',
};

/** The flight a message asks for when it is switched off in the CMS (no longer sold) and nothing on sale matches. */
export function findRetiredExperience(snap: SiteSnapshot, text: string): string | null {
  if (findExperience(snap, text)) return null;
  const t = lower(text);
  for (const [slug, re] of EXPERIENCE_PATTERNS) {
    if (re.test(t) && !snap.experiences.some((x) => x.slug === slug)) return EXPERIENCE_NAMES[slug] || null;
  }
  return null;
}

export function findInstructors(snap: SiteSnapshot, text: string): Instructor[] {
  const t = lower(text);
  return snap.instructors.filter((i) =>
    i.name
      .toLowerCase()
      .split(/\s+/)
      .filter((part) => part.length >= 3 && part !== 'darcy' && part !== 'aviation')
      .some((part) => new RegExp('\\b' + part.replace(/[^a-z]/g, '') + '\\b').test(t)),
  );
}

const MAINTENANCE_PATTERNS: [RegExp, RegExp][] = [
  [/annual/i, /\bannuals?\b/],
  [/100/, /\b100[- ]?(hour|hr)s?\b|\bhundred[- ]hour\b/],
  [/oil/i, /\boil\b/],
  [/overhaul/i, /\boverhaul(s|ed)?\b|\bengine rebuild\b/],
  [/custom/i, /\bavionics\b|\bupgrades?\b|\binstall(ation)?\b|\bads-?b\b|\bcustom\b/],
  [/pre-?buy/i, /\bpre-?buy\b|\bprebuy\b|\bpre-?purchase\b|\bbuying (a|an) (plane|airplane|aircraft)\b/],
];

export function findMaintenance(snap: SiteSnapshot, text: string): MaintenanceService[] {
  const t = lower(text);
  const out: MaintenanceService[] = [];
  for (const [titleRe, re] of MAINTENANCE_PATTERNS) {
    if (!re.test(t)) continue;
    const s = snap.maintenance.find((m) => titleRe.test(m.title));
    if (s && !out.includes(s)) out.push(s);
  }
  return out;
}

export function bookingOptions(snap: SiteSnapshot): BookingOption[] {
  const out: BookingOption[] = snap.experiences.map((e) => ({
    id: e.slug,
    label: e.title,
    price: e.price,
    url: e.bookingUrl,
    note: e.highlights.slice(0, 2).join(' · '),
    kind: /^https?:/.test(e.bookingUrl) ? 'checkout' : 'page',
  }));
  out.push({ id: 'gift-card', label: 'Gift card', url: snap.school.giftLink, note: 'Gift any flight experience', kind: 'checkout' });
  out.push({
    id: 'training',
    label: 'Start flight training',
    url: BOOKING_LINKS['discovery-flight'],
    note: 'Most students start with a Discovery Flight, then schedule lessons with an instructor',
    kind: 'checkout',
  });
  out.push({ id: 'maintenance', label: 'Schedule maintenance', url: snap.school.phoneHref, note: 'Call or email the shop to book', kind: 'contact' });
  return out;
}
