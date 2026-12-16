import type { CSSProperties } from 'react';
import './confetti.css';

/** A short burst of paper from the card's icon, inside the card. Spread to the right, falling as it fades. Colours are Dew's chart palette. */
const CONFETTI_COLOURS = ['var(--color-chart-category-01)', 'var(--color-chart-category-04)', 'var(--color-chart-category-06)', 'var(--color-chart-category-20)', 'var(--color-chart-category-03)', 'var(--color-chart-category-19)', 'var(--color-fill-brand)'];
export function Confetti({ seed, count = 36, spread = 330, className, aim = 'right' }: { seed: number; /** Which way it bursts: out to the right (a wide card), or up from the bottom, fanned out evenly to both sides (a narrow card). */ aim?: 'right' | 'up'; /** How many pieces. */ count?: number; /** How far they fly, in px. */ spread?: number; /** Where the burst starts: placed by the caller's CSS. */ className?: string }) {
  let n = seed % 2147483647;
  const rand = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const pieces = Array.from({ length: count }, (_, i) => {
    // Right: a flat fan to the right. Up: a fan straight up, 60 degrees either side, so it is even left and right.
    const angle = aim === 'up' ? -150 + ((i + rand()) / count) * 120 : -70 + rand() * 140;
    const reach = 90 + rand() * spread;
    return {
      key: i,
      style: {
        '--x': `${Math.cos((angle * Math.PI) / 180) * reach}px`,
        '--y': aim === 'up' ? `${Math.sin((angle * Math.PI) / 180) * reach}px` : `${Math.sin((angle * Math.PI) / 180) * reach * 0.38 - 18}px`,
        '--r': `${Math.round(rand() * 720 - 360)}deg`,
        '--d': `${Math.round(900 + rand() * 700)}ms`,
        '--w': `${rand() > 0.5 ? 6 : 4}px`,
        '--h': `${rand() > 0.6 ? 10 : 6}px`,
        '--c': CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
        animationDelay: `${Math.round(rand() * 120) + 160}ms`,
      } as CSSProperties,
      round: rand() > 0.7,
    };
  });
  return <span className={`confetti${className ? ` ${className}` : ''}`} aria-hidden="true">{pieces.map((p) => <i key={p.key} className={p.round ? 'is-round' : undefined} style={p.style} />)}</span>;
}
