import { ChapterProblemSkeleton } from './ChapterProblem';
import { GoLivePathSkeleton } from './GoLivePathSkeleton';
import { MoreCardsSkeleton } from './MoreCardsSkeleton';
import type { OverviewSetup } from './types';

/** Loading: one grey block per section, in page order. Heights match the real sections. The one h1 is hidden and reads the status. */
export function SetupOverviewSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true">
      <div role="status">
        <h1 className="ps-sr">{label}</h1>
      </div>
      <div className="ps-card ps-hero-sk" aria-hidden="true">
        <div className="ps-skeleton ps-hero-sk__pill" />
        <div className="ps-skeleton ps-hero-sk__title" />
        <div className="ps-skeleton ps-hero-sk__lead" />
        <div className="ps-skeleton ps-hero-sk__demo" />
        <div className="ps-skeleton ps-hero-sk__facts" />
      </div>
      <ChapterProblemSkeleton />
      <GoLivePathSkeleton />
      <MoreCardsSkeleton />
      <div className="ps-skeleton ps-sk--cta" aria-hidden="true" />
    </div>
  );
}

/** Error: one calm card with a retry, in place of the sections. It is the page's only heading, so an h1. */
export function SetupOverviewError({
  copy,
  onRetry,
}: {
  copy: OverviewSetup['data']['errorCopy'];
  onRetry: () => void;
}) {
  return (
    <section className="ps-card ps-error" role="alert" aria-labelledby="ps-error-title">
      <h1 id="ps-error-title" className="ps-error__title">
        {copy.title}
      </h1>
      <p className="ps-error__body">{copy.body}</p>
      <button type="button" className="ps-btn ps-btn--primary" onClick={onRetry}>
        {copy.action}
      </button>
    </section>
  );
}
