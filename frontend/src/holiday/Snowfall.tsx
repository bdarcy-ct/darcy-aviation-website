import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  alpha: number;
}

/**
 * Soft snow drifting down over the whole page. One canvas, paused while the tab is hidden.
 * Devices set to reduce motion (many Android phones have "Remove animations" on) get a calmer fall:
 * fewer flakes, slower, barely swaying. Visitors can pause it from the footer.
 */
export default function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pace = calm ? 0.55 : 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // One soft round flake, drawn once and stamped at different sizes
    const SPRITE = 32;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = SPRITE;
    const sctx = sprite.getContext('2d');
    if (!sctx) return;
    const glow = sctx.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.4, 'rgba(255,255,255,0.9)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = glow;
    sctx.fillRect(0, 0, SPRITE, SPRITE);

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let running = true;

    const make = (anywhere: boolean): Flake => {
      const depth = Math.random(); // 0 = far away, 1 = close
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -12 - Math.random() * 60,
        r: 0.9 + depth * depth * 3,
        vy: (16 + depth * 44 + Math.random() * 10) * pace,
        vx: (4 + depth * 9) * pace,
        phase: Math.random() * Math.PI * 2,
        sway: (6 + Math.random() * 20) * (calm ? 0.3 : 1),
        alpha: 0.28 + depth * 0.5,
      };
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(130, Math.max(34, (w * h) / 12500)) * (calm ? 0.6 : 1));
      if (flakes.length > target) flakes.length = target;
      while (flakes.length < target) flakes.push(make(true));
    };

    const tick = (t: number) => {
      if (!running) return;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.phase += dt * 0.9;
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
        if (f.y > h + 12) Object.assign(f, make(false));
        if (f.x > w + 12) f.x = -10;
        else if (f.x < -12) f.x = w + 10;
        const size = f.r * 2.6;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="holiday-snowfall pointer-events-none fixed inset-0 z-[30] h-full w-full" />;
}
