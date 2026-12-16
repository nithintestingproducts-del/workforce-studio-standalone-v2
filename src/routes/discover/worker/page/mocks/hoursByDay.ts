import type { ContributionDay } from '../../../../../components/ui/contribution-skyline';

const DAY_MS = 86400000;

/** Same day, same weight, on every load and in every period. */
function weightOf(dayIndex: number): number {
  let a = (dayIndex * 2654435761) >>> 0;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}

/**
 * Hours saved per day for the `days` ending on `end` (UTC day). The days add up to `totalHours`
 * (to a tenth), so the picture always agrees with the hero's hours for the same period.
 * The split between days is example data: the product only reports the period total.
 */
export function hoursByDay(totalHours: number, days: number, end: Date = new Date()): ContributionDay[] {
  const endMs = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  const dates = Array.from({ length: days }, (_, i) => endMs - (days - 1 - i) * DAY_MS);
  const weights = dates.map((ms) => {
    const dow = new Date(ms).getUTCDay();
    return (dow === 0 || dow === 6 ? 0.25 : 1) * (0.7 + weightOf(Math.floor(ms / DAY_MS)) * 0.6);
  });
  const sum = weights.reduce((s, w) => s + w, 0);
  const tenths = Math.round(totalHours * 10);
  const raw = weights.map((w) => (w / sum) * tenths);
  const out = raw.map(Math.floor);
  let left = tenths - out.reduce((s, v) => s + v, 0);
  const byRemainder = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((x, y) => y[0] - x[0]);
  for (let k = 0; left > 0; k = (k + 1) % byRemainder.length, left--) out[byRemainder[k][1]] += 1;
  return dates.map((ms, i) => ({ date: new Date(ms).toISOString().slice(0, 10), count: out[i] / 10 }));
}
