import { useSyncExternalStore } from 'react';

/*
  "Show as references": whether a file or website appears as a source under the worker's answers. On unless someone turns it off,
  per worker and per item, and kept in the browser like the other demo choices.
*/
const KEY = 'studio-knowledge-no-references';
const listeners = new Set<() => void>();
const read = (): string[] => { try { return JSON.parse(window.localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } };
let off: string[] = typeof window === 'undefined' ? [] : read();

const keyOf = (worker: string, item: string) => `${worker}|${item}`;

export function setReference(worker: string, item: string, on: boolean) {
  const key = keyOf(worker, item);
  off = on ? off.filter((k) => k !== key) : [...new Set([...off, key])];
  try { window.localStorage.setItem(KEY, JSON.stringify(off)); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
}

/** `isOn(item)` says whether the item shows as a reference for this worker; `set` changes it. */
export function useReferences(worker: string) {
  const snap = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => off, () => off);
  return { isOn: (item: string) => !snap.includes(keyOf(worker, item)), set: (item: string, on: boolean) => setReference(worker, item, on) };
}
