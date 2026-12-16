import { isPeriodKey, type PeriodKey } from '../../../lib/roi/periods';

export const DEFAULT_PERIOD: PeriodKey = '7';

/** Reads `?period=` and falls back to 7 days when it is missing or not 7, 30 or 90. */
export function parsePeriod(value: string | null): PeriodKey {
  return isPeriodKey(value) ? value : DEFAULT_PERIOD;
}

/** A Value route that carries the period, so a drill-down keeps the same window. */
export function valuePath(period: PeriodKey, routeId?: string, workId?: string): string {
  const base = ['/discover/value', routeId, workId].filter(Boolean).join('/');
  return `${base}?period=${period}`;
}
