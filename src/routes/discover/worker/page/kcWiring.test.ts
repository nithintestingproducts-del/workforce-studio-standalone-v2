import { describe, expect, it } from 'vitest';
import { KC_LIVE } from './mocks/knowledgeCuratorLive';
import { displayStages, doneCount, knowledgeOn, ready, stepDone, tabBadge } from './derive';
import { conciergeProfile } from './mocks/concierge';
import { curatorProfile } from './mocks/curator';
import { reduceWorker } from './reducer';
import { createSnapshot } from './state';

describe('Knowledge Curator wiring', () => {
  it('seeds its own collections: none on in setup, 2 on in live', () => {
    const setup = createSnapshot(curatorProfile, 'setup', false);
    expect(setup.kn).toEqual({ it: false, net: false, assets: false, gd: false, cf: false, sp: false, up: false });
    expect(knowledgeOn(curatorProfile, setup)).toBe(0);
    expect(tabBadge(curatorProfile, setup, 'know')?.label).toBe('To do');
    const live = createSnapshot(curatorProfile, 'live', false);
    expect(live.kn).toEqual({ it: true, net: true, assets: false, gd: false, cf: false, sp: false, up: false });
    expect(knowledgeOn(curatorProfile, live)).toBe(2);
    expect(tabBadge(curatorProfile, live, 'know')?.label).toBe('2 on');
  });

  it('counts a collection the person adds, and no foreign keys', () => {
    let state = createSnapshot(curatorProfile, 'live', false);
    state = reduceWorker(state, { type: 'kn', id: 'assets' });
    state = reduceWorker(state, { type: 'kn-add', name: 'Facilities', sourceId: 'fskb' });
    expect(knowledgeOn(curatorProfile, state)).toBe(4);
    expect(knowledgeOn(curatorProfile, { ...state, kn: { ...state.kn, acct: true } })).toBe(4);
  });

  it('un-readies the scope step when every collection is switched off', () => {
    const scope = curatorProfile.steps.find((step) => step.id === 'scope')!;
    let state = createSnapshot(curatorProfile, 'setup', false);
    expect(stepDone(curatorProfile, state, scope)).toBe(false);
    const before = doneCount(curatorProfile, state);
    state = reduceWorker(state, { type: 'kn', id: 'assets' });
    expect(stepDone(curatorProfile, state, scope)).toBe(true);
    expect(doneCount(curatorProfile, state)).toBe(before + 1);
    expect(tabBadge(curatorProfile, state, 'know')?.label).toBe('✓');
    state = reduceWorker(state, { type: 'kn', id: 'assets' });
    expect(knowledgeOn(curatorProfile, state)).toBe(0);
    expect(stepDone(curatorProfile, state, scope)).toBe(false);
    expect(doneCount(curatorProfile, state)).toBe(before);
    expect(ready(curatorProfile, { ...state, done: { ...state.done, apps: true, evidence: true, approve: true, sim: true } })).toBe(false);
    state = reduceWorker(state, { type: 'kn', id: 'it' });
    expect(stepDone(curatorProfile, state, scope)).toBe(true);
  });

  it('leaves Concierge counts unchanged', () => {
    for (const stage of ['setup', 'live'] as const) {
      const state = createSnapshot(conciergeProfile, stage, false);
      expect(Object.keys(state.kn)).toHaveLength(7);
      expect(knowledgeOn(conciergeProfile, state)).toBe(5);
    }
  });

  it('seeds kcAuth from the Knowledge Curator data', () => {
    const { bulkPublish, notifications } = KC_LIVE.workflows;
    expect(createSnapshot(curatorProfile, 'live', false).kcAuth).toEqual({
      bulkPublish: bulkPublish.enabled,
      notify: { portal: notifications.agentPortal, slack: notifications.slack, teams: notifications.teams },
    });
    expect(createSnapshot(conciergeProfile, 'live', false).kcAuth.bulkPublish).toBe(bulkPublish.enabled);
  });

  it('lists two display states, Setup and Live, for every worker (First week and Issue are gone)', () => {
    expect(displayStages(curatorProfile).map((item) => item.id)).toEqual(['setup', 'live']);
    expect(displayStages(conciergeProfile).map((item) => item.id)).toEqual(['setup', 'live']);
  });

  it('goes live straight to Live, and pauses back to Setup', () => {
    const setup = createSnapshot(curatorProfile, 'setup', false);
    const live = reduceWorker({ ...setup, sheet: 'golive' }, { type: 'go-live' });
    expect(live.stage).toBe('live');
    expect(live.sheet).toBeNull();
    expect(live.toast).toBe('Knowledge Curator is live. It will propose drafts for your review.');
    const paused = reduceWorker(live, { type: 'pause' });
    expect(paused.stage).toBe('setup');
    expect(paused.toast).toBe('Knowledge Curator is paused. It will not draft anything until you go live.');
  });

  it('ends the replay with the Knowledge Curator toast', () => {
    let state = createSnapshot(curatorProfile, 'setup', false);
    state = reduceWorker(state, { type: 'sim-start' });
    for (let i = 0; i < 5; i += 1) state = reduceWorker(state, { type: 'sim-tick' });
    expect(state.done.sim).toBe(true);
    expect(state.toast).toBe('Replay done. Nothing was created or sent.');
  });

  it('toggles bulk publish and notifications, and confirms a bulk publish', () => {
    let state = createSnapshot(curatorProfile, 'live', false);
    const before = state.kcAuth.bulkPublish;
    state = reduceWorker(state, { type: 'kc-bulk' });
    expect(state.kcAuth.bulkPublish).toBe(!before);
    state = reduceWorker(state, { type: 'kc-notify', key: 'slack', value: true });
    expect(state.kcAuth.notify.slack).toBe(true);
    expect(state.kcAuth.notify.portal).toBe(true);
    state = reduceWorker(state, { type: 'sheet', sheet: 'bulkPublish' });
    expect(state.sheet).toBe('bulkPublish');
    state = reduceWorker(state, { type: 'kc-bulk-confirm', count: 5 });
    expect(state.sheet).toBeNull();
    expect(state.toast).toBe('Published 5 articles (demo)');
  });

  it('keeps Concierge going live to First week with its own toast', () => {
    const state = reduceWorker(createSnapshot(conciergeProfile, 'setup', false), { type: 'go-live' });
    expect(state.stage).toBe('firstWeek');
    expect(state.toast).toBe('The Concierge is live for your IT team.');
    expect(reduceWorker(state, { type: 'pause' }).toast).toBe('Paused. You can disconnect a channel now.');
  });
});
