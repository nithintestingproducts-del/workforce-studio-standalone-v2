import { useEffect, useId, useRef, useState } from 'react';
import { Badge, HyperlinkButton, IconButton, Popover, TextButton } from '@freshworks/dew-components';
import type { ChainEvent, Citation } from '../../lib/studio';
import { citeMarks } from '../../lib/studio';
import { WORKER_SLUG } from '../../lib/studio';
import WorkerAvatar from '../WorkerAvatar';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import jsonIcon from '../../assets/chain/json.svg';
import './chain.css';

/*
  One event of the chain, the same in Try and in Logs: a status (spinner while it runs, a tick when it is done, a cross if it could not run),
  what happened in a line, the app or worker it was about, and, for a tool, a small icon that opens the input it was given and the
  output it returned as JSON. Anything it found sits under it as a few label and value rows.
*/

const Tick = () => <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>;
const Cross = () => <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></svg>;

const STATE: Record<ChainEvent['status'], string> = { processing: 'Running', done: 'Done', failed: 'Could not run' };

/** The input and output of one call, as JSON, in a small overlay opened from the row's icon. */
function JsonButton({ event }: { event: ChainEvent }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen} placement="bottom" showArrow={false} mainAxisDistance={6}>
      <Popover.Trigger asChild>
        <span className="ch-json-btn"><IconButton size="mini" iconName="custom" iconSrc={jsonIcon} aria-label={`Show the input and output of ${event.label}`} aria-expanded={open} onClick={() => setOpen(!open)} /></span>
      </Popover.Trigger>
      <Popover.Content className="ch-json-pop">
        <div className="ch-json" role="group" aria-label={`${event.label}: input and output`}>
          {event.fn ? <p className="ch-json-fn"><code>{event.fn}</code></p> : null}
          <h4>Input</h4>
          <pre>{JSON.stringify(event.input ?? {}, null, 2)}</pre>
          <h4>Output</h4>
          <pre>{JSON.stringify(event.output ?? {}, null, 2)}</pre>
        </div>
      </Popover.Content>
    </Popover>
  );
}

/** "Triggered" and the app, "Looped in" and the worker: the verb is plain text, what it was about is a chip. */
const VERB = /^(Triggered|Looped in|Could not trigger|Handed over to)\s+(.*)$/;

