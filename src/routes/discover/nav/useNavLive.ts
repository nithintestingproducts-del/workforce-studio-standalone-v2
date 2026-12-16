import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { liveExampleState, workerLive, type StudioState, type WorkerId, useStudio } from '../../../lib/studio';
import { useDiscover } from '../DiscoverShell';
import { useStudioVariant, type StudioVariant } from '../overview-live/studioVariant';

/**
 * Whether the sidebar should show the live view. A worker that brings its own display state (Concierge, Knowledge Curator)
 * decides for its own pages; everywhere else the Studio's Setup / Live switch decides.
 */
export function useNavLive(): boolean {
  const { home, workerStageControl } = useDiscover();
  const onWorker = useLocation().pathname.startsWith('/discover/agents/');
  if (onWorker && workerStageControl) return workerStageControl.currentId !== 'setup';
  return home.mode === 'live';
}

/**
 * Which workers the Live demo leaves switched off. Metric: only Hardware Handler, so the numbers have most of the crew behind them.
 * Regular: the three specialists, so the page has a real plan to act on (three more to go live, three already working).
 */
// Both versions of the home show the same Studio: five live, three set up and waiting, so switching versions changes only the page.
export const DEMO_NOT_LIVE: Record<StudioVariant, WorkerId[]> = { metric: ['tr', 'sh', 'hh'], regular: ['tr', 'sh', 'hh'] };
const CREW_ORDER: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa', 'if'];

export function useDemoNotLive(): WorkerId[] {
  const [variant] = useStudioVariant();
  return DEMO_NOT_LIVE[variant];
}

/**
 * The Studio's state for the sidebar: the real one while setting up. In the Live demo the real state is the deployed example
 * (StudioSync loads it with the demo's switched-off workers left off), so deploying one of them shows up everywhere.
 */
export function useNavStudio(live: boolean): StudioState {
  const real = useStudio();
  const off = useDemoNotLive();
  if (!live) return real;
  if (real.liveWorkers.length > 0) return real;
  const example = liveExampleState();
  return { ...example, liveWorkers: example.liveWorkers.filter((id) => !off.includes(id)) };
}

/**
 * Whether this worker's own pages show it live. One rule: the worker has been deployed (it is in the Studio's live list), so a
 * worker that is in draft shows its setup steps and one that is live shows its numbers, in Setup and in the Live demo alike.
 * Concierge and Knowledge Curator can also be set to Live by their own display control.
 */
export function useWorkerLive(worker: WorkerId): boolean {
  const navLive = useNavLive();
  const real = useStudio();
  const deployed = workerLive(real, worker);
  return deployed || (navLive && (worker === 'wc' || worker === 'kc') && real.liveWorkers.length === 0);
}

/** The workers still to go live, and the ones already live, in crew order: whatever the Studio has deployed. */
export function useCrewSplit(): { live: WorkerId[]; notLive: WorkerId[] } {
  const real = useStudio();
  const off = useDemoNotLive();
  const key = real.liveWorkers.join();
  return useMemo(() => {
    const isLive = (id: WorkerId) => (real.liveWorkers.length > 0 ? workerLive(real, id) : !off.includes(id));
    return { live: CREW_ORDER.filter(isLive), notLive: CREW_ORDER.filter((id) => !isLive(id)) };
  }, [key, off]); // eslint-disable-line react-hooks/exhaustive-deps
}
