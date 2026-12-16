import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { FRAME } from './geometry';
import type { ShapePart } from './flowTypes';

/* The small pieces every flow picture is made of, shared by the worker flows and the crew flow. */

/** Fits the 950 x 457 frame to the width of its container: the scale to draw it at. */
export function useFitScale(board: RefObject<HTMLElement | null>): number {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = board.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const fit = () => setScale(el.clientWidth / FRAME.w || 1);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [board]);
  return scale;
}

/** True once the picture has come into view (and always, where there is no IntersectionObserver). A scene plays when it first does. */
export function useSeen(board: RefObject<HTMLElement | null>): boolean {
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = board.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const watch = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { setSeen(true); watch.disconnect(); } }, { threshold: 0.25 });
    watch.observe(el);
    return () => watch.disconnect();
  }, [board]);
  return seen;
}

/**
 * The worker's outline, repeated behind the picture: a faint base layer that ripples when the worker reacts, and a bright layer that is
 * only visible near the pointer. `strength` and `pulse` come from the flow state.
 */
export function Rings({ paths, transform, opacity, pulse, reduced }: { paths: string[]; transform?: string; opacity: number; pulse: { strength: number; id: number } | null; reduced: boolean }) {
  const base = useRef<(SVGPathElement | null)[]>([]);
  useEffect(() => {
    if (!pulse || reduced) return;
    // Ripples travel outward from the worker: the smallest outline first.
    const order = base.current.map((p, i) => ({ p, i, area: (() => { const b = p?.getBBox?.(); return b ? b.width * b.height : i; })() })).sort((a, b) => a.area - b.area);
    order.forEach(({ p }, n) => p?.animate?.([{ strokeOpacity: opacity }, { strokeOpacity: opacity + 0.4 * pulse.strength, offset: 0.3 }, { strokeOpacity: opacity }], { duration: 1100, delay: n * 40, easing: 'ease-out' }));
  }, [pulse?.id]);
  return (
    <>
      <svg className="fs-rings is-base" viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} aria-hidden="true" style={{ '--fs-po': opacity } as CSSProperties}>
        <g transform={transform}>{paths.map((d, i) => <path key={i} d={d} ref={(node) => { base.current[i] = node; }} />)}</g>
      </svg>
      <svg className="fs-rings is-hot fs-hot" viewBox={`0 0 ${FRAME.w} ${FRAME.h}`} aria-hidden="true">
        <g transform={transform}>{paths.map((d, i) => <path key={i} d={d} />)}</g>
      </svg>
    </>
  );
}

/** Lights the hot rings near the pointer. Spread the result on the board. */
export function usePointerGlow(scale: number) {
  const hotRef = useRef<Element | null>(null);
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const hot = event.currentTarget.querySelector<HTMLElement | SVGSVGElement>('.fs-hot');
    hotRef.current = hot;
    (hot as HTMLElement | null)?.style.setProperty('--hx', `${(event.clientX - box.left) / scale}px`);
    (hot as HTMLElement | null)?.style.setProperty('--hy', `${(event.clientY - box.top) / scale}px`);
    hot?.classList.add('is-on');
  };
  const onPointerLeave = () => { hotRef.current?.classList.remove('is-on'); };
  return { onPointerMove, onPointerLeave };
}

/** The worker's drawn shape, filled with its own colour. */
export function ShapeSvg({ parts, w, h }: { parts: ShapePart[]; w: number; h: number }) {
  return (
    <svg className="fs-shape" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {parts.map((part, i) => (part.tag === 'path'
        ? <path key={i} d={part.d} transform={part.transform} />
        : <rect key={i} width={part.width} height={part.height} rx={part.rx} />))}
    </svg>
  );
}

/** A step tag's icon: a spinner while it runs, a check when it is done, a dash when it is skipped. All are drawn; CSS shows one. */
export const TagGlyph = () => (
  <span className="fs-ti" aria-hidden="true">
    <svg className="fs-sp" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="26 12" /></svg>
    <svg className="fs-ck" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="var(--color-fill-semantic-success-bold)" /><path d="M4.8 8.2 7 10.3l4.2-4.4" fill="none" stroke="var(--color-icon-inverse)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <svg className="fs-sk" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="var(--color-icon-disabled)" /><path d="M5 8h6" stroke="var(--color-icon-inverse)" strokeWidth="1.8" strokeLinecap="round" /></svg>
  </span>
);

/** The "zzz" over a sleeping worker. */
export const Zzz = ({ on, style }: { on: boolean; style?: CSSProperties }) => <div className={`fs-zz${on ? ' is-on' : ''}`} style={style} aria-hidden="true"><b>z</b><b>z</b><b>Z</b></div>;
