// Live aviation weather from aviationweather.gov (NOAA): METARs, TAFs and airport
// data, decoded into plain English. Also decodes METAR text that people paste in.
import { AgentCard } from './types';
import { fetchJson, TtlCache } from './util';

export type FlightCategory = 'VFR' | 'MVFR' | 'IFR' | 'LIFR';

export interface CloudLayer {
  cover: string;
  base: number | null;
  type?: string | null;
}

export interface Metar {
  station: string;
  name: string;
  raw: string;
  observedAt: string | null;
  ageMinutes: number | null;
  windDir: number | null;
  windVariable: boolean;
  windSpeed: number | null;
  windGust: number | null;
  windVarFrom: number | null;
  windVarTo: number | null;
  visibilitySm: number | null;
  visibilityText: string | null;
  weather: string[];
  clouds: CloudLayer[];
  ceilingFt: number | null;
  tempC: number | null;
  dewC: number | null;
  altimeterInHg: number | null;
  category: FlightCategory | null;
  elevationFt: number | null;
}

export interface TafPeriod {
  label: string;
  windDir: number | null;
  windVariable: boolean;
  windSpeed: number | null;
  windGust: number | null;
  visibilitySm: number | null;
  visibilityText: string | null;
  weather: string[];
  clouds: CloudLayer[];
  ceilingFt: number | null;
  category: FlightCategory | null;
}

export interface Taf {
  station: string;
  name: string;
  raw: string;
  issuedAt: string | null;
  periods: TafPeriod[];
}

export interface Runway {
  id: string;
  lengthFt: number | null;
  widthFt: number | null;
  surface: string;
  trueHeading: number | null;
}

export interface AirportInfo {
  id: string;
  name: string;
  elevationFt: number | null;
  towered: boolean;
  runways: Runway[];
  frequencies: { label: string; mhz: string }[];
  magVar: string | null;
}

const AWC = 'https://aviationweather.gov/api/data/';
const metarCache = new TtlCache<Metar | null>(4 * 60 * 1000);
const tafCache = new TtlCache<Taf | null>(10 * 60 * 1000);
const airportCache = new TtlCache<AirportInfo | null>(24 * 60 * 60 * 1000);

// ---------- station names ----------

