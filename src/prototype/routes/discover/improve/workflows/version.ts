import { useSyncExternalStore } from 'react';

/**
 * Which Improve the demo shows.
 * V1 is the first cut: Improve and Workflow Automator are not connected, so a recommendation shows its steps and sends you to Workflow Automator
 * (or the Knowledge base) to build it yourself. Nothing is measured afterwards, so there is no time won back.
 * V2 is the full experience: Improve drafts the workflow or article, tracks it, and counts the time it gives back.
 */
export type ImproveVersion = 'v1' | 'v2';
export const IMPROVE_VERSION_LABEL: Record<ImproveVersion, string> = { v1: 'V1', v2: 'V2' };
const KEY = 'improve.version';
const listeners = new Set<() => void>();

const read = (): ImproveVersion => {
  try {
    return window.localStorage.getItem(KEY) === 'v2' ? 'v2' : 'v1';
  } catch {
    return 'v1';
  }
};
let current: ImproveVersion = typeof window === 'undefined' ? 'v1' : read();

export const setImproveVersion = (next: ImproveVersion) => {
  current = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* the choice just is not remembered */
  }
  listeners.forEach((listener) => listener());
};

/** For code that is not a component. */
export const isImproveV1 = () => current === 'v1';

export function useImproveVersion(): [ImproveVersion, (next: ImproveVersion) => void] {
  const version = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
      };
    },
    () => current,
    () => current,
  );
  return [version, setImproveVersion];
}
