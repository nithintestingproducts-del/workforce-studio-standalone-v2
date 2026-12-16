import type { Transition, Variants } from 'motion/react';

/*
  One easing vocabulary for the whole onboarding.
  The built-in CSS easings are too weak to read as intentional, so these are
  stronger custom curves. ease-in is left out on purpose: it delays the first
  frame, and the first frame is the moment the eye is on.
*/
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

/** Entering and exiting use ease-out, and the exit is shorter than the enter. */
export const enter: Transition = { duration: 0.28, ease: EASE_OUT };
export const exit: Transition = { duration: 0.16, ease: EASE_OUT };

/** Things that move or morph in place on screen. */
export const move: Transition = { duration: 0.32, ease: EASE_IN_OUT };

/** For elements that should feel alive rather than timed (switches, tokens). */
export const alive: Transition = { type: 'spring', duration: 0.5, bounce: 0.18 };

export { useReducedMotion } from 'motion/react';

/**
 * Direction-aware step transition. The small blur bridges the two states so a
 * crossfade reads as one surface changing, not two sheets overlapping.
 * Only transform, opacity and filter animate.
 */
export function stepVariants(reduce: boolean | null): Variants {
  if (reduce) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.12 } },
      exit: { opacity: 0, transition: { duration: 0.1 } },
    };
  }

  return {
    initial: (dir: number) => ({
      opacity: 0,
      transform: `translateX(${dir >= 0 ? 28 : -28}px)`,
      filter: 'blur(6px)',
    }),
    animate: { opacity: 1, transform: 'translateX(0px)', filter: 'blur(0px)', transition: enter },
    exit: (dir: number) => ({
      opacity: 0,
      transform: `translateX(${dir >= 0 ? -20 : 20}px)`,
      filter: 'blur(4px)',
      transition: exit,
    }),
  };
}

/** A group whose children enter in sequence. Short delays: stagger is decoration. */
export function staggerParent(reduce: boolean | null, delay = 0.04): Variants {
  return {
    initial: {},
    animate: { transition: reduce ? {} : { staggerChildren: delay, delayChildren: 0.03 } },
  };
}

export function staggerChild(reduce: boolean | null): Variants {
  if (reduce) {
    return { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.15 } } };
  }
  return {
    initial: { opacity: 0, transform: 'translateY(10px)' },
    animate: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.34, ease: EASE_OUT } },
  };
}
