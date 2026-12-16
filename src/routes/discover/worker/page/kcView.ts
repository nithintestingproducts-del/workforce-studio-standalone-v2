/** Builds every view model the Knowledge Curator Live pages show. Pure: no React, no mock import. */
import { PERIODS } from '../../../../lib/roi/periods';
import {
  KC_EDIT_LABEL, KC_JOB_LABEL, KC_JOB_ORDER, KC_STATUS_LABEL, KC_STATUS_ORDER, KC_WEEKS,
  filterLedger, ledgerDetail, plural, weeklyFound, whenLabel,
} from './kcDerive';
import { comparisonAvailable, scaleCounts } from './kcScale';
import type {
  KcAuthorityView, KcBulkPublishView, KcData, KcDeflectionView, KcFilterOption, KcJobId, KcJobView,
  KcLedgerFilters, KcLedgerRowView, KcLive, KcPeriod, KcPeriodMeta, KcPipelineView, KcQueueView,
  KcRecommendationView, KcReplayView, KcScopeView, KcStat, KcStatus, KcTrendView,
} from './kcTypes';

const SOURCE_STATUS: Record<string, string> = {
  connected: 'Connected', syncing: 'Syncing', failed: 'Failed', 'not connected': 'Not connected',
};

function periodMeta(period: KcPeriod): KcPeriodMeta {
  const m = PERIODS[period];
  return {
    key: period, label: m.label, short: m.short, compare: m.compare, days: m.days,
    comparisonAvailable: comparisonAvailable(period),
    ledgerLabel: 'Last 30 days',
    snapshotNote: 'Article scores, the backlog and scope show today, whatever period you pick.',
  };
}

function pipelineView(c: ReturnType<typeof scaleCounts>, expiring: number): KcPipelineView {
  const p = c.pipeline;
  const a = c.acceptance;
  const stats: KcStat[] = [
    { id: 'found', label: 'Found', value: p.found, sub: 'proposals from your tickets and articles' },
    { id: 'reviewed', label: 'Reviewed', value: p.reviewed, sub: `${p.accepted} accepted, ${p.rejected} dismissed` },
    { id: 'accepted', label: 'Accepted', value: p.accepted, sub: `${a.asIs} as is, ${a.minorEdits} small edits, ${a.majorEdits} bigger edits` },
    { id: 'published', label: 'Published', value: p.published, sub: `${p.acceptedWaitingToPublish} accepted, not yet published` },
    { id: 'waiting', label: 'Waiting for you', value: p.waiting, sub: `${Math.min(expiring, p.waiting)} expire within 7 days` },
  ];
  return {
    found: p.found, reviewed: p.reviewed, accepted: p.accepted, rejected: p.rejected,
    published: p.published, waiting: p.waiting, acceptedWaiting: p.acceptedWaitingToPublish, stats,
  };
}

function jobViews(data: KcData, counts: ReturnType<typeof scaleCounts>): KcJobView[] {
  return data.jobs.map((def) => {
    const run = data.byJob.find((j) => j.id === def.id);
    const count = counts.byJob[def.id];
    const noun = def.outputNoun;
    return {
      ...def, count, output: plural(count, noun.one, noun.many), note: run?.note,
      lastRun: run?.lastRun ?? '', nextRun: run?.nextRun ?? '', mode: 'Suggest only' as const,
    };
  });
}

function queueView(data: KcData, counts: ReturnType<typeof scaleCounts>): KcQueueView {
  const waiting = counts.pipeline.waiting;
  return {
    waiting,
    expiringSoon: Math.min(data.backlog.expiringWithin7Days, waiting),
    adoptionPct: counts.acceptance.adoptionPctOfReviewed,
    adoptionLabel: 'of reviewed drafts used as is or with small edits',
    slaDays: data.backlog.slaDays,
    dismissedTotal: counts.pipeline.rejected,
    dismissed: counts.rejectionReasons,
  };
}

function deflectionView(data: KcData, counts: ReturnType<typeof scaleCounts>, period: KcPeriod): KcDeflectionView {
  const pct = comparisonAvailable(period) ? data.deflection.changeVsPreviousPct : null;
  const median = data.timeToTrustedKnowledgeDaysMedian;
  return {
    incidents: counts.deflectionIncidents,
    label: 'incidents resolved by AI agents using KC knowledge',
    estimate: 'estimate',
    changePct: pct,
    changeLabel: pct === null ? null : `${pct >= 0 ? '+' : '−'}${Math.abs(pct)}% ${PERIODS[period].compare}`,
    medianDays: median,
    medianLabel: `${plural(median, 'day', 'days')} from first recurring issue to a published article (median)`,
  };
}

function trendView(data: KcData): KcTrendView {
  const counts = weeklyFound(data.ledger);
  const max = Math.max(1, ...counts);
  const weeks = KC_WEEKS.map((w, i) => ({
    id: w.id, label: w.label, found: counts[i] ?? 0, heightPct: Math.round(((counts[i] ?? 0) / max) * 100),
  }));
  return { label: 'Found per week, last 30 days', total: counts.reduce((s, n) => s + n, 0), weeks, chronological: [...weeks].reverse() };
}

function recommendationViews(data: KcData): KcRecommendationView[] {
  return data.topRecommendations.map((rec, i) => ({
    ...rec,
    id: `rec-${i + 1}`,
    citationsLabel: plural(rec.citations, 'ticket', 'tickets'),
    impactLabel: rec.impactHrsPerMonth === undefined ? null : `About ${rec.impactHrsPerMonth} hrs a month`,
  }));
}

