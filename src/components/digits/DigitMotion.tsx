import { useEffect, useState } from 'react';
// The engine is Johnny's compiled code, kept exactly as it was; this file is the only way the app talks to it.
// @ts-expect-error: plain JS module with no types.
import { DigitEngine, DIGITS, DEFAULT_MODIFIERS, EXPRESSION_TUNING } from './engine.js';

/**
 * Every expression the engine knows, by the name the product uses. "Neutral" is the resting idle. Pick the one that says what the worker is
 * doing or how it feels about it: a task (thinking, working, uploading...), or an emotion (happy when done, proud when published...).
 */
export type DigitExpression =
  | 'default' | 'attentive' | 'greet' | 'sleepy'
  | 'thinking' | 'processing' | 'working' | 'uploading' | 'error' | 'dizzy' | 'finished'
  | 'surprised' | 'excited' | 'happy' | 'laughing' | 'angry' | 'sad' | 'scared' | 'confused' | 'curious' | 'suspicious' | 'proud' | 'shy'
  | 'unimpressed' | 'annoyed';

/** The five Digits the engine draws, by the slugs the app already uses. */
const ENGINE_ID: Record<string, string> = {
  concierge: 'workplace-concierge',
  'ticket-resolver': 'ticket-resolver',
  'knowledge-curator': 'knowledge-curator',
  'hardware-handler': 'hardware-handler',
  'software-handler': 'software-handler',
};

type Agent = { id: string };
const agentOf = (slug: string): Agent | undefined => (DIGITS as Agent[]).find((a) => a.id === ENGINE_ID[slug]);

/** Whether a Digit slug has a moving character. */
export const hasDigitMotion = (slug: string | undefined): boolean => Boolean(slug && agentOf(slug));

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const change = () => setReduced(query.matches);
    query.addEventListener?.('change', change);
    return () => query.removeEventListener?.('change', change);
  }, []);
  return reduced;
}

/**
 * One Digit, alive. In the product it runs in Simple mode (subtle, no chaos) with each expression's own tuning; Lively is for surfaces
 * outside the product. `still` holds the resting pose with no motion (the same drawing, so a still Digit and a moving one match).
 * `play` replays a one-off expression (greet, happy, proud...) when it changes.
 */
export function DigitMotion({ slug, size, expression = 'default', mode = 'simple', still = false, play = 0 }: { slug: string; size: number; expression?: DigitExpression; mode?: 'simple' | 'lively'; still?: boolean; play?: number }) {
  const reduced = usePrefersReducedMotion();
  const agent = agentOf(slug);
  // Server render and tests have no DOM to parse the art with: nothing is drawn there.
  if (!agent || typeof DOMParser === 'undefined') return null;
  const modifiers = (EXPRESSION_TUNING as Record<string, unknown>)[expression] ?? DEFAULT_MODIFIERS;
  return <DigitEngine agent={agent} state={expression} playToken={play} modifiers={modifiers} motionMode={mode} sizePx={size} reducedMotion={still || reduced} />;
}
