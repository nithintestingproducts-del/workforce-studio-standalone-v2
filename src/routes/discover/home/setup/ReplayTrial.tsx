import { useEffect, useLayoutEffect, useRef } from 'react';
import './setup-replay.css';
import { Icon } from './icons';
import { useReducedMotion } from '../../../onboarding/motion';
import { formatCount } from './derive';
import type { DataLabelKey, ReplayRun, ReplaySummary, SetupCopy } from './types';

export const COUNT_UP_MS = 900;

/** Ease-out cubic: fast first, settling at the end. */
export const easeOutCubic = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** The number shown `elapsedMs` into a count-up to `target`. Whole numbers, exact at the end. */
export const countAt = (target: number, elapsedMs: number, durationMs = COUNT_UP_MS): number =>
  elapsedMs >= durationMs ? target : Math.round(target * easeOutCubic(elapsedMs / durationMs));

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Counts up from 0 to `to` on mount, writing straight to the DOM node (no
 * re-render per frame). The markup holds the final value, so server output and
 * reduced motion show the real number.
 */
function CountUp({ to, reduced }: { to: number; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node || reduced) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      node.textContent = formatCount(countAt(to, now - start));
      if (now - start < COUNT_UP_MS) frame = requestAnimationFrame(tick);
    };
    node.textContent = formatCount(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, reduced]);
  return <span ref={ref}>{formatCount(to)}</span>;
}

export interface ReplayTrialProps {
  /** COPY.replay */
  copy: SetupCopy['replay'];
  run: ReplayRun;
  /** derived.replaySummary: null until the replay is done. */
  summary: ReplaySummary | null;
  /** data.labels.text: the "replay, nothing was sent" wording is labels.replay. */
  labels: Pick<Record<DataLabelKey, string>, 'replay'>;
  onRun: () => void;
  onReview: () => void;
}

/** Idle: a button. Running: a calm spinner in the same box. Done: "Review the tickets", and the result tiles ease open below. */
export function ReplayTrial({ copy, run, summary, labels, onRun, onReview }: ReplayTrialProps) {
  const reduced = Boolean(useReducedMotion());
  const shown = run === 'done' ? summary : null;
  // Idle and running keep the tiles in a closed (0 high, hidden) slot, so it can ease open once the replay is done.
  const tiles: { key: string; tone: string; value: number; label: string }[] = [
    { key: 'solved', tone: 'ps-rp__tile--ok', value: shown?.solved ?? 0, label: copy.resultSolved(shown?.solvedPct ?? 0) },
    { key: 'team', tone: 'ps-rp__tile--warn', value: shown?.toTeam ?? 0, label: copy.resultToTeam },
    { key: 'info', tone: '', value: shown?.needInfo ?? 0, label: copy.resultNeedInfo },
  ];

  return (
    <div className="ps-card ps-rp__trial">
      <div>
        <h4 className="ps-rp__trial-title">{copy.trialTitle}</h4>
        <p className="ps-rp__trial-body">{copy.trialBody}</p>
      </div>

      <div className="ps-rp__action">
        {run === 'idle' && (
          <button type="button" className="ps-btn ps-btn--primary" onClick={onRun}>
            <Icon name="play" />
            {copy.runLabel}
          </button>
        )}
        {run === 'running' && (
          <div className="ps-rp__run" role="status">
            <span className="ps-spinner" aria-hidden="true" />
            {copy.runningLabel}
          </div>
        )}
        {run === 'done' && (
          <button type="button" className="ps-btn ps-btn--white" onClick={onReview}>
            {copy.reviewLabel}
          </button>
        )}
      </div>

      {/* The live region announces one plain sentence. The tiles tick up, so they stay out of the accessibility tree. */}
      <div className={shown ? 'ps-rp__results is-open' : 'ps-rp__results'} aria-live="polite">
        <div className="ps-rp__results-clip">
          {shown && (
            <p className="ps-sr">
              {`${shown.solved} ${copy.resultSolved(shown.solvedPct)}. ${shown.toTeam} ${copy.resultToTeam}. ${shown.needInfo} ${copy.resultNeedInfo}. ${labels.replay}.`}
            </p>
          )}
          <div className="ps-rp__tiles" aria-hidden="true">
            {tiles.map((tile) => (
              <div key={tile.key} className={`ps-rp__tile ${tile.tone}`.trim()}>
                <b className="ps-num">{shown ? <CountUp to={tile.value} reduced={reduced} /> : formatCount(tile.value)}</b>
                <span>{tile.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
