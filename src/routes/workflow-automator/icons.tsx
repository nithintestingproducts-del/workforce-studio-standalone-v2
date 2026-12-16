import type { ReactNode } from 'react';
import type { NodeKind } from './data';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const GLYPHS: Record<NodeKind, ReactNode> = {
  event: (
    <g {...S}>
      <path d="M12 4v3M5.5 6.5l2 2M18.5 6.5l-2 2M4 12h3" />
      <path d="M10 10l8 3.5-3.2 1.2-1.2 3.3z" fill="currentColor" />
    </g>
  ),
  condition: (
    <g {...S}>
      <path d="M5 8h8M17 8h2M5 16h2M11 16h8" />
      <circle cx="15" cy="8" r="2" />
      <circle cx="9" cy="16" r="2" />
    </g>
  ),
  action: (
    <g {...S}>
      <path d="M5 12h9M11 8l4 4-4 4" />
      <path d="M4 9v0M4 15v0" />
    </g>
  ),
  reader: (
    <g {...S}>
      <circle cx="9" cy="12" r="3.2" />
      <path d="M14 9h5M14 12h5M14 15h5" />
    </g>
  ),
  app: (
    <g {...S}>
      <path d="M12 4l7 4v8l-7 4-7-4V8z" />
      <path d="M5 8l7 4 7-4M12 12v8" />
    </g>
  ),
  json: (
    <g {...S}>
      <path d="M9 5H7.5A1.5 1.5 0 006 6.5v3A1.5 1.5 0 014.5 11 1.5 1.5 0 016 12.5v3A1.5 1.5 0 007.5 17H9M15 5h1.5A1.5 1.5 0 0118 6.5v3a1.5 1.5 0 001.5 1.5 1.5 1.5 0 00-1.5 1.5v3a1.5 1.5 0 01-1.5 1.5H15" />
    </g>
  ),
  expression: (
    <g {...S}>
      <path d="M13 5c-3 0-2 4-3 7s-1 7-4 7M7 11h7M14 14l4 5M18 14l-4 5" />
    </g>
  ),
  web: (
    <g {...S}>
      <path d="M7 18a4 4 0 010-8 5 5 0 019.6-1A4.5 4.5 0 0117 18z" />
    </g>
  ),
  timer: (
    <g {...S}>
      <path d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8s-4 4-4 8M16 4c0 4-4 5-4 8s4 4 4 8" />
    </g>
  ),
  loop: (
    <g {...S}>
      <rect x="5" y="6" width="14" height="12" rx="2.5" />
      <path d="M9 11l3-2 3 2M9 14l3-2 3 2" />
    </g>
  ),
  subflow: (
    <g {...S}>
      <circle cx="7" cy="7" r="2.2" />
      <circle cx="17" cy="17" r="2.2" />
      <path d="M9 7h4a3 3 0 013 3v5" />
    </g>
  ),
};

export function KindGlyph({ kind, size = 20 }: { kind: NodeKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {GLYPHS[kind]}
    </svg>
  );
}
