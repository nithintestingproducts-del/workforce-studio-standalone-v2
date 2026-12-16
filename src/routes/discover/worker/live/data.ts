/**
 * What a live worker's Overview shows, put together from the functions the Value, Monitor and Improve pages already use.
 * Nothing here makes a number of its own: every figure is read from those modules (or is a share of two of their figures),
 * so this page and those pages agree in Live and in Issue.
 */
import type { WorkerId } from '../../../../lib/studio';
import {
  PERIOD_META, crewView, getCustomRange, itemSplit, workerPage,
  type Block, type EcoPeriod, type EngineId, type PageWorkerId, type Scenario,
} from '../../value/ecoData';
import {
  QUESTIONS, QUESTION_OFFSETS, aggregate, bandKey, bandName, jobsFor, rangeScale, type WorkerId as MonitorWorkerId,
} from '../../monitor/detail/model';
import { liveStatusFor } from '../../monitor/detail/live';
import {
  HEAT_ROWS, HELD_WORKERS, RANGE_SHARE, createSim, fmtAge, fmtMttr, mttrFor, oldestSince, openForRange, snapshot, stepSim, type OpenItem, type Snapshot,
} from '../../monitor/pulse';
import { MANAGER_SCOPE, WORKER_META } from '../../monitor/shared';
import { INSIGHTS, matchesFinder, predict, type Insight } from '../../improve/logic';

/** The workers Value has a page for, by our worker id. Freshworker has none. */
export const VALUE_ID: Partial<Record<WorkerId, PageWorkerId>> = { wc: 'concierge', tr: 'resolver', sh: 'software', hh: 'hardware', kc: 'curator' };
const ENGINE: Partial<Record<WorkerId, EngineId>> = { wc: 'conc', tr: 'tr', kc: 'kc' };
/** Monitor uses the same two-letter ids, for every worker but Freshworker. */
export const monitorIdOf = (id: WorkerId): MonitorWorkerId | null => (id === 'mc' || id === 'aa' || id === 'if' ? null : id);

/** A share that cannot divide by zero: null when there is nothing to share. */
export const share = (part: number, whole: number): number | null => (whole > 0 && Number.isFinite(part) ? (part / whole) * 100 : null);
export const pctText = (p: number | null) => (p === null ? '–' : `${Math.round(p)}%`);

export type Bar = { label: string; value: number };
const top = (items: Bar[], n: number) => [...items].sort((a, b) => b.value - a.value).slice(0, n);
const countsToBars = (counts: Record<string, number>): Bar[] => Object.entries(counts).map(([label, value]) => ({ label, value }));

const blocksOf = (page: ReturnType<typeof workerPage>): Block[] => [...page.headline, ...page.sections.flatMap((s) => s.blocks)];
const findBlock = <K extends Block['kind']>(page: ReturnType<typeof workerPage>, kind: K, title: RegExp) =>
  blocksOf(page).find((b) => b.kind === kind && 'title' in b && title.test(b.title)) as Extract<Block, { kind: K }> | undefined;
const mini = (page: ReturnType<typeof workerPage>, label: string) => page.minis?.find((m) => m.label === label);

/* ---- Value: work it did on its own, and the hours it gave back ------------------------------------------------- */

export type ValueSummary = {
  sentence?: string;
  liveSince?: string;
  delivered: { label: string; value: number; rate: number | null; rateLabel: string; change?: string; extra?: string };
  capacity: { hours: number; fte: number | null; change?: string };
  sources: { channels: Bar[]; topics: Bar[]; channelTitle: string; topicTitle: string };
};

