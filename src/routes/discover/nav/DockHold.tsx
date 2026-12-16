import { Icon } from '@freshworks/dew-components';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

const LEAVE_MS = 360;
/** The panel never opens narrower than this, and can only grow from here. */
export const DOCK_MIN = 360;
/** What the page itself opens the panel at (360px everywhere). The panel never goes narrower than this. */
const defaultOf = (shell: HTMLElement | null) => { const n = shell ? parseInt(getComputedStyle(shell).getPropertyValue('--dsc-assistant'), 10) : NaN; return Number.isFinite(n) && n > 0 ? n : DOCK_MIN; };
const STEP = 16;

export type DockMode = 'default' | 'wide';

/**
 * The panel's hard limit: its opening width plus exactly the room the navigation gives up when it folds to its icon rail
 * (its open width minus 72px: 168px when it is 240px wide), so the page itself never changes width. It is measured while the navigation is open.
 */
let freed = 168;
const measureFreed = () => {
  const bar = document.querySelector<HTMLElement>('.dsc-sidebar');
  if (!bar || bar.closest('.dsc')?.classList.contains('is-rail')) return;
  const w = bar.getBoundingClientRect().width;
  if (w > 72) freed = Math.round(w - 72);
};
const maxWidth = (_shell: HTMLElement | null, min = DOCK_MIN) => { measureFreed(); return Math.min(min + freed, Math.max(min, window.innerWidth - 96)); };
/** Pulling past the narrowest size stretches the panel less and less, like an elastic edge, and it springs back on release. */
const elastic = (over: number) => (over <= 0 ? 0 : (over * 0.55 * 120) / (over + 0.55 * 120));

/** The widest the right-hand panel can be, for panels that live outside the dock but are resized the same way (the editor's assistant). */
export const dockMaxWidth = (min = DOCK_MIN) => maxWidth(null, min);

const Chevron = ({ pointsLeft }: { pointsLeft: boolean }) => <Icon name={pointsLeft ? 'ChevronLeft' : 'ChevronRight'} size="sm" color="currentColor" />;

/**
 * The right-hand dock's wrapper. While the dock opens it renders what it is given; when it closes it keeps the last panel on screen,
 * fading, for as long as its column takes to close, so the layout eases shut instead of the panel vanishing first.
 *
 * The panel opens at 400px and can only grow: drag its left edge, press Enter or the arrows on it, double-click it, or use the small button that
 * appears on it. A wider panel takes the sidebar down to its icon rail; the widest one covers the page. Close the panel and it starts at 400px again.
 */
