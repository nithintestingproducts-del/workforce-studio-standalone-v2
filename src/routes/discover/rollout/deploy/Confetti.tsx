import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../../onboarding/motion';

type Piece = { x: number; y: number; vx: number; vy: number; r: number; spin: number; w: number; h: number; color: string; round: boolean };

/** How long the paper keeps falling before it fades out, in ms. */
const LIFE_MS = 5200;

/**
 * Two bursts of paper from the lower corners, then a soft fall, drawn on one canvas so the page itself never moves. It runs once,
 * fades out on its own and is skipped entirely when the person asks for less motion. `speed` plays it faster (Publish uses a
 * quicker, shorter burst than Deploy), and `life` is how long it lasts.
 */
export function Confetti({ colors, speed = 1, life = LIFE_MS, className = 'dc-confetti' }: { colors: string[]; speed?: number; life?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || reduced) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const pick = () => colors[Math.floor(Math.random() * colors.length)]!;
    const burst = (fromLeft: boolean, n: number): Piece[] => Array.from({ length: n }, () => {
      const angle = (fromLeft ? -60 : -120) + (Math.random() - 0.5) * 50;
      const speed = 9 + Math.random() * 9;
      return {
        x: fromLeft ? -10 : w + 10, y: h * 0.85,
        vx: Math.cos((angle * Math.PI) / 180) * speed, vy: Math.sin((angle * Math.PI) / 180) * speed,
        r: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.3,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, color: pick(), round: Math.random() < 0.25,
      };
    });
    // A light rain from the top joins the bursts, spread high above the page so it keeps falling while the bursts settle.
    const rain: Piece[] = Array.from({ length: 110 }, () => ({
      x: Math.random() * w, y: -20 - Math.random() * h * 0.5, vx: (Math.random() - 0.5) * 1.2, vy: 1 + Math.random() * 1.5,
      r: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.25, w: 5 + Math.random() * 5, h: 7 + Math.random() * 7, color: pick(), round: Math.random() < 0.3,
    }));
    const pieces = [...burst(true, 90), ...burst(false, 90), ...rain];

    const start = performance.now();
    let last = start;
    let frame = 0;
    const tick = (now: number) => {
      const t = now - start;
      // Steps are measured against 60 frames a second, so a faster screen does not make the paper fall faster.
      const dt = Math.min(2, (now - last) / (1000 / 60)) * speed;
      last = now;
      const alpha = t > life - 700 ? Math.max(0, (life - t) / 700) : 1;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = alpha;
      for (const p of pieces) {
        p.vy = Math.min(p.vy + 0.16 * dt, 3.2);
        p.vx *= 0.99 ** dt;
        p.x += (p.vx + Math.sin((t + p.r * 400) / 300) * 0.6) * dt;
        p.y += p.vy * dt;
        p.r += p.spin * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Flip the paper as it turns, so it reads as a flat piece catching the light.
          ctx.fillRect(-p.w / 2, (-p.h / 2) * Math.abs(Math.cos(p.r * 2)), p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
        }
        ctx.restore();
      }
      if (t < life) frame = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', size); };
  }, [colors, reduced, speed, life]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
