/**
 * Economics inputs. EXAMPLE DATA (Acme, Pro), layered on the ROI mock in `lib/roi/mock.ts`.
 * Realized counts and minutes come from that mock, so hours here always match the Value page.
 * This file adds what Economics needs on top: category, the check that confirmed each job,
 * how many jobs were attempted, and the scorecard figures per worker.
 */
import type { WorkerId } from '../roi/config';
import { PERIODS, dayLabel, getCustomRange, parseDay, type PeriodKey } from '../roi/periods';

export type Category = 'Simple' | 'Medium' | 'Complex';

/** How a job ended, which decides the check that confirms it. */
export type PathId = 'auto' | 'handover' | 'assist';

export type JobMeta = {
  category: Category;
  /** Realized ÷ attempted, 0 to 1. */
  realizedRate: number;
  /** Share of realized jobs by path; sums to 1. */
  paths: Record<PathId, number>;
};

export type WorkerMeta = {
  /** What the worker's artefacts are called. */
  artefact: { one: string; many: string };
  /** Resolved with no ticket created, over 30 days. Counted on the Resolver (and the Handlers), never the Concierge. */
  deflected30: number;
  /** Completed end to end with no human, percent. Null when every output is reviewed. */
  automationPct: number | null;
  /** Finished with a human decision, percent. */
  humanDecisionPct: number;
  /** Average resolution time in minutes: this worker vs human-led, same period. Null when not measured. */
  resolutionMin: { worker: number; human: number } | null;
  /** Active time per job in seconds, waits excluded. */
  agentSeconds: number;
  /** Hours from hand-overs still inside the review window. Independent of period length. */
  pendingHours: number;
  liveSince: string;
};

export const JOB_META: Record<string, JobMeta> = {
  how: { category: 'Simple', realizedRate: 0.9, paths: { auto: 1, handover: 0, assist: 0 } },
  pw: { category: 'Simple', realizedRate: 0.95, paths: { auto: 0.9, handover: 0.1, assist: 0 } },
  hr: { category: 'Simple', realizedRate: 0.88, paths: { auto: 0.85, handover: 0.15, assist: 0 } },
  brief: { category: 'Simple', realizedRate: 0.97, paths: { auto: 0, handover: 1, assist: 0 } },
  sort: { category: 'Simple', realizedRate: 0.96, paths: { auto: 0.8, handover: 0.2, assist: 0 } },
  cause: { category: 'Medium', realizedRate: 0.82, paths: { auto: 0.3, handover: 0.5, assist: 0.2 } },
  out: { category: 'Medium', realizedRate: 0.9, paths: { auto: 0.7, handover: 0.3, assist: 0 } },
  reply: { category: 'Simple', realizedRate: 0.93, paths: { auto: 0.2, handover: 0, assist: 0.8 } },
  draft: { category: 'Complex', realizedRate: 0.8, paths: { auto: 0, handover: 0, assist: 1 } },
  fresh: { category: 'Medium', realizedRate: 0.9, paths: { auto: 0, handover: 0, assist: 1 } },
  reo: { category: 'Simple', realizedRate: 0.85, paths: { auto: 1, handover: 0, assist: 0 } },
  lic: { category: 'Simple', realizedRate: 0.92, paths: { auto: 0.75, handover: 0.25, assist: 0 } },
  inst: { category: 'Simple', realizedRate: 0.94, paths: { auto: 0.85, handover: 0.15, assist: 0 } },
  app: { category: 'Medium', realizedRate: 0.88, paths: { auto: 0.7, handover: 0.3, assist: 0 } },
  ren: { category: 'Simple', realizedRate: 0.95, paths: { auto: 0.8, handover: 0.2, assist: 0 } },
  rem: { category: 'Simple', realizedRate: 0.96, paths: { auto: 0.9, handover: 0.1, assist: 0 } },
  lap: { category: 'Medium', realizedRate: 0.86, paths: { auto: 0.6, handover: 0.4, assist: 0 } },
  mon: { category: 'Simple', realizedRate: 0.93, paths: { auto: 0.8, handover: 0.2, assist: 0 } },
  brk: { category: 'Medium', realizedRate: 0.84, paths: { auto: 0.55, handover: 0.45, assist: 0 } },
  per: { category: 'Simple', realizedRate: 0.95, paths: { auto: 0.85, handover: 0.15, assist: 0 } },
  mob: { category: 'Simple', realizedRate: 0.9, paths: { auto: 0.7, handover: 0.3, assist: 0 } },
};

