import { useSyncExternalStore } from 'react';
import { INSIGHTS, type Insight } from './data';
import { keptFor } from './Journey';

/*
  The Improve PRD on top of the existing insights: a status, the ICE factors, a fix type,
  who acted and when, and the post-approval numbers. Everything is derived from the insight
  data or seeded here, and what the admin does is kept in localStorage. All of it is mock.
*/

/** A fix goes New, then Shadow mode (runs beside agents and changes nothing), then Live. */
export type Status = 'new' | 'shadow' | 'approved' | 'dismissed' | 'archived';
export const STATUSES: Status[] = ['new', 'shadow', 'approved', 'dismissed', 'archived'];
export const STATUS_LABEL: Record<Status, string> = { new: 'New', shadow: 'Shadow mode', approved: 'Live', dismissed: 'Dismissed', archived: 'Archived' };

export type FixType = 'skill' | 'workflow' | 'connection' | 'article';
export const FIX_LABEL: Record<FixType, string> = { skill: 'Skill', workflow: 'Workflow', connection: 'Connection', article: 'Article' };

export const ARCHIVE_DAYS = 30;
export const SOON_DAYS = 7;
export const ADMIN = 'Tinoop Thomas';

export const FACTOR_HELP = {
  impact: 'Impact: how much time and effort the fix saves, from tickets affected, agent time and requester wait.',
  confidence: 'Confidence: how sure we are the fix works, from sample size, consistency and replay on past tickets.',
  ease: 'Ease: how simple it is to put live, from the number of changes and any set-up it depends on.',
  ice: 'ICE score: Impact × Confidence × Ease, out of 100.',
} as const;

export type Factors = { impact: number; confidence: number; ease: number };
export const iceScore = ({ impact, confidence, ease }: Factors) => Math.round((impact * confidence * ease) / 10);

const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)));
const level = (n: number) => (n >= 8 ? 'high' : n >= 6 ? 'medium' : 'low');
export const confidenceLevel = (n: number) => level(n) as 'high' | 'medium' | 'low';
/** The confidence as words on a card: the same bands as `confidenceLevel`, with 9 and up as Very high. */
export const confidenceLabel = (n: number) => (n >= 9 ? 'Very high' : n >= 8 ? 'High' : n >= 6 ? 'Medium' : 'Low');

/** Seeded: how old each insight is, and any fix type or status that is not the default. */
const SEED: Record<string, { age: number; fix?: FixType; status?: Status; by?: string; ago?: number; reason?: string; dep?: string }> = {
  ssp: { age: 1 },
  figma: { age: 2 },
  leave: { age: 4, fix: 'skill' },
  mfa: { age: 25, fix: 'connection' },
  powerbi: { age: 18, status: 'approved', by: 'Priya Nair', ago: 6 },
  appr: { age: 9, status: 'shadow', by: 'Priya Nair', ago: 4 },
  hand: { age: 12, status: 'shadow', by: ADMIN, ago: 1 },
  kb: { age: 3, fix: 'article' },
  fac: { age: 5, fix: 'article' },
  prn: { age: 9, fix: 'article' },
};

const hash = (text: string) => [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 997, 7);
const DAY = 86_400_000;
const NOW = Date.now();

export type Meta = {
  insight: Insight;
  factors: Factors;
  ice: number;
  fixType: FixType;
  summary: string;
  generated: number;
  ageDays: number;
  /** A dependency the fix needs first, when there is one. */
  dependency?: { name: string; ok: boolean };
};

const factorsFor = (insight: Insight): Factors => {
  const h = hash(insight.id);
  const impact = clamp(3 + insight.value.fte[1] * 2.4 + Math.min(insight.value.requests / 400, 2));
  // Confidence comes from the replay on past requests.
  const tested = replay(insight);
  // Every insight shown has passed its replay, so confidence is High (8) or Very high (9).
  const confidence = tested ? (tested.share >= 0.97 ? 9 : 8) : 8 + (h % 2);
  const ease = clamp(9 - insight.workflow.after.filter((node) => node.change === 'new').length * 1.2 - (h % 2) - (SEED[insight.id]?.fix === 'connection' ? 2 : 0));
  return { impact, confidence, ease };
};

