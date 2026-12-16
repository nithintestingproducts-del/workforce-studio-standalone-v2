import { describe, expect, it } from 'vitest';
import {
  allSet, configDoneCount, configMinutes, formatCount, isConfigId, progressLabel,
  replaySummary, selectedTicket, sharePct, tabId, tabKeyTarget,
} from './derive';
import { CONFIG, PROBLEM, REPLAY_SUMMARY, REPLAY_TICKETS } from './mock';
import type { ConfigId, SetupState } from './types';

function state(patch: Partial<SetupState> = {}, done: ConfigId[] = []): SetupState {
  return {
    ticketIndex: 0,
    replayRun: 'idle',
    replayKey: 0,
    config: { conc: done.includes('conc'), tr: done.includes('tr'), hand: done.includes('hand') },
    ...patch,
  };
}

describe('number maths', () => {
  it('sharePct rounds a part of a whole: 521 of 2040 is 26%', () => {
    expect(sharePct(521, 2040)).toBe(26);
    expect(sharePct(PROBLEM.total, PROBLEM.allTickets)).toBe(PROBLEM.sharePct);
    expect(sharePct(5, 0)).toBe(0);
  });

  it('formatCount groups thousands', () => {
    expect(formatCount(2040)).toBe('2,040');
    expect(formatCount(268)).toBe('268');
  });
});

describe('set-up progress', () => {
  it('counts done steps and labels them', () => {
    expect(configDoneCount(state())).toBe(0);
    expect(progressLabel(state())).toBe('0 of 3 done');
    expect(progressLabel(state({}, ['conc', 'tr']))).toBe('2 of 3 done');
    expect(allSet(state())).toBe(false);
    expect(allSet(state({}, ['conc', 'tr']))).toBe(false);
    expect(allSet(state({}, ['conc', 'tr', 'hand']))).toBe(true);
  });

  it('sums the minutes, all of them or only what is left', () => {
    expect(configMinutes()).toBe(11);
    expect(configMinutes(state({}, ['tr']))).toBe(4);
  });

  it('knows its ids', () => {
    expect(CONFIG.every((item) => isConfigId(item.id))).toBe(true);
    expect(isConfigId('nope')).toBe(false);
  });
});

describe('replay', () => {
  it('shows the summary only once the replay is done', () => {
    expect(replaySummary(state())).toBeNull();
    expect(replaySummary(state({ replayRun: 'running' }))).toBeNull();
    expect(replaySummary(state({ replayRun: 'done' }))).toEqual(REPLAY_SUMMARY);
  });

  it('selectedTicket follows the index and falls back to the first', () => {
    expect(selectedTicket(state({ ticketIndex: 2 }))).toBe(REPLAY_TICKETS[2]);
    expect(selectedTicket(state({ ticketIndex: 9 }))).toBe(REPLAY_TICKETS[0]);
  });
});

describe('ids and keys', () => {
  it('builds stable ids', () => {
    expect(tabId(1)).toBe('ps-ticket-tab-1');
  });

  it('tabKeyTarget moves, wraps and ignores other keys', () => {
    expect(tabKeyTarget(0, 'ArrowRight', 3)).toBe(1);
    expect(tabKeyTarget(2, 'ArrowRight', 3)).toBe(0);
    expect(tabKeyTarget(0, 'ArrowLeft', 3)).toBe(2);
    expect(tabKeyTarget(1, 'Home', 3)).toBe(0);
    expect(tabKeyTarget(1, 'End', 3)).toBe(2);
    expect(tabKeyTarget(1, 'a', 3)).toBeNull();
    expect(tabKeyTarget(0, 'ArrowRight', 0)).toBeNull();
  });
});
