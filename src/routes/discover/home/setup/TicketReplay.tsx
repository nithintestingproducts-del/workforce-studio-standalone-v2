import './setup-replay.css';
import { ReplayCompare } from './ReplayCompare';
import { ReplayTrial } from './ReplayTrial';
import { TicketTabs } from './TicketTabs';
import type { DataLabelKey, ReplayRun, ReplaySummary, ReplayTicket, SetupCopy, Worker, WorkerKey } from './types';

/** Shown when there are no tickets to replay. */
export const REPLAY_EMPTY = {
  title: 'No tickets to replay yet',
  body: 'We couldn’t load last week’s tickets. Try again in a moment.',
  action: 'Try again',
} as const;

export interface TicketReplayProps {
  /** COPY.replay */
  copy: SetupCopy['replay'];
  /** data.workers */
  workers: Record<WorkerKey, Worker>;
  /** data.tickets. Empty or undefined shows the empty state. */
  tickets: ReplayTicket[] | undefined;
  /** state.ticketIndex */
  selectedIndex: number;
  /** state.replayKey: restarts the staged steps. 0 means no animation. */
  replayKey: number;
  /** state.replayRun */
  replayRun: ReplayRun;
  /** derived.replaySummary */
  summary: ReplaySummary | null;
  /** data.labels.text (only `replay` is read). */
  labels: Pick<Record<DataLabelKey, string>, 'replay'>;
  /** actions.pickTicket */
  onPick: (index: number) => void;
  /** actions.runReplay */
  onRun: () => void;
  /** actions.reviewTickets */
  onReview: () => void;
  /** retry: used by the empty state's "Try again". */
  onRetry: () => void;
}

/** Sub heading and lead (an h3 inside chapter 1). Static copy, so the skeleton shows it too. */
function ReplayHead({ copy }: { copy: SetupCopy['replay'] }) {
  return (
    <>
      <h3 className="ps-rp__sub" id="ps-replay-title">{copy.title}</h3>
      <p className="ps-rp__lead">{copy.lead}</p>
    </>
  );
}

/** The replay, the second half of chapter 1: pick a ticket, then compare what happened with what the worker would have done, then replay a month. */
export function TicketReplay({
  copy, workers, tickets, selectedIndex, replayKey, replayRun, summary, labels, onPick, onRun, onReview, onRetry,
}: TicketReplayProps) {
  const empty = !tickets || tickets.length === 0;
  return (
    <section className="ps-rp" aria-labelledby="ps-replay-title">
      <ReplayHead copy={copy} />
      {empty ? (
        <div className="ps-card ps-rp__empty">
          <h4>{REPLAY_EMPTY.title}</h4>
          <p>{REPLAY_EMPTY.body}</p>
          <button type="button" className="ps-btn ps-btn--primary" onClick={onRetry}>
            {REPLAY_EMPTY.action}
          </button>
        </div>
      ) : (
        <>
          <TicketTabs label={copy.pickerLabel} tickets={tickets} selectedIndex={selectedIndex} onPick={onPick} />
          <ReplayCompare tickets={tickets} workers={workers} selectedIndex={selectedIndex} replayKey={replayKey} copy={copy} />
          <ReplayTrial copy={copy} run={replayRun} summary={summary} labels={labels} onRun={onRun} onReview={onReview} />
          <p className="ps-rp__note">{copy.trialNote}</p>
        </>
      )}
    </section>
  );
}

/** Same layout as the real thing: the real heading when `copy` is given (else grey blocks), grey blocks for tabs, both cards and the trial. */
export function TicketReplaySkeleton({ copy }: { copy?: SetupCopy['replay'] }) {
  return (
    <section className="ps-rp" aria-labelledby={copy ? 'ps-replay-title' : undefined} aria-busy="true">
      {copy ? (
        <ReplayHead copy={copy} />
      ) : (
        <div aria-hidden="true">
          <div className="ps-skeleton ps-rp__sk-sub" />
          <div className="ps-skeleton ps-rp__sk-lead" />
        </div>
      )}
      <div className="ps-rp__tabs" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="ps-skeleton ps-rp__sk-tab" />
        ))}
      </div>
      <div className="ps-rp__cmp" aria-hidden="true">
        {[0, 1].map((i) => (
          <div key={i} className="ps-card ps-rp__sk-card">
            <div className="ps-skeleton" />
            <div className="ps-skeleton" />
            <div className="ps-skeleton" />
            <div className="ps-skeleton" />
            <div className="ps-skeleton" />
          </div>
        ))}
      </div>
      <div className="ps-card ps-rp__trial ps-rp__trial--sk" aria-hidden="true">
        <div className="ps-skeleton ps-rp__sk-text" />
        <div className="ps-skeleton ps-rp__sk-btn" />
      </div>
      {copy ? <p className="ps-rp__note">{copy.trialNote}</p> : <div className="ps-skeleton ps-rp__sk-note" aria-hidden="true" />}
    </section>
  );
}
