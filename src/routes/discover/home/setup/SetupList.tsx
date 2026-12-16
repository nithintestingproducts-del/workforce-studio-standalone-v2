import { useEffect, useRef, useState } from 'react';
import { AnimatedNumber } from '../../../onboarding/shell/AnimatedNumber';
import { Icon } from './icons';
import type { ConfigId, ConfigItem, Worker, WorkerKey } from './types';
import { WorkerMark } from './WorkerMark';

/** How long "Set up" shows its calm loading state before it calls onSetUp. */
export const SETUP_LOADING_MS = 450;

export interface SetupCounterProps {
  doneCount: number;
  total: number;
  /** The formatted progress, "2 of 3 done" (derived.progress). */
  progress: string;
}

/** The "N of 3 done" pill. It sits in the question header. Turns green when all are done. */
export function SetupCounter({ doneCount, total, progress }: SetupCounterProps) {
  const rest = progress.replace(/^\d+/, '');
  return (
    <span className={`ps-pill ps-setup-count ${doneCount >= total ? 'ps-pill--ok' : 'ps-pill--blue'}`} aria-live="polite" aria-atomic="true">
      <span aria-hidden="true">
        <AnimatedNumber value={doneCount} />
        {rest}
      </span>
      <span className="ps-sr">{progress}</span>
    </span>
  );
}

export interface SetupListProps {
  items: ConfigItem[];
  workers: Record<WorkerKey, Worker>;
  /** The avatar for the shared Handoff row. */
  handoffAvatar: { name: string; glyph: string };
  isDone: (id: ConfigId) => boolean;
  onSetUp: (id: ConfigId) => void;
  doneLabel: string;
  setUpLabel: string;
  /** Read out after the minutes (visually hidden), since they are an estimate. */
  estimateLabel: string;
}

type RowProps = Omit<SetupListProps, 'items' | 'isDone'> & { item: ConfigItem; done: boolean };

function SetupRow({ item, done, workers, handoffAvatar, onSetUp, doneLabel, setUpLabel, estimateLabel }: RowProps) {
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pill = useRef<HTMLSpanElement>(null);
  const clicked = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  /* The button is gone once the row flips, so hand focus to the Done pill. */
  useEffect(() => {
    if (done && clicked.current) pill.current?.focus({ preventScroll: true });
  }, [done]);

  const start = () => {
    if (busy) return;
    clicked.current = true;
    setBusy(true);
    timer.current = setTimeout(() => {
      setBusy(false);
      onSetUp(item.id);
    }, SETUP_LOADING_MS);
  };

  return (
    <li className={`ps-cfg__row${done ? ' is-done' : ''}`}>
      <span className="ps-cfg__mark">
        {item.worker === 'handoff' ? (
          <span className="ps-cfg__hand" aria-hidden="true">
            {handoffAvatar.glyph}
          </span>
        ) : (
          <WorkerMark worker={workers[item.worker]} size="lg" />
        )}
      </span>
      <div className="ps-cfg__main">
        <p className="ps-eyebrow">
          {item.workerName} · {item.title}
        </p>
        <p className="ps-cfg__body">{item.body}</p>
        <ul className="ps-cfg__tags" role="list">
          {item.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </div>
      <div className="ps-cfg__end">
        <span className="ps-cfg__min">
          <span className="ps-num">{item.minutes} min</span>
          <span className="ps-sr">{estimateLabel}</span>
        </span>
        <span className="ps-cfg__act">
          {done ? (
            <span ref={pill} className="ps-pill ps-pill--ok ps-cfg__done" tabIndex={-1}>
              <Icon name="check" />
              {doneLabel}
            </span>
          ) : (
            <button
              type="button"
              className={`ps-btn ps-btn--primary${busy ? ' is-loading' : ''}`}
              aria-label={`${setUpLabel} ${item.workerName}`}
              aria-busy={busy}
              disabled={busy}
              onClick={start}
            >
              {setUpLabel}
            </button>
          )}
        </span>
      </div>
    </li>
  );
}

/** C: one set-up step per crew member. */
export function SetupList({ items, isDone, ...rest }: SetupListProps) {
  return (
    <ul className="ps-card ps-cfg" role="list">
      {items.map((item) => (
        <SetupRow key={item.id} item={item} done={isDone(item.id)} {...rest} />
      ))}
    </ul>
  );
}
