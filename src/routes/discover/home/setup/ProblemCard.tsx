import type { CSSProperties } from 'react';
import './setup-problem.css';
import { WorkerMark } from './WorkerMark';
import { formatCount } from './derive';
import { useInViewOnce } from './useInViewOnce';
import type { ProblemData, ProblemRow, SetupCopy, Worker } from './types';

export interface ProblemCardProps {
  /** data.problem */
  problem: ProblemData;
  /** COPY.chapter1 */
  copy: SetupCopy['chapter1'];
  /** The worker that takes these tickets: data.workers[problem.whoTakes.worker]. */
  worker: Worker;
  /** actions.startSetup */
  onStart: () => void;
}

const rowStyle = (row: ProblemRow, index: number): CSSProperties =>
  ({ '--ps-bar': row.barPct / 100, '--ps-i': index }) as CSSProperties;

/**
 * The problem: the three repeat ticket kinds with how many and how long people wait, and the
 * worker that takes them. The bars are decoration (the numbers carry the meaning) and grow from 0
 * the first time the card is on screen; reduced motion shows them full.
 */
export function ProblemCard({ problem, copy, worker, onStart }: ProblemCardProps) {
  const [ref, seen] = useInViewOnce<HTMLDivElement>();
  const { whoTakes } = problem;
  return (
    <div
      ref={ref}
      className={seen ? 'ps-card ps-prob is-seen' : 'ps-card ps-prob'}
      style={{ '--ps-accent': worker.color } as CSSProperties}
    >
      <div className="ps-prob__left">
        <p className="ps-eyebrow" id="ps-prob-label">{copy.cardEyebrow}</p>
        <ul className="ps-prob__rows" aria-labelledby="ps-prob-label">
          {problem.rows.map((row, index) => (
            <li key={row.id} className="ps-prob__row" style={rowStyle(row, index)}>
              <div className="ps-prob__issue">
                <b>{row.label}</b>
                <span>{row.example}</span>
              </div>
              <div className="ps-prob__bar" aria-hidden="true">
                <i />
              </div>
              <div className="ps-prob__count">
                <b className="ps-num">{formatCount(row.tickets)}</b>
                <span>{copy.ticketsUnit}</span>
              </div>
              <p className="ps-prob__wait">
                {copy.waitLabel} <b className="ps-num">{row.wait}</b>
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div className="ps-prob__right">
        <p className="ps-eyebrow">{whoTakes.eyebrow}</p>
        <div className="ps-prob__who">
          <WorkerMark worker={worker} size="lg" />
          <div>
            <b>{worker.name}</b>
            <span>{worker.tagline}</span>
          </div>
        </div>
        <p className="ps-prob__body">{whoTakes.body}</p>
        <button type="button" className="ps-btn ps-btn--primary" onClick={onStart}>
          {whoTakes.action}
        </button>
      </div>
    </div>
  );
}
