import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { WORKER_META, type WorkerKey } from '../shared';
import { bandGlyph, bandKey, bandName, ft } from './logic';
import type { CategoryScore } from './logic';

/** Tests render drawers inline: the static renderer cannot render portals. */
export const InlinePortalContext = createContext(false);

/** The build's `ko`: render into document.body, inside a wrapper that carries this page's tokens. */
export function PerfPortal({ children }: { children: ReactNode }) {
  const inline = useContext(InlinePortalContext);
  if (inline || typeof document === 'undefined') return <div className="perf-page perf-portal">{children}</div>;
  return createPortal(<div className="perf-page perf-portal">{children}</div>, document.body);
}

/** The build's `cs`: a score chip coloured by the band the manager set. */
export function ScoreChip({ s, gate, label, t }: { s: number; gate?: boolean; label?: string; t?: string }) {
  if (gate) return <span className="po-chip is-bad">{'⛔ '}{label ?? 'Gate failed'}</span>;
  if (isNaN(s)) return <span className="po-chip">{'–'}</span>;
  return (
    <span className={`po-chip is-${bandKey(s, t)}`} title={bandName(s, t)}>
      {bandGlyph(s, t)} {label ? `${label} ` : ''}
      {ft(s)}
    </span>
  );
}

/** The build's `P4`: a signed change chip. */
export function DeltaChip({ d }: { d: number }) {
  return (
    <span className={`po-chip${d > 0 ? ' is-ok' : d < 0 ? ' is-bad' : ''}`}>
      {d > 0 ? '▲ +' : d < 0 ? '▼ ' : '→ '}
      {d.toFixed(1)}
    </span>
  );
}

/** The build's `H9`: a worker's initials in its colour. */
const LIGHT_AVATAR = ['hh', 'kc', 'hu'];
export function WorkerChip({ a }: { a: string }) {
  const meta = WORKER_META[a as WorkerKey];
  return (
    <span className={`po-av${LIGHT_AVATAR.includes(a) ? ' is-light' : ''}`} style={{ background: meta.color }} aria-hidden="true">
      {meta.short}
    </span>
  );
}

/** The build's `q9`: one rubric category as a bar. */
export function CategoryBar({ c, t, onOpen }: { c: CategoryScore; t?: string; onOpen?: () => void }) {
  const inner = (
    <>
      <span className="po-bar-nm">
        <span>{c.c.name}</span>
        <em>{c.w}% of the score</em>
      </span>
      <span className="po-track is-thin">
        <i style={{ width: `${((c.s - 1) / 4) * 100}%` }} className={`is-${bandKey(c.s, t)}`} />
      </span>
      <ScoreChip s={c.s} t={t} />
    </>
  );
  return (
    <li>
      {onOpen ? (
        <button type="button" className="po-bar is-job is-cat" onClick={onOpen} aria-label={`${c.c.name}, ${ft(c.s)}. Open rubric scores and tickets`}>
          {inner}
        </button>
      ) : (
        <div className="po-bar is-job is-cat is-static">{inner}</div>
      )}
    </li>
  );
}

/** The build's `z9`: three rows at a time with a pager. */
export function Pager<T>({ rows, per = 3, label, rowKey, render }: { rows: T[]; per?: number; label: string; rowKey: (r: T) => string; render: (r: T) => ReactNode }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(rows.length / per);
  const d = Math.min(page, Math.max(0, pages - 1));
  const key = rows.map(rowKey).join();
  const [lastKey, setLastKey] = useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    setPage(0);
  }
  const show = [...new Set([0, d - 1, d, d + 1, pages - 1])].filter((g) => g >= 0 && g < pages).sort((a, b) => a - b);
  return (
    <>
      <div className="po-col" style={{ gap: 6 }}>
        {rows.slice(d * per, d * per + per).map(render)}
      </div>
      {pages > 1 ? (
        <nav className="po-pager" aria-label={`${label} pages`}>
          <span className="po-note num">
            {d * per + 1} to {Math.min(rows.length, d * per + per)} of {rows.length}
          </span>
          <button type="button" className="po-pg" onClick={() => setPage(d - 1)} disabled={d === 0} aria-label="Previous page">
            {'‹'}
          </button>
          {show.map((g, i) => (
            <span className="po-pg-w" key={g}>
              {i && g - show[i - 1] > 1 ? (
                <span className="po-muted" aria-hidden="true">
                  {'…'}
                </span>
              ) : null}
              <button type="button" className="po-pg num" aria-current={g === d ? 'page' : undefined} onClick={() => setPage(g)} aria-label={`Page ${g + 1}`}>
                {g + 1}
              </button>
            </span>
          ))}
          <button type="button" className="po-pg" onClick={() => setPage(d + 1)} disabled={d === pages - 1} aria-label="Next page">
            {'›'}
          </button>
        </nav>
      ) : null}
    </>
  );
}

/** The build's `U9`: a ticket row in a list. */
export function TicketRow({ id, subject, s, gate, t, onOpen }: { id: string; subject: string; s: number; gate: boolean; t: string; onOpen: () => void }) {
  return (
    <button type="button" className="po-tkm" onClick={onOpen} aria-label={`${id}, ${subject}, ${gate ? 'failed' : ft(s)}. Open ticket`}>
      <span className="po-tkm-nm">
        <b>{subject}</b>
        <span>{id}</span>
      </span>
      {gate ? <span className="po-chip is-bad">Failed</span> : <span className={`po-tkm-s num is-${bandKey(s, t)}`}>{ft(s)}</span>}
      <span aria-hidden="true" className="po-muted">
        {'›'}
      </span>
    </button>
  );
}

/* ---- States ------------------------------------------------------------------------------------------------------- */

/** The build's `np`. */
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" className="perf-skel">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <i key={i} />
      ))}
    </div>
  );
}

/** The build's `rp`. */
export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="perf-state is-error">
      <p className="perf-state-t">We couldn{'’'}t load this</p>
      <p className="perf-state-h">{message}</p>
      <button type="button" className="perf-btn" onClick={retry}>
        Try again
      </button>
    </div>
  );
}

/** The build's `sp`. */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="perf-state">
      <p className="perf-state-t">{title}</p>
      {hint ? <p className="perf-state-h">{hint}</p> : null}
    </div>
  );
}

/** The build's `l9`. */
export function LowDataNote({ n }: { n: number }) {
  return (
    <div role="note" className="perf-note">
      <span>Low data: only {n} items in this selection, so scores can swing. Try a wider date range.</span>
    </div>
  );
}

/* ---- Drawer behaviour: focus in, Tab kept inside, Escape closes, focus back --------------------------------------- */

export function useDrawerFocus(onEscape: () => void, deps: unknown[]) {
  const ref = useRef<HTMLElement | null>(null);
  const escape = useRef(onEscape);
  escape.current = onEscape;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        escape.current();
        return;
      }
      if (e.key !== 'Tab' || !ref.current) return;
      const focusable = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusable.length) {
        e.preventDefault();
        ref.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
