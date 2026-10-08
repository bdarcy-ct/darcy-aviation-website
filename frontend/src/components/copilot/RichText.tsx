import { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Same-site links stay inside the app (keeps the chat open); others open in a new tab. */
export function internalPath(href: string): string | null {
  if (href.startsWith('/')) return href;
  try {
    const u = new URL(href);
    if (u.origin === window.location.origin) return u.pathname + u.search + u.hash;
  } catch {
    /* not a URL */
  }
  return null;
}

interface SmartLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
  onNavigate?: () => void;
}

export function SmartLink({ href, children, className, onNavigate }: SmartLinkProps) {
  const path = internalPath(href);
  if (path) {
    return (
      <Link to={path} className={className} onClick={onNavigate}>
        {children}
      </Link>
    );
  }
  const external = /^https?:/i.test(href);
  return (
    <a href={href} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<)]+[^\s<).,!?:;'"])/g;
const LINK_CLS = 'text-gold underline decoration-gold/40 underline-offset-2 hover:decoration-gold';

function inline(text: string, onNavigate?: () => void): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) {
      out.push(
        <strong key={key++} className="font-semibold text-white">
          {tok.slice(2, -2)}
        </strong>,
      );
    } else if (tok.startsWith('[')) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      if (mm) {
        out.push(
          <SmartLink key={key++} href={mm[2]} onNavigate={onNavigate} className={LINK_CLS}>
            {mm[1]}
          </SmartLink>,
        );
      } else out.push(tok);
    } else {
      out.push(
        <SmartLink key={key++} href={tok} onNavigate={onNavigate} className={LINK_CLS + ' break-all'}>
          {tok.replace(/^https?:\/\/(www\.)?/, '')}
        </SmartLink>,
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Tiny markdown: paragraphs, **bold**, [links](/x), bare URLs, "- " bullets and "1. " lists. */
export default function RichText({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  const blocks: ReactNode[] = [];
  let items: string[] = [];
  let ordered = false;
  const flush = () => {
    if (!items.length) return;
    const list = items;
    items = [];
    blocks.push(
      ordered ? (
        <ol key={blocks.length} className="list-decimal space-y-1 pl-5 marker:text-gold/80">
          {list.map((it, k) => (
            <li key={k}>{inline(it, onNavigate)}</li>
          ))}
        </ol>
      ) : (
        <ul key={blocks.length} className="space-y-1">
          {list.map((it, k) => (
            <li key={k} className="flex gap-2">
              <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-gold/80" />
              <span className="min-w-0">{inline(it, onNavigate)}</span>
            </li>
          ))}
        </ul>
      ),
    );
  };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-•]\s+(.*)$/.exec(line);
    const num = /^\s*\d+\.\s+(.*)$/.exec(line);
    const m = bullet || num;
    if (m) {
      const isOrdered = !bullet;
      if (items.length && ordered !== isOrdered) flush();
      ordered = isOrdered;
      items.push(m[1]);
      continue;
    }
    flush();
    if (!line.trim()) continue;
    const h = /^#{1,4}\s+(.*)$/.exec(line);
    blocks.push(
      <p key={blocks.length} className={h ? 'font-semibold text-white' : undefined}>
        {inline(h ? h[1] : line, onNavigate)}
      </p>,
    );
  }
  flush();
  return <div className="space-y-2 break-words">{blocks}</div>;
}
