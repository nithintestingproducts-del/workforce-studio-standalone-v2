export type PeriodKey = '7' | '30' | '90' | 'custom';

export type PeriodMeta = { key: PeriodKey; days: number; label: string; short: string; compare: string };

/** The last day the example data covers. Custom ranges end on or before it. */
export const DATA_END = '2026-10-21';
/** Longest custom range, in days. */
export const MAX_CUSTOM_DAYS = 365;

/** Periods scale by exact days / 30, for hours and for cost. `custom` is filled in by `setCustomRange`. */
export const PERIODS: Record<PeriodKey, PeriodMeta> = {
  '7': { key: '7', days: 7, label: 'Last 7 days', short: '7 days', compare: 'vs the 7 days before' },
  '30': { key: '30', days: 30, label: 'Last 30 days', short: '30 days', compare: 'vs the 30 days before' },
  '90': { key: '90', days: 90, label: 'Last 90 days', short: '90 days', compare: 'vs the 90 days before' },
  custom: { key: 'custom', days: 30, label: 'Sep 22 – Oct 21, 2026', short: 'Custom', compare: 'vs the 30 days before' },
};

/** The preset periods. Custom is offered separately, with a date range. */
export type PresetPeriod = Exclude<PeriodKey, 'custom'>;
export const PERIOD_KEYS: readonly PresetPeriod[] = ['7', '30', '90'];

export function isPeriodKey(value: unknown): value is PeriodKey {
  return value === '7' || value === '30' || value === '90' || value === 'custom';
}

export type DateRange = { from: string; to: string };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const parseDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayLabel = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;

/** "Oct 1 – Oct 21, 2026"; adds the first year when the range crosses a year. */
export function rangeLabel({ from, to }: DateRange): string {
  const a = parseDay(from), b = parseDay(to);
  return a.getFullYear() === b.getFullYear() ? `${dayLabel(a)} – ${dayLabel(b)}, ${b.getFullYear()}` : `${dayLabel(a)}, ${a.getFullYear()} – ${dayLabel(b)}, ${b.getFullYear()}`;
}

/** A valid range: real dates, from ≤ to, ending by DATA_END, at most MAX_CUSTOM_DAYS long. */
export function isValidRange(r: Partial<DateRange> | null | undefined): r is DateRange {
  if (!r?.from || !r.to || !/^\d{4}-\d{2}-\d{2}$/.test(r.from) || !/^\d{4}-\d{2}-\d{2}$/.test(r.to)) return false;
  const days = rangeDays(r as DateRange);
  return days >= 1 && days <= MAX_CUSTOM_DAYS && r.to <= DATA_END;
}

export function rangeDays({ from, to }: DateRange): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000) + 1;
}

let customRange: DateRange = { from: '2026-09-22', to: DATA_END };
export const getCustomRange = (): DateRange => customRange;

/** Point the `custom` period at a range. Ignores invalid ranges. */
export function setCustomRange(r: DateRange) {
  if (!isValidRange(r) || (r.from === customRange.from && r.to === customRange.to)) return;
  customRange = { ...r };
  const days = rangeDays(r);
  PERIODS.custom = { key: 'custom', days, label: rangeLabel(r), short: 'Custom', compare: `vs the ${days} days before` };
}

/** A monthly (30-day) figure for a period of `days`. */
export function scaleMonthly(monthly: number, days: number): number {
  return (monthly * days) / 30;
}

/** The lead-in that names a range inside a sentence: "In the last 7 days," or "Between Sep 22 and Oct 21, 2026,". */
export function periodLead(period: PeriodKey): string {
  if (period !== 'custom') return `In the last ${PERIODS[period].days} days,`;
  const { from, to } = getCustomRange();
  const a = parseDay(from), b = parseDay(to);
  const crossYear = a.getFullYear() !== b.getFullYear();
  return `Between ${dayLabel(a)}${crossYear ? `, ${a.getFullYear()}` : ''} and ${dayLabel(b)}, ${b.getFullYear()},`;
}
