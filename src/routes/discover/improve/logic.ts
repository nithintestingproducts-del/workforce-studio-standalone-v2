import { INSIGHT_ROWS, SKILL_SPECS, CONNECTION_SPECS } from './rows';
import type { FinderFilter, FinderId, FixType, FlowStep, InsightRow, ConnectionSpec, SkillSpec, Slice, Status } from './types';

export { INSIGHT_ROWS, SKILL_SPECS, CONNECTION_SPECS };

/** The three Digital Workers that find fixes. Anyone else is "Others". */
export const FINDERS: Record<FinderId, { name: string; mark: string; does: string }> = {
  kc: { name: 'Knowledge Curator', mark: 'KC', does: 'Keeps the library right' },
  if: { name: 'Insights Finder', mark: 'IF', does: 'Finds where work waits or repeats' },
  aa: { name: 'Automation Architect', mark: 'AA', does: 'Designs the fix as a workflow' },
};
export const FINDER_IDS = Object.keys(FINDERS) as FinderId[];
export const FINDER_TABS: FinderFilter[] = ['all', 'aa', 'if', 'kc', 'others'];
export const finderLabel = (id: FinderFilter) => (id === 'all' ? 'All' : id === 'others' ? 'Others' : FINDERS[id].name);
export const matchesFinder = (filter: FinderFilter, worker: string) =>
  filter === 'all' ? true : filter === 'others' ? !FINDER_IDS.includes(worker as FinderId) : worker === filter;
export const finderGroupName = (filter: FinderFilter) =>
  filter === 'all' ? 'Your Digital Workers' : filter === 'others' ? 'Other Digital Workers' : FINDERS[filter].name;

export const STATUSES: Status[] = ['new', 'shadow', 'approved', 'dismissed', 'archived'];
export const STATUS_LABEL: Record<Status, string> = { new: 'New', shadow: 'Shadow mode', approved: 'Live', dismissed: 'Dismissed', archived: 'Archived' };
export const TYPE_LABEL: Record<FixType, string> = { skill: 'Skill', workflow: 'Workflow', connection: 'Connection', article: 'Article' };
export const CHANGE_LABEL = { new: 'Automated', removed: 'Removed', kept: 'Human stays' } as const;
export const CONNECTIONS = ['Figma', 'Analytics SSP', 'Power BI', 'Microsoft Entra ID', 'Workday'];

/** Days a New fix waits before it archives itself, and when the card starts to say so. */
export const ARCHIVE_AFTER_DAYS = 30;
export const ARCHIVE_WARN_DAYS = 7;
/** Requests watched before the full check in shadow mode, and again after publishing. */
export const WATCH_REQUESTS = 50;
export const PUBLISHER = 'Tinoop Thomas';
const DAY = 864e5;

/** Minutes as "1 h 52 min". */
export function dur(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
}

/** An FTE range as "2.1–2.5". */
export const fteText = ([low, high]: [number, number]) => `${low.toFixed(1)}–${high.toFixed(1)}`;

const decisionMinutes = (slices: Slice[]) => slices.filter((s) => s.kind === 'decision').reduce((t, s) => t + s.minutes, 0);
/** Minutes a request still takes with the fix: the human decision, or whatever `afterSlices` says. */
export const afterMinutes = (slices: Slice[], after?: Slice[]) => (after ? after.reduce((t, s) => t + s.minutes, 0) : decisionMinutes(slices));

export const confidenceLabel = (score: number) => (score >= 9 ? 'Very high' : score >= 8 ? 'High' : score >= 6 ? 'Medium' : 'Low');
export const CONFIDENCE_LEVELS = ['Low', 'Medium', 'High', 'Very high'] as const;

/** Where each fix is today, how old it is, and what kind of fix it is. Everything else starts as New. */
const META: Record<string, { age: number; fix?: FixType; status?: Status; by?: string; ago?: number }> = {
  ssp: { age: 1 },
  figma: { age: 2 },
  leave: { age: 4, fix: 'skill' },
  mfa: { age: 25, fix: 'connection' },
  powerbi: { age: 18, status: 'approved', by: 'Priya Nair', ago: 6 },
  appr: { age: 9, status: 'shadow', by: 'Priya Nair', ago: 4 },
  hand: { age: 12, status: 'shadow', by: PUBLISHER, ago: 1 },
  kb: { age: 3, fix: 'article' },
  fac: { age: 5, fix: 'article' },
  prn: { age: 9, fix: 'article' },
};

const hash = (s: string) => [...s].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 997, 7);
const clamp10 = (n: number) => Math.max(1, Math.min(10, Math.round(n)));

export type Replay = { matched: number; total: number; share: number };
/** "117 of 119 replayed requests match" as numbers. */
export function replayOf(row: InsightRow): Replay | null {
  for (const c of row.checks) {
    const m = /(\d+) of (\d+) replayed/.exec(c.result);
    if (m) return { matched: Number(m[1]), total: Number(m[2]), share: Number(m[1]) / Number(m[2]) };
  }
  return null;
}

export type Insight = {
  row: InsightRow;
  id: string;
  factors: { impact: number; confidence: number; ease: number };
  ice: number;
  fixType: FixType;
  ageDays: number;
};