export const WORKER_META: Record<WorkerId, WorkerMeta> = {
  conc: {
    artefact: { one: 'conversation', many: 'Conversations' },
    deflected30: 0,
    automationPct: 66,
    humanDecisionPct: 0,
    resolutionMin: { worker: 1.7, human: 252 },
    agentSeconds: 45,
    pendingHours: 6,
    liveSince: 'Jun 2026',
  },
  tr: {
    artefact: { one: 'ticket', many: 'Tickets' },
    deflected30: 936,
    automationPct: 58,
    humanDecisionPct: 14,
    resolutionMin: { worker: 126, human: 450 },
    agentSeconds: 38,
    pendingHours: 14,
    liveSince: 'Jul 2026',
  },
  sh: {
    artefact: { one: 'request', many: 'Requests' },
    deflected30: 118,
    automationPct: 56,
    humanDecisionPct: 18,
    resolutionMin: { worker: 84, human: 576 },
    agentSeconds: 40,
    pendingHours: 5,
    liveSince: 'Sep 2026',
  },
  hh: {
    artefact: { one: 'request', many: 'Requests' },
    deflected30: 52,
    automationPct: 59,
    humanDecisionPct: 23,
    resolutionMin: { worker: 1080, human: 3120 },
    agentSeconds: 42,
    pendingHours: 4,
    liveSince: 'Sep 2026',
  },
  kc: {
    artefact: { one: 'article', many: 'Articles' },
    deflected30: 0,
    automationPct: null,
    humanDecisionPct: 0,
    resolutionMin: null,
    agentSeconds: 240,
    pendingHours: 4,
    liveSince: 'Aug 2026',
  },
};

export const PATH_LABEL: Record<PathId, { name: string; check: string; final: string }> = {
  auto: { name: 'Fully autonomous', check: 'Quality score above 4 of 5', final: 'When scored, daily' },
  handover: { name: 'Before a hand-over', check: 'No one reverses it in the review window', final: 'When the window ends' },
  assist: { name: 'Assist accepted', check: 'The person accepts the output', final: 'On accept' },
};

/** Share of the period's hours in each slice of the trend chart, plus the change vs the period before. */
type Trend = { labels: string[]; shape: number[]; deltaPct: number; unit: string };

const PRESET_TREND: Record<'7' | '30' | '90', Trend> = {
  '7': { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], shape: [0.17, 0.18, 0.17, 0.18, 0.16, 0.07, 0.07], deltaPct: 9, unit: 'day' },
  '30': { labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'], shape: [0.21, 0.24, 0.26, 0.29], deltaPct: 18, unit: 'week' },
  '90': { labels: ['Aug', 'Sep', 'Oct'], shape: [0.27, 0.33, 0.4], deltaPct: 46, unit: 'month' },
};

/**
 * A custom range auto-groups like the presets: by day up to 14 days, by week up to 92, then by month.
 * Weekdays carry more work than weekends, and later buckets slightly more (the crew is growing).
 */
function customTrend(): Trend {
  const { from } = getCustomRange();
  const days = PERIODS.custom.days;
  const start = parseDay(from);
  const unit = days <= 14 ? 'day' : days <= 92 ? 'week' : 'month';
  const buckets: { label: string; weight: number }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const w = (d.getDay() === 0 || d.getDay() === 6 ? 0.4 : 1) * (0.85 + 0.3 * (i / Math.max(1, days - 1)));
    const label = unit === 'day' ? dayLabel(d) : unit === 'week' ? `Week ${Math.floor(i / 7) + 1}` : dayLabel(d).split(' ')[0];
    const last = buckets[buckets.length - 1];
    if (last && last.label === label) last.weight += w; else buckets.push({ label, weight: w });
  }
  const total = buckets.reduce((s, b) => s + b.weight, 0);
  return { labels: buckets.map((b) => b.label), shape: buckets.map((b) => b.weight / total), deltaPct: Math.round(9 + Math.min(37, days * 0.4)), unit };
}

/** Share of the period's hours in each slice of the trend chart, plus the change vs the period before. */
export const TREND: Record<PeriodKey, Trend> = {
  ...PRESET_TREND,
  get custom() { return customTrend(); },
};
