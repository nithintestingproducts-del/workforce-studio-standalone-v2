import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { scenes } from './story.config';

/*
  One timeline drives everything: the current scene plus progress (0 to 1)
  through it. Scenes render as a pure function of (scene, progress), so the
  scrubber can land anywhere and the picture is always correct.

  There is exactly one clock: a requestAnimationFrame loop that dispatches
  TICK while playing. No setTimeouts anywhere else.
*/

export type TimelineState = {
  scene: number;
  progress: number;
  playing: boolean;
};

export type TimelineAction =
  | { type: 'TICK'; dtMs: number }
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'TOGGLE' }
  | { type: 'NEXT' }
  | { type: 'PREV' }
  | { type: 'REPLAY' }
  | { type: 'SEEK'; scene: number; progress?: number }
  | { type: 'SEEK_GLOBAL'; ms: number };

const last = scenes.length - 1;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Where each scene starts on the global clock, in ms. */
export const sceneStarts: number[] = scenes.reduce<number[]>((starts, _scene, index) => {
  starts.push(index === 0 ? 0 : starts[index - 1] + scenes[index - 1].durationMs);
  return starts;
}, []);

export const totalMs = sceneStarts[last] + scenes[last].durationMs;

export function toGlobalMs(state: Pick<TimelineState, 'scene' | 'progress'>) {
  return sceneStarts[state.scene] + state.progress * scenes[state.scene].durationMs;
}

export function fromGlobalMs(ms: number): Pick<TimelineState, 'scene' | 'progress'> {
  const t = clamp(ms, 0, totalMs);
  let scene = 0;
  while (scene < last && t >= sceneStarts[scene + 1]) scene += 1;
  return { scene, progress: clamp((t - sceneStarts[scene]) / scenes[scene].durationMs, 0, 1) };
}

export function timelineReducer(state: TimelineState, action: TimelineAction): TimelineState {
  switch (action.type) {
    case 'TICK': {
      if (!state.playing) return state;
      const next = toGlobalMs(state) + action.dtMs;
      if (next >= totalMs) return { scene: last, progress: 1, playing: false };
      return { ...fromGlobalMs(next), playing: true };
    }
    case 'PLAY':
      // Pressing play at the very end starts over.
      if (state.scene === last && state.progress >= 1) return { scene: 0, progress: 0, playing: true };
      return { ...state, playing: true };
    case 'PAUSE':
      return { ...state, playing: false };
    case 'TOGGLE':
      return timelineReducer(state, { type: state.playing ? 'PAUSE' : 'PLAY' });
    case 'NEXT':
      return { ...state, scene: Math.min(last, state.scene + 1), progress: 0 };
    case 'PREV':
      // Like a media player: the first press rewinds the scene, the next goes back one.
      if (state.progress > 0.15) return { ...state, progress: 0 };
      return { ...state, scene: Math.max(0, state.scene - 1), progress: 0 };
    case 'REPLAY':
      return { scene: 0, progress: 0, playing: true };
    case 'SEEK':
      return { ...state, scene: clamp(action.scene, 0, last), progress: clamp(action.progress ?? 0, 0, 1) };
    case 'SEEK_GLOBAL':
      return { ...state, ...fromGlobalMs(action.ms) };
    default:
      return state;
  }
}

/**
 * Standalone only: ?scene=3&t=0.5 opens paused at that point. Used for
 * deterministic screenshots and for linking straight to a scene. Embedded
 * copies ignore the URL, which belongs to the host app.
 */
function initialState(fromUrl: boolean): TimelineState {
  const params = fromUrl ? new URLSearchParams(window.location.search) : null;
  const sceneParam = params?.get('scene') ?? null;
  if (sceneParam === null) return { scene: 0, progress: 0, playing: true };
  return {
    scene: clamp(Number(sceneParam) || 0, 0, last),
    progress: clamp(Number(params?.get('t') ?? 0) || 0, 0, 1),
    playing: false,
  };
}

export function useTimeline({ fromUrl = false }: { fromUrl?: boolean } = {}) {
  const [state, dispatch] = useReducer(timelineReducer, fromUrl, initialState);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (!state.playing) return;
    let previous = performance.now();
    const loop = (now: number) => {
      // Cap dt so a backgrounded tab does not skip whole scenes on return.
      dispatch({ type: 'TICK', dtMs: Math.min(now - previous, 64) });
      previous = now;
      frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [state.playing]);

  const actions = useMemo(
    () => ({
      toggle: () => dispatch({ type: 'TOGGLE' }),
      play: () => dispatch({ type: 'PLAY' }),
      pause: () => dispatch({ type: 'PAUSE' }),
      next: () => dispatch({ type: 'NEXT' }),
      prev: () => dispatch({ type: 'PREV' }),
      replay: () => dispatch({ type: 'REPLAY' }),
      seek: (scene: number, progress = 0) => dispatch({ type: 'SEEK', scene, progress }),
      seekGlobal: (ms: number) => dispatch({ type: 'SEEK_GLOBAL', ms }),
    }),
    [],
  );

  const globalMs = useCallback(() => toGlobalMs(state), [state]);

  return { state, actions, globalMs };
}

/** 0 to 1 progress through a window [from, to] of a scene's own progress. */
export function phase(progress: number, from: number, to: number) {
  if (to <= from) return progress >= to ? 1 : 0;
  return clamp((progress - from) / (to - from), 0, 1);
}
