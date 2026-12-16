import { describe, expect, it } from 'vitest';
import { PERIODS, PERIOD_KEYS, isPeriodKey, scaleMonthly } from './periods';

describe('periods', () => {
  it('has 7, 30 and 90 days', () => {
    expect(PERIOD_KEYS.map((k) => PERIODS[k].days)).toEqual([7, 30, 90]);
  });
  it('scales by exact days / 30', () => {
    expect(scaleMonthly(5100, 7)).toBeCloseTo(1190, 6);
    expect(scaleMonthly(5100, 30)).toBe(5100);
    expect(scaleMonthly(5100, 90)).toBe(15300);
    expect(Math.round(scaleMonthly(487, 7))).toBe(114);
    expect(Math.round(scaleMonthly(487, 90))).toBe(1461);
  });
  it('guards period keys', () => {
    expect(isPeriodKey('30')).toBe(true);
    expect(isPeriodKey('14')).toBe(false);
    expect(isPeriodKey(null)).toBe(false);
  });
});
