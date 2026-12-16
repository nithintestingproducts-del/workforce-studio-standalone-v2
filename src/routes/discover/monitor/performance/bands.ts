import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from '../shared';
import { DEFAULT_BANDS, type ItemType } from './data';

/** The build's `Dd` store: the score bands a manager sets, shared by every score chip on the page. Saved to `perf:bands`. */
export type Bands = Record<ItemType, [number, number]>;

let bands: Bands = { ...DEFAULT_BANDS, ...readStored<Partial<Bands>>('bands', {}) } as Bands;
const subs = new Set<() => void>();

export const getBands = () => bands;

export function saveBands(next: Bands) {
  bands = next;
  writeStored('bands', next);
  subs.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
};

/** `qu`: re-render when the bands change. */
export const useBands = () => useSyncExternalStore(subscribe, getBands, getBands);

/** `Hw`: [needs-improvement-below, on-target-from] for one type, or the average of incidents, requests and conversations. */
export function bandsFor(type?: string): [number, number] {
  if (type) return bands[type as ItemType];
  const t = [bands.incident, bands.request, bands.conversation];
  return [t.reduce((s, r) => s + r[0], 0) / 3, t.reduce((s, r) => s + r[1], 0) / 3];
}
