// Small BM25 search over everything the copilot knows: CMS content, SOP,
// aviation topics and the FAR quick reference. Rebuilt when the CMS snapshot changes.
import { SiteSnapshot, getSnapshot } from './site';
import { TOPICS } from './knowledge';
import { FAR_QUICK } from './farQuick';
import { sectionUrl } from './ecfr';

export type DocKind =
  | 'faq'
  | 'program'
  | 'experience'
  | 'aircraft'
  | 'instructor'
  | 'maintenance'
  | 'sop'
  | 'about'
  | 'contact'
  | 'topic'
  | 'far'
  | 'page'
  | 'review';

export interface SearchDoc {
  id: string;
  kind: DocKind;
  title: string;
  text: string;
  link: string;
  refId?: string;
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
  /** Share of the query's own words (not synonyms) found in the document, 0-1. */
  coverage: number;
}

const STOP = new Set(
  ('a an the is are was were be been being am do does did doing i im you your youre we our ours they them their he she it its my me us ' +
    'to of in on at for from by with about as and or but if then so than that this these those what whats which who whom how when where why ' +
    'can could would should will shall may might must have has had not no yes there here please tell know want like get got give need just also ' +
    'any some all each more most very really much many up out into off only own same too let lets hi hey hello thanks thank ok okay guys go going ' +
    'darcy aviation one would like something anything thing things way kind sort good great best')
    .split(/\s+/),
);

