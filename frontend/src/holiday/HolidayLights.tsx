const COLORS = ['#ff4d5e', '#ffd45e', '#4ade80', '#9fd4ff'];
const SWAG_W = 150;
const SWAG_H = 30;
const SWAGS = 28; // 4,200 px of lights; the row is clipped to the header's width
const STOPS = [0.14, 0.38, 0.62, 0.86];

// Point on the wire: a quadratic curve from (0,3) through a low point at (75,27) to (150,3)
function onWire(t: number): [number, number] {
  const u = 1 - t;
  return [2 * u * t * (SWAG_W / 2) + t * t * SWAG_W, u * u * 3 + 2 * u * t * 27 + t * t * 3];
}

/** A string of Christmas lights hanging under the header. Decorative only. */
export default function HolidayLights() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-0 right-0 top-full flex h-[30px] overflow-hidden">
      {Array.from({ length: SWAGS }, (_, s) => (
        <svg key={s} width={SWAG_W} height={SWAG_H} viewBox={'0 0 ' + SWAG_W + ' ' + SWAG_H} className="shrink-0 overflow-visible">
          <path d={'M0,3 Q' + SWAG_W / 2 + ',27 ' + SWAG_W + ',3'} fill="none" stroke="#2a3a52" strokeWidth="1.2" />
          {STOPS.map((t, b) => {
            const [x, y] = onWire(t);
            const n = s * STOPS.length + b;
            const color = COLORS[n % COLORS.length];
            return (
              <g key={b} transform={'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')'}>
                <rect x="-1.7" y="-0.6" width="3.4" height="3.2" rx="0.8" fill="#22324a" />
                <g className="holiday-bulb" style={{ animationDelay: ((n * 0.37) % 2.6).toFixed(2) + 's' }}>
                  <circle cy="7" r="7.5" fill={color} opacity="0.22" />
                  <ellipse cy="6.6" rx="2.9" ry="4.3" fill={color} />
                  <ellipse cx="-0.9" cy="5.2" rx="0.8" ry="1.5" fill="#fff" opacity="0.55" />
                </g>
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}
