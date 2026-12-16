import { getCustomRange, type PeriodKey } from '../../../lib/roi/periods';

/** Every worker that can have an Economics page, live or not. Route ids. */
export const ECONOMICS_WORKERS = ['concierge', 'resolver', 'curator', 'software', 'hardware'] as const;
export type EconomicsWorkerId = (typeof ECONOMICS_WORKERS)[number];

/** Kept for old links: `crew` plus the worker ids. */
export type EconomicsTab = 'crew' | EconomicsWorkerId;

export function isEconomicsWorker(value: string | undefined): value is EconomicsWorkerId {
  return ECONOMICS_WORKERS.includes(value as EconomicsWorkerId);
}

export function isEconomicsTab(value: string | undefined): value is EconomicsTab {
  return value === 'crew' || isEconomicsWorker(value);
}

/**
 * The crew page (`crew`) or a worker's dedicated page, carrying the period so the window stays the same.
 * Crew: /discover/economics. Worker: /discover/economics/workers/:id.
 */
export function economicsPath(tab: EconomicsTab, period: PeriodKey): string {
  const base = tab === 'crew' ? '/discover/economics' : `/discover/economics/workers/${tab}`;
  if (period !== 'custom') return `${base}?period=${period}`;
  const { from, to } = getCustomRange();
  return `${base}?period=custom&from=${from}&to=${to}`;
}
