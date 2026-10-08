import { Fragment } from 'react';
import { AgentCard, CardAction, CardTone } from './types';
import { SmartLink } from './RichText';

const TONE: Record<CardTone, string> = {
  vfr: 'text-emerald-300 border-emerald-400/40 bg-emerald-400/10',
  mvfr: 'text-sky-300 border-sky-400/40 bg-sky-400/10',
  ifr: 'text-red-300 border-red-400/40 bg-red-400/10',
  lifr: 'text-fuchsia-300 border-fuchsia-400/40 bg-fuchsia-400/10',
  gold: 'text-gold border-gold/40 bg-gold/10',
  blue: 'text-aviation-blue border-aviation-blue/40 bg-aviation-blue/10',
  neutral: 'text-slate-300 border-white/15 bg-white/5',
};

const ICON: Record<string, string> = {
  book: 'M2.25 18.75a60 60 0 0 1 15.8 2.1c.73.2 1.45-.34 1.45-1.1V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.38c0-.62.5-1.12 1.13-1.12H20.25M2.25 6v9m18-10.5v.75c0 .41.34.75.75.75h.75m-1.5-1.5h.38c.62 0 1.12.5 1.12 1.13v9.75c0 .62-.5 1.12-1.12 1.12h-.38m1.5-1.5h-.75a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.38a1.13 1.13 0 0 1-1.12-1.13V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  call: 'M2.25 6.75c0 8.28 6.72 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.37c0-.52-.35-.97-.85-1.09l-4.42-1.1c-.44-.11-.9.05-1.17.41l-.97 1.29a1.13 1.13 0 0 1-1.21.38 12.04 12.04 0 0 1-7.14-7.14 1.13 1.13 0 0 1 .38-1.21l1.29-.97c.36-.27.52-.73.41-1.17l-1.1-4.42a1.13 1.13 0 0 0-1.09-.85H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z',
  email: 'M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.24a2.25 2.25 0 0 1-1.07 1.92l-7.5 4.61a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.92V6.75',
  external: 'M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25',
  page: 'M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3',
};

function ActionButton({ a, onNavigate }: { a: CardAction; onNavigate?: () => void }) {
  const kind = a.kind || 'page';
  const primary = kind === 'book';
  const cls = primary
    ? 'bg-gold text-navy-900 font-semibold hover:bg-gold-light'
    : 'border border-white/15 text-slate-200 hover:border-gold/60 hover:text-gold';
  return (
    <SmartLink href={a.href} onNavigate={onNavigate} className={'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition-colors ' + cls}>
      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d={ICON[kind] || ICON.page} />
      </svg>
      {a.label}
    </SmartLink>
  );
}

export default function CardView({ card, onNavigate }: { card: AgentCard; onNavigate?: () => void }) {
  const tone = TONE[card.tone || 'neutral'];
  return (
    <div className={'overflow-hidden rounded-lg border bg-navy-950/60 ' + (card.kind === 'booking' ? 'border-gold/35' : 'border-white/10')}>
      {card.image && <img src={card.image} alt="" loading="lazy" className="h-28 w-full object-cover" />}
      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold leading-snug text-white">{card.title}</p>
            {card.subtitle && <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">{card.subtitle}</p>}
          </div>
          {card.badge && <span className={'shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold ' + tone}>{card.badge}</span>}
        </div>
        {card.body && <p className="text-xs leading-relaxed text-slate-400">{card.body}</p>}
        {card.fields && card.fields.length > 0 && (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
            {card.fields.map((f) => (
              <Fragment key={f.label}>
                <dt className="pt-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">{f.label}</dt>
                <dd className="text-slate-200">{f.value}</dd>
              </Fragment>
            ))}
          </dl>
        )}
        {card.bullets && card.bullets.length > 0 && (
          <ul className="space-y-0.5 text-xs text-slate-300">
            {card.bullets.map((b, i) => (
              <li key={i} className="flex gap-1.5">
                <span className="text-gold">›</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}
        {card.actions && card.actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {card.actions.map((a, i) => (
              <ActionButton key={i} a={a} onNavigate={onNavigate} />
            ))}
          </div>
        )}
        {card.footnote && <p className="break-words font-mono text-[10px] leading-snug text-slate-500">{card.footnote}</p>}
      </div>
    </div>
  );
}