const STATION_NAMES: [RegExp, string][] = [
  [/\bdanbury\b/, 'KDXR'],
  [/\bwhite plains\b|\bwestchester\b/, 'KHPN'],
  [/\bbridgeport\b|\bsikorsky\b/, 'KBDR'],
  [/\boxford\b|\bwaterbury\b/, 'KOXC'],
  [/\bnew haven\b|\btweed\b/, 'KHVN'],
  [/\bbradley\b|\bwindsor locks\b/, 'KBDL'],
  [/\bhartford\b|\bbrainard\b/, 'KHFD'],
  [/\bmeriden\b/, 'KMMK'],
  [/\bgroton\b|\bnew london\b/, 'KGON'],
  [/\bpoughkeepsie\b|\bdutchess county\b/, 'KPOU'],
  [/\bstewart (airport|international)\b|\bnewburgh\b/, 'KSWF'],
  [/\bteterboro\b/, 'KTEB'],
  [/\bla ?guardia\b/, 'KLGA'],
  [/\bjfk\b|\bkennedy airport\b/, 'KJFK'],
  [/\bnewark\b/, 'KEWR'],
  [/\bislip\b|\bmacarthur airport\b/, 'KISP'],
  [/\bfarmingdale\b|\brepublic airport\b/, 'KFRG'],
  [/\balbany\b/, 'KALB'],
  [/\bprovidence\b/, 'KPVD'],
  [/\bboston\b|\blogan airport\b/, 'KBOS'],
  [/\bblock island\b/, 'KBID'],
  [/\bmartha'?s vineyard\b/, 'KMVY'],
  [/\bnantucket\b/, 'KACK'],
  [/\bmontauk\b/, 'KMTP'],
  [/\beast hampton\b/, 'KJPX'],
  [/\bnew york\b|\bnyc\b|\bmanhattan\b/, 'KLGA'],
];

const NOT_STATIONS = new Set(
  'VFR IFR MVFR LIFR ATC FAA CFI CFII PPL SOP TAF TAFS FAR FARS CFR AGL MSL IMC VMC LSA ATP CPL MEI GPS ILS VOR DME NDB ATIS AWOS ASOS ETA UTC EST EDT USA THE AND YES HOW WHO WHY WHAT CAN NOT ARE YOU MCP API FAQ IACRA AME METAR SPECI RNAV LPV ADS ELT POH AFM PIC SIC DPE ACS NYC OK HI'.split(' '),
);

/** Stations mentioned in free text (names, ICAO or FAA ids). Max 4. */
export function stationsInText(text: string): string[] {
  const out: string[] = [];
  const add = (id: string) => {
    if (!out.includes(id) && out.length < 4) out.push(id);
  };
  const lowered = ' ' + text.toLowerCase() + ' ';
  for (const [re, id] of STATION_NAMES) if (re.test(lowered)) add(id);
  for (const tok of text.split(/[^A-Za-z0-9]+/)) {
    if (/^K[A-Z0-9]{3}$/.test(tok) && !NOT_STATIONS.has(tok)) add(tok);
    else if (/^[A-Z]{3}$/.test(tok) && !NOT_STATIONS.has(tok)) add('K' + tok);
  }
  return out;
}

export function normalizeStation(input: string): string | null {
  const s = String(input || '').trim();
  if (!s) return null;
  const found = stationsInText(s);
  if (found.length) return found[0];
  const up = s.toUpperCase();
  if (/^[A-Z][A-Z0-9]{3}$/.test(up)) return up;
  if (/^[A-Z0-9]{3}$/.test(up)) return 'K' + up;
  return null;
}

// ---------- decoding helpers ----------

const COVER: Record<string, string> = {
  FEW: 'few',
  SCT: 'scattered',
  BKN: 'broken',
  OVC: 'overcast',
  OVX: 'sky obscured',
  VV: 'vertical visibility',
};

const WX_DESC: Record<string, string> = {
  MI: 'shallow',
  PR: 'partial',
  BC: 'patches of',
  DR: 'low drifting',
  BL: 'blowing',
  FZ: 'freezing',
};

const WX_PHEN: Record<string, string> = {
  DZ: 'drizzle',
  RA: 'rain',
  SN: 'snow',
  SG: 'snow grains',
  IC: 'ice crystals',
  PL: 'ice pellets',
  GR: 'hail',
  GS: 'small hail',
  UP: 'unknown precipitation',
  BR: 'mist',
  FG: 'fog',
  FU: 'smoke',
  VA: 'volcanic ash',
  DU: 'dust',
  SA: 'sand',
  HZ: 'haze',
  PY: 'spray',
  PO: 'dust whirls',
  SQ: 'squalls',
  FC: 'funnel cloud',
  SS: 'sandstorm',
  DS: 'duststorm',
};

export function decodeWx(token: string): string | null {
  const m = /^(\+|-|VC)?(MI|PR|BC|DR|BL|SH|TS|FZ)?((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)*)$/.exec(
    token.toUpperCase(),
  );
  if (!m || (!m[2] && !m[3])) return null;
  const [, intensity, desc, phenRaw] = m;
  if (phenRaw === 'FC' && intensity === '+') return 'tornado or waterspout';
  const phen = (phenRaw.match(/.{2}/g) || []).map((c) => WX_PHEN[c] || c).join(' and ');
  let s: string;
  if (desc === 'SH') s = phen ? phen + ' showers' : 'showers';
  else if (desc === 'TS') s = phen ? 'thunderstorm with ' + phen : 'thunderstorm';
  else if (desc) s = WX_DESC[desc] + (phen ? ' ' + phen : '');
  else s = phen;
  if (intensity === '-') s = 'light ' + s;
  else if (intensity === '+') s = 'heavy ' + s;
  else if (intensity === 'VC') s = s + ' in the vicinity';
  return s;
}

function parseFraction(s: string): number | null {
  const t = s.trim();
  let m = /^(\d+)\s+(\d)\/(\d{1,2})$/.exec(t);
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
  m = /^(\d)\/(\d{1,2})$/.exec(t);
  if (m) return Number(m[1]) / Number(m[2]);
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  return null;
}

function fmtVis(n: number): string {
  const whole = Math.floor(n);
  const frac = n - whole;
  const fracs: [number, string][] = [
    [0.25, '1/4'],
    [0.5, '1/2'],
    [0.75, '3/4'],
  ];
  const f = fracs.find(([v]) => Math.abs(v - frac) < 0.05);
  if (frac < 0.05) return String(whole);
  if (f) return whole ? whole + ' ' + f[1] : f[1];
  return String(Math.round(n * 10) / 10);
}

function parseVis(v: unknown): { sm: number | null; text: string | null } {
  if (v === null || v === undefined || v === '') return { sm: null, text: null };
  if (typeof v === 'number') return { sm: v, text: fmtVis(v) + ' SM' };
  const s = String(v).trim();
  const plus = /\+$/.test(s) || /^P/.test(s);
  const n = parseFraction(s.replace(/\+$/, '').replace(/^P/, ''));
  if (n === null) return { sm: null, text: s };
  return { sm: n, text: fmtVis(n) + (plus ? '+' : '') + ' SM' };
}

function ceilingOf(clouds: CloudLayer[]): number | null {
  const bases = clouds
    .filter((c) => ['BKN', 'OVC', 'OVX', 'VV'].includes(c.cover) && c.base !== null)
    .map((c) => c.base as number);
  return bases.length ? Math.min(...bases) : null;
}

export function flightCategory(ceilingFt: number | null, visSm: number | null): FlightCategory | null {
  if (ceilingFt === null && visSm === null) return null;
  const c = ceilingFt === null ? Infinity : ceilingFt;
  const v = visSm === null ? Infinity : visSm;
  if (c < 500 || v < 1) return 'LIFR';
  if (c < 1000 || v < 3) return 'IFR';
  if (c <= 3000 || v <= 5) return 'MVFR';
  return 'VFR';
}

const pad3 = (n: number) => String(Math.round(n)).padStart(3, '0');

export function windText(w: {
  windDir: number | null;
  windVariable: boolean;
  windSpeed: number | null;
  windGust: number | null;
  windVarFrom?: number | null;
  windVarTo?: number | null;
}): string {
  if (w.windSpeed === null) return 'not reported';
  if (w.windSpeed === 0) return 'calm';
  let s = w.windVariable || w.windDir === null ? 'variable at ' + w.windSpeed + ' kt' : pad3(w.windDir) + '° at ' + w.windSpeed + ' kt';
  if (w.windGust) s += ', gusting ' + w.windGust;
  if (w.windVarFrom !== null && w.windVarFrom !== undefined && w.windVarTo !== null && w.windVarTo !== undefined) {
    s += ' (varying ' + pad3(w.windVarFrom) + '°–' + pad3(w.windVarTo) + '°)';
  }
  return s;
}

export function skyText(clouds: CloudLayer[]): string {
  const layers = clouds.filter((c) => COVER[c.cover]);
  if (!layers.length) return 'clear';
  return layers
    .map((c) => {
      let s = COVER[c.cover] + (c.base !== null ? ' at ' + c.base.toLocaleString('en-US') + ' ft' : '');
      if (c.type === 'CB') s += ' (cumulonimbus)';
      if (c.type === 'TCU') s += ' (towering cumulus)';
      return s;
    })
    .join(', ');
}

const cToF = (c: number) => Math.round((c * 9) / 5 + 32);

function cleanName(name: string): string {
  return String(name || '')
    .replace(/,\s*US$/, '')
    .replace(/\bMuni\b/, 'Municipal')
    .trim();
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// ---------- AWC JSON -> Metar ----------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromAwc(o: any): Metar {
  const clouds: CloudLayer[] = Array.isArray(o.clouds)
    ? o.clouds.map((c: { cover?: string; base?: number | null; type?: string | null }) => ({
        cover: String(c.cover || ''),
        base: numOrNull(c.base),
        type: c.type || null,
      }))
    : [];
  const vis = parseVis(o.visib);
  const ceiling = ceilingOf(clouds);
  const raw = String(o.rawOb || '');
  const varMatch = / (\d{3})V(\d{3}) /.exec(' ' + raw + ' ');
  const obsMs = o.obsTime ? Number(o.obsTime) * 1000 : o.reportTime ? Date.parse(o.reportTime) : NaN;
  let altim = numOrNull(o.altim);
  if (altim !== null && altim > 100) altim = altim * 0.02953;
  const elevM = numOrNull(o.elev);
  const variable = o.wdir === 'VRB';
  return {
    station: String(o.icaoId || ''),
    name: cleanName(o.name),
    raw,
    observedAt: Number.isFinite(obsMs) ? new Date(obsMs).toISOString() : null,
    ageMinutes: Number.isFinite(obsMs) ? Math.max(0, Math.round((Date.now() - obsMs) / 60000)) : null,
    windDir: variable ? null : numOrNull(o.wdir),
    windVariable: variable,
    windSpeed: numOrNull(o.wspd),
    windGust: numOrNull(o.wgst),
    windVarFrom: varMatch ? Number(varMatch[1]) : null,
    windVarTo: varMatch ? Number(varMatch[2]) : null,
    visibilitySm: vis.sm,
    visibilityText: vis.text,
    weather: String(o.wxString || '')
      .split(/\s+/)
      .map(decodeWx)
      .filter((x): x is string => !!x),
    clouds,
    ceilingFt: ceiling,
    tempC: numOrNull(o.temp),
    dewC: numOrNull(o.dewp),
    altimeterInHg: altim === null ? null : Math.round(altim * 100) / 100,
    category: (['VFR', 'MVFR', 'IFR', 'LIFR'].includes(o.fltCat) ? o.fltCat : flightCategory(ceiling, vis.sm)) as FlightCategory | null,
    elevationFt: elevM === null ? null : Math.round(elevM * 3.28084),
  };
}

export async function getMetars(ids: string[]): Promise<Metar[]> {
  const wanted = [...new Set(ids.map((i) => i.toUpperCase()).filter((i) => /^[A-Z][A-Z0-9]{3}$/.test(i)))].slice(0, 6);
  const missing = wanted.filter((id) => metarCache.get(id) === undefined);
  if (missing.length) {
    const data = await fetchJson(AWC + 'metar?ids=' + missing.join(',') + '&format=json', 9000);
    const list = Array.isArray(data) ? data : [];
    const seen = new Set<string>();
    for (const o of list) {
      const m = fromAwc(o);
      if (!m.station || seen.has(m.station)) continue;
      seen.add(m.station);
      metarCache.set(m.station, m);
    }
    for (const id of missing) if (!seen.has(id)) metarCache.set(id, null, 60 * 1000);
  }
  return wanted.map((id) => metarCache.get(id)).filter((m): m is Metar => !!m);
}

// ---------- TAF ----------

const tz = 'America/New_York';
function localTime(ms: number, withDay: boolean): string {
  const opts: Intl.DateTimeFormatOptions = { timeZone: tz, hour: 'numeric' };
  if (withDay) opts.weekday = 'short';
  return new Intl.DateTimeFormat('en-US', opts).format(new Date(ms));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromAwcTaf(o: any): Taf {
  const fcsts = Array.isArray(o.fcsts) ? o.fcsts : [];
  const periods: TafPeriod[] = fcsts.slice(0, 8).map((f: any, idx: number) => {
    const clouds: CloudLayer[] = Array.isArray(f.clouds)
      ? f.clouds.map((c: { cover?: string; base?: number | null; type?: string | null }) => ({
          cover: String(c.cover || ''),
          base: numOrNull(c.base),
          type: c.type || null,
        }))
      : [];
    const vis = parseVis(f.visib);
    const ceiling = ceilingOf(clouds);
    const from = numOrNull(f.timeFrom);
    const to = numOrNull(f.timeTo);
    const span = from && to ? localTime(from * 1000, true) + '–' + localTime(to * 1000, false) : '';
    const change = f.fcstChange ? String(f.fcstChange) : null;
    let label: string;
    if (!change && idx === 0) label = 'Initially' + (span ? ' (' + span + ')' : '');
    else if (change === 'FM') label = 'From ' + (from ? localTime(from * 1000, true) : '');
    else if (change === 'BECMG') label = 'Becoming' + (span ? ' ' + span : '');
    else if (change === 'TEMPO') label = 'Temporarily' + (span ? ' ' + span : '');
    else if (change === 'PROB') label = (f.probability ? f.probability + '% chance' : 'Possible') + (span ? ' ' + span : '');
    else label = span || 'Later';
    const variable = f.wdir === 'VRB';
    return {
      label,
      windDir: variable ? null : numOrNull(f.wdir),
      windVariable: variable,
      windSpeed: numOrNull(f.wspd),
      windGust: numOrNull(f.wgst),
      visibilitySm: vis.sm,
      visibilityText: vis.text,
      weather: String(f.wxString || '')
        .split(/\s+/)
        .map(decodeWx)
        .filter((x): x is string => !!x),
      clouds,
      ceilingFt: ceiling,
      category: flightCategory(ceiling, vis.sm),
    };
  });
  const issued = o.issueTime ? Date.parse(o.issueTime) : NaN;
  return {
    station: String(o.icaoId || ''),
    name: cleanName(o.name),
    raw: String(o.rawTAF || ''),
    issuedAt: Number.isFinite(issued) ? new Date(issued).toISOString() : null,
    periods,
  };
}

export async function getTafs(ids: string[]): Promise<Taf[]> {
  const wanted = [...new Set(ids.map((i) => i.toUpperCase()).filter((i) => /^[A-Z][A-Z0-9]{3}$/.test(i)))].slice(0, 6);
  const missing = wanted.filter((id) => tafCache.get(id) === undefined);
  if (missing.length) {
    const data = await fetchJson(AWC + 'taf?ids=' + missing.join(',') + '&format=json', 9000);
    const list = Array.isArray(data) ? data : [];
    const seen = new Set<string>();
    for (const o of list) {
      const t = fromAwcTaf(o);
      if (!t.station || seen.has(t.station)) continue;
      seen.add(t.station);
      tafCache.set(t.station, t);
    }
    for (const id of missing) if (!seen.has(id)) tafCache.set(id, null, 5 * 60 * 1000);
  }
  return wanted.map((id) => tafCache.get(id)).filter((t): t is Taf => !!t);
}

/** Nearby airports that issue TAFs, for fields (like Danbury) that don't. */
export const TAF_NEIGHBORS: Record<string, string[]> = {
  KDXR: ['KHPN', 'KBDR'],
  KOXC: ['KBDR', 'KHVN'],
  KMMK: ['KHVN', 'KBDL'],
  KHFD: ['KBDL'],
};

export function tafPeriodText(p: TafPeriod): string {
  const parts = [
    p.category ? '**' + p.category + '**' : null,
    'wind ' + windText(p),
    p.visibilityText ? 'visibility ' + p.visibilityText : null,
    p.clouds.length ? skyText(p.clouds) : null,
    p.weather.length ? p.weather.join(', ') : null,
  ].filter(Boolean);
  return p.label + ': ' + parts.join(' · ');
}

// ---------- airport data ----------

const SURFACE: Record<string, string> = { A: 'asphalt', C: 'concrete', G: 'grass', T: 'turf', W: 'water', D: 'dirt', S: 'gravel' };
const FREQ_LABEL: Record<string, string> = {
  LCL: 'Tower',
  'LCL/P': 'Tower',
  'LCL/S': 'Tower (secondary)',
  GND: 'Ground',
  'GND/P': 'Ground',
  ATIS: 'ATIS',
  'D-ATIS': 'ATIS',
  AWOS: 'AWOS',
  ASOS: 'ASOS',
  CTAF: 'CTAF',
  UNIC: 'UNICOM',
  'CD/P': 'Clearance',
  CD: 'Clearance',
  'APCH/P': 'Approach',
  'DEP/P': 'Departure',
};

function airportName(raw: string): string {
  // AWC uses "CITY/AIRPORT NAME" in capitals, e.g. "DANBURY/DANBURY MUNI".
  const parts = raw.split('/').map((p) => p.trim()).filter(Boolean);
  const name = (parts[parts.length - 1] || raw).toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
  return name.replace(/\bMuni\b/, 'Municipal').replace(/\bIntl\b/, 'International').replace(/\bRgnl\b/, 'Regional').replace(/\bCo\b/, 'County');
}

export async function getAirportInfo(id: string): Promise<AirportInfo | null> {
  const key = id.toUpperCase();
  if (!/^[A-Z][A-Z0-9]{3}$/.test(key)) return null;
  const hit = airportCache.get(key);
  if (hit !== undefined) return hit;
  const data = await fetchJson(AWC + 'airport?ids=' + key + '&format=json', 9000);
  const o = Array.isArray(data) ? data[0] : null;
  if (!o) {
    airportCache.set(key, null, 60 * 60 * 1000);
    return null;
  }
  const elevM = numOrNull(o.elev);
  const info: AirportInfo = {
    id: String(o.icaoId || key),
    name: airportName(String(o.name || '')),
    elevationFt: elevM === null ? null : Math.round(elevM * 3.28084),
    towered: o.tower === 'T',
    runways: (Array.isArray(o.runways) ? o.runways : []).map((r: { id?: string; dimension?: string; surface?: string; alignment?: number | string }) => {
      const dim = /^(\d+)x(\d+)$/.exec(String(r.dimension || ''));
      return {
        id: String(r.id || ''),
        lengthFt: dim ? Number(dim[1]) : null,
        widthFt: dim ? Number(dim[2]) : null,
        surface: SURFACE[String(r.surface || '')] || String(r.surface || ''),
        trueHeading: numOrNull(r.alignment),
      };
    }),
    frequencies: String(o.freqs || '')
      .split(';')
      .map((f) => f.split(','))
      .filter((p) => p.length >= 2 && p[1])
      .map(([type, mhz]) => ({ label: FREQ_LABEL[type.trim()] || type.trim(), mhz: mhz.trim() })),
    magVar: o.magdec ? String(o.magdec) : null,
  };
  airportCache.set(key, info);
  return info;
}

/** Headwind / crosswind for each runway end, best-aligned first. Empty when calm or variable. */
export function runwayWinds(m: Metar, ap: AirportInfo): { runway: string; headwind: number; crosswind: number; from: 'left' | 'right'; gustCrosswind: number | null }[] {
  if (m.windVariable || m.windDir === null || !m.windSpeed) return [];
  const out: { runway: string; headwind: number; crosswind: number; from: 'left' | 'right'; gustCrosswind: number | null }[] = [];
  for (const r of ap.runways) {
    if (r.trueHeading === null) continue;
    const ends = r.id.split('/');
    if (ends.length !== 2) continue;
    const pairs: [string, number][] = [
      [ends[0], r.trueHeading],
      [ends[1], (r.trueHeading + 180) % 360],
    ];
    for (const [end, hdg] of pairs) {
      const angle = ((((m.windDir - hdg + 540) % 360) - 180) * Math.PI) / 180;
      const head = Math.round(m.windSpeed * Math.cos(angle));
      const cross = m.windSpeed * Math.sin(angle);
      out.push({
        runway: end,
        headwind: head,
        crosswind: Math.abs(Math.round(cross)),
        from: cross >= 0 ? 'right' : 'left',
        gustCrosswind: m.windGust ? Math.abs(Math.round(m.windGust * Math.sin(angle))) : null,
      });
    }
  }
  return out.sort((a, b) => b.headwind - a.headwind);
}

export function densityAltitude(m: Metar, elevationFt?: number | null): { pressureAltitude: number; densityAltitude: number } | null {
  const elev = elevationFt ?? m.elevationFt;
  if (elev === null || elev === undefined || m.altimeterInHg === null || m.tempC === null) return null;
  const pa = elev + (29.92 - m.altimeterInHg) * 1000;
  const isa = 15 - (2 * pa) / 1000;
  const da = pa + 120 * (m.tempC - isa);
  return { pressureAltitude: Math.round(pa / 10) * 10, densityAltitude: Math.round(da / 10) * 10 };
}

// ---------- descriptions ----------

export function ageText(minutes: number | null): string {
  if (minutes === null) return '';
  if (minutes < 2) return 'just now';
  if (minutes < 90) return minutes + ' min ago';
  return Math.round(minutes / 60) + ' h ago';
}

export function metarLines(m: Metar): string[] {
  const lines = ['Wind ' + windText(m), 'Visibility ' + (m.visibilityText || 'not reported'), 'Sky ' + skyText(m.clouds)];
  if (m.ceilingFt !== null) lines[2] += ' (ceiling ' + m.ceilingFt.toLocaleString('en-US') + ' ft)';
  if (m.weather.length) lines.push('Weather: ' + m.weather.join(', '));
  if (m.tempC !== null) {
    let t = 'Temperature ' + m.tempC + '°C (' + cToF(m.tempC) + '°F)';
    if (m.dewC !== null) t += ', dewpoint ' + m.dewC + '°C';
    if (m.dewC !== null && m.tempC - m.dewC <= 3) t += ' — tight spread, watch for fog or low clouds';
    lines.push(t);
  }
  if (m.altimeterInHg !== null) lines.push('Altimeter ' + m.altimeterInHg.toFixed(2) + ' inHg');
  return lines;
}

export function metarSummary(m: Metar): string {
  const where = (m.name ? m.name + ' ' : '') + '(' + m.station + ')';
  const head = '**' + where + '** is **' + (m.category || 'reporting') + '**' + (m.ageMinutes !== null ? ' — observed ' + ageText(m.ageMinutes) : '') + '.';
  return head + '\n' + metarLines(m).map((l) => '- ' + l).join('\n');
}

export function metarSpeech(m: Metar): string {
  const name = m.name ? m.name.replace(/,.*$/, '') : m.station;
  const wind = m.windSpeed === 0 ? 'wind calm' : 'wind ' + windText(m).replace(/°/g, ' degrees').replace(/ kt/g, ' knots');
  const parts = [
    name + ' is ' + (m.category || 'reporting') + '.',
    wind + ',',
    'visibility ' + (m.visibilityText || 'not reported').replace(' SM', ' miles').replace('+', ' plus') + ',',
    'sky ' + skyText(m.clouds) + '.',
  ];
  if (m.tempC !== null) parts.push('Temperature ' + m.tempC + ' Celsius.');
  if (m.altimeterInHg !== null) parts.push('Altimeter ' + m.altimeterInHg.toFixed(2) + '.');
  return parts.join(' ');
}

const TONE: Record<FlightCategory, AgentCard['tone']> = { VFR: 'vfr', MVFR: 'mvfr', IFR: 'ifr', LIFR: 'lifr' };

export function metarCard(m: Metar, extra?: { density?: { pressureAltitude: number; densityAltitude: number } | null; runway?: string | null }): AgentCard {
  const fields = [
    { label: 'Wind', value: windText(m) },
    { label: 'Visibility', value: m.visibilityText || '—' },
    { label: 'Sky', value: skyText(m.clouds) + (m.ceilingFt !== null ? ' · ceiling ' + m.ceilingFt.toLocaleString('en-US') + ' ft' : '') },
  ];
  if (m.weather.length) fields.push({ label: 'Weather', value: m.weather.join(', ') });
  if (m.tempC !== null) fields.push({ label: 'Temp / dew', value: m.tempC + '°C / ' + (m.dewC ?? '—') + '°C' });
  if (m.altimeterInHg !== null) fields.push({ label: 'Altimeter', value: m.altimeterInHg.toFixed(2) + ' inHg' });
  if (extra && extra.density) fields.push({ label: 'Density alt.', value: extra.density.densityAltitude.toLocaleString('en-US') + ' ft' });
  if (extra && extra.runway) fields.push({ label: 'Best runway', value: extra.runway });
  return {
    kind: 'weather',
    title: (m.name || m.station) + ' · ' + m.station,
    subtitle: m.ageMinutes !== null ? 'METAR · observed ' + ageText(m.ageMinutes) : 'METAR',
    badge: m.category || undefined,
    tone: m.category ? TONE[m.category] : 'neutral',
    fields,
    footnote: m.raw,
    actions: [{ label: 'Official briefing', href: 'https://www.1800wxbrief.com', kind: 'external' }],
  };
}

export function tafCard(t: Taf): AgentCard {
  const first = t.periods[0];
  return {
    kind: 'taf',
    title: 'Forecast · ' + (t.name || t.station) + ' (' + t.station + ')',
    subtitle: 'TAF' + (t.issuedAt ? ' · issued ' + ageText(Math.round((Date.now() - Date.parse(t.issuedAt)) / 60000)) : ''),
    badge: first && first.category ? first.category : undefined,
    tone: first && first.category ? TONE[first.category] : 'neutral',
    bullets: t.periods.slice(0, 6).map(tafPeriodText),
    footnote: t.raw,
  };
}

// ---------- raw METAR parser (for pasted reports) ----------

export function findRawMetar(text: string): string | null {
  const m = /\b(?:METAR\s+|SPECI\s+)?[A-Z][A-Z0-9]{3}\s+\d{6}Z\b[^\n]*/.exec(text.toUpperCase());
  return m ? m[0].trim() : null;
}

export function parseRawMetar(rawInput: string): Metar | null {
  const raw = rawInput.trim().replace(/=+$/, '');
  const tokens = raw.toUpperCase().split(/\s+/).filter(Boolean);
  let i = 0;
  if (tokens[i] === 'METAR' || tokens[i] === 'SPECI') i++;
  const station = tokens[i++];
  if (!station || !/^[A-Z][A-Z0-9]{3}$/.test(station)) return null;
  let observedAt: string | null = null;
  let ageMinutes: number | null = null;
  const tm = /^(\d{2})(\d{2})(\d{2})Z$/.exec(tokens[i] || '');
  if (tm) {
    i++;
    const now = new Date();
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), Number(tm[1]), Number(tm[2]), Number(tm[3])));
    if (d.getTime() - now.getTime() > 2 * 86400000) d.setUTCMonth(d.getUTCMonth() - 1);
    observedAt = d.toISOString();
    ageMinutes = Math.max(0, Math.round((now.getTime() - d.getTime()) / 60000));
  }
  const m: Metar = {
    station,
    name: '',
    raw,
    observedAt,
    ageMinutes,
    windDir: null,
    windVariable: false,
    windSpeed: null,
    windGust: null,
    windVarFrom: null,
    windVarTo: null,
    visibilitySm: null,
    visibilityText: null,
    weather: [],
    clouds: [],
    ceilingFt: null,
    tempC: null,
    dewC: null,
    altimeterInHg: null,
    category: null,
    elevationFt: null,
  };
  for (; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'RMK') break;
    if (t === 'AUTO' || t === 'COR' || t === 'NOSIG') continue;
    let r: RegExpExecArray | null;
    if ((r = /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/.exec(t))) {
      const k = r[4] === 'MPS' ? 1.944 : 1;
      m.windVariable = r[1] === 'VRB';
      m.windDir = m.windVariable ? null : Number(r[1]);
      m.windSpeed = Math.round(Number(r[2]) * k);
      m.windGust = r[3] ? Math.round(Number(r[3]) * k) : null;
      continue;
    }
    if ((r = /^(\d{3})V(\d{3})$/.exec(t))) {
      m.windVarFrom = Number(r[1]);
      m.windVarTo = Number(r[2]);
      continue;
    }
    if (t === 'CAVOK') {
      m.visibilitySm = 10;
      m.visibilityText = '10+ SM';
      continue;
    }
    if (/^\d+$/.test(t) && /^\d\/\d{1,2}SM$/.test(tokens[i + 1] || '')) {
      const n = parseFraction(t + ' ' + tokens[i + 1].replace('SM', ''));
      m.visibilitySm = n;
      m.visibilityText = n === null ? null : fmtVis(n) + ' SM';
      i++;
      continue;
    }
    if ((r = /^([MP])?(\d+(?:\/\d{1,2})?)SM$/.exec(t))) {
      const n = parseFraction(r[2]);
      m.visibilitySm = n;
      m.visibilityText = n === null ? null : (r[1] === 'M' ? 'less than ' : '') + fmtVis(n) + (r[1] === 'P' ? '+' : '') + ' SM';
      continue;
    }
    if (/^\d{4}$/.test(t) && m.visibilitySm === null) {
      const meters = Number(t);
      m.visibilitySm = meters >= 9999 ? 10 : Math.round((meters / 1609.34) * 10) / 10;
      m.visibilityText = meters >= 9999 ? '10+ SM' : fmtVis(m.visibilitySm) + ' SM';
      continue;
    }
    if (/^R\d{2}[LRC]?\//.test(t)) continue;
    if ((r = /^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/{3})(CB|TCU)?$/.exec(t))) {
      m.clouds.push({ cover: r[1], base: /\d{3}/.test(r[2]) ? Number(r[2]) * 100 : null, type: r[3] || null });
      continue;
    }
    if (/^(CLR|SKC|NSC|NCD)$/.test(t)) continue;
    if ((r = /^(M?\d{2})\/(M?\d{2})?$/.exec(t))) {
      const num = (s: string) => (s.startsWith('M') ? -Number(s.slice(1)) : Number(s));
      m.tempC = num(r[1]);
      m.dewC = r[2] ? num(r[2]) : null;
      continue;
    }
    if ((r = /^A(\d{4})$/.exec(t))) {
      m.altimeterInHg = Number(r[1]) / 100;
      continue;
    }
    if ((r = /^Q(\d{4})$/.exec(t))) {
      m.altimeterInHg = Math.round(Number(r[1]) * 0.02953 * 100) / 100;
      continue;
    }
    const wx = decodeWx(t);
    if (wx) m.weather.push(wx);
  }
  m.ceilingFt = ceilingOf(m.clouds);
  m.category = flightCategory(m.ceilingFt, m.visibilitySm);
  return m;
}
