import { useCallback, useMemo } from 'react';
import { useAssumptions } from '../../../../lib/roi/store';
import { useDiscover } from '../../DiscoverShell';
import { track } from './analytics';
import {
  appsView,
  crewStateOf,
  estimateView,
  helpView,
  issuesView,
  nextStep,
  nudgeHours,
  openNudges,
  progressPct,
  resultsView,
  skippedApps,
  stepsView,
  workersView,
} from './derive';
import { CREW_REQUESTS } from '../../../onboarding/tour/crewSavings';
import { APPS, FIRST_WEEK, FIT, GROW, LAUNCH_SUMMARY, NUDGE_TOAST, OUTCOMES, PRESET_MODE, TOAST, USER } from './mock';
import type { AppId, NudgeId, Period, PresetId, StepId } from './types';

export * from './derive';

function connectDelay() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800;
}

/*
  The one source for the Home page. Components get props from here and never
  read mock data themselves, so an API can replace mock.ts without touching them.
  crewState comes from home.mode ('pre' is notStarted, 'live' is live).
*/
export function useHomeOverview() {
  const { home, overview, dispatchOverview } = useDiscover();
  const { mode, setMode } = home;

  const state = crewStateOf(mode);
  const assumptions = useAssumptions();
  const { rate } = assumptions;
  const nudges = useMemo(() => openNudges(overview, rate), [overview, rate]);

  const completeStep = useCallback(
    (id: StepId) => {
      dispatchOverview({ type: 'completeStep', id });
      track({ name: 'setup_step_opened', step: id });
    },
    [dispatchOverview],
  );

  const undoStep = useCallback((id: StepId) => dispatchOverview({ type: 'undoStep', id }), [dispatchOverview]);

  /** Runs the connect flow (a short pause, none under reduced motion). Resolves with the app's name once connected. */
  const connectApp = useCallback(
    (id: AppId) => {
      if (overview.busyApp) return Promise.resolve(null);
      dispatchOverview({ type: 'connectStart', id });
      return new Promise<string | null>((resolve) => {
        window.setTimeout(() => {
          dispatchOverview({ type: 'connectDone', id });
          track({ name: 'app_connected', app: id, from: 'home' });
          resolve(APPS.find((app) => app.id === id)?.name ?? null);
        }, connectDelay());
      });
    },
    [dispatchOverview, overview.busyApp],
  );

  const actNudge = useCallback(
    (id: NudgeId) => {
      dispatchOverview({ type: 'actNudge', id });
      track({ name: 'nudge_acted', id });
    },
    [dispatchOverview],
  );

  const undoNudge = useCallback((id: NudgeId) => dispatchOverview({ type: 'undoNudge', id }), [dispatchOverview]);
  const reconnect = useCallback(() => dispatchOverview({ type: 'reconnect' }), [dispatchOverview]);

  const startCrew = useCallback(() => {
    setMode('live');
    dispatchOverview({ type: 'start' });
    track({ name: 'crew_started' });
  }, [dispatchOverview, setMode]);

  const setPeriod = useCallback(
    (period: Period) => {
      dispatchOverview({ type: 'setPeriod', period });
      track({ name: 'period_changed', days: Number(period) });
    },
    [dispatchOverview],
  );

  return {
    // Data
    state,
    phase: overview.phase,
    user: USER,
    steps: stepsView(overview),
    progressPct: progressPct(overview),
    nextStep: nextStep(overview),
    apps: appsView(overview),
    skippedApps: skippedApps(overview),
    /** Before launch, unrounded. */
    estimate: estimateView(rate, assumptions.hoursPerMonth),
    /** After launch, measured, for a period (defaults to the one selected). */
    results: (period: Period = overview.period) => resultsView(period, assumptions),
    period: overview.period,
    rate,
    /** IT requests last month that the estimate ran over. */
    requestCount: CREW_REQUESTS,
    workers: workersView(overview, assumptions),
    nudges,
    nudgeHours: nudgeHours(nudges),
    issues: issuesView(overview),
    help: helpView(),
    firstWeek: FIRST_WEEK,
    fit: FIT,
    outcomes: OUTCOMES,
    grow: GROW,
    launch: LAUNCH_SUMMARY,
    toast: TOAST,
    nudgeToast: NUDGE_TOAST,
    // Mutators
    completeStep,
    undoStep,
    connectApp,
    actNudge,
    undoNudge,
    reconnect,
    startCrew,
    setPeriod,
    /** Dev only: jump to a preset (sets home.mode too). */
    applyPreset: useCallback(
      (preset: PresetId) => {
        setMode(PRESET_MODE[preset]);
        dispatchOverview({ type: 'applyPreset', preset });
      },
      [dispatchOverview, setMode],
    ),
  };
}

export type HomeOverview = ReturnType<typeof useHomeOverview>;
