import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GiftIcon } from './icons';
import Fireworks from './Fireworks';
import FleetAircraft from './FleetAircraft';
import { DISCOVERY_OFFER } from './season';

function Wings() {
  return (
    <svg aria-hidden="true" width="156" height="28" viewBox="0 0 156 28" fill="currentColor">
      <path d="M0 6h59l5 4H12zm19 7h44l3 3H28zm16 6h31l3 3H45zM156 6H97l-5 4h52zm-19 7H93l-3 3h38zm-16 6H90l-3 3h24z"/>
      <path d="m78 2 3.4 7.5 8.1.9-6 5.7 1.6 8.1-7.1-4.1-7.1 4.1 1.6-8.1-6-5.7 8.1-.9z"/>
    </svg>
  );
}

function initiallyPaused() {
  try {
    const choice = localStorage.getItem('darcy-fireworks');
    if (choice) return choice === 'paused';
  } catch { /* Storage may be disabled. */ }
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function NewYearHero({ year, checkout }: { year: number; checkout: string }) {
  const [paused, setPaused] = useState(initiallyPaused);
  function toggle() {
    setPaused(!paused);
    try { localStorage.setItem('darcy-fireworks', paused ? 'playing' : 'paused'); } catch { /* Session only. */ }
  }
  // Keep the existing gift promotion's original end date, even when the theme runs longer.
  const today = new Date();
  const offer = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() === 1);
  return (
    <section className="ny-hero" data-paused={paused}>
      <div className="ny-stage">
        <div className="ny-greeting">
          <Wings />
          <h1>
            <span className="ny-script">Happy New Year</span>{' '}
            <span className="ny-year">{year}<i /><i /><i /></span>
          </h1>
          <div className="ny-byline">From Darcy Aviation</div>
        </div>
        <div className="ny-scene">
          <img src="/bg/midnight-apron.webp" alt="" fetchPriority="high" />
          <Fireworks paused={paused} />
          <FleetAircraft />
          <button type="button" className="ny-pause" aria-label={paused ? 'Play fireworks' : 'Pause fireworks'} onClick={toggle}>
            <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d={paused ? 'M5 2L18 10 5 18z' : 'M4 3h4v14H4zM12 3h4v14h-4z'} />
            </svg>
          </button>
        </div>
        <div className="ny-invite">
          <p>Make {year} the year you learn to fly. Take the controls with an instructor in Danbury, CT.</p>
          <div className="ny-actions">
            <Link className="btn-gold" to="/experiences">Book a Discovery Flight <span aria-hidden="true">→</span></Link>
            <Link className="btn-blue" to="/training">Learn to Fly</Link>
          </div>
          <a href={checkout} target="_blank" rel="noopener noreferrer" className="ny-gift">
            <GiftIcon className="h-4 w-4" /> Gift a Discovery Flight {offer && <strong>{DISCOVERY_OFFER}</strong>}
          </a>
        </div>
      </div>
      <dl className="ny-stats">
        {[
          ['Students trained', '600+'], ['Open every week', '7 days'],
          ['Google rating', '4.9 ★'], ['Established', '2019'],
        ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  );
}
