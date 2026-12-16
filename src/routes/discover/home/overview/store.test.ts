import { describe, expect, it } from 'vitest';
import { improveBadge, issuesView, openNudges, resultsView, stageOf, waitingWorkflows, workersView } from './derive';
import { KC_LIVE } from '../../worker/page/mocks/knowledgeCuratorLive';
import { APPS, PRESET_MODE, presetState } from './mock';
import { initialOverview, overviewReducer } from './store';
import type { OverviewAction, OverviewState } from './types';

function run(state: OverviewState, ...actions: OverviewAction[]) {
  return actions.reduce(overviewReducer, state);
}

describe('Knowledge Curator worker card', () => {
  it('reads its own numbers: proposals found and adoption of reviewed', () => {
    const card = workersView(presetState('live')).find((worker) => worker.id === 'kc')!;
    expect(card.volume).toBe(`${KC_LIVE.pipeline.found} proposals`);
    expect(card.quality).toBe(`${KC_LIVE.acceptance.adoptionPctOfReviewed}% accepted as is or with small edits`);
    expect([card.volume, card.quality]).toEqual(['52 proposals', '64% accepted as is or with small edits']);
  });
});

describe('overview store', () => {
  it('opens as the live preset, which matches the live mode Home opens in', () => {
    expect(initialOverview).toEqual(presetState('live'));
    expect(PRESET_MODE.live).toBe('live');
  });

  it('connecting Workday removes its nudge and unblocks its workflows', () => {
    const before = presetState('notStarted');
    expect(openNudges(before).map((n) => n.id)).toContain('wd');
    expect(waitingWorkflows(before, 'wd')).toBe(6);

    const busy = run(before, { type: 'connectStart', id: 'wd' });
    expect(busy.busyApp).toBe('wd');
    expect(busy.apps.wd).toBe(false);

    const after = run(busy, { type: 'connectDone', id: 'wd' });
    expect(after.apps.wd).toBe(true);
    expect(after.busyApp).toBeNull();
    expect(openNudges(after).map((n) => n.id)).not.toContain('wd');
    expect(waitingWorkflows(after, 'wd')).toBe(0);
    expect(APPS.find((app) => app.id === 'wd')?.workflows.every((wf) => after.unblocked[wf])).toBe(true);
    // Other apps stay as they were.
    expect(waitingWorkflows(after, 'm365')).toBe(5);
  });

  it('acting on a nudge then undoing brings it back, in rank order', () => {
    const state = presetState('live');
    const ranked = openNudges(state).map((n) => n.id);
    expect(ranked).toEqual(['hr', 'kb', 'auto']);

    const acted = run(state, { type: 'actNudge', id: 'kb' });
    expect(openNudges(acted).map((n) => n.id)).toEqual(['hr', 'auto']);

    const undone = run(acted, { type: 'undoNudge', id: 'kb' });
    expect(openNudges(undone).map((n) => n.id)).toEqual(ranked);
  });

  it('ranks all four nudges by hours when Workday is not connected', () => {
    const nudges = openNudges(presetState('notStarted'));
    expect(nudges.map((n) => n.hours)).toEqual([31, 22, 11, 9]);
    expect(nudges.map((n) => n.rank)).toEqual([1, 2, 3, 4]);
  });

  it('reconnect clears the issue', () => {
    const issue = presetState('issue');
    expect(issuesView(issue)).toHaveLength(1);
    expect(issuesView(issue)[0].message).toBe(
      'Microsoft 365 expired 3 hours ago. Ticket Resolver still sorts tickets, but can’t check mailboxes, so Outlook tickets have no cause.',
    );
    expect(issuesView(run(issue, { type: 'reconnect' }))).toHaveLength(0);
  });

  it('sets the period and applies presets', () => {
    expect(run(presetState('live'), { type: 'setPeriod', period: '90' }).period).toBe('90');
    const applied = run(presetState('live'), { type: 'applyPreset', preset: 'firstWeek' });
    expect(applied).toEqual(presetState('firstWeek'));
    expect(applied.phase).toBe('firstWeek');
  });

  it('presets match the plan and map back to their stage', () => {
    expect(stageOf('pre', presetState('notStarted'))).toBe('notStarted');
    expect(stageOf('live', presetState('firstWeek'))).toBe('firstWeek');
    expect(stageOf('live', presetState('live'))).toBe('live');
    expect(stageOf('live', presetState('issue'))).toBe('issue');
    expect(presetState('firstWeek').apps).toMatchObject({ fs: true, id: true, wd: true, m365: true, intune: false });
  });

  it('shows the Improve badge only when live', () => {
    expect(improveBadge('pre', presetState('notStarted'))).toBe(0);
    expect(improveBadge('live', presetState('live'))).toBe(3);
    expect(improveBadge('live', run(presetState('live'), { type: 'actNudge', id: 'hr' }))).toBe(2);
  });
});

describe('overview numbers', () => {
  it('measured results: 487 hrs / 3.0 / $22,402 / 339% / 7 days (30 days)', () => {
    const r = resultsView('30');
    expect(Math.round(r.hours)).toBe(487);
    expect(r.fte.toFixed(1)).toBe('3.0');
    expect(Math.round(r.saved)).toBe(22402);
    expect(Math.round(r.roiPct)).toBe(339);
    expect(Math.max(1, Math.ceil(r.paybackDays))).toBe(7);
  });

  it('scales hours for 7 and 90 days', () => {
    expect(Math.round(resultsView('7').hours)).toBe(114);
    expect(Math.round(resultsView('90').hours)).toBe(1461);
  });

  it('scales crew cost by exact days / 30', () => {
    expect(Math.round(resultsView('7').cost)).toBe(1190);
    expect(Math.round(resultsView('90').cost)).toBe(15300);
  });

  it('reads the rate it is given: nudge dollars are hours x rate', () => {
    const wd = openNudges(presetState('notStarted'), 50).find((n) => n.id === 'wd');
    expect(wd?.dollars).toBe(31 * 50);
    expect(resultsView('30', { rate: 50, hoursPerMonth: 160, costs: { conc: 2400, tr: 1800, kc: 900 } }).saved).toBeCloseTo(487 * 50);
  });
});
