import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IconButton, TextButton } from '@freshworks/dew-components';

export type StepStatus = 'active' | 'done' | 'upcoming';

const Check = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/**
 * One step of the V2 Deploy page, in the checkout pattern: one step is open at a time.
 * Active: the full card, with Done at its foot. Done: a short card that says what you picked, and Edit.
 * Upcoming: only its title, quiet, so the open step has the room.
 */
export function StepCard({ n, plain, id, status, title, doneTitle, sub, optional, summary, onChange, done, disclosure, children }: {
  n: number; /** No number on a rail: for the live page, where the cards are not steps. */ plain?: boolean; id: string; status: StepStatus; title: string; doneTitle: string; sub?: string; optional?: boolean;
  summary?: ReactNode; onChange?: () => void; done?: ReactNode;
  /** The live page: the header row opens and closes the card, with a chevron, in place of Edit and Done. `locked` says why it cannot close yet. */
  disclosure?: { onToggle: () => void; locked?: string };
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <li className={`dp-step is-${status}${plain ? ' is-plain' : ''}`}>
      {plain ? null : <span className={`dp-n${status === 'done' ? ' is-done' : ''}`} aria-hidden="true">{status === 'done' ? <Check /> : n}</span>}
      <section aria-labelledby={id} className={`lc-card dp-card is-${status}`} aria-disabled={status === 'upcoming' || undefined}>
        <div className="dp-sh dp-sh-row">
          <div>
            {disclosure ? (
              <h2 id={id} tabIndex={-1} className="lc-h3 dp-disc-h">
                <button
                  type="button" className="dp-disc" aria-expanded={status === 'active'} aria-controls={`${id}-body`}
                  aria-disabled={disclosure.locked ? true : undefined} title={disclosure.locked}
                  onClick={() => { if (!disclosure.locked) disclosure.onToggle(); }}
                >
                  <span>{status === 'done' ? doneTitle : title}</span>
                </button>
                <IconButton
                  size="mini" iconName={status === 'active' ? 'ChevronUp' : 'ChevronDown'}
                  aria-label={`${status === 'active' ? 'Collapse' : 'Expand'} ${status === 'done' ? doneTitle : title}`}
                  aria-expanded={status === 'active'} aria-controls={`${id}-body`} aria-disabled={disclosure.locked ? true : undefined} title={disclosure.locked}
                  onClick={() => { if (!disclosure.locked) disclosure.onToggle(); }}
                />
              </h2>
            ) : (
              <h2 id={id} tabIndex={-1} className="lc-h3">
                {status === 'done' ? doneTitle : title}
                {optional ? <span className="dp-opt">Optional</span> : null}
                {status === 'done' ? <span className="lc-sr"> (done)</span> : null}
              </h2>
            )}
            {status === 'active' && sub ? <p>{sub}</p> : null}
          </div>
          {status === 'done' && onChange && !disclosure ? <TextButton variant="secondary" size="mini" type="button" aria-controls={`${id}-body`} onClick={onChange}>Edit</TextButton> : null}
        </div>
        {status === 'done' ? (
          <motion.div id={`${id}-body`} key="done" initial={reduce ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>{summary}</motion.div>
        ) : status === 'active' ? (
          <motion.div id={`${id}-body`} key="active" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', visualDuration: 0.3, bounce: 0 }}>
            {children}
            {done ? <div className="dp-done">{done}</div> : null}
          </motion.div>
        ) : null}
      </section>
    </li>
  );
}
