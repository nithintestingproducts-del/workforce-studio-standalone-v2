import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS } from '../../../../lib/roi/config';
import { paybackDay } from '../../../../lib/roi/format';
import { PERIODS } from '../../../../lib/roi/periods';
import { workerValue } from '../../../../lib/roi/value';
import { filterLedger, ledgerAggregates, weeklyFound } from './kcDerive';
import { KC_PRD_VALUE, kcCountInvariants, kcInvariants } from './kcInvariants';
import { apportion, comparisonAvailable, countsOf, periodLabel, scaleCounts } from './kcScale';
import type { KcPeriod } from './kcTypes';
import { buildKcLive } from './kcView';
import { KC_ESTIMATE_LABEL, KC_EXAMPLE_LABEL, KC_LIVE } from './mocks/knowledgeCuratorLive';

const PERIODS_UNDER_TEST: KcPeriod[] = ['7', '30', '90'];
const live = (period: KcPeriod) => buildKcLive(KC_LIVE, period, { example: KC_EXAMPLE_LABEL, estimate: KC_ESTIMATE_LABEL });

describe('kcInvariants on the example data', () => {
  it('finds nothing wrong', () => {
    expect(kcInvariants(KC_LIVE)).toEqual([]);
  });

  it('catches a broken number', () => {
    const broken = { ...KC_LIVE, pipeline: { ...KC_LIVE.pipeline, reviewed: 37 } };
    expect(kcInvariants(broken).length).toBeGreaterThan(0);
  });

  it('PRD numbers: 36 = 29 + 7, 52 = 16 + 36, 4 + 21 + 19 + 8, 15 + 8 + 6 = 29', () => {
    const { pipeline: p, acceptance: a } = KC_LIVE;
    expect([p.found, p.reviewed, p.accepted, p.rejected, p.waiting, p.published, p.acceptedWaitingToPublish]).toEqual([52, 36, 29, 7, 16, 24, 5]);
    expect(p.reviewed).toBe(p.accepted + p.rejected);
    expect(p.found).toBe(p.waiting + p.reviewed);
    expect(countsOf(KC_LIVE).byJob).toEqual({ bootstrap: 4, create: 21, edit: 19, conflicts: 8 });
    expect(a.asIs + a.minorEdits + a.majorEdits).toBe(29);
    expect(Math.round(((a.asIs + a.minorEdits) / p.reviewed) * 100)).toBe(64);
  });

  it('scope: IT help 186 + Network and VPN 41 = 227 in scope, Assets and hardware 38 off', () => {
    expect(KC_LIVE.scope.inScope.map((c) => [c.id, c.articles])).toEqual([['it', 186], ['net', 41]]);
    expect(KC_LIVE.scope.notInScope).toEqual([{ id: 'assets', name: 'Assets and hardware', articles: 38 }]);
    expect(live('30').scope.onCount).toBe(2);
    expect(live('30').scope.notInScope.every((c) => !c.on)).toBe(true);
  });
});

