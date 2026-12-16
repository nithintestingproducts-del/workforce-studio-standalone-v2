import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { TextButton } from '@freshworks/dew-components';
import { useHostDock } from '../../DiscoverShell';

export type PickItem = { id: string; label: string; meta?: string; badge?: string; /** A mark for the row. Without one, a multi-select row shows the label's initials. */ icon?: ReactNode; /** Shown, never chosen: something that exists but is not available yet. */ disabled?: boolean };

/** Closes the panel. `then` runs first, so a choice is kept before the panel goes. */
export type ClosePanel = (then?: () => void) => void;

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/** How long the dock takes to close; the panel stays mounted until then, so its content leaves with it. */
const DOCK_LEAVE_MS = 360;

/**
 * A panel in the right-hand dock, the same column Test it and Meet open in: it pushes the page on wide screens and floats over it below
 * that. Non-modal: no scrim, and the page behind stays usable. Outside the shell (tests, previews) it is its own fixed panel.
 * Escape or the close button leaves; focus goes back to what opened it. The picker and the rule builder are both built on it.
 */
export function SidePanel({ title, reason, onClose, focusRef, className = '', children }: {
  title: string;
  /** One line on why we ask. */
  reason: string;
  onClose: () => void;
  /** What gets focus when the panel opens. Without it, the panel itself. */
  focusRef?: RefObject<HTMLElement>;
  className?: string;
  children: (close: ClosePanel) => { body: ReactNode; footer: ReactNode };
}) {
  const [leaving, setLeaving] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<Element | null>(typeof document === 'undefined' ? null : document.activeElement);
  const timer = useRef<number>();
  const id = useId();
  const dock = useHostDock();
  const reduce = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  // In the shell, closing hands the panel back to the dock, which plays the same exit as every other dock panel.
  const close: ClosePanel = (then) => {
    if (leaving) return;
    setLeaving(true);
    if (dock.inShell) { then?.(); dock.closeHost(); return; }
    timer.current = window.setTimeout(() => { then?.(); onClose(); }, reduce() ? 0 : 200);
  };

  useEffect(() => {
    dock.openHost();
    const back = opener.current;
    return () => {
      window.clearTimeout(timer.current);
      dock.closeHost();
      // Give focus back only if nothing else took it meanwhile (Select may move it on to the next step).
      const now = document.activeElement;
      const free = !now || now === document.body || Boolean(panel.current?.contains(now)) || !now.isConnected;
      if (free && back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true });
    };
  }, []);
  // Once the dock has opened, its closing (ours, or another panel taking the column) ends the panel after the exit plays.
  const opened = useRef(false);
  useEffect(() => {
    if (!dock.inShell) return undefined;
    if (dock.hostOpen) { opened.current = true; return undefined; }
    if (!opened.current) return undefined;
    const t = window.setTimeout(onClose, reduce() ? 0 : DOCK_LEAVE_MS);
    return () => window.clearTimeout(t);
  }, [dock.hostOpen, dock.inShell]);
  const target = dock.inShell ? dock.hostEl : typeof document === 'undefined' ? null : document.body;
  useEffect(() => { if (target) (focusRef?.current ?? panel.current)?.focus({ preventScroll: true }); }, [target]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  if (!target) return null;
  const { body, footer } = children(close);
  return createPortal(
    <aside ref={panel} tabIndex={-1} className={`lc-pick${className ? ` ${className}` : ''}${dock.inShell ? ' is-docked' : ''}${leaving && !dock.inShell ? ' is-leaving' : ''}`} role="dialog" aria-modal="false" aria-labelledby={`${id}-t`} aria-describedby={`${id}-r`}>
      <header className="lc-pick-head">
        <div>
          <h2 id={`${id}-t`}>{title}</h2>
          <p id={`${id}-r`}>{reason}</p>
        </div>
        <button type="button" className="lc-pick-x" aria-label="Close" onClick={() => close()}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </header>
      {body}
      <footer className="lc-pick-foot">{footer}</footer>
    </aside>,
    target,
  );
}

