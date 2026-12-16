import { createContext, useContext, type CSSProperties } from 'react';
import { cubicBezier } from 'motion';
import { phase } from './timeline';

/*
  The explainer's one motion vocabulary. Everything eases out.

  Scenes are pure functions of their progress, so most motion here is an eased
  function of time rather than a fire-and-forget animation. That keeps every
  frame seekable from the scrubber: drag back and the picture rewinds exactly.

  Timings are in milliseconds of scene time, so they read like a storyboard
  ("the toast enters at 2.7s for 450ms") and do not change if a scene's total
  duration is retuned in the config.
*/

/** Strong ease-out: fast start, long soft landing. Used for every enter and settle. */
export const easeOut = cubicBezier(0.23, 1, 0.32, 1);
/** For things travelling across the screen, so they leave and arrive gently. */
export const easeInOut = cubicBezier(0.77, 0, 0.175, 1);

/** Durations from the story-motion skill. */
export const DUR = {
  enter: 520,
  exit: 300,
  crossfade: 700,
  reducedFade: 300,
  stagger: 80,
  /** Minimum time a status (Received, Working, Done) stays readable. */
  statusHold: 500,
};

/** Reduced motion travels through context, so every scene can read it without prop drilling. */
export const ReduceContext = createContext(false);
export const useReduce = () => useContext(ReduceContext);

/** Eased 0 to 1 through a window of scene time. */
export function at(progress: number, sceneMs: number, startMs: number, durationMs: number, ease = easeOut) {
  return ease(phase(progress * sceneMs, startMs, startMs + durationMs));
}

/** Linear interpolation. */
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/**
 * An eased entrance: opacity 0 to 1 with a short rise (or a scale-up from
 * `scaleFrom`). Under reduced motion it is the same timing as a pure fade.
 */
export function enter(
  t: number,
  reduce: boolean,
  { rise = 16, scaleFrom = 1, x = 0 }: { rise?: number; scaleFrom?: number; x?: number } = {},
): CSSProperties {
  if (reduce) return { opacity: t };
  const scale = mix(scaleFrom, 1, t);
  return {
    opacity: t,
    transform: `translate(${mix(x, 0, t)}px, ${mix(rise, 0, t)}px)${scale !== 1 ? ` scale(${scale})` : ''}`,
  };
}

/** Stagger helper: the start time of item `index` in a list that begins at `startMs`. */
export const staggerAt = (startMs: number, index: number, step = DUR.stagger) => startMs + index * step;
