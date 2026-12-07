import { Link } from 'react-router-dom';
import { countdownLabel, useHoliday } from './season';
import { Bow, GiftIcon, SnowflakeIcon } from './icons';

// Flight Circle checkout pages (same shop the Experiences page uses)
export const DISCOVERY_CHECKOUT = 'https://www.flightcircle.com/shop/97822f668fb9/4000001759';
export const GIFT_CERTIFICATES = 'https://www.flightcircle.com/shop/97822f668fb9/4000001831';

export interface GiftFlight {
  title: string;
  price: string;
  duration: string;
  /** Checkout link from the CMS, when the Discovery Flight has its own. */
  bookingUrl?: string;
}

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

const Check = () => (
  <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
  </svg>
);

function Sparkle({ className, delay }: { className: string; delay: string }) {
  return (
    <svg className={'gift-sparkle absolute text-gold-light ' + className} style={{ animationDelay: delay }} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" />
    </svg>
  );
}

/** The gift, drawn as a boarding pass with a real Darcy cockpit photo and a bow on the corner. */
function GiftTicket({ flight }: { flight: GiftFlight }) {
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      <Sparkle className="-left-3 top-10 h-4 w-4" delay="0s" />
      <Sparkle className="-right-2 bottom-24 h-5 w-5" delay="0.9s" />
      <Sparkle className="right-10 -top-5 h-3 w-3" delay="1.7s" />
      <div className="gift-ticket relative">
        <div className="overflow-hidden rounded-xl border border-white/15 bg-[#0b1626] shadow-2xl shadow-black/60">
          <div className="relative h-48 sm:h-52">
            <img src="/images/scenic/scenic-13.jpg" alt="Candlewood Lake seen from the cockpit of a Darcy Aviation airplane" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b1626] via-transparent to-transparent" />
            <span className="absolute bottom-3 left-5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/85">Their view from the pilot's seat</span>
          </div>
          <div className="flex items-center justify-between border-y border-dashed border-white/15 px-5 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-400">
            <span className="whitespace-nowrap text-[#ff9aa6]">Gift · admit one pilot</span>
            <span className="hidden whitespace-nowrap text-gold sm:inline">KDXR ⟶ KDXR</span>
          </div>
          <div className="px-5 pb-5 pt-4">
            <div className="font-display text-2xl font-bold text-white" style={{ fontStretch: '112%' }}>{flight.title}</div>
            <div className="mt-3 flex items-baseline gap-3 border-b border-white/10 pb-3">
              <span className="data-label w-10">To</span>
              <span className="text-sm italic text-slate-300">Someone who has always wanted to fly</span>
            </div>
            <div className="mt-3 grid grid-cols-3">
              <div>
                <div className="data-label">Time aloft</div>
                <div className="mt-1 text-sm font-semibold text-white">{flight.duration}</div>
              </div>
              <div className="border-x border-dashed border-white/15 px-3">
                <div className="data-label">Pilot</div>
                <div className="mt-1 text-sm font-semibold text-white">Them</div>
              </div>
              <div className="pl-3">
                <div className="data-label">Fare</div>
                <div className="mt-1 text-sm font-semibold text-gold">{flight.price}</div>
              </div>
            </div>
          </div>
        </div>
        {/* Ribbon across the corner, bow on top */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl" aria-hidden="true">
          <div className="absolute -right-14 top-9 h-7 w-56 rotate-45 bg-gradient-to-b from-[#e0213f] to-[#b10e28] shadow-lg shadow-black/40">
            <div className="absolute inset-x-0 top-1 h-px bg-white/30" />
            <div className="absolute inset-x-0 bottom-1 h-px bg-black/20" />
          </div>
        </div>
        <Bow className="pointer-events-none absolute -right-5 -top-6 h-[76px] w-24 rotate-12 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]" />
      </div>
    </div>
  );
}

