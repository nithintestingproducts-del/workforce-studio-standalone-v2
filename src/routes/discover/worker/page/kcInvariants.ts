/**
 * Pure consistency checks for the Knowledge Curator example data. Empty result = consistent.
 * Runs in the prebuild gate (kcLive.test.ts) and at module load in dev.
 */
import { ledgerAggregates, weeklyFound } from './kcDerive';
import { adoptionPct, countsOf } from './kcScale';
import type { KcCounts, KcData, KcFoundJobId } from './kcTypes';

/** The PRD `value` block. For tests only: the app gets hours and ROI from the ROI engine. */
export const KC_PRD_VALUE = {
  hoursSaved: 64, fte: 0.4, ratePerHour: 46, saved: 2944, planFee: 900, net: 2044, roiPct: 227, paybackDays: 10,
} as const;

const FOUND_JOBS: readonly KcFoundJobId[] = ['bootstrap', 'create', 'edit', 'conflicts'];
const sum = (xs: readonly number[]) => xs.reduce((s, n) => s + n, 0);

/** The identities that must hold for flow counts at any period. */
export function kcCountInvariants(c: KcCounts, label = ''): string[] {
  const out: string[] = [];
  const at = label ? ` (${label})` : '';
  const check = (ok: boolean, msg: string) => { if (!ok) out.push(`${msg}${at}`); };
  const p = c.pipeline;
  const a = c.acceptance;
  const all = [...Object.values(p), a.asIs, a.minorEdits, a.majorEdits, ...Object.values(c.byJob), ...c.rejectionReasons.map((r) => r.count), c.deflectionIncidents];
  check(all.every((n) => Number.isInteger(n) && n >= 0), 'every flow count is a whole number, 0 or more');
  check(p.reviewed === p.accepted + p.rejected, `reviewed ${p.reviewed} = accepted ${p.accepted} + rejected ${p.rejected}`);
  check(p.found === p.waiting + p.reviewed, `found ${p.found} = waiting ${p.waiting} + reviewed ${p.reviewed}`);
  const jobs = sum(FOUND_JOBS.map((id) => c.byJob[id]));
  check(jobs === p.found, `the four jobs that find items add to found (${jobs} vs ${p.found})`);
  check(a.asIs + a.minorEdits + a.majorEdits === p.accepted, 'as is + minor + major edits = accepted');
  check(a.adoptionPctOfReviewed === adoptionPct(a.asIs, a.minorEdits, p.reviewed), 'adoption = round((as is + minor) / reviewed)');
  check(p.published + p.acceptedWaitingToPublish === p.accepted, 'published + accepted waiting to publish = accepted');
  check(sum(c.rejectionReasons.map((r) => r.count)) === p.rejected, 'rejection reasons add to rejected');
  return out;
}