/** Improve shows what every Digit Worker found; the page tabs narrow it to one. */
export const METAS: Meta[] = INSIGHTS.map((insight) => {
  const seed = SEED[insight.id] ?? { age: 7 };
  const factors = factorsFor(insight);
  const fixType = seed.fix ?? 'workflow';
  const generated = NOW - seed.age * DAY;
  return {
    insight,
    factors,
    ice: iceScore(factors),
    fixType,
    summary: insight.line,
    generated,
    ageDays: seed.age,
    dependency: seed.dep ? { name: seed.dep, ok: false } : undefined,
  };
});

export const metaOf = (id: string) => METAS.find((meta) => meta.insight.id === id);

/** What the admin has done to an insight. Absent means it is as seeded. */
export type Acted = {
  status: Status;
  by?: string;
  at?: number;
  reason?: string;
  /** When the fix went into shadow mode, kept once it is published. */
  shadowAt?: number;
  /** Set when an approved fix was turned off. */
  reverted?: { by: string; at: number };
  /** The admin's edits to the proposed fix. */
  edit?: Draft;
  /** The re-test the edited fix passed before it went live. */
  test?: TestResult;
};

export type DraftStep = { title: string; tool: string; change?: 'new' | 'removed' | 'kept' };
export type Draft = {
  name: string;
  condition: string;
  steps: DraftStep[];
  /** A skill fix: what the worker is told, what it may read, and the limits it keeps. */
  skill?: { instructions: string; sources: string[]; guardrails: string[] };
  /** A connection fix: the permissions the connection will hold. */
  scopes?: string[];
};

const seeded = (id: string): Acted => {
  const seed = SEED[id];
  if (!seed?.status) return { status: 'new' };
  return {
    status: seed.status,
    by: seed.by,
    at: seed.ago !== undefined ? NOW - seed.ago * DAY : undefined,
    reason: seed.reason,
    shadowAt: seed.status === 'shadow' && seed.ago !== undefined ? NOW - seed.ago * DAY : undefined,
  };
};

const KEY = 'improve.prd.v1';
const SEEN = 'improve.prd.seen.v1';

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: keep it in memory only */
  }
};

let records: { [id: string]: Acted } = read(KEY, {});
let seen: string[] = read(SEEN, []);
let snapshot = { records, seen };
const listeners = new Set<() => void>();
const emit = () => {
  snapshot = { records, seen };
  write(KEY, records);
  write(SEEN, seen);
  listeners.forEach((listener) => listener());
};

export const recordOf = (id: string): Acted => records[id] ?? seeded(id);

export function useImprove() {
  const state = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
  );
  return {
    recordOf: (id: string): Acted => state.records[id] ?? seeded(id),
    isFresh: (meta: Meta) => meta.ageDays <= 2 && !state.seen.includes(meta.insight.id) && (state.records[meta.insight.id] ?? seeded(meta.insight.id)).status === 'new',
  };
}

export const markSeen = (id: string) => {
  if (seen.includes(id)) return;
  seen = [...seen, id];
  emit();
};

const patch = (id: string, next: Partial<Acted>) => {
  records = { ...records, [id]: { ...recordOf(id), ...next } };
  emit();
};

export const dismiss = (id: string, reason?: string) =>
  patch(id, { status: 'dismissed', by: ADMIN, at: Date.now(), reason: reason?.trim() || undefined });
export const restore = (id: string) => patch(id, { status: 'new', by: undefined, at: undefined, reason: undefined });
export const toShadow = (id: string, edit?: Draft, test?: TestResult) =>
  patch(id, { status: 'shadow', by: ADMIN, at: Date.now(), shadowAt: Date.now(), reason: undefined, reverted: undefined, edit, test });