function factorsOf(row: InsightRow) {
  const h = hash(row.id);
  const impact = clamp10(3 + row.value.fte[1] * 2.4 + Math.min(row.value.requests / 400, 2));
  const replay = replayOf(row);
  const confidence = replay ? (replay.share >= 0.97 ? 9 : 8) : 8 + (h % 2);
  const fixType = META[row.id]?.fix;
  const ease = clamp10(9 - row.workflow.after.filter((s) => s.change === 'new').length * 1.2 - (h % 2) - (fixType === 'connection' ? 2 : 0));
  return { impact, confidence, ease };
}

export const INSIGHTS: Insight[] = INSIGHT_ROWS.map((row) => {
  const meta = META[row.id] ?? { age: 7 };
  const factors = factorsOf(row);
  return { row, id: row.id, factors, ice: Math.round((factors.impact * factors.confidence * factors.ease) / 10), fixType: meta.fix ?? 'workflow', ageDays: meta.age };
});
export const insightById = (id: string) => INSIGHTS.find((i) => i.id === id);
export const daysToArchive = (i: Insight) => ARCHIVE_AFTER_DAYS - i.ageDays;

/* ---- What happened to a fix: the record ---- */

export type FixEdit = {
  name: string;
  condition: string;
  steps: { title: string; tool: string; change?: FlowStep['change'] }[];
  skill?: { instructions: string; sources: string[]; guardrails: string[] };
  scopes?: string[];
};
export type TestResult = { key: string; matched: number; total: number; level: 'Very high' | 'High' | 'Lower'; differs: string[] };
export type FixRecord = {
  status: Status;
  by?: string;
  at?: number;
  reason?: string;
  shadowAt?: number;
  reverted?: { by: string; at: number };
  edit?: FixEdit;
  test?: TestResult;
};

/** The record a fix starts with, before anyone acts on it. */
export function defaultRecord(id: string): FixRecord {
  const m = META[id];
  if (!m?.status) return { status: 'new' };
  const at = m.ago !== undefined ? Date.now() - m.ago * DAY : undefined;
  return { status: m.status, by: m.by, at, shadowAt: m.status === 'shadow' ? at : undefined };
}

/* ---- Numbers a fix predicts, and how it does once it runs ---- */

export type Prediction = {
  tickets: number;
  agentHours: number;
  waitHours: number;
  waitEach: number;
  fte: [number, number];
  minutesSaved: number;
  totalMinutes: number;
  fasterPct: number;
};
export function predict(row: InsightRow): Prediction {
  const { requests, fte } = row.value;
  const agentHours = Math.round(((fte[0] + fte[1]) / 2) * 160);
  const waitEach = Math.max(row.wait[0] - row.wait[1], 0);
  const total = row.slices.reduce((t, s) => t + s.minutes, 0);
  const saved = total - afterMinutes(row.slices, row.afterSlices);
  return { tickets: requests, agentHours, waitHours: Math.round(requests * waitEach), waitEach, fte, minutesSaved: saved, totalMinutes: total, fasterPct: total ? Math.round((saved / total) * 100) : 0 };
}
export function sumPredictions(rows: InsightRow[]) {
  return rows.reduce(
    (t, row) => {
      const p = predict(row);
      return { tickets: t.tickets + p.tickets, agentHours: t.agentHours + p.agentHours, waitHours: t.waitHours + p.waitHours, fte: [t.fte[0] + p.fte[0], t.fte[1] + p.fte[1]] as [number, number] };
    },
    { tickets: 0, agentHours: 0, waitHours: 0, fte: [0, 0] as [number, number] },
  );
}
export const midFte = ([a, b]: [number, number]) => (a + b) / 2;

export type LiveRun = {
  predicted: Prediction;
  ratio: number;
  actual: { tickets: number; agentHours: number; waitHours: number; fte: number };
  trend: number[];
  low: boolean;
};
/** How a published fix is doing against what was predicted (example numbers). */
export function liveRun(row: InsightRow, weeks = 6): LiveRun {
  const p = predict(row);
  const h = hash(row.id);
  const ratio = h % 4 === 0 ? 0.45 : 0.82 + (h % 5) / 40;
  const trend = Array.from({ length: weeks }, (_, i) => Math.round(p.tickets * ratio * (0.55 + (0.45 * (i + 1)) / weeks)));
  return {
    predicted: p,
    ratio,
    actual: { tickets: Math.round(p.tickets * ratio), agentHours: Math.round(p.agentHours * ratio), waitHours: Math.round(p.waitHours * ratio), fte: Math.round(midFte(p.fte) * ratio * 100) / 100 },
    trend,
    low: ratio < 0.6,
  };
}

