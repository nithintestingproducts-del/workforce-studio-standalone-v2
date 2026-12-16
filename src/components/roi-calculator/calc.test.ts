import { describe, expect, it } from 'vitest';
import { money } from '../../lib/roi/format';
import { CALC, DEFAULT_ASSUMPTIONS } from '../../lib/roi/config';
import { expectedRun, perRequest, toDataRows, toRows, totalRequests, type CalcInput } from './calc';

const base: CalcInput = {
  mode: 'data', rows: toRows(), rate: DEFAULT_ASSUMPTIONS.rate, hoursPerMonth: DEFAULT_ASSUMPTIONS.hoursPerMonth,
};

describe('toRows / toDataRows', () => {
  it('seeds the default crew: 605 of 1,240 requests handled', () => {
    const rows = toRows();
    expect(totalRequests(rows)).toBe(1240);
    expect(rows.reduce((s, r) => s + r.handled, 0)).toBe(605);
  });
  it('every row runs at its default minutes', () => {
    const rows = toRows();
    expect(toDataRows(rows).map((r) => r.minutes)).toEqual(rows.map((r) => r.defaultMinutes));
    expect(toDataRows(rows).map((r) => r.handled)).toEqual(rows.map((r) => r.handled));
  });
});

describe('expectedRun', () => {
  it('data mode, default crew: 122 hrs, 0.8 people, $67,151 a year', () => {
    const run = expectedRun(base);
    expect(Math.round(run.hours)).toBe(122);
    expect(run.fte.toFixed(1)).toBe('0.8');
    expect(money(run.saved * 12)).toBe('$67,151');
    expect(Math.round((run.handled / totalRequests(base.rows)) * 100)).toBe(49);
  });
  it('data mode follows the request rows it is given (a different crew changes the hours)', () => {
    const none = toRows(undefined, { conc: false, tr: false, sh: false, ir: false, kc: false });
    expect(expectedRun({ ...base, rows: none }).hours).toBeLessThan(expectedRun(base).hours);
  });
  it('estimate mode runs the fixed defaults: 49% of 1,240 requests, the placeholder crew cost', () => {
    const run = expectedRun({ ...base, mode: 'estimate' });
    expect(run.handled).toBeCloseTo(607.6, 6);
    expect(run.cost).toBe(CALC.placeholderCost);
  });
});

describe('perRequest', () => {
  it('your team, the crew, and the saving', () => {
    const p = perRequest(expectedRun({ ...base, mode: 'estimate' }));
    expect(p.team).toBeCloseTo(9.2, 6);
    expect(p.crew).toBeCloseTo(1500 / 607.6, 6);
    expect(p.save).toBeCloseTo(p.team - p.crew, 6);
  });
  it('never divides by zero when nothing is handled', () => {
    const run = { ...expectedRun({ ...base, mode: 'estimate' }), handled: 0 };
    expect(Number.isFinite(perRequest(run).crew)).toBe(true);
  });
});
