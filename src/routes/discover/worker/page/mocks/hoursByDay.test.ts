import { describe, expect, it } from 'vitest';
import { hoursByDay } from './hoursByDay';

const end = new Date('2026-10-22T10:00:00Z');

describe('hoursByDay', () => {
  it.each([7, 30, 90])('%i days add up to the period hours and end on the given day', (days) => {
    const total = (219 * days) / 30;
    const rows = hoursByDay(total, days, end);
    expect(rows).toHaveLength(days);
    expect(rows[days - 1].date).toBe('2026-10-22');
    const sum = rows.reduce((s, d) => s + d.count, 0);
    expect(Math.abs(sum - total)).toBeLessThan(0.051);
    expect(rows.every((d) => d.count >= 0)).toBe(true);
  });

  it('a day keeps its weight across periods', () => {
    const a = hoursByDay(219, 30, end);
    const b = hoursByDay(657, 90, end);
    const ratio = (rows: typeof a, i: number) => rows[i].count / rows.reduce((s, d) => s + d.count, 0);
    expect(Math.abs(ratio(a, 29) - ratio(b, 89) * 3)).toBeLessThan(0.02);
  });
});
