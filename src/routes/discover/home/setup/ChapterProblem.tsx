import './setup-problem.css';
import { AskBar } from './AskBar';
import { ProblemCard } from './ProblemCard';
import { TicketReplay, TicketReplaySkeleton } from './TicketReplay';
import type { ChapterCopy, OverviewSetup, SetupCopy } from './types';

/** Chip, eyebrow, title, lead. Static copy, so the skeleton shows the same markup. */
function ChapterHead({ chapter, titleId }: { chapter: ChapterCopy; titleId: string }) {
  return (
    <>
      <div className="ps-chapter__head">
        <span className="ps-chapter__num" aria-hidden="true">{chapter.number}</span>
        <span className="ps-eyebrow">{chapter.eyebrow}</span>
      </div>
      <h2 className="ps-chapter__title" id={titleId}>{chapter.title}</h2>
      <p className="ps-chapter__lead">{chapter.lead}</p>
    </>
  );
}

const TITLE_ID = 'ps-problem-title';

/** Chapter 1, "Your biggest problem": the problem, then a replay of real tickets, and the way into set-up. */
export function ChapterProblem({ setup }: { setup: OverviewSetup }) {
  const { status, data, state, derived, actions, retry } = setup;
  const { copy, workers, problem } = data;
  if (status === 'loading') return <ChapterProblemSkeleton copy={copy} />;
  return (
    <section className="ps-chapter ps-problem" aria-labelledby={TITLE_ID}>
      <ChapterHead chapter={copy.chapter1} titleId={TITLE_ID} />
      <ProblemCard
        problem={problem}
        copy={copy.chapter1}
        worker={workers[problem.whoTakes.worker]}
        onStart={actions.startSetup}
      />
      <TicketReplay
        copy={copy.replay}
        workers={workers}
        tickets={data.tickets}
        selectedIndex={state.ticketIndex}
        replayKey={state.replayKey}
        replayRun={state.replayRun}
        summary={derived.replaySummary}
        labels={data.labels.text}
        onPick={actions.pickTicket}
        onRun={actions.runReplay}
        onReview={actions.reviewTickets}
        onRetry={retry}
      />
      <AskBar copy={copy.ask} onStart={actions.startSetup} />
    </section>
  );
}

/** Grey stand-in for ChapterHead when the copy is not at hand. */
function SkeletonHead() {
  return (
    <div aria-hidden="true">
      <div className="ps-chapter__head">
        <div className="ps-skeleton ps-prob__sk-chip" />
        <div className="ps-skeleton ps-prob__sk-eyebrow" />
      </div>
      <div className="ps-skeleton ps-prob__sk-title" />
      <div className="ps-skeleton ps-prob__sk-lead" />
    </div>
  );
}

/**
 * Same layout as the real chapter. With `copy` the static words (chapter and replay headings) show, so
 * nothing about them can shift; without it they are grey blocks. The card, tabs, cards, trial and bar are always grey.
 */
export function ChapterProblemSkeleton({ copy }: { copy?: SetupCopy }) {
  return (
    <section className="ps-chapter ps-problem" aria-labelledby={copy ? TITLE_ID : undefined} aria-busy="true">
      {copy ? <ChapterHead chapter={copy.chapter1} titleId={TITLE_ID} /> : <SkeletonHead />}
      <div className="ps-card ps-prob ps-prob--sk" aria-hidden="true">
        <div className="ps-skeleton" />
        <div className="ps-skeleton" />
      </div>
      <TicketReplaySkeleton copy={copy?.replay} />
      <div className="ps-skeleton ps-ask ps-ask--sk" aria-hidden="true" />
    </section>
  );
}
