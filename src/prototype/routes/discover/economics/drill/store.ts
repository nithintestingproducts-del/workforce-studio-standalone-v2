import { useSyncExternalStore } from 'react';
import type { Drill } from '../../../../lib/economics/records';

/** Which chart item was clicked: the modal title and the filters it opens with. */
export type DrillRequest = { title: string; drill: Drill };

let current: DrillRequest | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function openDrill(title: string, drill: Drill) { current = { title, drill }; emit(); }
export function closeDrill() { current = null; emit(); }

export function useDrill(): DrillRequest | null {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => current, () => current);
}

/**
 * Props for anything clickable that opens a drill-down: a button role, keyboard support, a label and
 * the shared mark states. `svg` picks the SVG variant, which paints a stroke instead of a box-shadow
 * because an SVG node cannot take one.
 */
export function drillProps(title: string, drill: Drill | undefined, kind: 'html' | 'svg' = 'html') {
  if (!drill) return {};
  const open = () => openDrill(title, drill);
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `${title}: view items`,
    className: kind === 'svg' ? 'eco-drillable dv-smark' : 'eco-drillable dv-mark',
    onClick: open,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } },
  };
}