export type ShadowRun = {
  days: number;
  seen: number;
  agreed: number;
  share: number;
  ready: boolean;
  wouldFree: number;
  wouldSave: number;
  predicted: Prediction;
  daily: number[];
};
/** What a fix in shadow mode has recorded so far (example numbers). */
export function shadowRun(row: InsightRow, since: number, now = Date.now()): ShadowRun {
  const p = predict(row);
  const h = hash(row.id);
  const days = Math.max(1, Math.round((now - since) / DAY));
  const seen = Math.round((p.tickets / 30) * days);
  const agreed = Math.round(seen * (0.9 + (h % 8) / 100));
  const share = seen ? agreed / seen : 0;
  const daily = Array.from({ length: Math.min(days, 14) }, (_, i) => Math.round((p.tickets / 30) * (0.7 + ((h + i * 7) % 6) / 10)));
  return { days, seen, agreed, share, ready: seen >= WATCH_REQUESTS, wouldFree: Math.round(midFte(p.fte) * share * 100) / 100, wouldSave: Math.round(p.agentHours * share), predicted: p, daily };
}

export const testedLabel = (i: Insight) => (i.ageDays > 14 ? 'Re-tested today. Same result.' : i.ageDays <= 1 ? 'Tested today' : `Tested ${i.ageDays} days ago`);

/* ---- The fix as it can be edited ---- */

/** The fix as suggested: what the editors start from and "Reset to suggestion" returns to. */
export function suggestedFix(row: InsightRow): FixEdit {
  const skill = SKILL_SPECS[row.id];
  const conn = CONNECTION_SPECS[row.id];
  return {
    name: row.fix,
    condition: `New ${row.service} request in the IT Help Desk`,
    steps: row.workflow.after.map((s) => ({ title: s.title, tool: s.tool ?? '', change: s.change })),
    skill: skill ? { instructions: skill.instructions, sources: skill.sources.map((s) => s.id), guardrails: skill.guardrails.map((g) => g.id) } : undefined,
    scopes: conn ? conn.scopes.filter((s) => s.needed).map((s) => s.id) : undefined,
  };
}

/** A change to the wording only, or to what the worker does? */
const behaviourKey = (e: FixEdit) =>
  JSON.stringify({ condition: e.condition, steps: e.steps.map((s) => [s.tool, s.change ?? '']), skill: e.skill, scopes: [...(e.scopes ?? [])].sort() });
export const testKey = behaviourKey;
export function diffKind(a: FixEdit, b: FixEdit): 'none' | 'wording' | 'behaviour' {
  return JSON.stringify(a) === JSON.stringify(b) ? 'none' : behaviourKey(a) === behaviourKey(b) ? 'wording' : 'behaviour';
}

/** What stops a fix from being published. */
export function problemsOf(edit: FixEdit, i: Insight): string[] {
  const conn = CONNECTION_SPECS[i.id];
  const out: string[] = [];
  if (!edit.name.trim()) out.push('The fix needs a name.');
  if (i.fixType === 'workflow') {
    edit.steps.forEach((s, n) => { if (!s.title.trim()) out.push(`Step ${n + 1} needs a name.`); });
    if (!edit.steps.length) out.push('The workflow needs at least one step.');
  }
  if (edit.skill && !edit.skill.instructions.trim()) out.push('Tell the skill what to do.');
  if (edit.skill && !edit.skill.sources.length) out.push('The skill needs at least one source to read from.');
  if (conn && edit.scopes) conn.scopes.filter((s) => s.needed && !edit.scopes!.includes(s.id)).forEach((s) => out.push(`The fix needs “${s.name}”.`));
  return out;
}

/** A re-test of an edited fix on past requests. Takes a moment in the UI; the result is worked out here. */
export function retest(row: InsightRow, edit: FixEdit, original: FixEdit): TestResult {
  const replay = replayOf(row) ?? { matched: 48, total: 50, share: 0.96 };
  let o = replay.matched / replay.total;
  const count = (e: FixEdit, c: string) => e.steps.filter((s) => s.change === c).length;
  if (original.steps.length && count(edit, 'new') === 0) o = Math.min(o, 0.42);
  if (count(edit, 'kept') < count(original, 'kept')) o -= 0.18;
  o -= edit.steps.filter((s, n) => original.steps[n] && s.tool !== original.steps[n]!.tool).length * 0.02;
  o -= edit.steps.filter((s) => s.change === 'new' && !original.steps.some((t) => t.title === s.title)).length * 0.015;
  if (edit.skill && original.skill) {
    o -= (original.skill.sources.length - edit.skill.sources.length) * 0.22;
    o -= (original.skill.guardrails.length - edit.skill.guardrails.length) * 0.07;
    if (edit.skill.instructions !== original.skill.instructions) o -= 0.01;
  }
  const matched = Math.max(0, Math.min(replay.total, Math.round(o * replay.total)));
  const share = matched / replay.total;
  const [prefix, num] = row.ticket.split('-');
  const missed = Math.min(3, replay.total - matched);
  return {
    key: testKey(edit),
    matched,
    total: replay.total,
    level: share >= 0.97 ? 'Very high' : share >= 0.9 ? 'High' : 'Lower',
    differs: Array.from({ length: missed }, (_, g) => `${prefix}-${Number(num) + 311 * (g + 3)}`),
  };
}

/* ---- Summaries for the list ---- */

export function groupSums(rows: InsightRow[]) {
  return sumPredictions(rows);
}

export type { ConnectionSpec, SkillSpec };
