import { useSyncExternalStore } from 'react';

/**
 * The two states Knowledge Curator's Recommendations can be in, to show side by side from the demo card.
 * `good`: the customer already has a good knowledge base, so it recommends what to add, edit, merge or fix (what the page has always shown).
 * `bootstrapping`: the customer has a low or no knowledge base, so it proposes a whole structure drafted from past tickets, to publish at once.
 */
export type KbState = 'good' | 'bootstrapping';
export const KB_STATE_LABEL: Record<KbState, string> = { good: 'Good KB', bootstrapping: 'Bootstrapping' };
const KEY = 'studio-kb-state';
const listeners = new Set<() => void>();

const read = (): KbState => {
  try { return window.localStorage.getItem(KEY) === 'bootstrapping' ? 'bootstrapping' : 'good'; } catch { return 'good'; }
};
let current: KbState = typeof window === 'undefined' ? 'good' : read();

export const setKbState = (next: KbState) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** Good KB unless the demo card says otherwise. Shared, so the demo card and the page always agree. */
export function useKbState(): [KbState, (next: KbState) => void] {
  const state = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [state, setKbState];
}