export function valueSummary(id: WorkerId, period: EcoPeriod, scn: Scenario): ValueSummary | null {
  const vid = VALUE_ID[id];
  if (!vid) return null;
  const page = workerPage(vid, period, scn);
  const crew = crewView(period, scn);
  const engine = ENGINE[id];
  const hero = page.headline.find((b) => b.kind === 'kpi' && b.hero);
  const heroKpi = hero && hero.kind === 'kpi' ? hero : null;
  const hours = page.hours ?? 0;
  // Value's FTE is hours over one person's hours for the period; the crew figures give that divisor.
  const personHours = crew.fte > 0 ? crew.crew.hours / crew.fte : 0;
  const fte = engine ? crew.workerFte[engine] : personHours > 0 ? hours / personHours : null;
  const liveSince = engine ? crew.crew.workers.find((w) => w.id === engine)?.meta.liveSince : undefined;
  const capacity = { hours, fte: fte ?? null, change: heroKpi?.delta };

  if (id === 'wc') {
    const split = itemSplit('concierge', period, scn);
    const inChat = split.flow.deflected ?? 0;
    // Value counts conversations solved in chat on the Resolver's page too, with this change.
    const change = mini(workerPage('resolver', period, scn), 'Deflection')?.note;
    return {
      sentence: page.sentence, liveSince, capacity,
      delivered: { label: 'Conversations resolved in chat', value: inChat, rate: share(inChat, split.total), rateLabel: `of ${split.total.toLocaleString('en-US')} conversations`, change },
      sources: { channels: countsToBars(split.channels), topics: top(countsToBars(split.topics), 3), channelTitle: 'Conversations by channel', topicTitle: 'Top topics' },
    };
  }
  if (id === 'kc') {
    const drafted = mini(page, 'Drafted');
    const published = mini(page, 'Published');
    const refreshed = crew.crew.workers.find((w) => w.id === 'kc')?.jobs.find((j) => j.id === 'fresh')?.realized ?? 0;
    const draftedN = Number(drafted?.value ?? 0);
    const publishedN = Number(published?.value ?? 0);
    const split = itemSplit('curator', period, scn);
    return {
      sentence: page.sentence, liveSince, capacity,
      delivered: {
        label: 'Articles drafted', value: draftedN, rate: share(publishedN, draftedN), rateLabel: `published (${publishedN.toLocaleString('en-US')})`, change: drafted?.note,
        extra: `${Math.round(refreshed).toLocaleString('en-US')} articles refreshed`,
      },
      sources: { channels: countsToBars(split.channels), topics: top(countsToBars(split.topics), 3), channelTitle: 'Articles by channel', topicTitle: 'Top topics' },
    };
  }
  if (id === 'tr') {
    const split = itemSplit('resolver', period, scn);
    const auto = split.flow.auto ?? 0;
    const handed = split.flow.handover ?? 0;
    return {
      sentence: page.sentence, liveSince, capacity,
      delivered: { label: 'Incidents resolved without a person', value: auto, rate: share(auto, auto + handed), rateLabel: 'resolved on its own', change: mini(page, 'Auto-resolved')?.note },
      sources: { channels: countsToBars(split.channels), topics: top(countsToBars(split.topics), 3), channelTitle: 'Incidents by channel', topicTitle: 'Top topics' },
    };
  }
  // Software and Hardware Handler.
  const flow = findBlock(page, 'flow', /by flow/);
  const part = (label: string) => flow?.parts.find((p) => p.label === label)?.value ?? 0;
  const auto = part('Auto-resolved');
  const handed = part('Handed over');
  const channels = findBlock(page, 'bars', /by channel/);
  const topics = findBlock(page, 'tree', /by topic/);
  return {
    sentence: page.sentence, liveSince, capacity,
    delivered: { label: 'Requests fulfilled on its own', value: auto, rate: share(auto, auto + handed), rateLabel: 'fulfilled without a person', change: mini(page, 'Auto-resolved')?.note },
    sources: {
      channels: channels?.items.map(({ label, value }) => ({ label, value })) ?? [],
      topics: top(topics?.items.map(({ label, value }) => ({ label, value })) ?? [], 3),
      channelTitle: channels?.title ?? 'Requests by channel', topicTitle: 'Top topics',
    },
  };
}

/** What each worker adds from Value, besides the shared blocks. */
export type Extra =
  | { kind: 'split'; title: string; parts: Bar[] }
  | { kind: 'fulfilled'; title: string; groups: { title: string; items: Bar[] }[] }
  | { kind: 'trend'; title: string; meta?: string; points: Bar[] };

