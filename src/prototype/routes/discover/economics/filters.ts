import { useSyncExternalStore } from 'react';

/**
 * Economics filters beside the period. Workspace is fixed to IT (the only workspace live today), so it
 * is shown read-only rather than as a choice. EXAMPLE channel options; they do not change the mock
 * numbers yet.
 */
export const CHANNELS = ['All', 'Slack', 'Teams', 'Portal'];

type State = { channel: string };
let state: State = { channel: CHANNELS[0] };
const listeners = new Set<() => void>();

export function setFilters(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Shared by the crew page and the worker pages, so a filter set on one carries to the other. */
export function useFilters(): State {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => state,
    () => state,
  );
}
