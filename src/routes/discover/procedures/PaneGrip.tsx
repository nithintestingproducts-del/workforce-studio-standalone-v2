import { Icon } from '@freshworks/dew-components';
import { DOCK_MIN, dockMaxWidth } from '../nav/DockHold';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

/*
  The editor's assistant is resized the way the Test and Jobs panels are: a grip on the panel's left edge. It shows on hover (a thin line and
  one small button), and the panel is wider by dragging it, double-clicking it, pressing Enter or the arrows on it, or using that button. There
  is no other "make it wider" control. It is the shell dock's grip (nav/DockHold) with the same look and the same keys; the shell's dock cannot
  hold the editor's assistant, which sits inside the editor's own grid, so this one sets the grid's column.
*/

/** The same sizes as Test and Jobs, from the same place (nav/DockHold): it opens at 360px, and the widest it gets is 360px plus the room the sidebar gives up when it folds to its rail. */
export const PANEL_MIN = DOCK_MIN;
const STEP = 16;
/** Below this the editor is one column and the assistant stacks under it, so there is nothing to resize. */
const STACKS = 900;

/** Pulling past the narrowest size stretches the panel less and less, like an elastic edge, and it springs back on release. */
const elastic = (over: number) => (over <= 0 ? 0 : (over * 0.55 * 120) / (over + 0.55 * 120));
const maxOf = (_grid?: HTMLElement | null) => dockMaxWidth(PANEL_MIN);

export function PaneGrip({ grid }: { grid: RefObject<HTMLElement> }) {
  const grip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; w: number; id: number } | null>(null);
  const placeRef = useRef<() => void>(() => undefined);
  const [width, setWidth] = useState(PANEL_MIN);
  const [limit, setLimit] = useState(PANEL_MIN);
  const [stacked, setStacked] = useState(typeof window !== 'undefined' && window.innerWidth <= STACKS);
  const rootOf = () => grid.current?.closest<HTMLElement>('.dsc') ?? null;

  const apply = useCallback((w: number) => {
    grid.current?.style.setProperty('--pr-assist', `${Math.round(w)}px`);
    setWidth(w);
  }, [grid]);

  /** Settles on a size: nothing under the opening width, nothing over the limit; near either end it snaps to it. */
  const settle = useCallback((raw: number) => {
    const max = maxOf(grid.current);
    if (raw >= max - 24) apply(max);
    else if (raw <= PANEL_MIN + 24) apply(PANEL_MIN);
    else apply(raw);
  }, [apply, grid]);

  // A closed assistant forgets its size: the next one opens at the default again.
  useEffect(() => () => { grid.current?.style.removeProperty('--pr-assist'); }, [grid]);
  useEffect(() => {
    const onResize = () => {
      setStacked(window.innerWidth <= STACKS);
      if (width > PANEL_MIN) settle(Math.min(width, maxOf(grid.current)));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [grid, settle, width]);

  // The grip sits on the panel's left edge, in the gap between the page and the panel.
  useLayoutEffect(() => {
    if (stacked) return undefined;
    const place = () => {
      const panel = grid.current?.querySelector<HTMLElement>('.pr-assistant');
      const el = grip.current;
      setLimit(maxOf(grid.current));
      if (!panel || !el || !grid.current) return;
      // Placed inside the grid, from the grid's own corner: the editor sits in a container that moves, so a fixed position would drift with it.
      const r = panel.getBoundingClientRect();
      const g = grid.current.getBoundingClientRect();
      el.style.left = `${r.left - g.left - 8}px`; el.style.top = `${r.top - g.top}px`; el.style.height = `${r.height}px`;
    };
    placeRef.current = place;
    place();
    const panel = grid.current?.querySelector('.pr-assistant');
    const observer = typeof ResizeObserver === 'undefined' || !panel ? null : new ResizeObserver(place);
    if (panel) observer?.observe(panel);
    window.addEventListener('resize', place);
    // The page can still be settling when the panel opens; keep the grip with the panel through it.
    let frame = 0; const until = performance.now() + 700;
    const follow = () => { place(); if (performance.now() < until) frame = window.requestAnimationFrame(follow); };
    frame = window.requestAnimationFrame(follow);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); window.cancelAnimationFrame(frame); };
  }, [grid, stacked, width]);

  const toggleFull = () => (width >= maxOf(grid.current) - 1 ? apply(PANEL_MIN) : apply(maxOf(grid.current)));

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    drag.current = { x: event.clientX, w: width, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
    rootOf()?.classList.add('is-dock-dragging');
  };
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const raw = d.w + (d.x - event.clientX);
    const w = raw < PANEL_MIN ? PANEL_MIN - elastic(PANEL_MIN - raw) : Math.min(raw, maxOf(grid.current));
    grid.current?.style.setProperty('--pr-assist', `${Math.round(w)}px`);
  };
  const end = (event: ReactPointerEvent<HTMLDivElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(d.id)) event.currentTarget.releasePointerCapture(d.id);
    rootOf()?.classList.remove('is-dock-dragging');
    settle(cancel ? d.w : d.w + (d.x - event.clientX));
  };
  const key = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const big = event.shiftKey ? 4 : 1;
    if (event.key === 'ArrowLeft') { event.preventDefault(); settle(width + STEP * big); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); settle(width - STEP * big); }
    else if (event.key === 'Home') { event.preventDefault(); apply(PANEL_MIN); }
    else if (event.key === 'End') { event.preventDefault(); apply(maxOf(grid.current)); }
    else if (event.key === 'Enter') { event.preventDefault(); toggleFull(); }
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !drag.current) return;
      const d = drag.current; drag.current = null;
      rootOf()?.classList.remove('is-dock-dragging');
      settle(d.w);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settle]);

  if (stacked || limit <= PANEL_MIN) return null;
  const atMax = width >= limit - 1;
  return (
    <div
      ref={grip}
      className="dsc-grip pr-grip"
      role="separator"
      aria-orientation="vertical"
      aria-label="Panel width"
      aria-valuemin={PANEL_MIN}
      aria-valuemax={Math.round(limit)}
      aria-valuenow={Math.round(width)}
      tabIndex={0}
      onPointerEnter={() => placeRef.current()}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(event) => end(event, false)}
      onPointerCancel={(event) => end(event, true)}
      onLostPointerCapture={() => { if (drag.current) { drag.current = null; rootOf()?.classList.remove('is-dock-dragging'); } }}
      onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest('button')) toggleFull(); }}
      onKeyDown={key}
    >
      <i className="dsc-grip-line" aria-hidden="true" />
      <button type="button" className="dsc-grip-btn" tabIndex={-1} aria-label={atMax ? 'Back to the default width' : 'Make the panel wider'} title={atMax ? 'Narrower' : 'Wider'} onClick={toggleFull}>
        <Icon name={atMax ? 'ChevronRight' : 'ChevronLeft'} size="sm" color="currentColor" />
      </button>
    </div>
  );
}
