import { useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useDiscover, type WorkerStageControl } from '../../DiscoverShell';
import type { HomeMode } from '../studio';
import { stageOf } from './derive';
import { PRESET_MODE } from './mock';
import type { OverviewState, PresetId } from './types';

type Stage = { id: PresetId; label: string };

/** The two states the demo card offers everywhere: Setup (before go-live) and Live. Issue is no longer offered. */
export const HOME_STAGES: Stage[] = [
  { id: 'notStarted', label: 'Setup' },
  { id: 'live', label: 'Live' },
];

export function isHomeStage(value: string | null): value is PresetId {
  return HOME_STAGES.some((stage) => stage.id === value);
}

/** Dev tooling is on in `vite dev`, or anywhere with `?dev=1`. */
export function isDevHome(search = typeof window === 'undefined' ? '' : window.location.search): boolean {
  return import.meta.env.DEV || new URLSearchParams(search).get('dev') === '1';
}

/** Which listed stage the page is in. First week is no longer a state of its own, so it reads as Live. */
export function currentStage(mode: HomeMode, overview: OverviewState): PresetId {
  if (mode === 'pre') return 'notStarted';
  const stage = stageOf(mode, overview);
  return stage === 'firstWeek' ? 'live' : stage;
}

/** The state control for every page that is not a worker page. Pure: the hook below wires it up. */
export function experienceControl(args: {
  mode: HomeMode;
  overview: OverviewState;
  setMode: (mode: HomeMode) => void;
  applyPreset: (preset: PresetId) => void;
}): WorkerStageControl {
  const { mode, overview, setMode, applyPreset } = args;
  const stages = HOME_STAGES;
  const current = currentStage(mode, overview);
  return {
    currentId: current,
    currentLabel: stages.find((stage) => stage.id === current)?.label ?? current,
    stages,
    select: (id) => {
      if (!stages.some((stage) => stage.id === id)) return;
      const preset = id as PresetId;
      setMode(PRESET_MODE[preset]);
      applyPreset(preset);
    },
  };
}

/*
  The state control outside worker pages. It reads and writes home.mode (kept in
  DiscoverShell), so the choice survives moving between pages.
*/
export function useExperienceControl(): WorkerStageControl {
  const { home, overview, dispatchOverview } = useDiscover();
  const { mode, setMode } = home;
  return useMemo(
    () =>
      experienceControl({
        mode,
        overview,
        setMode,
        applyPreset: (preset) => dispatchOverview({ type: 'applyPreset', preset }),
      }),
    [mode, overview, setMode, dispatchOverview],
  );
}

/** Applies `?home=<stage>` once on mount (dev only). Call it from the Home page. */
export function useHomeDevStages() {
  const { home, overview, dispatchOverview } = useDiscover();
  const { search } = useLocation();
  const { mode, setMode } = home;
  const enabled = isDevHome(search);

  const applied = useRef(false);
  useEffect(() => {
    if (!enabled || applied.current) return;
    applied.current = true;
    const stage = new URLSearchParams(search).get('home');
    if (!isHomeStage(stage)) return;
    setMode(PRESET_MODE[stage]);
    dispatchOverview({ type: 'applyPreset', preset: stage });
    // Runs once on mount; later query changes are the dev's own clicks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { enabled, current: currentStage(mode, overview) };
}
