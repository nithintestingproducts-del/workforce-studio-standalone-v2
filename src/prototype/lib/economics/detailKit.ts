/** Small helpers shared by the worker detail builders. */
import { TREND } from './data';
import type { PeriodKey } from '../roi/periods';
import type { Drill } from './records';

/** Chart items from a count map, each carrying the drill-down filter for its rows. */
export function items(counts: Record<string, number>, drill?: (k: string) => Drill) {
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value, drill: drill?.(label) }));
}

/** A change shown as a number, not a percentage: "▲ 37" for a value now 22% above the period before. */
export function up(value: number, pct: number, unit = ''): string {
  const diff = value - value / (1 + pct / 100);
  const shown = !Number.isInteger(value) && diff < 10 ? diff.toFixed(1) : Math.max(1, Math.round(diff)).toLocaleString('en-US');
  return `▲ ${shown}${unit}`;
}

/** A series that moves from `from` to `to` across the period's points (days, weeks or months). */
export function ramp(period: PeriodKey, from: number, to: number): number[] {
  const n = TREND[period].labels.length;
  return Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(1, n - 1) + (i % 2 ? 0.04 * (to - from) : 0));
}

/** Split a whole number across weights so the parts add up exactly (largest remainder). */
export function splitInt(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f).forEach(({ i }) => { if (left-- > 0) out[i] += 1; });
  return out;
}

/** Topics sized by capacity created: the worker's hours shared out in proportion to each topic's items. */
export function hoursByTopic(counts: Record<string, number>, hours: number, drill?: (k: string) => Drill) {
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const hrs = splitInt(Math.round(hours), sorted.map(([, c]) => c));
  return sorted.map(([label], i) => ({ label, value: hrs[i], drill: drill?.(label) }));
}

export type CapRow = { label: string; count?: number; unit?: string; hrs: number; drill?: Drill };
export type CapGroup = { id: string; tone: string; title: string; hrs: number; items?: number; rows?: CapRow[] };
/** A worker's Capacity created card: the same parts as the Value page's, scoped to one worker. */
export type Capacity = { hours: number; deltaPct: number; fte: number; groups: CapGroup[] };
export type CapDef = {
  id: string; tone: string; title: string; weight?: number; count?: number;
  rows?: { label: string; weight: number; count?: number; unit?: string; drill?: Drill }[];
};

/** Share a worker's hours across its groups (or the rows inside them) so every part adds up to the total. */
export function capacityOf(hours: number, deltaPct: number, fte: number, defs: CapDef[]): Capacity {
  const total = Math.round(hours);
  const leaves = defs.flatMap((d) => (d.rows ? d.rows.map((r) => r.weight) : [d.weight ?? 1]));
  const hs = splitInt(total, leaves);
  let k = 0;
  const groups = defs.map((d): CapGroup => {
    if (!d.rows) return { id: d.id, tone: d.tone, title: d.title, hrs: hs[k++], items: d.count };
    const rows = d.rows.map((r): CapRow => ({ label: r.label, count: r.count, unit: r.unit, hrs: hs[k++], drill: r.drill }));
    return { id: d.id, tone: d.tone, title: d.title, hrs: rows.reduce((t, r) => t + r.hrs, 0), items: rows.reduce((t, r) => t + (r.count ?? 0), 0), rows };
  });
  return { hours: total, deltaPct, fte, groups };
}

/** A worker's MTTR card: the Value page's, scoped to one worker. Minutes; each row compares with its own previous period. EXAMPLE DATA. */
export type MttrView = { trend?: number[]; rows: { id: string; title: string; tone: string; min: number; change: number }[] };
export const mttrOf = (resolved: number, assisted: number, changes: [number, number] = [-18, -6]): MttrView => ({
  rows: [
    { id: 'resolved', title: 'Resolved by Digits', tone: 'auto', min: resolved, change: changes[0] },
    { id: 'assisted', title: 'Assisted by Digits', tone: 'handover', min: assisted, change: changes[1] },
  ],
});