describe('the 52-row ledger', () => {
  const agg = ledgerAggregates(KC_LIVE.ledger);

  it('ties to the pipeline', () => {
    expect(agg.found).toBe(52);
    expect(agg.byStatus).toEqual({ waiting: 16, accepted: 5, dismissed: 7, published: 24, expired: 0 });
    expect(agg.byJob).toEqual({ bootstrap: 4, create: 21, edit: 19, conflicts: 8 });
    expect(agg.edit).toEqual({ asIs: 15, minor: 8, major: 6 });
    expect(agg.reasons).toEqual({ 'Already covered elsewhere': 3, 'Not accurate': 2, 'Too specific to one case': 1, 'Out of scope': 1 });
    expect(agg.expiringWithin7Days).toBe(3);
    expect(agg.needsReview).toBe(5);
    expect(agg.conflictsWaiting).toBe(8);
  });

  it('weekly buckets sum to 52, newest week first', () => {
    expect(weeklyFound(KC_LIVE.ledger)).toEqual([15, 12, 14, 11]);
    const trend = live('30').trend;
    expect(trend.weeks.map((w) => w.found)).toEqual([15, 12, 14, 11]);
    expect(trend.chronological.map((w) => w.found)).toEqual([11, 14, 12, 15]);
    expect(trend.total).toBe(52);
    expect(Math.max(...trend.weeks.map((w) => w.heightPct))).toBe(100);
  });

  it('includes the five PRD sample rows', () => {
    const find = (article: string) => KC_LIVE.ledger.find((r) => r.article === article);
    expect(find('Connect to the new VPN client')).toMatchObject({ job: 'create', status: 'waiting', evidence: 64, daysAgo: 0 });
    expect(find('KB-204 SSO sign-in')).toMatchObject({ job: 'edit', status: 'waiting', evidence: 79, daysAgo: 1 });
    expect(find('Reset a password')).toMatchObject({ job: 'create', status: 'published', evidence: 51, approvedBy: 'Priya S.', daysAgo: 2 });
    expect(find('MFA reset (2 articles)')).toMatchObject({ job: 'conflicts', status: 'waiting', recommendation: 'Merge', evidence: 14 });
    expect(find('Install Acrobat Pro')).toMatchObject({ job: 'edit', status: 'dismissed', reason: 'Already covered elsewhere', daysAgo: 4 });
  });

  it('bootstrap rows are the Facilities re-run, 12 days ago', () => {
    const rows = KC_LIVE.ledger.filter((r) => r.job === 'bootstrap');
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.daysAgo === 12)).toBe(true);
  });

  it('filterLedger filters by job and status and keeps order', () => {
    const rows = live('30').ledger;
    expect(filterLedger(rows, {})).toHaveLength(52);
    expect(filterLedger(rows, { job: 'all', status: 'all' })).toHaveLength(52);
    expect(filterLedger(rows, { job: 'conflicts' })).toHaveLength(8);
    expect(filterLedger(rows, { status: 'dismissed' })).toHaveLength(7);
    expect(filterLedger(rows, { job: 'edit', status: 'published' })).toHaveLength(11);
    expect(filterLedger(rows, { job: 'conflicts', status: 'dismissed' })).toEqual([]);
    expect(filterLedger(rows, { status: 'expired' })).toEqual([]);
    const days = rows.map((r) => r.daysAgo);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(live('30').ledgerFilters.apply({ status: 'waiting' })).toHaveLength(16);
  });

  it('filter options carry counts', () => {
    const f = live('30').ledgerFilters;
    expect(f.jobs.map((o) => [o.id, o.count])).toEqual([['all', 52], ['bootstrap', 4], ['create', 21], ['edit', 19], ['conflicts', 8]]);
    expect(f.statuses.map((o) => [o.id, o.count])).toEqual([['all', 52], ['waiting', 16], ['accepted', 5], ['published', 24], ['dismissed', 7], ['expired', 0]]);
  });

  it('bulk publish lists the 5 accepted, not published articles', () => {
    const b = live('30').bulkPublish;
    expect(b.count).toBe(5);
    expect(b.articles.every((a) => a.approvedBy)).toBe(true);
    expect(b.count).toBe(KC_LIVE.pipeline.acceptedWaitingToPublish);
  });
});

describe('replay last month', () => {
  const r = KC_LIVE.replay;
  it('totals cover the rows and evidence fits the tickets analysed', () => {
    expect(r.totals.newDrafts).toBeGreaterThanOrEqual(r.drafts.filter((d) => d.job === 'create').length);
    expect(r.totals.refreshes).toBeGreaterThanOrEqual(r.drafts.filter((d) => d.job === 'edit').length);
    expect(r.totals.findings).toBeGreaterThanOrEqual(r.findings.length);
    expect([...r.drafts, ...r.findings].every((row) => row.evidence <= r.ticketsAnalysed)).toBe(true);
    expect(r.drafts).toHaveLength(10);
    expect(r.findings).toHaveLength(6);
  });
  it('is an estimate and creates nothing', () => {
    const v = live('30').replay;
    expect(v.estimateLabel).toBe('estimate');
    expect(v.safetyNote).toBe('Nothing is created or sent');
  });
});

describe('workflows and jobs', () => {
  it('settings values', () => {
    const w = live('30').authority;
    expect(w.openProposalCap.perOwner).toBe(10);
    expect(w.expirySlaDays).toBe(30);
    expect(w.bulkPublish.enabled).toBe(true);
    expect(w.identity).toMatchObject({ role: 'Draft-only knowledge base role', nonHuman: true });
    expect(w.levels.map((l) => [l.level, l.available])).toEqual([[0, true], [1, false], [2, false]]);
    expect(w.permissions).toHaveLength(4);
    expect(w.neverList).toHaveLength(3);
  });
  it('four jobs, run now on bootstrap only', () => {
    const jobs = live('30').jobs;
    expect(jobs.map((j) => j.id)).toEqual(['bootstrap', 'create', 'edit', 'conflicts']);
    expect(jobs.filter((j) => j.runNow).map((j) => j.id)).toEqual(['bootstrap']);
    expect(jobs.every((j) => j.mode === 'Suggest only')).toBe(true);
    expect(jobs.map((j) => j.output)).toEqual(['4 draft articles', '21 new article drafts', '19 refresh suggestions', '8 groups to review']);
  });
});

