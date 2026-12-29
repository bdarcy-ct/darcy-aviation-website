import { useEffect, useRef, useState } from 'react';

// Positions within the clear sky above the wing. Each shell has its own
// cadence so the same arrangement doesn't repeat on every pass.
const gold = '#ffaf46', ice = '#6cacff', pearl = '#ffe5a4', rose = '#ff8271';
const shells = [
  { x: .50, y: .43, size: .49, color: gold, period: 5.6, phase: 1.15 },
  { x: .22, y: .66, size: .32, color: ice, period: 5, phase: .73 },
  { x: .80, y: .51, size: .37, color: pearl, period: 6.2, phase: 1.28 },
  { x: .39, y: .56, size: .40, color: pearl, period: 5.6, phase: -1.56 },
  { x: .68, y: .46, size: .44, color: ice, period: 6.2, phase: -1.43 },
  { x: .13, y: .48, size: .24, color: rose, period: 5, phase: -1.82 },
  { x: .91, y: .30, size: .22, color: gold, period: 4.5, phase: -.5 },
];

// Draw soft glows from a small sprite rather than blurring individual sparks.
function glow(color: string) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 96;
  const ctx = sprite.getContext('2d')!;
  const ramp = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  ramp.addColorStop(0, '#fffce9');
  ramp.addColorStop(.12, color + 'cf');
  ramp.addColorStop(.36, color + '44');
  ramp.addColorStop(1, color + '00');
  ctx.fillStyle = ramp;
  ctx.fillRect(0, 0, 96, 96);
  return sprite;
}

function createShow(ctx: CanvasRenderingContext2D) {
  let seed = 2027;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const show = shells.map(shell => ({
    ...shell, light: glow(shell.color),
    sparks: Array.from({ length: Math.round(385 * shell.size) }, (_, i) => {
      const angle = i * 2.4 + random() * .055;
      const speed = (.78 + .25 * random()) * (i % 4 ? Math.sqrt(1 - random() ** 3) : .26 + .39 * random());
      return {
        dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
        life: 1.85 + random() * 1.53, drag: 1.1 + .7 * random(),
        weight: .45 + random() * .95, offset: random() * 6,
      };
    }),
  }));

  return (w: number, h: number, seconds: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const shell of show) {
      const { period, phase, light, color, sparks } = shell;
      const age = (seconds + phase + period + .75) % period - .75;
      if (age > 3.4) continue;
      const cx = w * shell.x, cy = h * shell.y;
      const r = shell.size * Math.min(h, w * .56);
      const scale = Math.min(1.35, Math.max(.65, r / 155));
      ctx.strokeStyle = ctx.fillStyle = color;
      if (age < 0) {
        // A rising comet and its fading trail.
        for (let j = 0; j < 28; j++) {
          const t = -age + j * .009;
          ctx.globalAlpha = (1 - j / 28) ** 2;
          const size = j === 0 ? 15 : 4;
          ctx.drawImage(light, cx + t * r * .2 - size / 2, cy + (h - cy) * t * 1.35 - size / 2, size, size);
        }
        continue;
      }
      ctx.globalAlpha = .55 * Math.exp(-age * 1.2);
      ctx.drawImage(light, cx - r, cy - r, r * 2, r * 2);
      for (const p of sparks) {
        if (p.life < age) continue;
        const bright = Math.min(1, (p.life - age) * 1.1) * p.weight;
        const length = 1 - Math.exp(-age * p.drag);
        const x = cx + p.dx * r * length, y = cy + r * (p.dy * length + age * age * .053);
        // Air resistance slows the embers while gravity bends their paths.
        ctx.lineWidth = p.weight * scale;
        let px = x, py = y;
        for (let j = 1; j <= 5; j++) {
          const t = Math.max(0, age - j * .17);
          const d = 1 - Math.exp(-t * p.drag);
          const tx = cx + p.dx * r * d, ty = cy + r * (p.dy * d + t * t * .053);
          ctx.globalAlpha = bright * .68 * (1 - j / 6);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.globalAlpha *= 1.5;
          ctx.fillRect(tx + 1.6 * Math.sin(p.offset + j), ty, scale, scale);
          px = tx; py = ty;
          if (!t) break;
        }
        const flicker = .8 + .2 * Math.sin(age * 15 + p.offset);
        ctx.globalAlpha = Math.min(1, bright * flicker);
        const radius = (3 + p.weight * 2.7) * scale;
        ctx.drawImage(light, x - radius, y - radius, radius * 2, radius * 2);
      }
    }
  };
}

export default function Fireworks({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const paint = createShow(ctx);
    let w = 0, h = 0, frame = 0, last = 0;
    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(w, h, time.current);
    }
    function tick(now: number) {
      if (now - last >= 1000 / 30 - 1) {
        if (last) time.current += Math.min(now - last, 100) / 1000;
        paint(w, h, time.current);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    const size = new ResizeObserver(resize);
    size.observe(canvas);
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting && !paused) frame = requestAnimationFrame(tick);
    });
    view.observe(canvas);
    return () => { size.disconnect(); view.disconnect(); cancelAnimationFrame(frame); };
  }, [paused]);
  return <canvas aria-hidden="true" ref={ref} className="ny-fireworks" />;
}

function initiallyPaused() {
  try {
    const choice = localStorage.getItem('darcy-fireworks');
    if (choice) return choice === 'paused';
  } catch { /* Storage may be disabled. */ }
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useFireworks() {
  const [paused, setPaused] = useState(initiallyPaused);
  function toggle() {
    setPaused(!paused);
    try { localStorage.setItem('darcy-fireworks', paused ? 'playing' : 'paused'); } catch { /* Session only. */ }
  }
  return { paused, toggle };
}

export function FireworksButton({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  return (
    <button type="button" className="ny-pause" aria-label={paused ? 'Play fireworks' : 'Pause fireworks'} onClick={toggle}>
      <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
        <path d={paused ? 'M5 2L18 10 5 18z' : 'M4 3h4v14H4zM12 3h4v14h-4z'} />
      </svg>
    </button>
  );
}