export const stopShadow = (id: string) => patch(id, { status: 'new', by: undefined, at: undefined, shadowAt: undefined });
export const approve = (id: string, edit?: Draft, test?: TestResult) =>
  patch(id, { status: 'approved', by: ADMIN, at: Date.now(), reason: undefined, reverted: undefined, edit, test });
export const turnOff = (id: string) => patch(id, { status: 'new', by: undefined, at: undefined, reverted: { by: ADMIN, at: Date.now() } });
export const saveEdit = (id: string, edit: Draft | undefined, test?: TestResult) => patch(id, { edit, test });
export const resetDemo = () => {
  records = {};
  seen = [];
  emit();
};

/** Days left before a New insight is archived on its own. */
export const archivesIn = (meta: Meta) => ARCHIVE_DAYS - meta.ageDays;

export const dateLabel = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * The opportunity in plain numbers: tickets a month, agent hours a month, requester hours
 * waiting, the FTE it frees, and how much faster one request gets.
 */
export const opportunity = (insight: Insight) => {
  const { requests, fte } = insight.value;
  const agentHours = Math.round(((fte[0] + fte[1]) / 2) * 160);
  const waitEach = Math.max(insight.wait[0] - insight.wait[1], 0);
  const waitHours = Math.round(requests * waitEach);
  const totalMinutes = insight.slices.reduce((sum, slice) => sum + slice.minutes, 0);
  const minutesSaved = totalMinutes - keptFor(insight.slices, insight.afterSlices);
  return {
    tickets: requests,
    agentHours,
    waitHours,
    waitEach,
    fte,
    minutesSaved,
    totalMinutes,
    fasterPct: totalMinutes ? Math.round((minutesSaved / totalMinutes) * 100) : 0,
  };
};

export const sumOpportunity = (insights: Insight[]) =>
  insights.reduce(
    (total, insight) => {
      const part = opportunity(insight);
      return {
        tickets: total.tickets + part.tickets,
        agentHours: total.agentHours + part.agentHours,
        waitHours: total.waitHours + part.waitHours,
        fte: [total.fte[0] + part.fte[0], total.fte[1] + part.fte[1]] as [number, number],
      };
    },
    { tickets: 0, agentHours: 0, waitHours: 0, fte: [0, 0] as [number, number] },
  );

/** Post-approval numbers: a little under the prediction, weekly, for the trend. */
export const performance = (insight: Insight, weeksLive = 6) => {
  const predicted = opportunity(insight);
  const h = hash(insight.id);
  const ratio = h % 4 === 0 ? 0.45 : 0.82 + (h % 5) / 40;
  const trend = Array.from({ length: weeksLive }, (_, week) => Math.round(predicted.tickets * ratio * (0.55 + (0.45 * (week + 1)) / weeksLive)));
  return {
    predicted,
    ratio,
    actual: {
      tickets: Math.round(predicted.tickets * ratio),
      agentHours: Math.round(predicted.agentHours * ratio),
      waitHours: Math.round(predicted.waitHours * ratio),
      fte: Math.round(((predicted.fte[0] + predicted.fte[1]) / 2) * ratio * 100) / 100,
    },
    trend,
    low: ratio < 0.6,
  };
};

/**
 * Shadow mode: the fix runs on live requests beside the agents and changes nothing. We count
 * the requests it saw, how often it would have done what the agent did, and what it would have
 * freed. It is ready to publish once it has seen WATCH_REQUESTS requests.
 */
export const shadowRun = (insight: Insight, since: number) => {
  const predicted = opportunity(insight);
  const h = hash(insight.id);
  const days = Math.max(1, Math.round((Date.now() - since) / DAY));
  const seen = Math.round((predicted.tickets / 30) * days);
  const agreed = Math.round(seen * (0.9 + (h % 8) / 100));
  // From the counts, so the percentage always matches "x of y requests".
  const share = seen ? agreed / seen : 0;
  const daily = Array.from({ length: Math.min(days, 14) }, (_, day) => Math.round((predicted.tickets / 30) * (0.7 + ((h + day * 7) % 6) / 10)));
  return {
    days,
    seen,
    agreed,
    share,
    ready: seen >= WATCH_REQUESTS,
    wouldFree: Math.round(((predicted.fte[0] + predicted.fte[1]) / 2) * share * 100) / 100,
    wouldSave: Math.round(predicted.agentHours * share),
    predicted,
    daily,
  };
};

