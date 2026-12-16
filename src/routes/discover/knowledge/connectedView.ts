import { useSyncExternalStore } from 'react';

/**
 * The two ways the Connected apps tab can show its apps, to compare side by side from the demo card.
 * `chips` (the default, for every worker): one chip for each connected app, all in view at once, with the search on the same row. Choosing a chip shows that app's whole card below it.
 * `cards`: every connected app as its own card, stacked, five items each. Still there to compare, from the demo card.
 */
export type ConnectedView = 'cards' | 'chips';
export const CONNECTED_VIEW_LABEL: Record<ConnectedView, string> = { chips: 'Chip version', cards: 'Cards' };
const KEY = 'studio-connected-view';
const listeners = new Set<() => void>();

const read = (): ConnectedView => {
  try { return window.localStorage.getItem(KEY) === 'cards' ? 'cards' : 'chips'; } catch { return 'chips'; }
};
let current: ConnectedView = typeof window === 'undefined' ? 'chips' : read();

export const setConnectedView = (next: ConnectedView) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** Chips unless the demo card says otherwise. Shared, so the demo card and the page always agree. */
export function useConnectedView(): [ConnectedView, (next: ConnectedView) => void] {
  const view = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [view, setConnectedView];
}
