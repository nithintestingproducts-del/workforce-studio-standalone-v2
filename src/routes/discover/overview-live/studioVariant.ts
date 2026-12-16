import { useSyncExternalStore } from 'react';

/** The two pages the Studio can open on once it is live: a plain Regular page with what to do next, or the Metric page with the numbers. */
export type StudioVariant = 'regular' | 'metric';
export const STUDIO_VARIANT_LABEL: Record<StudioVariant, string> = { regular: 'Regular', metric: 'Metric' };
const KEY = 'studio-live-variant';
const listeners = new Set<() => void>();

/** Always Regular: the demo card no longer offers the Metric page. */
const read = (): StudioVariant => 'regular';
let current: StudioVariant = typeof window === 'undefined' ? 'regular' : read();

export const setStudioVariant = (next: StudioVariant) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** Regular unless the demo card says otherwise. Shared, so the card and the landing page always agree. */
export function useStudioVariant(): [StudioVariant, (next: StudioVariant) => void] {
  const variant = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [variant, setStudioVariant];
}
