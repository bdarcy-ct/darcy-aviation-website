// Small shared helpers for the Darcy Copilot agent.

export const USER_AGENT = 'DarcyAviationCopilot/1.0 (+https://darcyaviation.com)';

export function stripHtml(html: string): string {
  return String(html || '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/(p|div|li|h[1-6]|tr|ul|ol|table)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&rsquo;|&lsquo;|&apos;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&deg;/g, '°')
    .replace(/&sect;/g, '§')
    .replace(/&#(\d+);/g, (_m, d: string) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value !== 'string') return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function truncate(text: string, max: number): string {
  const s = String(text || '').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'));
  if (stop > max * 0.6) return cut.slice(0, stop + 1).trim();
  return cut.replace(/\s+\S*$/, '') + '…';
}

export function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function titleCase(s: string): string {
  return String(s || '').toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

/** Absolute URL on the public site (links handed to MCP clients must be absolute). */
export function siteUrl(path = ''): string {
  const base = (process.env.PUBLIC_SITE_URL || 'https://darcyaviation.com').replace(/\/+$/, '');
  if (!path) return base;
  if (/^(https?:|mailto:|tel:)/i.test(path)) return path;
  return base + (path.startsWith('/') ? path : '/' + path);
}

async function fetchJsonOnce(url: string, timeoutMs: number): Promise<unknown> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const err = new Error('HTTP ' + res.status + ' from ' + new URL(url).host) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  const text = await res.text();
  if (!text.trim()) return null;
  return JSON.parse(text);
}

/** GET JSON with one quick retry on timeouts, network errors and 5xx (public data APIs hiccup). */
export async function fetchJson(url: string, timeoutMs = 8000): Promise<unknown> {
  try {
    return await fetchJsonOnce(url, timeoutMs);
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status && status < 500) throw err;
    return fetchJsonOnce(url, Math.min(timeoutMs, 6000));
  }
}

export async function fetchText(url: string, timeoutMs = 8000, accept = '*/*'): Promise<{ status: number; text: string }> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: accept },
    signal: AbortSignal.timeout(timeoutMs),
  });
  return { status: res.status, text: await res.text() };
}

export class TtlCache<V> {
  private store = new Map<string, { value: V; expires: number }>();

  constructor(private ttlMs: number, private max = 200) {}

  get(key: string): V | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (Date.now() > hit.expires) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key: string, value: V, ttlMs?: number): void {
    if (this.store.size >= this.max) {
      const oldest = this.store.keys().next().value;
      if (oldest !== undefined) this.store.delete(oldest);
    }
    this.store.set(key, { value, expires: Date.now() + (ttlMs ?? this.ttlMs) });
  }
}

/** Remove light markdown so a reply can be read aloud. */
export function toSpeech(markdown: string, max = 420): string {
  const plain = String(markdown || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_#>`]/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\bKDXR\b/g, 'Danbury')
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return truncate(plain, max);
}
