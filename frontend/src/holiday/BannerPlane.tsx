import { DISCOVERY_OFFER } from './season';
// Where each reindeer stands in the drawing, back to front. The last one leads, and has the red nose.
const TEAM = [478, 524, 570, 616];

/**
 * One leg, hanging from its hip or shoulder at (x, y): an upper leg that swings there and a lower leg
 * that folds at the knee. Both pivot at their own origin, which is why each sits in a translated group.
 */
function Leg({ x, y, pair, far, delay }: { x: number; y: number; pair: 'front' | 'back'; far?: boolean; delay: number }) {
  const beat = { animationDelay: delay + 's' };
  const coat = far ? '#5c391f' : '#6f4526';
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <g className={'reindeer-leg reindeer-leg-' + pair} style={beat}>
        <path d="M0 0V6.5" stroke={coat} strokeWidth={far ? 2.2 : 2.6} strokeLinecap="round" />
        <g transform="translate(0 6.5)">
          <g className={'reindeer-shin reindeer-shin-' + pair} style={beat}>
            <path d="M0 0V6" stroke={coat} strokeWidth={far ? 1.9 : 2.2} strokeLinecap="round" />
            <path d="M0 5.1V6.4" stroke="#2a1c12" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** One reindeer at a gallop, facing right, drawn in a 50 × 46 box. `delay` puts it a beat behind the one in front. */
function Reindeer({ x, lead, delay }: { x: number; lead: boolean; delay: number }) {
  const stagger = { animationDelay: delay + 's' };
  return (
    <g transform={'translate(' + x + ' 2)'}>
      <g className="reindeer" style={stagger}>
        {/* Far-side legs run a touch behind the near ones, so the four never move as two blocks */}
        <Leg x={14.5} y={32} pair="back" far delay={delay - 0.07} />
        <Leg x={28.5} y={32} pair="front" far delay={delay - 0.07} />
        <Leg x={12.5} y={32.5} pair="back" delay={delay} />
        <Leg x={30.5} y={32.5} pair="front" delay={delay} />
        {/* Tail, body, belly */}
        <path d="M8.6 26.6c-2.6-1.6-4.2-.4-4.3 1.4 1.6.8 3.6.5 4.7-.4z" fill="#f4ead9" />
        <ellipse cx="22" cy="30" rx="13.5" ry="6.8" fill="#8a5a33" />
        <path d="M10.5 33c6.5 5 16.5 5 23 0-6 2.3-17 2.3-23 0z" fill="#c79a6b" />
        {/* Far antler, neck, chest, ear, head */}
        <path d="M36.3 9.8C34.5 7 33.8 4.5 34.3 2M34.8 6.5L32 5.5" stroke="#b99a6c" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <path d="M30 25.5L35.5 13.2 41 16l-4.6 14.5z" fill="#8a5a33" />
        <path d="M34.3 26.2l3.2-7.4 2.1 1.3-2.4 7.6z" fill="#c79a6b" />
        <path d="M36.6 10.6l-4-2.3 1.3 4z" fill="#6f4526" />
        <ellipse cx="40.5" cy="13" rx="5.6" ry="3.9" transform="rotate(12 40.5 13)" fill="#8a5a33" />
        <ellipse cx="44.3" cy="14.4" rx="2.9" ry="2.4" fill="#a9764a" />
        {lead ? (
          <>
            <circle className="reindeer-glow" cx="46.8" cy="14.2" r="3.8" fill="#ff3b4e" />
            <circle cx="46.8" cy="14.2" r="1.9" fill="#ff2a3f" />
            <circle cx="46.3" cy="13.6" r="0.6" fill="#ffffff" opacity="0.8" />
          </>
        ) : (
          <circle cx="46.7" cy="14.2" r="1.4" fill="#2a1c12" />
        )}
        <circle cx="41.4" cy="11.9" r="0.8" fill="#1b1410" />
        <path d="M38 9.5C37 6 37.5 3.5 39.5 1.5M37.6 6.2L34.9 4M38.4 4.2L41.6 3.6" stroke="#e3c9a0" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        {/* Harness: girth strap, collar, bell */}
        <path d="M22 23.3v13.4" stroke="#d3122f" strokeWidth="2" />
        <path d="M31.3 23.2L37.3 26.2" stroke="#d3122f" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="35" cy="27.6" r="1.6" fill="#f2c230" />
      </g>
    </g>
  );
}

/**
 * Four reindeer pulling a small high-wing trainer, which tows a banner across the hero: a red length
 * ("GIVE THE GIFT OF FLIGHT") and, sewn on ahead of it, a green one carrying the offer. Decorative only.
 */
export default function BannerPlane({ text = 'GIVE THE GIFT OF FLIGHT', offer = DISCOVERY_OFFER }: { text?: string; offer?: string }) {
  return (
    <div className="banner-plane" aria-hidden="true">
      {/* The view box reaches left of 0 for the red length, so the plane and team keep their coordinates */}
      <svg viewBox="-324 0 992 62" className="h-auto w-[502px] sm:w-[711px] lg:w-[838px] overflow-visible drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]">
        <defs>
          <linearGradient id="bannerCloth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e0213f" />
            <stop offset="1" stopColor="#b10e28" />
          </linearGradient>
          <linearGradient id="bannerClothOffer" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#22794f" />
            <stop offset="1" stopColor="#134a31" />
          </linearGradient>
        </defs>

        {/* Tow rope and bridle */}
        <path d="M300 14L324 31 300 48M324 31L362 31.5" fill="none" stroke="#e8eef6" strokeWidth="1" opacity="0.8" />

        {/* Banner */}
        <g className="banner-cloth">
          {/* Green length, nearest the plane: the offer */}
          <path d="M300 14H-24v34h324z" fill="url(#bannerClothOffer)" />
          <path d="M295 18.5H-19v25h314z" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="5 4" opacity="0.45" />
          <text
            x="138"
            y="36.8"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Archivo, 'Instrument Sans', system-ui, sans-serif"
            fontWeight="800"
            fontSize="15.5"
            letterSpacing="2.2"
          >
            <tspan fill="#ffd75e">{offer.toUpperCase()}</tspan> DISCOVERY FLIGHTS
          </text>

          {/* Red length, trailing */}
          <path d="M-24 14h-284l13 17-13 17h284z" fill="url(#bannerCloth)" />
          <path d="M-29 18.5h-268.5l9.5 12.5-9.5 12.5H-29z" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="5 4" opacity="0.5" />
          <text
            x="-158"
            y="36.8"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Archivo, 'Instrument Sans', system-ui, sans-serif"
            fontWeight="800"
            fontSize="15.5"
            letterSpacing="2.6"
          >
            {text}
          </text>
        </g>

        {/* Traces from the airplane's nose to the lead reindeer's collar */}
        <path d="M470 31L650 28.5" fill="none" stroke="#f2c230" strokeWidth="1" opacity="0.9" />

        {/* Airplane, flying right */}
        <g transform="translate(354 5)">
          <path d="M12 21L5 5h9l13 15z" fill="#f4f8fd" />
          <path d="M5 5h9l3.5 4H6.8z" fill="#d3122f" />
          <rect x="2.5" y="19.3" width="21" height="3.2" rx="1.6" fill="#dbe5f1" />
          <path d="M113 26c0-4.5-6-7.5-14-8.5L88 13.5H62L57 17l-31 2.5-17 1v2L27 26l31 5c14 2 34 2 47-.5 5-1 8-2.5 8-4.5z" fill="#f4f8fd" />
          <path d="M27 26l31 5c14 2 34 2 47-.5 3.6-.7 6.1-1.7 7.3-2.9-12 2.6-30 3.2-45.3 1.4z" fill="#c9d6e6" />
          <path d="M26 22.6l32 3c16 1.8 36 1.3 51-.9" fill="none" stroke="#d3122f" strokeWidth="2" strokeLinecap="round" />
          <path d="M64.5 15.5H86l6 5.2H61z" fill="#0c1828" opacity="0.88" />
          <path d="M76 15.5v5.2" stroke="#f4f8fd" strokeWidth="1.3" />
          <rect x="55" y="10" width="40" height="3.8" rx="1.9" fill="#ffffff" />
          <rect x="55" y="12.3" width="40" height="1.5" rx="0.75" fill="#c9d6e6" />
          <path d="M74 14l8 15.5" stroke="#dbe5f1" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M76 31l-4 8.5M100 30.5l1 9" stroke="#dbe5f1" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="72" cy="41" r="3.4" fill="#1b2738" />
          <circle cx="72" cy="41" r="1.2" fill="#dbe5f1" />
          <circle cx="101" cy="41" r="3" fill="#1b2738" />
          <circle cx="101" cy="41" r="1.1" fill="#dbe5f1" />
          <path d="M113 23.3l4.6 2.7-4.6 2.7z" fill="#d3122f" />
          <ellipse cx="118.3" cy="26" rx="1.3" ry="13.5" fill="#ffffff" opacity="0.38" />
        </g>

        {/* The reindeer team, pulling */}
        {TEAM.map((x, i) => (
          <Reindeer key={x} x={x} lead={i === TEAM.length - 1} delay={-0.15 * i} />
        ))}
      </svg>
    </div>
  );
}