export function DockHold({ children, resizable = true, onMode }: { children: ReactNode; resizable?: boolean; onMode?: (mode: DockMode) => void }) {
  const has = children !== null && children !== undefined && children !== false;
  const last = useRef<ReactNode>(null);
  const [, tick] = useState(0);
  const [leaving, setLeaving] = useState(false);
  if (has) last.current = children;

  useEffect(() => {
    if (has) { setLeaving(false); return undefined; }
    if (last.current === null) return undefined;
    setLeaving(true);
    const timer = window.setTimeout(() => { last.current = null; setLeaving(false); tick((n) => n + 1); }, LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [has]);

  const node = has ? children : last.current;
  const dock = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const [min, setMin] = useState(DOCK_MIN);
  const [width, setWidth] = useState(DOCK_MIN);
  const [mode, setMode] = useState<DockMode>('default');
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [limit, setLimit] = useState(DOCK_MIN + 168);
  const drag = useRef<{ x: number; w: number; id: number } | null>(null);
  const placeRef = useRef<() => void>(() => undefined);

  const shellOf = () => dock.current?.closest<HTMLElement>('.dsc-shell') ?? null;
  const rootOf = () => dock.current?.closest<HTMLElement>('.dsc') ?? null;

  /** Puts a width on the page. `live` is for the drag, which follows the pointer with no easing. */
  const apply = useCallback((w: number, next: DockMode) => {
    const shell = shellOf();
    shell?.style.setProperty('--dsc-assistant', `${Math.round(w)}px`);
    setWidth(w);
    setMode(next);
  }, []);

  /** Settles on a size: nothing under the opening width, nothing over the hard limit; near either end it snaps to it. */
  const settle = useCallback((raw: number) => {
    const max = maxWidth(shellOf(), min);
    if (raw >= max - 24) { apply(max, 'wide'); return; }
    if (raw <= min + 24) { apply(min, 'default'); return; }
    apply(raw, 'wide');
  }, [apply, min]);

  // The page decides what the panel opens at; read it before this component sets its own width.
  useLayoutEffect(() => { if (node && mode === 'default') setMin(defaultOf(shellOf())); }, [node, mode]);

  // A closed panel forgets its size: the next one opens at 400px.
  useEffect(() => {
    if (node) return;
    shellOf()?.style.removeProperty('--dsc-assistant');
    setWidth(DOCK_MIN); setMode('default');
  }, [node]);
  useEffect(() => () => { dock.current?.closest<HTMLElement>('.dsc-shell')?.style.removeProperty('--dsc-assistant'); }, []);
  useEffect(() => { onMode?.(mode); }, [mode, onMode]);
  useEffect(() => () => onMode?.('default'), [onMode]);

  // The grip sits on the panel's left edge, wherever the panel is (a column, or floating over the page).
  useLayoutEffect(() => {
    if (!node || !resizable) return undefined;
    const place = () => {
      if (mode === 'default') measureFreed();
      const panel = dock.current?.firstElementChild as HTMLElement | null;
      const el = grip.current;
      setLimit(maxWidth(shellOf(), min));
      if (!panel || !el) return;
      const r = panel.getBoundingClientRect();
      el.style.left = `${r.left - 8}px`; el.style.top = `${r.top}px`; el.style.height = `${r.height}px`;
    };
    placeRef.current = place;
    place();
    const panel = dock.current?.firstElementChild;
    const observer = typeof ResizeObserver === 'undefined' || !panel ? null : new ResizeObserver(place);
    if (panel) observer?.observe(panel);
    window.addEventListener('resize', place);
    // The page slides while the panel opens or the sidebar changes; keep the grip with the panel through it.
    let frame = 0; const until = performance.now() + 700;
    const follow = () => { place(); if (performance.now() < until) frame = window.requestAnimationFrame(follow); };
    frame = window.requestAnimationFrame(follow);
    return () => { observer?.disconnect(); window.removeEventListener('resize', place); window.cancelAnimationFrame(frame); };
  }, [node, resizable, width, mode]);

  // A window that shrinks under a wide panel pulls the panel in with it.
  useEffect(() => {
    if (!node || !resizable || mode === 'default') return undefined;
    const onResize = () => settle(Math.min(width, maxWidth(shellOf(), min)));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [node, resizable, mode, width, apply, settle, min]);

  const toggleFull = () => (width >= maxWidth(shellOf(), min) - 1 ? apply(min, 'default') : apply(maxWidth(shellOf(), min), 'wide'));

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
    const max = maxWidth(shellOf(), min);
    const w = raw < min ? min - elastic(min - raw) : Math.min(raw, max);
    shellOf()?.style.setProperty('--dsc-assistant', `${Math.round(w)}px`);
    const next: DockMode = raw > min + 12 ? 'wide' : 'default';
    if (next !== mode) setMode(next);
  };
  const end = (event: ReactPointerEvent<HTMLDivElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(d.id)) event.currentTarget.releasePointerCapture(d.id);
    rootOf()?.classList.remove('is-dock-dragging');
    const raw = cancel ? d.w : d.w + (d.x - event.clientX);
    settle(raw);
  };
  const key = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const big = event.shiftKey ? 4 : 1;
    if (event.key === 'ArrowLeft') { event.preventDefault(); settle(width + STEP * big); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); settle(width - STEP * big); }
    else if (event.key === 'Home') { event.preventDefault(); apply(min, 'default'); }
    else if (event.key === 'End') { event.preventDefault(); apply(maxWidth(shellOf(), min), 'wide'); }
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

  const atMax = typeof window !== "undefined" && width >= maxWidth(shellOf(), min) - 1;
  if (!node) return null;
  return (
    <div ref={dock} className={`dsc-dock${leaving ? ' is-leaving' : ''}${mode !== 'default' ? ` is-${mode}` : ''}`}>
      {node}
      {ready && resizable && !leaving && limit > min ? (
        <div
          ref={grip}
          className="dsc-grip"
          role="separator"
          aria-orientation="vertical"
          aria-label="Panel width"
          aria-valuemin={min}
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
            <Chevron pointsLeft={!atMax} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
