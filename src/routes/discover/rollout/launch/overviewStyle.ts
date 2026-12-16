import { useSyncExternalStore } from 'react';

/** The two ways the Studio Overview can open: the one-button Simplest, or the list of goals to pick from. */
export type OverviewStyle = 'simple' | 'goals';
const KEY = 'studio-overview-style';
const listeners = new Set<() => void>();

/** Always Simplest for now: the demo no longer offers Goal-based. */
const read = (): OverviewStyle => 'simple';
let current: OverviewStyle = typeof window === 'undefined' ? 'simple' : read();

export const setOverviewStyle = (next: OverviewStyle) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** Always Simplest. Shared, so the demo card and the Overview always agree. */
export function useOverviewStyle(): [OverviewStyle, (next: OverviewStyle) => void] {
  const style = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [style, setOverviewStyle];
}