/** The Try pane's row: a marker on a rail, a plain verb and a one-line chip, with what it found opening in place. */
function RailRow({ event, running }: { event: ChainEvent; running: boolean }) {
  const [open, setOpen] = useState(false);
  const [tech, setTech] = useState(false);
  const status = running ? 'processing' : event.status;
  const expandable = (event.kind === 'tool' || event.kind === 'workflow') && (event.input || event.output) && status !== 'processing';
  const match = event.label.match(VERB);
  const person = event.kind === 'concierge' || event.kind === 'worker';
  const found = Object.values(event.output ?? {}).find((value) => typeof value === 'string') as string | undefined;
  return (
    <li className={`ch-rail-row is-${status} is-${event.kind}`}>
      <span className="ch-mark" role="img" aria-label={STATE[status]}>{status === 'processing' ? <i className="ch-spin" /> : status === 'failed' ? <Cross /> : <Tick />}</span>
      <div className="ch-rail-body">
        <div className="ch-rail-line">
          {match ? (
            <>
              <span className="ch-verb">{match[1]}</span>
              <span className="ch-chip" title={match[2]}>
                {person && event.worker ? <WorkerAvatar worker={WORKER_SLUG[event.worker]} size={14} motion="none" /> : event.app ? <AppMark app={event.app} /> : null}
                <span className="ch-chip-t">{match[2]}</span>
              </span>
            </>
          ) : <span className="ch-verb is-plain">{event.label}</span>}
          {expandable ? (
            <button type="button" className="ch-more" aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} what ${event.label} found`} onClick={() => setOpen((v) => !v)}>
              <i className={`ch-caret${open ? ' is-open' : ''}`} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {event.note && status !== 'processing' ? <p className="ch-note">{event.note}</p> : null}
        {open ? (
          <div className="ch-call">
            {found ? <p className="ch-result">{found}</p> : null}
            <button type="button" className="ch-tech" aria-expanded={tech} onClick={() => setTech((v) => !v)}>{tech ? 'Hide technical details' : 'View technical details'}</button>
            {tech ? (
              <>
                {event.fn ? <p><code>{event.fn}</code></p> : null}
                <h4>Input</h4>
                <pre>{JSON.stringify(event.input ?? {}, null, 2)}</pre>
                <h4>Output</h4>
                <pre>{JSON.stringify(event.output ?? {}, null, 2)}</pre>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}

export function ChainRow({ event, running = false }: { event: ChainEvent; /** The row that is working right now. */ running?: boolean }) {
  const status = running ? 'processing' : event.status;
  const hasJson = (event.kind === 'tool' || event.kind === 'workflow') && (event.input || event.output);
  return (
    <li className={`ch-row is-${status} is-${event.kind}`}>
      <span className="ch-state" role="img" aria-label={STATE[status]}>
        {status === 'processing' ? <i className="ch-spin" /> : status === 'failed' ? <Cross /> : <Tick />}
      </span>
      <div className="ch-body">
        <div className="ch-line">
          {event.kind === 'concierge' || event.kind === 'worker' ? (event.worker ? <WorkerAvatar worker={WORKER_SLUG[event.worker]} size={16} motion="none" /> : null) : event.app ? <AppMark app={event.app} /> : null}
          <b>{event.label}</b>
          {hasJson && status !== 'processing' ? <JsonButton event={event} /> : null}
        </div>
        {event.note && status !== 'processing' ? <p className="ch-note">{event.note}</p> : null}
        {event.rows?.length && status !== 'processing' ? (
          <dl className="ch-rows">{event.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        ) : null}
      </div>
    </li>
  );
}

export function ChainList({ events, runningIndex = -1, label, variant = 'card' }: { events: ChainEvent[]; /** While a run is going, the index of the row that is working. */ runningIndex?: number; label: string; /** `rail` is the preview's lighter look: every step on one line, no nesting. */ variant?: 'card' | 'rail' }) {
  if (variant === 'rail') {
    // One straight run: Concierge, the worker it loops in, each tool and the answer sit on the same rail, in the order they happened.
    return <ol className="ch-rail" aria-label={label}>{events.map((event, i) => <RailRow key={`${i}-${event.label}`} event={event} running={i === runningIndex} />)}</ol>;
  }
  return <ol className="ch-list" aria-label={label}>{events.map((event, i) => <ChainRow key={`${i}-${event.label}`} event={event} running={i === runningIndex} />)}</ol>;
}

/**
 * Numbered markers at the end of a reply that point at its sources. With `onSelect` each number is a button that opens the list at
 * that source; without it they are only a mark (a log's reply).
 */
export function CiteMarks({ count, onSelect }: { count: number; onSelect?: (n: number) => void }) {
  if (!count) return null;
  if (!onSelect) return <span className="ch-marks" aria-hidden="true">{citeMarks(count).map((n) => <sup key={n}>{n}</sup>)}</span>;
  return (
    <span className="ch-marks is-links">
      {citeMarks(count).map((n) => <button key={n} type="button" className="ch-mark-btn" aria-label={`Show source ${n}`} onClick={() => onSelect(n)}><sup>{n}</sup></button>)}
    </span>
  );
}

/**
 * The sources an answer was written from: a line that opens to each one. Each row is a number, the article's title as a link (it opens
 * the article in a new tab), a quote from it and the app it came from. Open it from outside with `open` and `focus` (the source to
 * bring into view), e.g. from the numbers in the reply.
 */
export function Citations({ items, trigger = 'pill', open: openProp, onOpenChange, focus }: { items: Citation[]; /** `button` is the Try pane's: Dew's secondary mini "Sources" button with a link icon. */ trigger?: 'pill' | 'button'; open?: boolean; onOpenChange?: (open: boolean) => void; /** 1-based source to scroll to and mark when the list opens. */ focus?: number | null }) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const setOpen = (next: boolean) => { setInner(next); onOpenChange?.(next); };
  const id = useId();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!open || !focus) return;
    list.current?.querySelector<HTMLElement>(`[data-n="${focus}"]`)?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [open, focus]);
  if (!items.length) return null;
  return (
    <div className={`ch-cites${trigger === 'button' ? ' is-button' : ''}`}>
      {trigger === 'button' ? (
        <span className="ch-cites-trigger"><TextButton variant="secondary" size="mini" type="button" prefixIcon="Link" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>Sources</TextButton></span>
      ) : (
        <button type="button" className="ch-cites-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span className="ch-cites-icons" aria-hidden="true">{items.map((item) => <AppMark key={item.title} app={item.app} />)}</span>
          {items.length} source{items.length === 1 ? '' : 's'}
          <i className={`ch-caret${open ? ' is-open' : ''}`} aria-hidden="true" />
        </button>
      )}
      {open ? (
        <ol id={id} ref={list} className="ch-cites-list">
          {items.map((item, i) => (
            <li key={item.title} data-n={i + 1} className={focus === i + 1 ? 'is-focus' : undefined}>
              <span className="ch-cite-n"><Badge count={i + 1} color="primary" aria-label={`Source ${i + 1}`} /></span>
              <div className="ch-cite-body">
                {item.url ? <HyperlinkButton href={item.url} target="_blank" rel="noopener noreferrer" newTabIcon>{item.title}</HyperlinkButton> : <b>{item.title}</b>}
                <p>{item.snippet}</p>
                <small>{item.app}</small>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
