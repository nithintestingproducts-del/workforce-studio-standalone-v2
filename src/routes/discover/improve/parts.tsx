import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Modal, TextButton } from '@freshworks/dew-components';
import { CHANGE_LABEL, CONFIDENCE_LEVELS, afterMinutes, confidenceLabel, dur } from './logic';
import type { Change, FixType, Slice } from './types';

/* Small pieces the Improve pages share. */

const ICON_PATHS: Record<FixType, string[]> = {
  workflow: ['M5 3h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M7 11v4a2 2 0 0 0 2 2h4', 'M15 13h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z'],
  connection: ['M12 22v-5', 'M9 8V2', 'M15 8V2', 'M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z'],
  skill: ['M9.94 15.5a2 2 0 0 0-1.44-1.44l-6.13-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.13a.5.5 0 0 1 .96 0l1.58 6.13a2 2 0 0 0 1.44 1.44l6.13 1.58a.5.5 0 0 1 0 .96l-6.13 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.13a.5.5 0 0 1-.96 0z'],
  article: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M16 13H8', 'M16 17H8', 'M10 9H8'],
};

export function FixIcon({ type }: { type: FixType }) {
  return (
    <svg className="imp-fix-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[type].map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

/** Four small bars, filled up to the level. The word is always shown beside them. */
export function Confidence({ score }: { score: number }) {
  const level = confidenceLabel(score);
  const on = CONFIDENCE_LEVELS.indexOf(level) + 1;
  return (
    <span className={`imp-conf is-${on}`} title={`Confidence ${score} out of 10`}>
      <span className="imp-signal" aria-hidden="true">
        {CONFIDENCE_LEVELS.map((l, i) => <i key={l} className={i < on ? 'is-on' : undefined} />)}
      </span>
      {level} confidence
    </span>
  );
}

/* ---- Dialogs ---- */

/** A confirmation: Dew's Modal with a title, content and the buttons in its footer. Esc, the close button and a click outside all cancel. */
export function Dialog({ title, onClose, children, actions }: { title: string; onClose: () => void; children: ReactNode; actions: ReactNode }) {
  return (
    <Modal open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Modal.Content size="md">
        <Modal.Header title={title} />
        <Modal.Body>
          <div className="imp imp-dlg">{children}</div>
        </Modal.Body>
        <Modal.Footer>{actions}</Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}

/**
 * Full-screen layers (the flow and the skill editors): Esc closes, the page behind stops scrolling,
 * Tab stays inside, and focus goes back to what opened it.
 */
export function useOverlay(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); return; }
      if (event.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])')];
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [ref, onClose]);
}

export function FullScreen({ label, onClose, bar, children }: { label: string; onClose: () => void; bar: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useOverlay(ref, onClose);
  return createPortal(
    <div className="imp imp-full" role="dialog" aria-modal="true" aria-label={label} ref={ref} tabIndex={-1}>
      <header className="imp-full-bar">{bar}</header>
      <div className="imp-full-split">{children}</div>
    </div>,
    document.body,
  );
}

/* ---- Time bars ---- */

/** One bar: how long a request takes, split into waiting, human decision and agent work. With `fix`, the part that goes is shown as a gap. */
export function TimeBar({ slices, total, label, fix }: { slices: Slice[]; total: number; label: string; fix?: string }) {
  const sum = slices.reduce((t, s) => t + s.minutes, 0);
  return (
    <div className="imp-bar">
      <span className="imp-bar-label">{label}</span>
      <span className="imp-bar-track" role="img" aria-label={`${label}: ${fix ?? dur(total)}`}>
        {slices.map((s) => <i key={s.label} className={`is-${s.kind}`} style={{ flexGrow: s.minutes }} title={`${s.label} · ${dur(s.minutes)}`} />)}
        {fix !== undefined ? <i className="is-fix" style={{ flexGrow: Math.max(total * 0.012, 1) }} /> : null}
        {fix !== undefined ? <i className="is-gap" style={{ flexGrow: Math.max(total - sum, 0) }} /> : null}
      </span>
      <b className={`num${fix !== undefined ? ' is-fix' : ''}`}>{fix ?? dur(total)}</b>
    </div>
  );
}

/** What a fix does to the time a request takes: Today and With fix, and a key. */
export function BeforeAfter({ slices, afterSlices, afterLabel }: { slices: Slice[]; afterSlices?: Slice[]; afterLabel?: string }) {
  const total = slices.reduce((t, s) => t + s.minutes, 0);
  const after = afterMinutes(slices, afterSlices);
  const rest = afterSlices ?? slices.filter((s) => s.kind === 'decision');
  return (
    <div className="imp-bars">
      <TimeBar slices={slices} total={total} label="Today" />
      <TimeBar slices={rest} total={total} label="With fix" fix={after ? dur(after) : afterLabel ?? 'Seconds'} />
      <ul className="imp-key" aria-label="Key">
        {slices.some((s) => s.kind === 'decision') ? <li className="is-decision">Human decision</li> : null}
        <li className="is-wait">Waiting</li>
        <li className="is-work">Agent work</li>
        <li className="is-fix">Worker</li>
      </ul>
    </div>
  );
}

/* ---- Flow nodes ---- */

export function FlowNode({ title, tool, change, edited }: { title: string; tool?: string; change?: Change; edited?: boolean }) {
  return (
    <div className={`imp-node${change ? ` is-${change}` : ''}${edited ? ' is-edited' : ''}`}>
      <span className="imp-node-title">{title || 'Untitled step'}</span>
      {tool ? <span className="imp-node-tool">{tool}</span> : null}
      {change ? <span className="imp-node-tag">{CHANGE_LABEL[change]}</span> : edited ? <span className="imp-node-tag">Edited</span> : null}
    </div>
  );
}

export function GhostButton({ children, ...rest }: { children: ReactNode } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  return <TextButton variant="secondary" size="mini" type="button" {...rest}>{children}</TextButton>;
}
