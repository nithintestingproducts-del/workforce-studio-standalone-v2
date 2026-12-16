import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG, REPLAY_MS, SETUP_LOAD_MS, TOAST_MS } from './mock';
import {
  getSnapshot, pickTicket, resetSetupStore, restart, retry, runReplay, setConfigDone, showToast, startLoad, subscribe,
} from './store';

const state = () => getSnapshot().state;
const doAllConfig = () => CONFIG.forEach((item) => setConfigDone(item.id));

beforeEach(() => {
  vi.useFakeTimers();
  resetSetupStore();
});

afterEach(() => {
  resetSetupStore();
  vi.useRealTimers();
});

describe('setup store: simulated load', () => {
  it('starts loading, is ready after SETUP_LOAD_MS', () => {
    expect(getSnapshot().loadState).toBe('loading');
    startLoad(false);
    vi.advanceTimersByTime(SETUP_LOAD_MS - 1);
    expect(getSnapshot().loadState).toBe('loading');
    vi.advanceTimersByTime(1);
    expect(getSnapshot().loadState).toBe('ready');
  });

  it('is ready at once under reduced motion', () => {
    startLoad(true);
    expect(getSnapshot().loadState).toBe('ready');
  });

  it('a second startLoad while loading does not restart the timer', () => {
    startLoad(false);
    vi.advanceTimersByTime(300);
    startLoad(false);
    vi.advanceTimersByTime(150);
    expect(getSnapshot().loadState).toBe('ready');
  });

  it('fails when asked to, and retry loads it', () => {
    startLoad(false, true);
    vi.advanceTimersByTime(SETUP_LOAD_MS);
    expect(getSnapshot().loadState).toBe('error');
    retry(false);
    expect(getSnapshot().loadState).toBe('loading');
    vi.advanceTimersByTime(SETUP_LOAD_MS);
    expect(getSnapshot().loadState).toBe('ready');
  });

  it('retry does nothing unless there was an error', () => {
    startLoad(true);
    retry(false);
    expect(getSnapshot().loadState).toBe('ready');
  });
});

describe('setup store: ticket picker', () => {
  it('picks a ticket and bumps replayKey so the timeline plays again', () => {
    expect(state().replayKey).toBe(0);
    pickTicket(2);
    expect(state().ticketIndex).toBe(2);
    expect(state().replayKey).toBe(1);
    pickTicket(2);
    expect(state().replayKey).toBe(2);
  });

  it('ignores an index that is not a ticket', () => {
    pickTicket(7);
    pickTicket(-1);
    expect(state().ticketIndex).toBe(0);
    expect(state().replayKey).toBe(0);
  });
});

describe('setup store: replay lifecycle', () => {
  it('idle, running, then done after REPLAY_MS', () => {
    expect(state().replayRun).toBe('idle');
    runReplay(false);
    expect(state().replayRun).toBe('running');
    vi.advanceTimersByTime(REPLAY_MS - 1);
    expect(state().replayRun).toBe('running');
    vi.advanceTimersByTime(1);
    expect(state().replayRun).toBe('done');
  });

  it('is done at once under reduced motion', () => {
    runReplay(true);
    expect(state().replayRun).toBe('done');
  });

  it('a second run while running or done does nothing', () => {
    runReplay(false);
    runReplay(false);
    vi.advanceTimersByTime(REPLAY_MS);
    expect(state().replayRun).toBe('done');
    runReplay(false);
    expect(state().replayRun).toBe('done');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('setup store: config', () => {
  it('marks the three steps done and ignores unknown or repeated ids', () => {
    expect(setConfigDone('tr')).toBe(true);
    expect(setConfigDone('tr')).toBe(false);
    expect(setConfigDone('nope')).toBe(false);
    expect(setConfigDone('kc')).toBe(false);
    expect(setConfigDone('hand')).toBe(true);
    expect(setConfigDone('conc')).toBe(true);
    expect(state().config).toEqual({ conc: true, tr: true, hand: true });
  });
});

describe('setup store: toast', () => {
  it('shows a message, then hides it after TOAST_MS', () => {
    showToast('Hello');
    expect(getSnapshot().toast).toBe('Hello');
    vi.advanceTimersByTime(TOAST_MS);
    expect(getSnapshot().toast).toBeNull();
  });

  it('a new message restarts the timer; null hides it at once', () => {
    showToast('One');
    vi.advanceTimersByTime(TOAST_MS - 100);
    showToast('Two');
    vi.advanceTimersByTime(200);
    expect(getSnapshot().toast).toBe('Two');
    showToast(null);
    expect(getSnapshot().toast).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('setup store: restart and reset', () => {
  it('restart clears the page state, cancels the replay and keeps the load state', () => {
    startLoad(true);
    pickTicket(1);
    doAllConfig();
    showToast('x');
    runReplay(false);
    restart();
    expect(state()).toEqual({
      ticketIndex: 0, replayRun: 'idle', replayKey: 0,
      config: { conc: false, tr: false, hand: false },
    });
    expect(getSnapshot().toast).toBeNull();
    expect(getSnapshot().loadState).toBe('ready');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('resetSetupStore returns to a fresh session and cancels every timer', () => {
    startLoad(false);
    runReplay(false);
    showToast('x');
    pickTicket(1);
    resetSetupStore();
    expect(getSnapshot().loadState).toBe('loading');
    expect(state().replayRun).toBe('idle');
    expect(state().ticketIndex).toBe(0);
    expect(getSnapshot().toast).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('notifies subscribers on change and stops after unsubscribe', () => {
    const listener = vi.fn();
    const off = subscribe(listener);
    pickTicket(1);
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    pickTicket(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('returns a new snapshot object on every change (useSyncExternalStore needs that)', () => {
    const before = getSnapshot();
    pickTicket(2);
    expect(getSnapshot()).not.toBe(before);
    expect(getSnapshot().state).not.toBe(before.state);
  });
});
