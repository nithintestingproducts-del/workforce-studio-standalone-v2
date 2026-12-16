import { useCallback, useMemo } from 'react';
import { useAssumptions } from '../../../../lib/roi/store';
import { useDiscover } from '../../DiscoverShell';
import { track } from './analytics';
import {
  appsView,
  crewStateOf,
  helpView,
  issuesView,
  nudgeHours,
  openNudges,
  resultsView,
  skippedApps,
  workersView,
} from './derive';
import { APPS, FIRST_WEEK, GROW, NUDGE_TOAST, OUTCOMES, PRESET_MODE, TOAST, USER } from './mock';
import type { AppId, NudgeId, Period, PresetId } from './types';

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
    apps: appsView(overview),
    skippedApps: skippedApps(overview),
    /** After launch, measured, for a period (defaults to the one selected). */
    results: (period: Period = overview.period) => resultsView(period, assumptions),
    period: overview.period,
    rate,
    workers: workersView(overview, assumptions),
    nudges,
    nudgeHours: nudgeHours(nudges),
    issues: issuesView(overview),
    help: helpView(),
    firstWeek: FIRST_WEEK,
    outcomes: OUTCOMES,
    grow: GROW,
    toast: TOAST,
    nudgeToast: NUDGE_TOAST,
    // Mutators
    connectApp,
    actNudge,
    undoNudge,
    reconnect,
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
