import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useDiscover } from '../../DiscoverShell';
import { stageOf } from './derive';
import { PRESET_MODE } from './mock';
import type { PresetId } from './types';

/** The five stages in the sidebar's Display state control. */
export const HOME_STAGES: { id: PresetId; label: string }[] = [
  { id: 'notStarted', label: 'Not started' },
  { id: 'partial', label: 'Partly set up' },
  { id: 'firstWeek', label: 'First week' },
  { id: 'live', label: 'Live' },
  { id: 'issue', label: 'Issue' },
];

export function isHomeStage(value: string | null): value is PresetId {
  return HOME_STAGES.some((stage) => stage.id === value);
}

/** Dev tooling is on in `vite dev`, or anywhere with `?dev=1`. */
export function isDevHome(search = typeof window === 'undefined' ? '' : window.location.search): boolean {
  return import.meta.env.DEV || new URLSearchParams(search).get('dev') === '1';
}

/*
  Registers the five stages in the sidebar's Display state control and applies
  `?home=<stage>` once on mount. Call it from the Home page.
*/
export function useHomeDevStages() {
  const { home, overview, dispatchOverview, setWorkerStageControl } = useDiscover();
  const { search } = useLocation();
  const { mode, setMode } = home;
  const enabled = isDevHome(search);

  const current = stageOf(mode, overview);
  const currentLabel = HOME_STAGES.find((stage) => stage.id === current)?.label ?? current;

  useEffect(() => {
    if (!enabled) return undefined;
    setWorkerStageControl({
      currentId: current,
      currentLabel,
      stages: HOME_STAGES,
      select: (id) => {
        if (!isHomeStage(id)) return;
        setMode(PRESET_MODE[id]);
        dispatchOverview({ type: 'applyPreset', preset: id });
      },
    });
    return () => setWorkerStageControl(null);
  }, [enabled, current, currentLabel, setMode, dispatchOverview, setWorkerStageControl]);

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

  return { enabled, current };
}
