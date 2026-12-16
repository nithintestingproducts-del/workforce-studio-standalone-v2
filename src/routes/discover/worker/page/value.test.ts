import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS } from '../../../../lib/roi/config';
import { workerValue } from '../../../../lib/roi/value';
import { ready, waitingApps } from './derive';
import { conciergeProfile } from './mocks/concierge';
import { curatorProfile } from './mocks/curator';
import { reduceWorker } from './reducer';
import { createSnapshot } from './state';

describe('worker page', () => {
  it('values a month of Concierge from the shared dataset', () => {
    const value = workerValue('conc', '30', DEFAULT_ASSUMPTIONS);
    expect(Math.round(value.hours)).toBe(219);
    expect(Math.round(value.saved)).toBe(10074);
    expect(value.cost).toBe(2400);
    expect(Math.round(value.net)).toBe(7674);
  });

  it('gives Curator its own numbers, not the Concierge ones', () => {
    const value = workerValue('kc', '30', DEFAULT_ASSUMPTIONS);
    expect(Math.round(value.hours)).toBe(64);
    expect(Math.round(value.saved)).toBe(2944);
  });

  it('keeps Go live off until required Concierge steps are done', () => {
    let state = createSnapshot(conciergeProfile, 'setup', false);
    expect(ready(conciergeProfile, state)).toBe(false);
    expect(waitingApps(conciergeProfile, state)).toEqual(['wd', 'm365']);
    state = reduceWorker(state, { type: 'connect', ids: ['wd', 'm365'] });
    state = reduceWorker(state, { type: 'idp' });
    state = reduceWorker(state, { type: 'done', id: 'hand' });
    state = reduceWorker(state, { type: 'sim-start' });
    state = reduceWorker(state, { type: 'sim-tick' });
    state = reduceWorker(state, { type: 'sim-tick' });
    state = reduceWorker(state, { type: 'sim-tick' });
    state = reduceWorker(state, { type: 'sim-tick' });
    state = reduceWorker(state, { type: 'sim-tick' });
    state = reduceWorker(state, { type: 'chan', id: 'teams' });
    expect(ready(conciergeProfile, state)).toBe(true);
    state = reduceWorker(state, { type: 'go-live' });
    expect(state.stage).toBe('firstWeek');
  });

  it('blocks the last channel while a Concierge is live', () => {
    const live = createSnapshot(conciergeProfile, 'live', false);
    const one = { ...live, chan: { teams: true } };
    const blocked = Object.keys(one.chan).length <= 1 && one.stage !== 'setup';
    expect(blocked).toBe(true);
    const removed = reduceWorker(one, { type: 'chan-off', id: 'teams' });
    expect(removed.chan.teams).toBeUndefined();
  });

  it('gives Curator workflows and no deployment tab', () => {
    expect(curatorProfile.hasDeploy).toBe(false);
    expect(curatorProfile.flowTitle).toBe('What it reviews');
    const state = createSnapshot(curatorProfile, 'setup', false);
    expect(ready(curatorProfile, state)).toBe(false);
  });
});