function scopeView(data: KcData): KcScopeView {
  const s = data.scope;
  return {
    inScope: s.inScope.map((c) => ({ ...c, autonomyLabel: `${c.autonomy} only` })),
    notInScope: s.notInScope.map((c) => ({ ...c, on: false })),
    inScopeArticles: s.inScope.reduce((n, c) => n + c.articles, 0),
    onCount: s.inScope.length,
    excluded: s.excluded,
    externalSources: s.externalSources.map((e) => ({
      ...e,
      statusLabel: SOURCE_STATUS[e.status] ?? e.status,
      lastSyncLabel: e.lastSync ?? 'Never',
      accessLabel: e.access ?? 'Not connected',
    })),
    lookbackMonths: s.lookbackMonths,
    lookbackLabel: plural(s.lookbackMonths, 'month', 'months'),
    minTicketsPerTopic: s.minTicketsPerTopic,
    minTicketsLabel: plural(s.minTicketsPerTopic, 'ticket', 'tickets'),
    evidencePolicy: s.evidencePolicy,
  };
}

function authorityView(data: KcData): KcAuthorityView {
  const w = data.workflows;
  const names = new Map(data.jobs.map((j) => [j.id, j]));
  return {
    levels: w.autonomyLevels.map((l) => ({ ...l, label: l.available ? 'Current' : 'Not available yet' })),
    permissions: w.permissions.map((row) => ({ ...row, jobNumber: names.get(row.job)?.number ?? 0, jobName: names.get(row.job)?.name ?? '' })),
    neverList: w.neverList,
    approvalWorkflow: w.approvalWorkflow,
    bulkPublish: w.bulkPublish,
    identity: w.identity,
    openProposalCap: { perOwner: w.openProposalCap.perOwner, label: `${w.openProposalCap.perOwner} open proposals per owner` },
    expirySlaDays: w.expirySlaDays,
    expiryLabel: `Proposals expire and escalate after ${w.expirySlaDays} days`,
    notifications: w.notifications,
    guardrails: w.guardrails,
  };
}

function replayView(data: KcData): KcReplayView {
  const r = data.replay;
  const shown = r.drafts.length;
  const total = r.totals.newDrafts + r.totals.refreshes;
  return {
    ...r,
    drafts: r.drafts.map((d) => ({ ...d, jobLabel: KC_JOB_LABEL[d.job] })),
    shownNote: `Showing ${shown} of ${total} drafts and ${r.findings.length} of ${r.totals.findings} findings`,
  };
}

function ledgerViews(data: KcData): KcLedgerRowView[] {
  return [...data.ledger]
    .sort((a, b) => a.daysAgo - b.daysAgo)
    .map((row) => ({
      ...row,
      jobLabel: KC_JOB_LABEL[row.job],
      statusLabel: KC_STATUS_LABEL[row.status],
      whenLabel: whenLabel(row.daysAgo),
      evidenceLabel: plural(row.evidence, 'ticket', 'tickets'),
      detail: ledgerDetail(row),
      approvedByLabel: row.approvedBy ?? '',
    }));
}

function filtersFor(rows: KcLedgerRowView[]): KcLedgerFilters {
  const jobs: KcFilterOption<KcJobId>[] = [
    { id: 'all', label: 'All jobs', count: rows.length },
    ...KC_JOB_ORDER.map((id) => ({ id, label: KC_JOB_LABEL[id], count: rows.filter((r) => r.job === id).length })),
  ];
  const statuses: KcFilterOption<KcStatus>[] = [
    { id: 'all', label: 'All', count: rows.length },
    ...KC_STATUS_ORDER.map((id) => ({ id, label: KC_STATUS_LABEL[id], count: rows.filter((r) => r.status === id).length })),
  ];
  return { jobs, statuses, apply: (filter) => filterLedger(rows, filter) };
}

function bulkPublishView(data: KcData, rows: KcLedgerRowView[]): KcBulkPublishView {
  const articles = rows
    .filter((r) => r.status === 'accepted')
    .map((r) => ({
      id: r.id, article: r.article, jobLabel: r.jobLabel, approvedBy: r.approvedBy ?? '', evidence: r.evidence,
      editLabel: r.edit ? KC_EDIT_LABEL[r.edit] : '',
    }));
  return { enabled: data.workflows.bulkPublish.enabled, confirmation: data.workflows.bulkPublish.confirmation, count: articles.length, articles };
}

export function buildKcLive(data: KcData, period: KcPeriod, labels: { example: string; estimate: string }): KcLive {
  const counts = scaleCounts(data, period);
  const ledger = ledgerViews(data);
  return {
    example: { label: labels.example, estimate: labels.estimate },
    periodMeta: periodMeta(period),
    pipeline: pipelineView(counts, data.backlog.expiringWithin7Days),
    jobs: jobViews(data, counts),
    queue: queueView(data, counts),
    deflection: deflectionView(data, counts, period),
    trend: trendView(data),
    recommendations: recommendationViews(data),
    scope: scopeView(data),
    authority: authorityView(data),
    replay: replayView(data),
    ledger,
    ledgerFilters: filtersFor(ledger),
    bulkPublish: bulkPublishView(data, ledger),
  };
}
