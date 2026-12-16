export type PeriodKey = '7' | '30' | '90';

export type PeriodMeta = { key: PeriodKey; days: number; label: string; short: string; compare: string; /** "a week", for sentences like "working for a week". */ span: string };

/** Periods scale by exact days / 30, for hours and for cost. */
export const PERIODS: Record<PeriodKey, PeriodMeta> = {
  '7': { key: '7', days: 7, label: 'Last 7 days', short: '7 days', compare: 'vs the 7 days before', span: 'a week' },
  '30': { key: '30', days: 30, label: 'Last 30 days', short: '30 days', compare: 'vs the 30 days before', span: 'a month' },
  '90': { key: '90', days: 90, label: 'Last 90 days', short: '90 days', compare: 'vs the 90 days before', span: 'three months' },
};

export const PERIOD_KEYS: readonly PeriodKey[] = ['7', '30', '90'];

export function isPeriodKey(value: unknown): value is PeriodKey {
  return value === '7' || value === '30' || value === '90';
}

/** A monthly (30-day) figure for a period of `days`. */
export function scaleMonthly(monthly: number, days: number): number {
  return (monthly * days) / 30;
}