/** Replay on past requests, read from the insight's checks ("52 of 54 replayed requests match"). */
export function replay(insight: Insight) {
  for (const check of insight.checks) {
    const match = /(\d+) of (\d+) replayed/.exec(check.result);
    if (match) {
      const matched = Number(match[1]);
      const total = Number(match[2]);
      return { matched, total, share: matched / total };
    }
  }
  return null;
}

/*
  Edits and re-tests. A wording edit (the fix name, a step's label) changes nothing the worker
  does, so the replay still holds. A behaviour edit (the trigger, steps added, removed or moved,
  a connection, the skill's instructions, sources or limits, permissions) means the replay no
  longer proves anything, so the fix must be tested again before it can go live.
*/
export type EditKind = 'none' | 'wording' | 'behaviour';

const behaviour = (draft: Draft) =>
  JSON.stringify({
    condition: draft.condition,
    steps: draft.steps.map((step) => [step.tool, step.change ?? '']),
    skill: draft.skill,
    scopes: [...(draft.scopes ?? [])].sort(),
  });

export const editKind = (draft: Draft, base: Draft): EditKind =>
  JSON.stringify(draft) === JSON.stringify(base) ? 'none' : behaviour(draft) === behaviour(base) ? 'wording' : 'behaviour';

/** The key a re-test is valid for: only what changes behaviour. */
export const testKey = (draft: Draft) => behaviour(draft);

export type TestResult = { key: string; matched: number; total: number; level: 'Very high' | 'High' | 'Lower'; differs: string[] };

/** Replay the edited fix on the same past tickets (simulated). Edits that take the work away from the worker, or loosen its limits, do worse. */
export const retest = (insight: Insight, draft: Draft, original: Draft): TestResult => {
  const base = replay(insight) ?? { matched: 48, total: 50 };
  let share = base.matched / base.total;
  const automated = (d: Draft) => d.steps.filter((step) => step.change === 'new').length;
  const human = (d: Draft) => d.steps.filter((step) => step.change === 'kept').length;
  if (original.steps.length && automated(draft) === 0) share = Math.min(share, 0.42);
  if (human(draft) < human(original)) share -= 0.18;
  share -= draft.steps.filter((step, at) => original.steps[at] && step.tool !== original.steps[at].tool).length * 0.02;
  share -= draft.steps.filter((step) => step.change === 'new' && !original.steps.some((old) => old.title === step.title)).length * 0.015;
  if (draft.skill && original.skill) {
    share -= (original.skill.sources.length - draft.skill.sources.length) * 0.22;
    share -= (original.skill.guardrails.length - draft.skill.guardrails.length) * 0.07;
    if (draft.skill.instructions !== original.skill.instructions) share -= 0.01;
  }
  const matched = Math.max(0, Math.min(base.total, Math.round(share * base.total)));
  const ratio = matched / base.total;
  const [prefix, serial] = insight.ticket.split('-');
  const misses = Math.min(3, base.total - matched);
  return {
    key: testKey(draft),
    matched,
    total: base.total,
    level: ratio >= 0.97 ? 'Very high' : ratio >= 0.9 ? 'High' : 'Lower',
    differs: Array.from({ length: misses }, (_, at) => `${prefix}-${Number(serial) + 311 * (at + 3)}`),
  };
};

/** How fresh the replay is. Older than two weeks, it is run again when the page opens. */
export const freshness = (meta: Meta) => (meta.ageDays > 14 ? 'Re-tested today. Same result.' : meta.ageDays <= 1 ? 'Tested today' : `Tested ${meta.ageDays} days ago`);

export const WATCH_REQUESTS = 50;
