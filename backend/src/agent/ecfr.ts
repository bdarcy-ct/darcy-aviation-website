// Official FAR text straight from the eCFR (ecfr.gov, the Government Publishing
// Office's continuously updated edition of the Code of Federal Regulations).
import { fetchJson, fetchText, stripHtml, TtlCache } from './util';
import { FAR_QUICK, FarQuickRef } from './farQuick';

export interface FarSection {
  section: string;
  part: string;
  heading: string;
  text: string;
  url: string;
}

export interface FarHit {
  section: string;
  part: string;
  heading: string;
  excerpt: string;
  url: string;
}

const sectionCache = new TtlCache<FarSection | null>(12 * 60 * 60 * 1000);
const searchCache = new TtlCache<FarHit[]>(60 * 60 * 1000);

/** Parts people mean when they type a bare number like "91.155". Deliberately narrow so altimeter
 * settings (29.92), frequencies (121.5, 119.4) and durations (1.5 hours) aren't read as regulations;
 * other parts work with a prefix such as "FAR 135.293" or "§ 1.1". */
const COMMON_PARTS = new Set(['39', '43', '45', '47', '61', '65', '67', '68', '71', '73', '91', '93', '99', '103', '107', '141']);

export function normalizeSection(input: string): string | null {
  const m = /^\s*(?:14\s*CFR\s*)?(?:§+\s*|FAR\s+|part\s+)?(\d{1,3})\.(\d{1,4}[a-z]?)\s*$/i.exec(String(input || ''));
  if (!m) return null;
  const part = Number(m[1]);
  if (part < 1 || part > 199) return null;
  return part + '.' + m[2].toLowerCase();
}

/** Finds a FAR section reference in free text: "91.155", "§61.57", "FAR 91.3", "14 CFR 61.109". */
export function sectionRefInText(text: string): string | null {
  const explicit = /(?:14\s*cfr|§|\bfar\b|\bfars\b|\bsection\b|\bpart\b|\breg(?:ulation)?s?\b|\bcfr\b)\s*(\d{1,3})\.(\d{1,4}[a-z]?)\b/i.exec(text);
  if (explicit) return normalizeSection(explicit[1] + '.' + explicit[2]);
  const re = /(?:^|[^\d.$])(\d{1,3})\.(\d{1,4}[a-z]?)(?![\d.])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (COMMON_PARTS.has(m[1]) && !/^0/.test(m[2])) return normalizeSection(m[1] + '.' + m[2]);
  }
  return null;
}

export const sectionUrl = (section: string): string => 'https://www.ecfr.gov/current/title-14/section-' + section;
export const partUrl = (part: string | number): string => 'https://www.ecfr.gov/current/title-14/part-' + part;

function cleanSectionHtml(html: string): string {
  return html
    .replace(/<div[^>]*class="[^"]*(?:citation|source|authority|editorial-note|box-published)[^"]*"[\s\S]*?<\/div>/gi, '')
    .replace(/<\/t[dh]>/gi, ' | ')
    .replace(/<\/tr>/gi, '\n');
}

export async function getFarSection(input: string): Promise<FarSection | null> {
  const section = normalizeSection(input);
  if (!section) return null;
  const cached = sectionCache.get(section);
  if (cached !== undefined) return cached;
  const part = section.split('.')[0];
  const url = 'https://www.ecfr.gov/api/renderer/v1/content/enhanced/current/title-14?part=' + part + '&section=' + section;
  const res = await fetchText(url, 10000, 'text/html');
  if (res.status === 404 || res.status === 400) {
    sectionCache.set(section, null, 60 * 60 * 1000);
    return null;
  }
  if (res.status !== 200) throw new Error('eCFR returned HTTP ' + res.status);
  const hm = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i.exec(res.text);
  if (!hm) {
    sectionCache.set(section, null, 60 * 60 * 1000);
    return null;
  }
  const heading = stripHtml(hm[1]).replace(/^§\s*/, '').trim();
  const body = res.text.slice(res.text.indexOf(hm[0]) + hm[0].length);
  const text = stripHtml(cleanSectionHtml(body))
    .replace(/\s*\|\s*\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const result: FarSection = { section, part, heading, text, url: sectionUrl(section) };
  sectionCache.set(section, result);
  return result;
}

export async function searchFar(query: string, part?: string | number, limit = 6): Promise<FarHit[]> {
  const q = String(query || '').trim().slice(0, 200);
  if (!q) return [];
  const partStr = part === undefined || part === null || part === '' ? '' : String(part).replace(/[^0-9]/g, '');
  const key = q.toLowerCase() + '|' + partStr + '|' + limit;
  const hit = searchCache.get(key);
  if (hit) return hit;
  let url =
    'https://www.ecfr.gov/api/search/v1/results?query=' +
    encodeURIComponent(q) +
    '&hierarchy%5Btitle%5D=14&date=current&per_page=' +
    Math.min(20, Math.max(limit * 2, 6));
  if (partStr) url += '&hierarchy%5Bpart%5D=' + partStr;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = (await fetchJson(url, 10000)) as any;
  const results = Array.isArray(j && j.results) ? j.results : [];
  const out: FarHit[] = [];
  const seen = new Set<string>();
  for (const r of results) {
    const h = r && r.hierarchy;
    if (!h || !h.section || r.removed || r.ends_on) continue;
    const section = String(h.section);
    if (seen.has(section)) continue;
    seen.add(section);
    out.push({
      section,
      part: String(h.part || section.split('.')[0]),
      heading: stripHtml(String((r.headings && r.headings.section) || '')).replace(/^§\s*[\d.]+\s*/, ''),
      excerpt: stripHtml(String(r.full_text_excerpt || '')).replace(/\s+/g, ' ').slice(0, 260),
      url: sectionUrl(section),
    });
    if (out.length >= limit) break;
  }
  searchCache.set(key, out);
  return out;
}

// ---------- curated quick reference ----------

const norm = (s: string): string =>
  ' ' +
  s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\bwhats\b/g, 'what is')
    .replace(/\bhows\b/g, 'how is')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() +
  ' ';

export function matchFarQuick(text: string, limit = 3): { ref: FarQuickRef; score: number }[] {
  const t = norm(text);
  const scored = FAR_QUICK.map((ref) => {
    let score = 0;
    for (const kw of ref.keywords) {
      const k = norm(kw);
      if (t.includes(k)) score += k.trim().length + 4;
    }
    for (const s of ref.sections) {
      if (t.includes(' ' + s.replace('.', ' ') + ' ')) score += 30;
    }
    return { ref, score };
  }).filter((x) => x.score > 0);
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function farQuickBySection(section: string): FarQuickRef | undefined {
  return FAR_QUICK.find((r) => r.sections.includes(section));
}

export function farQuickById(id: string): FarQuickRef | undefined {
  return FAR_QUICK.find((r) => r.id === id);
}