describe.each(PERIODS_UNDER_TEST)('scaled counts at %s days', (period) => {
  const c = scaleCounts(KC_LIVE, period);
  const p = c.pipeline;

  it('every identity still holds', () => {
    expect(kcCountInvariants(c, period)).toEqual([]);
    expect(p.reviewed).toBe(p.accepted + p.rejected);
    expect(p.found).toBe(p.waiting + p.reviewed);
    expect(Object.values(c.byJob).reduce((s, n) => s + n, 0)).toBe(p.found);
    expect(c.acceptance.asIs + c.acceptance.minorEdits + c.acceptance.majorEdits).toBe(p.accepted);
    expect(p.published + p.acceptedWaitingToPublish).toBe(p.accepted);
    expect(c.rejectionReasons.reduce((s, r) => s + r.count, 0)).toBe(p.rejected);
  });

  it('found follows days / 30', () => {
    expect(p.found).toBe(Math.round((52 * PERIODS[period].days) / 30));
  });

  it('adoption is recomputed from the scaled counts', () => {
    const { asIs, minorEdits } = c.acceptance;
    expect(c.acceptance.adoptionPctOfReviewed).toBe(p.reviewed ? Math.round(((asIs + minorEdits) / p.reviewed) * 100) : 0);
  });

  it('the view agrees with the counts and keeps snapshots whole', () => {
    const v = live(period);
    expect(v.pipeline.found).toBe(p.found);
    expect(v.pipeline.stats.map((s) => s.value)).toEqual([p.found, p.reviewed, p.accepted, p.published, p.waiting]);
    expect(v.ledger).toHaveLength(52);
    expect(v.periodMeta.label).toBe(periodLabel(period));
    expect(v.queue.expiringSoon).toBeLessThanOrEqual(v.queue.waiting);
    expect(v.deflection.medianDays).toBe(6);
  });

  it('30-day comparisons show at 30 only', () => {
    const v = live(period);
    expect(comparisonAvailable(period)).toBe(period === '30');
    expect(v.deflection.changePct).toBe(period === '30' ? 9 : null);
    expect(v.deflection.changeLabel === null).toBe(period !== '30');
  });
});

describe('scaling at 30 days', () => {
  it('returns the stored numbers exactly', () => {
    const c = scaleCounts(KC_LIVE, '30');
    expect(c).toEqual(countsOf(KC_LIVE));
    expect(c.pipeline).toEqual(KC_LIVE.pipeline);
    expect(c.acceptance).toEqual(KC_LIVE.acceptance);
    expect(c.rejectionReasons).toEqual(KC_LIVE.rejectionReasons);
    expect(c.deflectionIncidents).toBe(312);
  });
  it('does not mutate the data', () => {
    scaleCounts(KC_LIVE, '7');
    scaleCounts(KC_LIVE, '90');
    expect(KC_LIVE.pipeline.found).toBe(52);
  });
});

describe('apportion', () => {
  it('always adds up to the total', () => {
    for (let total = 0; total < 40; total += 1) {
      expect(apportion(total, [3, 2, 1, 1]).reduce((s, n) => s + n, 0)).toBe(total);
      expect(apportion(total, [24, 5]).reduce((s, n) => s + n, 0)).toBe(total);
    }
  });
  it('gives zeros when there is nothing to share', () => {
    expect(apportion(5, [0, 0])).toEqual([0, 0]);
    expect(apportion(0, [3, 4])).toEqual([0, 0]);
  });
});

describe('ROI comes from the engine, not from the mock', () => {
  const v = workerValue('kc', '30', DEFAULT_ASSUMPTIONS);
  it('the PRD value block equals workerValue for Knowledge Curator at 30 days', () => {
    expect(v.routeId).toBe('curator');
    expect(v.hours).toBe(KC_PRD_VALUE.hoursSaved);
    expect(Math.round(v.fte * 10) / 10).toBe(KC_PRD_VALUE.fte);
    expect(DEFAULT_ASSUMPTIONS.rate).toBe(KC_PRD_VALUE.ratePerHour);
    expect(v.saved).toBe(KC_PRD_VALUE.saved);
    expect(v.cost).toBe(KC_PRD_VALUE.planFee);
    expect(v.net).toBe(KC_PRD_VALUE.net);
    expect(Math.round(v.roiPct)).toBe(KC_PRD_VALUE.roiPct);
    expect(paybackDay(v, 30)).toBe(KC_PRD_VALUE.paybackDays);
  });
  it('hours x rate = saved, net = saved - plan fee', () => {
    expect(KC_PRD_VALUE.hoursSaved * KC_PRD_VALUE.ratePerHour).toBe(KC_PRD_VALUE.saved);
    expect(KC_PRD_VALUE.saved - KC_PRD_VALUE.planFee).toBe(KC_PRD_VALUE.net);
  });
  it('the mock holds no value block', () => {
    expect('value' in KC_LIVE).toBe(false);
  });
});

describe('Knowledge Curator has no conversations or channels', () => {
  it('no mock text says conversation, channel or Teams (notification keys excepted)', () => {
    const { workflows, ...rest } = KC_LIVE;
    const { notifications: _notifications, ...settings } = workflows;
    const text = JSON.stringify({ ...rest, workflows: settings });
    expect(text).not.toMatch(/conversation|channel|teams/i);
  });
  it('labels', () => {
    expect(KC_EXAMPLE_LABEL).toBe('Example data');
    expect(KC_ESTIMATE_LABEL).toBe('estimate');
    expect(live('30').example).toEqual({ label: 'Example data', estimate: 'estimate' });
  });
  it('no em-dashes in the copy', () => {
    expect(JSON.stringify(live('30'))).not.toContain('—');
  });
});
