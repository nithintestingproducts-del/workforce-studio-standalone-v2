import type { RoiResult } from './engine';

const MINUS = '−';

export function num(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** Full digits, never "$Nk". Negative amounts use a real minus sign. */
export function money(n: number): string {
  const r = Math.round(n);
  return `${r < 0 ? MINUS : ''}$${Math.abs(r).toLocaleString('en-US')}`;
}

export function money2(n: number): string {
  const r = Math.round(n * 100) / 100;
  return `${r < 0 ? MINUS : ''}$${Math.abs(r).toFixed(2)}`;
}

export function hrs(n: number): string {
  return `${num(n)} hrs`;
}

export function pct(n: number): string {
  return `${num(n)}%`;
}

export function fte(n: number): string {
  return n.toFixed(1);
}

type PaybackInput = Pick<RoiResult, 'paybackDays' | 'saved' | 'cost'>;

/**
 * The break-even day: ceil, minimum 1. Null when the crew has not paid for itself
 * inside the period. The strip and the chart marker both read this one number.
 */
export function paybackDay(r: PaybackInput, periodDays: number): number | null {
  if (r.cost > 0 && r.saved <= 0) return null;
  const day = Math.max(1, Math.ceil(r.paybackDays));
  return day > periodDays ? null : day;
}

export function paybackLabel(r: PaybackInput, periodDays: number): string {
  const day = paybackDay(r, periodDays);
  if (day === null) return 'Not paid back yet';
  return `Paid for itself in ${day} ${day === 1 ? 'day' : 'days'}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "Just now", "Today 09:12", "Sep 24" (with the year when it is not this year). */
export function logWhen(at: string | Date, now: Date = new Date()): string {
  const d = typeof at === 'string' ? new Date(at) : at;
  if (Math.abs(now.getTime() - d.getTime()) < 60_000) return 'Just now';
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  if (sameDay) return `Today ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const day = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return d.getFullYear() === now.getFullYear() ? day : `${day}, ${d.getFullYear()}`;
}