/**
 * A long list of choices in the side panel: one or several, with search once there are more than six.
 * Nothing changes until Select; Cancel leaves the choice as it was.
 */
export function SidePicker({ title, reason, items, multi = false, allowEmpty = false, value, selectLabel, countLabel, after, onSelect, onClose }: {
  title: string;
  reason: string;
  items: PickItem[];
  multi?: boolean;
  /** Multi-select only: Select stays live with nothing picked, so the person can clear the lot. */
  allowEmpty?: boolean;
  value: string[];
  /** What Select says, from how many are picked. */
  selectLabel?: (count: number) => string;
  /** What the footer count says, from how many are picked. Defaults to people. */
  countLabel?: (count: number) => string;
  /** A note under the list, such as a link for what the list does not offer. */
  after?: ReactNode;
  onSelect: (ids: string[]) => void;
  onClose: () => void;
}) {
  const [sel, setSel] = useState<string[]>(value);
  const [q, setQ] = useState('');
  const search = useRef<HTMLInputElement>(null);
  const id = useId();

  const needle = q.trim().toLowerCase();
  const shown = needle ? items.filter((item) => `${item.label} ${item.meta ?? ''}`.toLowerCase().includes(needle)) : items;
  const toggle = (itemId: string) => { if (items.find((item) => item.id === itemId)?.disabled) return; setSel(multi ? (sel.includes(itemId) ? sel.filter((x) => x !== itemId) : [...sel, itemId]) : [itemId]); };
  const label = selectLabel ? selectLabel(sel.length) : 'Select';

  return (
    <SidePanel title={title} reason={reason} onClose={onClose} focusRef={items.length > 6 ? search : undefined}>
      {(close) => ({
        body: (
          <>
            {items.length > 6 ? (
              <label className="lc-pick-search">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14M20 20l-3.5-3.5" /></svg>
                <span className="lc-sr">Search</span>
                <input ref={search} type="search" placeholder={`Search ${items.length}`} value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
            ) : null}
            <div className="lc-pick-list" role={multi ? 'group' : 'radiogroup'} aria-label={title}>
              {shown.map((item) => {
                const on = sel.includes(item.id);
                return (
                  <label key={item.id} className={`lc-pick-row${on ? ' is-on' : ''}${item.disabled ? ' is-disabled' : ''}`}>
                    <input type={multi ? 'checkbox' : 'radio'} name={id} checked={on} disabled={item.disabled} onChange={() => toggle(item.id)} />
                    <span className={multi ? 'lc-pick-box' : 'lc-radio'} aria-hidden="true">
                      {multi && on ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : null}
                    </span>
                    {item.icon ? <span className="lc-pick-ic" aria-hidden="true">{item.icon}</span> : multi ? <span className="lc-pick-av" aria-hidden="true">{initials(item.label)}</span> : null}
                    <span className="lc-pick-t"><b>{item.label}{item.badge ? <em>{item.badge}</em> : null}</b>{item.meta ? <small>{item.meta}</small> : null}</span>
                  </label>
                );
              })}
              {shown.length === 0 ? <p className="lc-pick-none">Nothing matches “{q}”.</p> : null}
              {after ? <div className="lc-pick-after">{after}</div> : null}
            </div>
          </>
        ),
        footer: (
          <>
            {multi ? <span className="lc-pick-count" aria-live="polite">{countLabel ? countLabel(sel.length) : sel.length ? `${sel.length} selected` : 'No one selected'}</span> : null}
            {multi && sel.length ? <TextButton variant="link" type="button" onClick={() => setSel([])}>Clear</TextButton> : null}
            <span className="lc-pick-sp" />
            <TextButton variant="secondary" type="button" onClick={() => close()}>Cancel</TextButton>
            <TextButton variant="primary" type="button" disabled={sel.length === 0 && !allowEmpty} onClick={() => { const picked = sel; close(() => onSelect(picked)); }}>{label}</TextButton>
          </>
        ),
      })}
    </SidePanel>
  );
}