export function valueExtra(id: WorkerId, period: EcoPeriod, scn: Scenario): Extra | null {
  const vid = VALUE_ID[id];
  if (!vid || id === 'wc') return null;
  const page = workerPage(vid, period, scn);
  if (id === 'tr') {
    const d = findBlock(page, 'donut', /with vs without/);
    return d ? { kind: 'split', title: d.title, parts: d.parts.map(({ label, value }) => ({ label, value })) } : null;
  }
  if (id === 'kc') {
    const t = findBlock(page, 'trend', /quality/);
    const series = t?.series[0];
    return t && series ? { kind: 'trend', title: t.title, meta: t.meta, points: t.labels.map((label, i) => ({ label, value: series.values[i] ?? 0 })) } : null;
  }
  const section = page.sections.find((s) => s.title === 'What was fulfilled');
  if (!section) return null;
  return {
    kind: 'fulfilled', title: section.title,
    groups: section.blocks.flatMap((b) => (b.kind === 'donut' ? [{ title: b.title, items: b.parts.map(({ label, value }) => ({ label, value })) }]
      : b.kind === 'bars' ? [{ title: b.title, items: b.items.map(({ label, value }) => ({ label, value })) }] : [])),
  };
}

/* ---- Monitor: score, the five questions, MTTR ------------------------------------------------------------------ */

export type PerfSummary = {
  score: number; band: string; bandKey: string; items: number;
  questions: { label: string; value: number | null; gate?: number }[];
  mttr: { worker: string; human: string } | null;
};

/** The Monitor scale for an Overview period: the same `rangeScale` the Monitor pages use. */
export function monitorScale(period: EcoPeriod): number {
  if (period !== 'custom') return rangeScale(`${period}d`);
  const { from, to } = getCustomRange();
  return rangeScale('custom', from, to);
}

export function perfSummary(id: WorkerId, period: EcoPeriod, scn: Scenario): PerfSummary | null {
  const w = monitorIdOf(id);
  if (!w) return null;
  const jobs = jobsFor(scn).filter((j) => j.w === w && (w === 'kc' ? j.t === 'knowledge' : j.t !== 'knowledge'));
  if (!jobs.length) return null;
  const agg = aggregate(jobs, monitorScale(period));
  if (!Number.isFinite(agg.s)) return null;
  const offsets = QUESTION_OFFSETS[w] ?? [0, 0, 0, 0, 0];
  const m = mttrFor(scn)[w];
  return {
    score: agg.s, band: bandName(agg.s), bandKey: bandKey(agg.s), items: agg.v,
    questions: QUESTIONS.map((label, p) => (p === 3 ? { label, value: null, gate: agg.g } : { label, value: Math.min(5, agg.s + (offsets[p] ?? 0)) })),
    mttr: m ? { worker: fmtMttr(m.worker), human: fmtMttr(m.human) } : null,
  };
}

