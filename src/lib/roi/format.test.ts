import { describe, expect, it } from 'vitest';
import { fte, hrs, logWhen, money, money2, paybackDay, paybackLabel, pct } from './format';

describe('format', () => {
  it('shows money in full digits, with no $Nk shortening', () => {
    expect(money(22402)).toBe('$22,402');
    expect(money(150000)).toBe('$150,000');
    expect(money(67150.6)).toBe('$67,151');
  });
  it('uses a real minus for negatives and never shows -$0', () => {
    expect(money(-900)).toBe('−$900');
    expect(money(-0.2)).toBe('$0');
    expect(money2(-1.5)).toBe('−$1.50');
  });
  it('formats two-decimal money, hours, percent and people', () => {
    expect(money2(1.6901)).toBe('$1.69');
    expect(hrs(486.6)).toBe('487 hrs');
    expect(pct(339.26)).toBe('339%');
    expect(fte(3.04)).toBe('3.0');
  });

  describe('payback', () => {
    it('rounds up, with a minimum of 1', () => {
      expect(paybackLabel({ paybackDays: 6.83, saved: 100, cost: 50 }, 30)).toBe('Paid for itself in 7 days');
      expect(paybackLabel({ paybackDays: 0.2, saved: 100, cost: 5 }, 30)).toBe('Paid for itself in 1 day');
      expect(paybackDay({ paybackDays: 0, saved: 100, cost: 0 }, 30)).toBe(1);
    });
    it('says not paid back when nothing was saved or it takes longer than the period', () => {
      expect(paybackLabel({ paybackDays: 0, saved: 0, cost: 900 }, 30)).toBe('Not paid back yet');
      expect(paybackLabel({ paybackDays: 45, saved: 10, cost: 900 }, 30)).toBe('Not paid back yet');
      expect(paybackDay({ paybackDays: 45, saved: 10, cost: 900 }, 30)).toBeNull();
    });
  });

  describe('logWhen', () => {
    const now = new Date(2026, 9, 8, 12, 0, 0);
    it('says Just now within a minute', () => {
      expect(logWhen(new Date(2026, 9, 8, 11, 59, 30), now)).toBe('Just now');
    });
    it('says Today HH:MM on the same day', () => {
      expect(logWhen(new Date(2026, 9, 8, 9, 12), now)).toBe('Today 09:12');
    });
    it('says Mon D on another day, with the year when it is not this year', () => {
      expect(logWhen(new Date(2026, 8, 24, 10, 0).toISOString(), now)).toBe('Sep 24');
      expect(logWhen(new Date(2025, 8, 24, 10, 0), now)).toBe('Sep 24, 2025');
    });
  });
});