export function kcInvariants(data: KcData): string[] {
  const out: string[] = [];
  const check = (ok: boolean, msg: string) => { if (!ok) out.push(msg); };

  out.push(...kcCountInvariants(countsOf(data), '30 days'));

  const { backlog, byJob, pipeline: p, ledger, scope, replay } = data;
  const found = (id: string) => byJob.find((j) => j.id === id);

  // Backlog
  const conflicts = found('conflicts');
  check(backlog.duplicateOrConflictClusters === conflicts?.clustersOpen, 'backlog clusters = open conflict clusters');
  check(conflicts?.clustersOpen === conflicts?.found, 'open conflict clusters = conflicts found');
  check(backlog.slaDays === data.workflows.expirySlaDays, 'backlog SLA = workflows expiry SLA');

  // Ledger vs the headline numbers
  const agg = ledgerAggregates(ledger);
  check(new Set(ledger.map((l) => l.id)).size === ledger.length, 'ledger ids are unique');
  check(agg.found === p.found, `ledger rows (${agg.found}) = found (${p.found})`);
  check(agg.byStatus.waiting === p.waiting, 'ledger waiting = pipeline waiting');
  check(agg.byStatus.published === p.published, 'ledger published = pipeline published');
  check(agg.byStatus.accepted === p.acceptedWaitingToPublish, 'ledger accepted = pipeline accepted waiting to publish');
  check(agg.byStatus.dismissed === p.rejected, 'ledger dismissed = pipeline rejected');
  check(agg.byStatus.expired === 0, 'no expired rows in the 30-day ledger');
  check(agg.accepted === p.accepted && agg.reviewed === p.reviewed, 'ledger accepted and reviewed match the pipeline');
  for (const id of FOUND_JOBS) check(agg.byJob[id] === (found(id)?.found ?? -1), `ledger ${id} rows = byJob found`);
  check(agg.edit.asIs === data.acceptance.asIs && agg.edit.minor === data.acceptance.minorEdits && agg.edit.major === data.acceptance.majorEdits, 'ledger edit classes = acceptance');
  for (const reason of data.rejectionReasons) check((agg.reasons[reason.reason] ?? 0) === reason.count, `ledger reason "${reason.reason}" = ${reason.count}`);
  check(agg.expiringWithin7Days === backlog.expiringWithin7Days, 'ledger expiring within 7 days = backlog');
  check(agg.needsReview === backlog.needsReview, 'ledger needs review = backlog');
  check(agg.conflictsWaiting === byJob.find((j) => j.id === 'conflicts')?.found && agg.conflictsWaiting === backlog.duplicateOrConflictClusters, 'every conflicts finding is waiting and open');
  const weeks = weeklyFound(ledger);
  check(sum(weeks) === p.found, `weekly buckets (${weeks.join(' + ')}) add to found`);

  // Row-level rules
  for (const l of ledger) {
    const id = `${l.id} "${l.article}"`;
    check(Number.isInteger(l.daysAgo) && l.daysAgo >= 0 && l.daysAgo <= 29, `${id}: daysAgo 0 to 29`);
    if (l.job === 'create' || l.job === 'edit') check(l.evidence >= scope.minTicketsPerTopic, `${id}: evidence at least ${scope.minTicketsPerTopic}`);
    check(l.evidence > 0, `${id}: has evidence`);
    const accepted = l.status === 'accepted' || l.status === 'published';
    check(accepted === Boolean(l.approvedBy), `${id}: approvedBy only on accepted or published rows`);
    check(accepted === Boolean(l.edit), `${id}: edit class only on accepted or published rows`);
    check((l.status === 'dismissed') === Boolean(l.reason), `${id}: reason only on dismissed rows`);
    check((l.job === 'conflicts') === Boolean(l.recommendation), `${id}: recommendation only on conflicts rows`);
    check(l.job !== 'conflicts' || l.status === 'waiting', `${id}: conflicts findings are waiting`);
    check((l.status === 'waiting') === (l.expiresInDays !== undefined), `${id}: expiresInDays only on waiting rows`);
    if (l.status === 'waiting') check(l.expiresInDays === backlog.slaDays - l.daysAgo, `${id}: expires in SLA days minus days ago`);
    check(!l.needsReview || l.status === 'waiting', `${id}: needsReview only on waiting rows`);
  }

  // Top recommendations point at real waiting rows
  for (const rec of data.topRecommendations) {
    const kind = rec.kind === 'Edit' ? 'edit' : rec.kind === 'Create' ? 'create' : 'conflicts';
    const match = ledger.some((l) => l.job === kind && l.status === 'waiting' && l.evidence === rec.citations);
    check(match, `recommendation "${rec.title}" matches a waiting ${kind} row with ${rec.citations} tickets`);
  }

  // Scope
  check(scope.inScope.every((c) => c.autonomy.startsWith('Level 0')), 'every in-scope collection is Level 0');
  check(data.workflows.autonomyLevels.filter((l) => l.available).map((l) => l.level).join() === '0', 'only autonomy level 0 is available');

  // Workflows and jobs
  const ids = ['bootstrap', 'create', 'edit', 'conflicts'];
  check(data.workflows.permissions.map((x) => x.job).join() === ids.join(), 'permissions table has the four jobs in order');
  check(data.jobs.map((j) => j.id).join() === ids.join(), 'four job definitions in order');
  check(data.byJob.map((j) => j.id).join() === ids.join(), 'byJob has the four jobs in order');
  check(data.workflows.neverList.length === 3, 'three never-allowed rules');
  check(data.workflows.guardrails.length === 11, 'eleven guardrails');

  // Replay
  const dr = replay.drafts;
  const creates = dr.filter((d) => d.job === 'create').length;
  const edits = dr.filter((d) => d.job === 'edit').length;
  check(replay.totals.newDrafts >= creates && replay.totals.refreshes >= edits, 'replay totals cover the example rows');
  check(replay.totals.findings >= replay.findings.length, 'replay findings total covers the example rows');
  check(replay.topicsFound >= replay.totals.newDrafts + replay.totals.refreshes, 'replay topics found cover its drafts and refreshes');
  const evidence = [...dr.map((d) => d.evidence), ...replay.findings.map((f) => f.evidence)];
  check(evidence.every((n) => n >= scope.minTicketsPerTopic && n <= replay.ticketsAnalysed), 'replay evidence is between the minimum and the tickets analysed');
  check(sum(dr.map((d) => d.evidence)) <= replay.ticketsAnalysed, 'replay draft evidence fits inside the tickets analysed');
  check(replay.estimateLabel === 'estimate' && replay.safetyNote === 'Nothing is created or sent', 'replay is labelled estimate and safe');

  return out;
}