/** Jobs usage: how the digit's work divides between its jobs, as the share of items each one handled. */
export function jobUsage(id: WorkerId, scn: Scenario): { label: string; value: number }[] {
  const w = monitorIdOf(id);
  if (!w) return [];
  const jobs = jobsFor(scn).filter((j) => j.w === w && (w === 'kc' ? j.t === 'knowledge' : j.t !== 'knowledge'));
  // Jobs that share a name (Concierge's "Capture and hand over" is kept once for incidents and once for requests) are one row here.
  const RENAME: Record<string, string> = { 'Resolve in conversation': 'Resolved in the chat', 'Capture and hand over': 'Handed over as a ticket' };
  const rows = new Map<string, number>();
  for (const j of jobs) { const label = id === 'wc' ? RENAME[j.n] ?? j.n : j.n; rows.set(label, (rows.get(label) ?? 0) + j.v); }
  return [...rows].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export const statusNow = (id: WorkerId, scn: Scenario) => {
  const w = monitorIdOf(id);
  return w ? liveStatusFor(scn)[w] ?? null : null;
};

/* ---- Monitor Dashboard: the desk right now (open work items) ---------------------------------------------------- */

const desks: Partial<Record<Scenario, { snap: Snapshot; open: OpenItem[] }>> = {};
/** The Dashboard's desk as it starts (the same seed and warm-up as its `useSim`), on its default Live range. */
export function deskFor(scn: Scenario) {
  const hit = desks[scn];
  if (hit) return hit;
  const sim = createSim(7, scn);
  for (let i = 0; i < 60; i++) stepSim(sim, HELD_WORKERS);
  const snap = snapshot(sim, MANAGER_SCOPE);
  const desk = { snap, open: openForRange(snap, RANGE_SHARE.live, 'all', scn) };
  desks[scn] = desk;
  return desk;
}

const WAITING = ['Waiting on requester', 'Awaiting approval', 'Pending'];

export type Attention =
  | { kind: 'open'; total: number; inProgress: number; waiting: number; risk: number; breached: number; reasons: Bar[]; reasonsNote?: string }
  | { kind: 'concierge'; handed: number; total: number }
  | { kind: 'curator'; drafts: number; review: number; ready: number; oldest: string };

export function attention(id: WorkerId, period: EcoPeriod, scn: Scenario): Attention | null {
  if (id === 'mc' || id === 'aa' || id === 'if') return null;
  const { snap, open } = deskFor(scn);
  if (id === 'kc') {
    const old = oldestSince(snap.cur);
    return { kind: 'curator', drafts: snap.cur.length, review: snap.kb.review, ready: snap.kb.ready, oldest: old >= 86400 ? `${Math.floor(old / 86400)} d` : fmtAge(old) };
  }
  if (id === 'wc') {
    const split = itemSplit('concierge', period, scn);
    return { kind: 'concierge', handed: split.flow.handover ?? 0, total: split.total };
  }
  const name = WORKER_META[id].name;
  const mine = open.filter((item) => HEAT_ROWS.worker.of(item) === name);
  const page = workerPage(VALUE_ID[id]!, period, scn);
  const reasons = findBlock(page, 'bars', /Handed over reasons/);
  return {
    kind: 'open', total: mine.length,
    inProgress: mine.filter((i) => i.status === 'In progress').length,
    waiting: mine.filter((i) => WAITING.includes(i.status)).length,
    risk: mine.filter((i) => i.sla === 'risk').length,
    breached: mine.filter((i) => i.sla === 'breach').length,
    reasons: top(reasons?.items.map(({ label, value }) => ({ label, value })) ?? [], 3),
    reasonsNote: reasons?.meta,
  };
}

/* ---- Improve: fixes that change how this worker works ----------------------------------------------------------- */

/**
 * The fixes in Improve that change this worker's work. Improve records who found a fix, not who it changes, so this reads it
 * from each fix's own data:
 *  - Knowledge Curator: the article fixes it found (Improve's "Knowledge Curator" tab).
 *  - Employee Concierge: the leave skill is a Concierge skill (its skill spec), and the three article fixes change what the Concierge answers from.
 *  - Software Handler: the Analytics SSP, Figma and Power BI access fixes (software access it fulfils); and approval reminders, since its requests wait on approvals.
 *  - Hardware Handler: approval reminders, since its requests wait on approvals too.
 *  - Ticket Resolver: MFA resets (password and access), the VPN drop-outs (network incidents) and the handover routing (it sorts and routes).
 */
const AFFECTS: Record<string, WorkerId[]> = {
  leave: ['wc'], kb: ['wc', 'kc'], fac: ['wc', 'kc'], prn: ['wc', 'kc'],
  ssp: ['sh'], figma: ['sh'], powerbi: ['sh'], appr: ['sh', 'hh'],
  mfa: ['tr'], vpn: ['tr'], hand: ['tr'],
};

export const fixesFor = (id: WorkerId): Insight[] =>
  INSIGHTS.filter((i) => (id === 'kc' ? matchesFinder('kc', i.row.worker) : (AFFECTS[i.id] ?? []).includes(id)));

/** Open fixes (New or in Shadow mode), ranked the way Improve ranks them: in Issue the ones that remove the most waiting first. */
export function topFixes(id: WorkerId, scn: Scenario, statusOf: (fixId: string) => string, n = 2): Insight[] {
  const rank = (a: Insight, b: Insight) => (scn === 'issue' ? predict(b.row).waitHours - predict(a.row).waitHours : 0) || b.ice - a.ice;
  return fixesFor(id).filter((i) => ['new', 'shadow'].includes(statusOf(i.id))).sort(rank).slice(0, n);
}

export const periodLabel = (period: EcoPeriod) => PERIOD_META[period].label;
export const compareLabel = (period: EcoPeriod) => PERIOD_META[period].compare;
