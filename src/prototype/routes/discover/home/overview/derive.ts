/*
  Pure derive functions for Home. They take the overview slice (and the mock
  data) and return view data, so the API can replace the mock later and tests
  can run without React.
*/
import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../../../../lib/roi/config';
import { PERIODS } from '../../../../lib/roi/periods';
import { crewValue, type CrewValue } from '../../../../lib/roi/value';
import { crewEstimate, DEFAULT_CREW, type CrewEstimate } from '../../../onboarding/tour/crewSavings';
import type { HomeMode } from '../studio';
import {
  APPS,
  CREW_RESULTS,
  HELP,
  HELP_AFTER,
  HELP_BEFORE,
  ISSUES,
  NUDGES,
  STEPS,
} from './mock';
import type {
  AppDef,
  AppId,
  CrewState,
  HelpArticle,
  NudgeDef,
  OverviewState,
  Period,
  PresetId,
  SetupStepDef,
  WorkerId,
} from './types';

export function crewStateOf(mode: HomeMode): CrewState {
  return mode === 'pre' ? 'notStarted' : 'live';
}

/* ---- Setup ---------------------------------------------------------------------- */

export type StepView = SetupStepDef & { done: boolean; index: number };

export function stepsView(state: OverviewState): StepView[] {
  return STEPS.map((step, index) => ({ ...step, index, done: state.steps[step.id] }));
}

export function progressPct(state: OverviewState): number {
  const done = STEPS.filter((step) => state.steps[step.id]).length;
  return Math.round((done / STEPS.length) * 100);
}

export function nextStep(state: OverviewState): SetupStepDef | null {
  return STEPS.find((step) => !state.steps[step.id]) ?? null;
}

/** "Set up Ticket Resolver" for a worker, "Open Library" for a page. */
export function stepCta(step: SetupStepDef): string {
  return `${step.kind === 'worker' ? 'Set up' : 'Open'} ${step.target}`;
}

/* ---- Apps ----------------------------------------------------------------------- */

export type AppView = AppDef & { connected: boolean; busy: boolean; waiting: number };

/** Workflows of an app that are still waiting for it. */
export function waitingWorkflows(state: OverviewState, id: AppId): number {
  const app = APPS.find((item) => item.id === id);
  return app ? app.workflows.filter((wf) => !state.unblocked[wf]).length : 0;
}

export function appsView(state: OverviewState): AppView[] {
  return APPS.map((app) => ({
    ...app,
    connected: state.apps[app.id],
    busy: state.busyApp === app.id,
    waiting: waitingWorkflows(state, app.id),
  }));
}

/** Apps the admin skipped: not core, not connected. */
export function skippedApps(state: OverviewState): AppView[] {
  return appsView(state).filter((app) => !app.core && !app.connected);
}

/* ---- Nudges --------------------------------------------------------------------- */

export type NudgeView = NudgeDef & { rank: number; dollars: number };

/** Open nudges, ranked by hours. A done nudge, or one whose app is already connected, is not open. */
export function openNudges(state: OverviewState, rate = DEFAULT_ASSUMPTIONS.rate): NudgeView[] {
  return NUDGES.filter((nudge) => !state.nudged[nudge.id] && !(nudge.id === 'wd' && state.apps.wd))
    .sort((a, b) => b.hours - a.hours)
    .map((nudge, index) => ({ ...nudge, rank: index + 1, dollars: nudge.hours * rate }));
}

export function nudgeHours(nudges: { hours: number }[]): number {
  return nudges.reduce((sum, nudge) => sum + nudge.hours, 0);
}

/** The Improve badge in the nav. Only counts once the crew is live. */
export function improveBadge(mode: HomeMode, state: OverviewState): number {
  return mode === 'live' ? openNudges(state).length : 0;
}

/* ---- Issues --------------------------------------------------------------------- */

export type IssueView = {
  app: AppId;
  appName: string;
  worker: WorkerId;
  workerName: string;
  title: string;
  message: string;
  cta: string;
};

export function issuesView(state: OverviewState): IssueView[] {
  if (!state.issue) return [];
  const issue = ISSUES[state.issue];
  if (!issue) return [];
  return [
    {
      app: issue.app,
      appName: issue.appName,
      worker: issue.worker,
      workerName: issue.workerName,
      title: 'One connection needs attention',
      message: `${issue.appName} expired ${issue.ago} ago. ${issue.workerName} still ${issue.stillWorks}, but ${issue.broken}.`,
      cta: 'Reconnect',
    },
  ];
}

/* ---- Numbers -------------------------------------------------------------------- */

/** Before launch: an estimate. Unrounded; round at display. */
export function estimateView(
  rate = DEFAULT_ASSUMPTIONS.rate,
  hoursPerMonth = DEFAULT_ASSUMPTIONS.hoursPerMonth,
): CrewEstimate {
  return crewEstimate(DEFAULT_CREW, rate, hoursPerMonth);
}

export type ResultsView = CrewValue & { label: string; compare: string };

/** After launch: measured figures for a period, from the shared engine. Pass the saved assumptions. */
export function resultsView(period: Period, assumptions: Assumptions = DEFAULT_ASSUMPTIONS): ResultsView {
  const meta = PERIODS[period];
  return { ...crewValue(period, assumptions), label: meta.label, compare: meta.compare };
}

export type WorkerCardView = {
  id: WorkerId;
  name: string;
  hours: number;
  /** Whole percent of the crew's hours. */
  sharePct: number;
  volume: string;
  quality: string;
  monthlyCost: number;
  status: 'live' | 'limits';
  statusLabel: 'Live' | 'Live · with limits';
};

/** One card per worker for the period. The worker named by an open issue reads "Live · with limits". */
export function workersView(state: OverviewState, assumptions: Assumptions = DEFAULT_ASSUMPTIONS): WorkerCardView[] {
  const results = resultsView(state.period, assumptions);
  const limited = state.issue ? ISSUES[state.issue]?.worker : undefined;
  return CREW_RESULTS.map((worker) => {
    const value = results.workers.find((item) => item.id === worker.id);
    const status = limited === worker.id ? 'limits' : 'live';
    return {
      id: worker.id,
      name: worker.name,
      hours: value?.hours ?? 0,
      sharePct: results.hours ? Math.round(((value?.hours ?? 0) / results.hours) * 100) : 0,
      volume: worker.volume,
      quality: worker.quality,
      monthlyCost: assumptions.costs[worker.id],
      status,
      statusLabel: status === 'limits' ? 'Live · with limits' : 'Live',
    };
  });
}

/* ---- Help ----------------------------------------------------------------------- */

export function helpView(): { all: HelpArticle[]; before: HelpArticle[]; after: HelpArticle[] } {
  const pick = (ids: number[]) => ids.map((id) => HELP[id]).filter((article): article is HelpArticle => Boolean(article));
  return { all: HELP, before: pick(HELP_BEFORE), after: pick(HELP_AFTER) };
}

/* ---- Dev stages ----------------------------------------------------------------- */

/** Which preset the current state matches, for the sidebar's Display state control. */
export function stageOf(mode: HomeMode, state: OverviewState): PresetId {
  if (mode === 'pre') return STEPS.every((step) => !state.steps[step.id]) ? 'notStarted' : 'partial';
  if (state.issue) return 'issue';
  return state.phase === 'firstWeek' ? 'firstWeek' : 'live';
}
