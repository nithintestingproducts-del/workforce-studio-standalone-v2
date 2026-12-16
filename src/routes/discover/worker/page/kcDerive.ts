/** Pure helpers for Knowledge Curator Live. No React, no mock import. */
import type {
  KcEditClass, KcFoundJobId, KcJobId, KcLedgerRow, KcRejectionReason, KcStatus,
} from './kcTypes';

export const KC_JOB_ORDER: readonly KcJobId[] = ['bootstrap', 'create', 'edit', 'conflicts'];
export const KC_STATUS_ORDER: readonly KcStatus[] = ['waiting', 'accepted', 'published', 'dismissed', 'expired'];

export const KC_JOB_LABEL: Record<KcJobId, string> = {
  bootstrap: 'Bootstrapping', create: 'New content', edit: 'Edit content', conflicts: 'Conflicts and duplicates',
};
export const KC_STATUS_LABEL: Record<KcStatus, string> = {
  waiting: 'Waiting for you', accepted: 'Accepted, not published', dismissed: 'Dismissed', published: 'Published', expired: 'Expired',
};
export const KC_EDIT_LABEL: Record<KcEditClass, string> = { asIs: 'As is', minor: 'Small edits', major: 'Bigger edits' };

/** Weekly buckets over `daysAgo`, newest first. */
export const KC_WEEKS: readonly { id: string; label: string; from: number; to: number }[] = [
  { id: 'w0', label: 'This week', from: 0, to: 6 },
  { id: 'w1', label: '1 week ago', from: 7, to: 13 },
  { id: 'w2', label: '2 weeks ago', from: 14, to: 20 },
  { id: 'w3', label: '3 weeks ago', from: 21, to: 29 },
];

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function whenLabel(daysAgo: number): string {
  if (daysAgo <= 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  return `${daysAgo} days ago`;
}

/** Proposals found per week, newest week first. */
export function weeklyFound(rows: readonly KcLedgerRow[]): number[] {
  return KC_WEEKS.map((w) => rows.filter((r) => r.daysAgo >= w.from && r.daysAgo <= w.to).length);
}

export type LedgerAggregates = {
  found: number;
  byStatus: Record<KcStatus, number>;
  byJob: Record<KcFoundJobId, number>;
  accepted: number;
  reviewed: number;
  edit: Record<KcEditClass, number>;
  reasons: Partial<Record<KcRejectionReason, number>>;
  expiringWithin7Days: number;
  needsReview: number;
  conflictsWaiting: number;
};

export function ledgerAggregates(rows: readonly KcLedgerRow[]): LedgerAggregates {
  const byStatus: Record<KcStatus, number> = { waiting: 0, accepted: 0, dismissed: 0, published: 0, expired: 0 };
  const byJob: Record<KcFoundJobId, number> = { bootstrap: 0, create: 0, edit: 0, conflicts: 0 };
  const edit: Record<KcEditClass, number> = { asIs: 0, minor: 0, major: 0 };
  const reasons: Partial<Record<KcRejectionReason, number>> = {};
  let expiring = 0;
  let needsReview = 0;
  let conflictsWaiting = 0;
  for (const r of rows) {
    byStatus[r.status] += 1;
    byJob[r.job] += 1;
    if (r.edit && (r.status === 'accepted' || r.status === 'published')) edit[r.edit] += 1;
    if (r.status === 'dismissed' && r.reason) reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
    if (r.status === 'waiting') {
      if (r.expiresInDays !== undefined && r.expiresInDays <= 7) expiring += 1;
      if (r.needsReview) needsReview += 1;
      if (r.job === 'conflicts') conflictsWaiting += 1;
    }
  }
  const accepted = byStatus.accepted + byStatus.published;
  return {
    found: rows.length, byStatus, byJob, accepted, reviewed: accepted + byStatus.dismissed, edit, reasons,
    expiringWithin7Days: expiring, needsReview, conflictsWaiting,
  };
}

/** Filter by job and status. 'all' or undefined means no filter. Keeps the input order. */
export function filterLedger<T extends { job: KcJobId; status: KcStatus }>(
  rows: readonly T[],
  filter: { job?: KcJobId | 'all'; status?: KcStatus | 'all' },
): T[] {
  const { job = 'all', status = 'all' } = filter;
  return rows.filter((r) => (job === 'all' || r.job === job) && (status === 'all' || r.status === status));
}

/** Band shares that always add up to 100 (largest remainder). Order: ready, improve, notReady. */

/** Dismissal detail for the ledger: the reason, or the Merge/Split/Update/Retire recommendation. */
export function ledgerDetail(row: KcLedgerRow): string {
  if (row.status === 'dismissed') return row.reason ?? '';
  if (row.recommendation) return row.recommendation;
  if (row.edit && (row.status === 'accepted' || row.status === 'published')) return KC_EDIT_LABEL[row.edit];
  return '';
}