/** Home-page section: buy a Discovery Flight for someone. Renders nothing outside the holiday season. */
export default function GiftPromo({ flight }: { flight: GiftFlight }) {
  const { active, christmas, daysToChristmas } = useHoliday();
  if (!active) return null;
  const checkout = flight.bookingUrl || DISCOVERY_CHECKOUT;

  return (
    <section id="gift" className="relative z-10 mx-auto max-w-7xl px-4 pt-16 sm:px-6 md:pt-20 lg:px-8" aria-labelledby="gift-heading">
      <div className="glass-card gift-panel overflow-hidden">
        <div className="grid items-center gap-10 p-7 pt-12 sm:p-10 sm:pt-14 lg:grid-cols-12 lg:gap-8 lg:p-14">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#ff9aa6]">
                <span className="block h-px w-7 bg-[#ff9aa6]/70" />
                Holiday gift idea
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.16em] text-white">
                <SnowflakeIcon className="h-3.5 w-3.5 text-[#bfe1ff]" />
                {countdownLabel(daysToChristmas)}
              </span>
            </div>

            <h2 id="gift-heading" className="section-title mt-6 !text-4xl md:!text-5xl">
              {christmas ? (
                <>Give them the sky <span className="text-[#ff7183]">this Christmas.</span></>
              ) : (
                <>Give them <span className="text-[#ff7183]">the sky.</span></>
              )}
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-slate-200">
              Buy your loved one a {flight.title}. They take the controls of a real airplane over Connecticut, with a certified flight instructor beside them the whole way.
            </p>

            <ul className="mt-7 grid gap-x-8 gap-y-3 text-[15px] text-slate-200 sm:grid-cols-2">
              <li className="flex gap-3"><Check />They do the flying: {flight.duration} in the air</li>
              <li className="flex gap-3"><Check />Buy it today, they pick the date later</li>
              <li className="flex gap-3"><Check />No experience needed</li>
              <li className="flex gap-3"><Check />The flight time counts toward a pilot license</li>
            </ul>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href={checkout} {...external} className="btn-holiday !py-3.5 text-base">
                <GiftIcon />
                <span>Gift a {flight.title}<span className="hidden sm:inline"> — {flight.price}</span></span>
              </a>
              <a href={GIFT_CERTIFICATES} {...external} className="btn-blue !py-3.5 text-base">
                Gift certificates
              </a>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-slate-400">
              At checkout, tick “This is a gift, schedule later.” Questions? Call{' '}
              <a href="tel:+12036170645" className="font-semibold text-slate-200 hover:text-gold">(203) 617-0645</a>
              {' '}or see{' '}
              <Link to="/training/discovery" className="font-semibold text-slate-200 underline decoration-white/30 underline-offset-4 hover:text-gold">what the flight includes</Link>.
            </p>
          </div>

          <div className="lg:col-span-5">
            <GiftTicket flight={flight} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The hero's boarding pass, as a gift. Desktop only, like the card it replaces. */
export function HeroGiftCard({ flight }: { flight: GiftFlight }) {
  const checkout = flight.bookingUrl || DISCOVERY_CHECKOUT;
  return (
    <div className="relative">
      <a href={checkout} {...external} className="snow-cap group block overflow-hidden rounded-xl border border-white/15 bg-navy-900/60 shadow-2xl shadow-black/40 backdrop-blur-xl transition-colors hover:border-[#ff6b7d]/60">
        <div className="flex items-center justify-between border-b border-white/10 px-5 pb-3 pt-6 font-mono text-[10.5px] uppercase tracking-[0.18em] text-slate-400">
          <span className="text-[#ff9aa6]">Holiday gift</span>
          <span className="text-gold">KDXR ⟶ KDXR</span>
        </div>
        <div className="px-5 pb-6 pt-5">
          <div className="font-display text-2xl font-bold text-white" style={{ fontStretch: '112%' }}>Give a {flight.title}</div>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">Buy your loved one their first flight. They take the controls with a certified instructor beside them. No experience needed.</p>
          <div className="mt-5 grid grid-cols-3 border-y border-dashed border-white/15">
            <div className="py-3">
              <div className="data-label">Duration</div>
              <div className="mt-1 text-sm font-semibold text-white">{flight.duration}</div>
            </div>
            <div className="border-x border-dashed border-white/15 px-3 py-3">
              <div className="data-label">Pilot</div>
              <div className="mt-1 text-sm font-semibold text-white">Them</div>
            </div>
            <div className="py-3 pl-3">
              <div className="data-label">Fare</div>
              <div className="mt-1 text-sm font-semibold text-gold">{flight.price}</div>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-white transition-colors group-hover:text-[#ff9aa6]">
              <GiftIcon className="h-4 w-4" />
              Gift this flight
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-[#d3122f] text-white transition-transform group-hover:translate-x-1">→</span>
          </div>
        </div>
      </a>
      <Bow className="pointer-events-none absolute -right-4 -top-7 h-[60px] w-[76px] rotate-12 drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]" />
    </div>
  );
}

/** One-line gift banner for inner pages. Renders nothing outside the holiday season. */
export function GiftStrip({ className = '' }: { className?: string }) {
  const { active, christmas } = useHoliday();
  if (!active) return null;
  return (
    <div className={'glass-card gift-panel snow-cap-thin flex flex-col gap-4 px-5 pb-5 pt-8 sm:flex-row sm:items-center sm:justify-between sm:px-7 ' + className}>
      <div className="flex items-start gap-4">
        <span className="mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md border border-[#ff6b7d]/40 bg-[#c8102e]/25 text-[#ffb3bc]">
          <GiftIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="font-display text-lg font-bold text-white" style={{ fontStretch: '112%' }}>
            {christmas ? 'Give a Discovery Flight this Christmas' : 'Give a Discovery Flight'}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">Buy it today and they pick the date later. At checkout, tick “This is a gift, schedule later.”</p>
        </div>
      </div>
      <a href={DISCOVERY_CHECKOUT} {...external} className="btn-holiday flex-shrink-0 whitespace-nowrap text-sm">
        <GiftIcon className="h-4 w-4" />
        Gift a Discovery Flight
      </a>
    </div>
  );
}
