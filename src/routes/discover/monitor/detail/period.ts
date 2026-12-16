import { readPerf } from './store';
import { useMonitor } from './store';
import { useSavedScope } from './store';

const DAYS: Record<string, number> = { '1': 1, '7': 7, '30': 30, '90': 90, '180': 180 };
const NAMES: Record<string, string> = { '1': 'day', '7': '7 days', '30': '30 days', '90': '90 days', '180': '6 months' };
const PERIODS_BY_CADENCE: Record<string, string[]> = { '1d': ['1', '7', '30', '90'], '1w': ['7', '30', '90'], '1m': ['30', '90'], '6m': ['180'] };

const day = (e: Date): Date => new Date(e.getFullYear(), e.getMonth(), e.getDate());
export const addDays = (e: Date, t: number): Date => new Date(e.getFullYear(), e.getMonth(), e.getDate() + t);
/** The last scheduled run on or before `t`. */
function lastRun(cadence: string, t: Date): Date {
  const s = day(t);
  const r = s.getFullYear();
  const o = s.getMonth();
  if (cadence === '1d') return s;
  if (cadence === '1w') return addDays(s, -s.getDay());
  const eom = (d: number, u: number) => new Date(d, u + 1, 0);
  if (cadence === '1m') return +eom(r, o) === +s ? s : eom(r, o - 1);
  const a = eom(r, 5);
  const l = eom(r, 11);
  return s >= l ? l : s >= a ? a : eom(r - 1, 11);
}
const MONTH = { month: 'short' } as const;
/** "Nov 3 – Nov 9". */
export function rangeLabel(e: { from: Date; to: Date }, t = new Date()): string {
  const s = e.from.getFullYear() !== t.getFullYear() || e.to.getFullYear() !== t.getFullYear();
  const r = (o: Date) => `${o.toLocaleDateString('en-US', MONTH)} ${o.getDate()}${s ? `, ${o.getFullYear()}` : ''}`;
  return +e.from === +e.to ? r(e.to) : `${r(e.from)} – ${r(e.to)}`;
}
const lastRange = (end: Date, days: number) => ({ from: addDays(end, -(days - 1)), to: end });
const before = (r: { from: Date }, days: number) => ({ from: addDays(r.from, -days), to: addDays(r.from, -1) });
function reportDate(cadence: string, first: string | undefined, now = new Date()): Date {
  const r = lastRun(cadence, now);
  const o = first ? day(new Date(first)) : null;
  return o && o > r && o <= day(now) ? o : r;
}

export interface PeriodInfo {
  id: string; days: number; cadence: string; range: { from: Date; to: Date }; name: string; label: string;
  prev: { from: Date; to: Date }; prevLabel: string;
}
/** The reporting period the headline numbers refer to: the last run, in the chosen window. */
export function usePeriod(): PeriodInfo {
  const scope = useSavedScope();
  const { sp } = useMonitor();
  const stored = readPerf<{ first?: string } | null>('run.first.v2', null);
  // Without a stored first run the build records "now" on first visit; treat it the same way.
  const first = stored?.first ?? new Date().toISOString();
  const cadence = scope.period === 'custom' ? '1w' : scope.period;
  const options = PERIODS_BY_CADENCE[cadence];
  const a = sp.get('period');
  const id = a && options.includes(a) ? a : options.includes('7') ? '7' : options[0];
  const end = addDays(reportDate(cadence, first), -1);
  const range = lastRange(end, DAYS[id]);
  const prev = before(range, DAYS[id]);
  return {
    id, days: DAYS[id], cadence, range, name: NAMES[id],
    label: `${id === '1' ? 'Yesterday' : `Last ${NAMES[id]}`} (${rangeLabel(range)})`,
    prev, prevLabel: `${id === '1' ? 'Previous day' : `Previous ${NAMES[id]}`} (${rangeLabel(prev)})`,
  };
}
