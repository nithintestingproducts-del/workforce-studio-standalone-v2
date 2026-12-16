/*
  One module-level store for the Setup Overview, read with useSyncExternalStore
  (same shape as lib/roi/store.ts). It lives for the session, so the state
  survives moving between pages and resets on reload.

  Loading is simulated so the UI can show skeletons and an error with a retry:
    startLoad(reduced, fail)  first load. 'loading' then 'ready' after SETUP_LOAD_MS
                              (0 under reduced motion). With fail=true it ends in 'error'.
    retry(reduced)            from 'error', loads again and always succeeds.
  The page asks for a failing first load with the query param ?setup=error
  (read in useOverviewSetup). Tests pass fail=true to startLoad directly.
*/
import { useSyncExternalStore } from 'react';
import { isConfigId } from './derive';
import { CONFIG, REPLAY_MS, REPLAY_TICKETS, SETUP_LOAD_MS, TOAST_MS } from './mock';
import type { ConfigId, LoadState, SetupSnapshot, SetupState } from './types';

export { REPLAY_MS, SETUP_LOAD_MS, TOAST_MS };

function initialState(): SetupState {
  return {
    ticketIndex: 0,
    replayRun: 'idle',
    replayKey: 0,
    config: Object.fromEntries(CONFIG.map((item) => [item.id, false])) as Record<ConfigId, boolean>,
  };
}

let snapshot: SetupSnapshot = { state: initialState(), loadState: 'loading', toast: null };
let loadTimer: ReturnType<typeof setTimeout> | null = null;
let replayTimer: ReturnType<typeof setTimeout> | null = null;
let toastTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSnapshot = (): SetupSnapshot => snapshot;
export const useSetupSnapshot = (): SetupSnapshot => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

function commit(next: SetupSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

const patchState = (patch: Partial<SetupState>) => commit({ ...snapshot, state: { ...snapshot.state, ...patch } });

function clear(timer: ReturnType<typeof setTimeout> | null) {
  if (timer !== null) clearTimeout(timer);
  return null;
}

/* ---- Simulated load ------------------------------------------------------------ */

function settleLoad(next: LoadState, ms: number) {
  loadTimer = clear(loadTimer);
  if (ms <= 0) {
    commit({ ...snapshot, loadState: next });
    return;
  }
  loadTimer = setTimeout(() => {
    loadTimer = null;
    commit({ ...snapshot, loadState: next });
  }, ms);
}

/** Starts the first load. Does nothing once it has started, so calling it from an effect is safe. */
export function startLoad(reduced: boolean, fail = false) {
  if (snapshot.loadState !== 'loading' || loadTimer !== null) return;
  settleLoad(fail ? 'error' : 'ready', reduced ? 0 : SETUP_LOAD_MS);
}

/** From 'error', load again. The retry always succeeds. */
export function retry(reduced: boolean) {
  if (snapshot.loadState !== 'error') return;
  commit({ ...snapshot, loadState: 'loading' });
  settleLoad('ready', reduced ? 0 : SETUP_LOAD_MS);
}

/* ---- Toast ----------------------------------------------------------------------- */

/** Shows a message for TOAST_MS, or hides it with null. */
export function showToast(message: string | null) {
  toastTimer = clear(toastTimer);
  commit({ ...snapshot, toast: message });
  if (message === null) return;
  toastTimer = setTimeout(() => {
    toastTimer = null;
    commit({ ...snapshot, toast: null });
  }, TOAST_MS);
}

/* ---- Page actions ------------------------------------------------------------------ */

export function pickTicket(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= REPLAY_TICKETS.length) return;
  patchState({ ticketIndex: index, replayKey: snapshot.state.replayKey + 1 });
}

/** Idle becomes 'running', then 'done' after REPLAY_MS. Under reduced motion it is done at once. */
export function runReplay(reduced: boolean) {
  if (snapshot.state.replayRun !== 'idle') return;
  if (reduced) {
    patchState({ replayRun: 'done' });
    return;
  }
  patchState({ replayRun: 'running' });
  replayTimer = setTimeout(() => {
    replayTimer = null;
    patchState({ replayRun: 'done' });
  }, REPLAY_MS);
}

/** Returns true when it changed something. */
export function setConfigDone(id: string): boolean {
  if (!isConfigId(id) || snapshot.state.config[id]) return false;
  patchState({ config: { ...snapshot.state.config, [id]: true } });
  return true;
}

/** Back to the start of the page state. The load state stays as it is. */
export function restart() {
  replayTimer = clear(replayTimer);
  toastTimer = clear(toastTimer);
  commit({ ...snapshot, state: initialState(), toast: null });
}

/** For tests: the whole store back to a fresh session, with every timer cancelled. */
export function resetSetupStore() {
  loadTimer = clear(loadTimer);
  replayTimer = clear(replayTimer);
  toastTimer = clear(toastTimer);
  commit({ state: initialState(), loadState: 'loading', toast: null });
}
