import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Tooltip, IconButton } from '@freshworks/dew-components';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { Segmented } from '../../../components/ui/Segmented';

/** The build's `qs`: a strong ease-out. */
export const EASE = [0.23, 1, 0.32, 1] as const;

/* ---- Entrance wrappers: `fN` (a stagger parent) and `Ni` (a child that rises), and the `oN`/`iN` variants -------- */

export function stagger(reduce: boolean | null, gap = 0.04): Variants {
  return { initial: {}, animate: { transition: reduce ? {} : { staggerChildren: gap, delayChildren: 0.03 } } };
}

export function rise(reduce: boolean | null): Variants {
  return reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.15 } } }
    : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0, transition: { duration: 0.34, ease: EASE } } };
}

export function Stagger({ children, delay = 0.04, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return <motion.div variants={stagger(reduce, delay)} initial="initial" animate="animate" className={className}>{children}</motion.div>;
}

export function Rise({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return <motion.div variants={rise(reduce)} className={className}>{children}</motion.div>;
}

/* ---- Numbers --------------------------------------------------------------------------------------------- */

/** The build's `Oo`: a number that rolls to its new value over 0.45 s. */
export function Num({ value, format = (n: number) => Math.round(n).toLocaleString('en-US') }: { value: number; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce || from.current === value) { from.current = value; setShown(value); return undefined; }
    const start = performance.now();
    const origin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 450);
      const eased = 1 - (1 - t) ** 3;
      from.current = origin + (value - origin) * eased;
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduce]);
  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{format(shown)}</span>;
}

/** The build's `hv`: a figure that drops in again each time it changes. */
export function Tick({ v, className = '' }: { v: string | number; className?: string }) {
  return <b key={String(v)} className={`lp-num num ${className}`}>{v}</b>;
}

/* ---- Small controls --------------------------------------------------------------------------------------- */

/** The build's `C0`: an info button with a hint. */
export function Info({ label, children }: { label: string; children: string }) {
  return (
    <Tooltip content={children} placement="top">
      <IconButton iconName="CircleInfo" size="mini" type="button" aria-label={`About ${label}: ${children}`} onClick={(event) => event.stopPropagation()} />
    </Tooltip>
  );
}

/** The build's `Ww`: a segmented control. */
export function Seg<K extends string>({ value, options, onChange, label }: { value: K; options: { k: K; lab: string }[]; onChange: (k: K) => void; label: string }) {
  return <Segmented className="lp-segw" label={label} value={value} onChange={(id) => onChange(id as K)} options={options.map((o) => ({ id: o.k, label: o.lab }))} />;
}

/** The build's `Rf`: a section heading with an optional hint, note and tools. */
export function SectionHead({ id, title, tip, note, children }: { id: string; title: string; tip?: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="lp-h">
      <h3 id={id}>{title}</h3>
      {tip ? <Info label={title}>{tip}</Info> : null}
      {note ? <span className="lp-h-note">{note}</span> : null}
      {children ? <span className="lp-h-tools">{children}</span> : null}
    </div>
  );
}

/** Pause a timer while the tab is in the background (the build checks `document.hidden`). */
export const tabHidden = () => typeof document !== 'undefined' && document.hidden;
