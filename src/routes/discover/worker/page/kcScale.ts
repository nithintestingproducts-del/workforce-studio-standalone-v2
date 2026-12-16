/**
 * Period scaling for the Knowledge Curator flow counts (7 / 30 / 90 days).
 * Only flow counts scale. Snapshots (AI readiness, backlog, scope, ledger) never do.
 * Scaling is hierarchical with largest remainder, so every identity still holds.
 */
import { PERIODS, scaleMonthly } from '../../../../lib/roi/periods';
import type { KcCounts, KcData, KcFoundJobId, KcPeriod, KcReasonRow } from './kcTypes';

const FOUND_JOBS: readonly KcFoundJobId[] = ['bootstrap', 'create', 'edit', 'conflicts'];

/** Share `total` among `weights` as whole numbers that add up to `total` (largest remainder, earlier index wins ties). */
export function apportion(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0);
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const base = weights.map((w) => Math.floor((total * w) / sum));
  const rest = weights.map((w, i) => ({ i, rem: (total * w) % sum }));
  rest.sort((a, b) => b.rem - a.rem || a.i - b.i);
  let left = total - base.reduce((s, n) => s + n, 0);
  for (const { i } of rest) {
    if (left <= 0) break;
    base[i] = (base[i] ?? 0) + 1;
    left -= 1;
  }
  return base;
}

export function adoptionPct(asIs: number, minor: number, reviewed: number): number {
  return reviewed > 0 ? Math.round(((asIs + minor) / reviewed) * 100) : 0;
}

/** The flow counts of the 30-day example, as stored. */
export function countsOf(data: KcData): KcCounts {
  const byJob = {} as Record<KcFoundJobId, number>;
  for (const id of FOUND_JOBS) byJob[id] = data.byJob.find((j) => j.id === id)?.found ?? 0;
  return {
    pipeline: { ...data.pipeline },
    acceptance: { ...data.acceptance },
    byJob,
    rejectionReasons: data.rejectionReasons.map((r) => ({ ...r })),
    deflectionIncidents: data.deflection.incidentsResolvedWithKcKnowledge,
  };
}

/** Flow counts for a period. At '30' these are the stored numbers, exactly. */
export function scaleCounts(data: KcData, period: KcPeriod): KcCounts {
  const base = countsOf(data);
  if (period === '30') return base;
  const days = PERIODS[period].days;
  const p = base.pipeline;
  const a = base.acceptance;

  const found = Math.round(scaleMonthly(p.found, days));
  const [waiting = 0, reviewed = 0] = apportion(found, [p.waiting, p.reviewed]);
  const [accepted = 0, rejected = 0] = apportion(reviewed, [p.accepted, p.rejected]);
  const [published = 0, acceptedWaitingToPublish = 0] = apportion(accepted, [p.published, p.acceptedWaitingToPublish]);
  const [asIs = 0, minorEdits = 0, majorEdits = 0] = apportion(accepted, [a.asIs, a.minorEdits, a.majorEdits]);
  const jobCounts = apportion(found, FOUND_JOBS.map((id) => base.byJob[id]));
  const reasonCounts = apportion(rejected, base.rejectionReasons.map((r) => r.count));

  const byJob = {} as Record<KcFoundJobId, number>;
  FOUND_JOBS.forEach((id, i) => { byJob[id] = jobCounts[i] ?? 0; });
  const rejectionReasons: KcReasonRow[] = base.rejectionReasons.map((r, i) => ({ reason: r.reason, count: reasonCounts[i] ?? 0 }));

  return {
    pipeline: { found, reviewed, accepted, rejected, waiting, published, acceptedWaitingToPublish },
    acceptance: { asIs, minorEdits, majorEdits, adoptionPctOfReviewed: adoptionPct(asIs, minorEdits, reviewed) },
    byJob,
    rejectionReasons,
    deflectionIncidents: Math.round(scaleMonthly(base.deflectionIncidents, days)),
  };
}

export function periodLabel(period: KcPeriod): string {
  return PERIODS[period].label;
}

/** The +9% deflection change and the "41% previous" readiness exist for the 30-day view only. */
export function comparisonAvailable(period: KcPeriod): boolean {
  return period === '30';
}
