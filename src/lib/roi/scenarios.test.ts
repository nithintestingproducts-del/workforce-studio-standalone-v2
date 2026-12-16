import { describe, expect, it } from 'vitest';
import { crewEstimate } from '../../routes/onboarding/tour/crewSavings';
import { CALC, DEFAULT_ASSUMPTIONS } from './config';
import { money, money2 } from './format';
import { REQUEST_TYPES, TOTAL_REQUESTS, type CrewState } from './mock';
import { benchmarkLabel, dataBaseShare, dataRun, estimateRun, scenarioShares, type DataRow } from './scenarios';

const rate = { rate: DEFAULT_ASSUMPTIONS.rate, hoursPerMonth: DEFAULT_ASSUMPTIONS.hoursPerMonth };
const DEFAULT_CREW: CrewState = { conc: true, tr: true, sh: true, ir: false, kc: false };
const rows: DataRow[] = REQUEST_TYPES.map((t) => ({ handled: t.handled(DEFAULT_CREW), minutes: t.minutes }));

describe('scenarioShares', () => {
  it('at 49: 34 / 49 / 64', () => {
    expect(scenarioShares(49).map((s) => s.share)).toEqual([34, 49, 64]);
    expect(scenarioShares(49).map((s) => s.label)).toEqual(['Conservative', 'Expected', 'Optimistic']);
  });
  it('floors at 5 and caps at 95', () => {
    expect(scenarioShares(10).map((s) => s.share)).toEqual([CALC.floor, 10, 25]);
    expect(scenarioShares(90).map((s) => s.share)).toEqual([75, 90, CALC.cap]);
    expect(scenarioShares(2)[0]!.share).toBe(5);
  });
});

describe('estimateRun', () => {
  const input = { employees: 1240, requestsPerEmployee: 1, minutes: 12, cost: 1500 };
  it('handles employees x requests x share, at the typed minutes', () => {
    const r = estimateRun(input, 49, rate);
    expect(r.handled).toBeCloseTo(607.6, 6);
    expect(r.hours).toBeCloseTo((607.6 * 12) / 60, 6);
    expect(r.saved).toBeCloseTo(r.hours * 46, 6);
    expect(r.cost).toBe(1500);
    expect(money2(r.humanCostPerRequest)).toBe('$9.20');
  });
  it('a bigger share gives more hours', () => {
    expect(estimateRun(input, 64, rate).hours).toBeGreaterThan(estimateRun(input, 34, rate).hours);
  });
});

describe('dataRun', () => {
  const total = TOTAL_REQUESTS;
  const base = dataBaseShare(rows, total);

  it('the base share is 605 / 1,240 = 48.79%, shown as 49%', () => {
    expect(base).toBeCloseTo(48.79, 2);
    expect(Math.round(base)).toBe(49);
  });

  it('expected equals onboarding: 122 hrs, 0.8 people, $67,151 a year', () => {
    const r = dataRun(rows, base, 1500, rate);
    expect(Math.round(r.hours)).toBe(122);
    expect(r.fte.toFixed(1)).toBe('0.8');
    expect(Math.round(r.saved * 12)).toBe(67151);
    expect(money(r.saved * 12)).toBe('$67,151');
  });

  it('equals crewEstimate() exactly, not the rounded-49% figure', () => {
    const est = crewEstimate();
    const r = dataRun(rows, base, 1500, rate);
    expect(r.hours).toBeCloseTo(est.hours, 8);
    expect(r.saved * 12).toBeCloseTo(est.yearly, 6);
    expect(Math.round(dataRun(rows, 49, 1500, rate).saved * 12)).toBe(67439);
  });

  it('conservative and optimistic scale hours by share / base share', () => {
    const [cons, exp, opt] = scenarioShares(base).map((s) => dataRun(rows, s.share, 1500, rate));
    expect(cons!.hours).toBeCloseTo(exp!.hours * (cons!.handled / exp!.handled), 8);
    expect(cons!.hours).toBeLessThan(exp!.hours);
    expect(opt!.hours).toBeGreaterThan(exp!.hours);
    expect(Math.round(exp!.handled)).toBe(605);
  });

  it('uses the edited minutes, and 12 minutes for the cost of a person', () => {
    const slower = rows.map((r) => ({ ...r, minutes: r.minutes * 2 }));
    expect(dataRun(slower, base, 1500, rate).hours).toBeCloseTo(dataRun(rows, base, 1500, rate).hours * 2, 8);
    expect(money2(dataRun(rows, base, 1500, rate).humanCostPerRequest)).toBe('$9.20');
  });

  it('has no hours when the crew handles nothing', () => {
    const r = dataRun(rows.map((x) => ({ ...x, handled: 0 })), 20, 1500, rate);
    expect(r.hours).toBe(0);
  });
});

describe('benchmarkLabel', () => {
  it.each([
    [30, 'Pilot range, 30–50%'],
    [49, 'Pilot range, 30–50%'],
    [50, 'Scale range, 55–70%'],
    [52, 'Scale range, 55–70%'],
    [69, 'Scale range, 55–70%'],
    [70, 'Mature range, 70–85%'],
    [90, 'Mature range, 70–85%'],
  ])('%i%% is %s', (share, label) => {
    expect(benchmarkLabel(share)).toBe(label);
  });
});
