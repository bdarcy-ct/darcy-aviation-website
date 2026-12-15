interface IconProps {
  className?: string;
}

export function GiftIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
    </svg>
  );
}

export function SnowflakeIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2v20M3.34 7l17.32 10M3.34 17L20.66 7" />
      <path d="M9.5 3.8L12 6.3l2.5-2.5M9.5 20.2l2.5-2.5 2.5 2.5M3.2 10.6l3.4-.9-.9-3.4M20.8 13.4l-3.4.9.9 3.4M3.2 13.4l3.4.9-.9 3.4M20.8 10.6l-3.4-.9.9-3.4" />
    </svg>
  );
}

/** Santa hat, drawn to sit tilted on a round or square avatar. */
export function SantaHat({ className = '' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 64 54" aria-hidden="true">
      <path d="M9 40C9 23 22 9 37 8c10-.6 18 5.6 20.5 16 .9 3.8.8 7.3-.2 10.5C54.5 28.5 50.5 25.5 45.5 25.5c3 5 4 10 3 14.5z" fill="#d3122f" />
      <path d="M37 8c10-.6 18 5.6 20.5 16 .9 3.8.8 7.3-.2 10.5C54.5 28.5 50.5 25.5 45.5 25.5 44 18 41.5 12 37 8z" fill="#a50d24" />
      <circle cx="57" cy="36.5" r="6.5" fill="#ffffff" />
      <circle cx="58.5" cy="38.5" r="4" fill="#dfe9f5" opacity="0.7" />
      <rect x="4" y="36.5" width="50" height="13" rx="6.5" fill="#ffffff" />
      <path d="M8 46c10 2.5 32 2.5 43 0-.9 2.1-3 3.5-5.5 3.5h-32C11 49.5 8.9 48.1 8 46z" fill="#dfe9f5" />
    </svg>
  );
}

const BOW_TONES = {
  red: { tailA: '#a50d24', tailB: '#b90f2a', loop: '#e0213f', fold: '#8f0b20', knot: '#c8102e' },
  cranberry: { tailA: '#8f1626', tailB: '#a31c2e', loop: '#c9283c', fold: '#7a1020', knot: '#b01f33' },
  green: { tailA: '#0f4a2e', tailB: '#135a38', loop: '#1f7a4d', fold: '#0b3a24', knot: '#17643f' },
};
type BowTone = keyof typeof BOW_TONES;

/** Ribbon bow: on the gift ticket's corner, and on the gift-wrapped buttons. */
export function Bow({ className = '', tone = 'red' }: IconProps & { tone?: BowTone }) {
  const c = BOW_TONES[tone];
  return (
    <svg className={className} viewBox="0 0 96 76" aria-hidden="true">
      <path d="M44 40L30 72l9-4 5 7 8-32z" fill={c.tailA} />
      <path d="M52 40l14 32-9-4-5 7-8-32z" fill={c.tailB} />
      <path d="M48 36C36 12 6 4 5 22c-1 18 26 20 43 14z" fill={c.loop} />
      <path d="M48 36C60 12 90 4 91 22c1 18-26 20-43 14z" fill={c.loop} />
      <path d="M44 34C34 20 16 14 14 23c-1.5 8 16 12 30 11z" fill={c.fold} opacity="0.75" />
      <path d="M52 34c10-14 28-20 30-11 1.5 8-16 12-30 11z" fill={c.fold} opacity="0.75" />
      <rect x="39" y="27" width="18" height="18" rx="6" fill={c.knot} />
      <rect x="42" y="29.5" width="5" height="12" rx="2.5" fill="#ffffff" opacity="0.22" />
    </svg>
  );
}

/** Paper print, ribbon and bow for a .btn-wrapped button (see holiday.css). Decorative only. */
export function GiftWrap({ tone }: { tone: 'cranberry' | 'green' }) {
  return (
    <>
      <span className="wrap-paper" aria-hidden="true" />
      <span className={'wrap-ribbon wrap-ribbon-' + tone} aria-hidden="true" />
      <Bow tone={tone} className="wrap-bow" />
    </>
  );
}