export function stem(w: string): string {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed') && !w.endsWith('eed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('es') && /(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

export function tokenize(s: string): string[] {
  return String(s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[’']/g, '')
    .split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter((w) => w.length >= 2 && !STOP.has(w))
    .map(stem);
}

const SYN: Record<string, string[]> = {
  license: ['certificate'],
  licence: ['certificate', 'license'],
  certificate: ['license'],
  ppl: ['private', 'pilot'],
  cpl: ['commercial'],
  ifr: ['instrument'],
  plane: ['aircraft', 'airplane'],
  airplane: ['aircraft'],
  aircraft: ['airplane'],
  price: ['cost'],
  cost: ['price'],
  expensive: ['cost', 'price'],
  fee: ['cost', 'price'],
  lesson: ['training'],
  class: ['training'],
  teach: ['instructor'],
  teacher: ['instructor'],
  cfi: ['instructor'],
  sim: ['simulator'],
  redbird: ['simulator'],
  mechanic: ['maintenance'],
  repair: ['maintenance'],
  wx: ['weather'],
  rent: ['rental'],
  renting: ['rental'],
  renter: ['rental'],
  tour: ['flight', 'scenic'],
  ride: ['flight'],
  kid: ['age', 'young'],
  age: ['old', 'year'],
  cancel: ['show', 'cancel'],
  noshow: ['show'],
  schedule: ['scheduling', 'reservation'],
  book: ['booking', 'reservation'],
  gift: ['gift', 'card'],
  fuel: ['fuel', 'reserve'],
};

interface Index {
  docs: SearchDoc[];
  tfs: Map<string, number>[];
  lens: number[];
  df: Map<string, number>;
  avg: number;
  builtFor: number;
}

let index: Index | null = null;

function docsFrom(snap: SiteSnapshot): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const s = snap.school;
  docs.push({
    id: 'about',
    kind: 'about',
    title: 'About Darcy Aviation',
    text: [s.about.join(' '), 'Founded ' + s.established, s.students + ' students trained', 'rating ' + s.rating, 'owner Brent Darcy history story why choose'].join(' '),
    link: '/about',
  });
  docs.push({
    id: 'contact',
    kind: 'contact',
    title: 'Contact, hours and location',
    text: ['phone ' + s.phone, 'email ' + s.email, 'address ' + s.address, 'hours open ' + s.hours, s.airport, 'directions location map contact'].join(' '),
    link: '/contact',
  });
  snap.faqs.forEach((f, i) => docs.push({ id: 'faq-' + i, kind: 'faq', title: f.question, text: f.answer + ' ' + f.category, link: '/faq' }));
  for (const p of snap.programs) {
    docs.push({
      id: 'program-' + p.slug,
      kind: 'program',
      title: p.name,
      text: [p.title, p.subtitle, p.description, p.overview, p.requirements.join(' '), p.curriculum.map((c) => c.title + ' ' + c.items.join(' ')).join(' '), p.duration, p.frequency, p.timelineDetails, p.costNote].join(' '),
      link: p.link,
      refId: p.slug,
    });
    p.faqs.forEach((f, i) => docs.push({ id: 'pfaq-' + p.slug + '-' + i, kind: 'faq', title: f.q, text: f.a + ' ' + p.name, link: p.link, refId: p.slug }));
  }
  for (const e of snap.experiences) {
    docs.push({ id: 'exp-' + e.slug, kind: 'experience', title: e.title, text: [e.description, e.highlights.join(' '), e.price, 'tour flight experience book'].join(' '), link: '/experiences', refId: e.slug });
  }
  for (const a of snap.fleet) {
    docs.push({
      id: 'aircraft-' + a.id,
      kind: 'aircraft',
      title: a.name,
      text: [a.model, a.tail, a.type, a.engine, a.seats ? a.seats + ' seats' : '', a.horsepower ? a.horsepower + ' hp horsepower' : '', a.cruise ? 'cruise ' + a.cruise : '', a.description, 'fleet aircraft rental'].join(' '),
      link: '/fleet',
      refId: String(a.id),
    });
  }
  for (const i of snap.instructors) {
    docs.push({ id: 'instructor-' + i.id, kind: 'instructor', title: i.name, text: i.role + ' ' + i.bio + ' instructor cfi team', link: '/about', refId: String(i.id) });
  }
  for (const m of snap.maintenance) {
    docs.push({ id: 'mx-' + m.id, kind: 'maintenance', title: m.title, text: [m.description, m.details, m.includes.join(' '), m.note, 'maintenance shop mechanic'].join(' '), link: '/maintenance', refId: m.id });
  }
  for (const c of snap.sop) {
    docs.push({ id: 'sop-' + c.id, kind: 'sop', title: c.section + ': ' + c.heading, text: c.text + ' sop policy procedure', link: c.link, refId: c.id });
  }
  for (const t of TOPICS) {
    docs.push({ id: 'topic-' + t.id, kind: 'topic', title: t.title, text: t.keywords.join(' ') + ' ' + t.body, link: t.link ? t.link.href : '', refId: t.id });
  }
  for (const f of FAR_QUICK) {
    docs.push({ id: 'far-' + f.id, kind: 'far', title: f.title + ' (' + f.cite + ')', text: f.keywords.join(' ') + ' ' + f.summary + ' far regulation rule legal', link: sectionUrl(f.sections[0]), refId: f.id });
  }
  for (const [slug, meta] of Object.entries(snap.pages)) {
    if (!meta.title && !meta.description) continue;
    docs.push({ id: 'page-' + slug, kind: 'page', title: meta.title || slug, text: meta.description, link: slug === 'home' ? '/' : '/' + slug });
  }
  docs.push({ id: 'page-wb', kind: 'page', title: 'Weight & balance calculator', text: 'weight balance calculator cg center of gravity w&b load passengers baggage fuel', link: '/wb' });
  docs.push({ id: 'page-game', kind: 'page', title: 'Darcy Aviation Jeopardy game', text: 'game jeopardy quiz trivia fun play students', link: '/thegame' });
  docs.push({ id: 'page-sop', kind: 'page', title: 'Standard Operating Procedures', text: 'sop standard operating procedures rules students renters policy', link: '/sop' });
  return docs;
}

function build(snap: SiteSnapshot): Index {
  const docs = docsFrom(snap);
  const tfs: Map<string, number>[] = [];
  const lens: number[] = [];
  const df = new Map<string, number>();
  for (const d of docs) {
    const tokens = [...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.title), ...tokenize(d.text)];
    const tf = new Map<string, number>();
    for (const tok of tokens) tf.set(tok, (tf.get(tok) || 0) + 1);
    for (const tok of tf.keys()) df.set(tok, (df.get(tok) || 0) + 1);
    tfs.push(tf);
    lens.push(tokens.length);
  }
  const avg = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length);
  return { docs, tfs, lens, df, avg, builtFor: snap.loadedAt };
}

function getIndex(): Index {
  const snap = getSnapshot();
  if (!index || index.builtFor !== snap.loadedAt) index = build(snap);
  return index;
}

export function search(query: string, opts: { kinds?: DocKind[]; limit?: number } = {}): SearchHit[] {
  const idx = getIndex();
  const base = tokenize(query);
  if (!base.length) return [];
  const terms = new Map<string, number>();
  for (const t of base) {
    terms.set(t, Math.max(terms.get(t) || 0, 1));
    for (const syn of SYN[t] || []) {
      const st = stem(syn);
      if (!terms.has(st)) terms.set(st, 0.5);
    }
  }
  const baseSet = new Set(base);
  const N = idx.docs.length;
  const k1 = 1.4;
  const b = 0.7;
  const hits: SearchHit[] = [];
  idx.docs.forEach((doc, i) => {
    if (opts.kinds && !opts.kinds.includes(doc.kind)) return;
    let score = 0;
    let matched = 0;
    let baseMatched = 0;
    for (const [term, weight] of terms) {
      const f = idx.tfs[i].get(term);
      if (!f) continue;
      matched++;
      if (baseSet.has(term)) baseMatched++;
      const n = idx.df.get(term) || 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * idx.lens[i]) / idx.avg)));
    }
    if (score > 0) hits.push({ doc, score: score * (0.6 + 0.4 * (matched / terms.size)), coverage: baseMatched / Math.max(1, baseSet.size) });
  });
  return hits.sort((a, b2) => b2.score - a.score).slice(0, opts.limit || 5);
}
