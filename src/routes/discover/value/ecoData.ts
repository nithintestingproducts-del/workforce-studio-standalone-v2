/**
 * Data and logic for the Value pages (the build calls them Economics), ported from the product-full build.
 * Every number and string is the build's. The figures are example data; the pages say so in their footers.
 */

import type { Scenario } from '../demo/scenario';

export type { Scenario };

/* ---- Periods ---------------------------------------------------------------------------------------------------- */

export type EcoPeriod = '7' | '30' | '90' | 'custom';
export type PresetPeriod = '7' | '30' | '90';

export type EcoPeriodMeta = { key: EcoPeriod; days: number; label: string; short: string; compare: string };

/** The newest day the example data covers. */
export const DATA_END = '2026-10-21';
/** The longest custom range, in days. */
export const MAX_RANGE_DAYS = 365;
export const PRESETS: PresetPeriod[] = ['7', '30', '90'];
export const DEFAULT_PERIOD: EcoPeriod = '7';

export const PERIOD_META: Record<EcoPeriod, EcoPeriodMeta> = {
  '7': { key: '7', days: 7, label: 'Last 7 days', short: '7 days', compare: 'vs the 7 days before' },
  '30': { key: '30', days: 30, label: 'Last 30 days', short: '30 days', compare: 'vs the 30 days before' },
  '90': { key: '90', days: 90, label: 'Last 90 days', short: '90 days', compare: 'vs the 90 days before' },
  custom: { key: 'custom', days: 30, label: 'Sep 22 – Oct 21, 2026', short: 'Custom', compare: 'vs the 30 days before' },
};

export function isEcoPeriod(value: unknown): value is EcoPeriod {
  return value === '7' || value === '30' || value === '90' || value === 'custom';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function parseDay(value: string): Date {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export const monthDay = (date: Date) => `${MONTHS[date.getMonth()]} ${date.getDate()}`;

export type DateRange = { from: string; to: string };

export function rangeDays({ from, to }: DateRange): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 864e5) + 1;
}

export function isValidRange(range: Partial<DateRange> | null | undefined): range is DateRange {
  if (!range?.from || !range.to || !/^\d{4}-\d{2}-\d{2}$/.test(range.from) || !/^\d{4}-\d{2}-\d{2}$/.test(range.to)) return false;
  const days = rangeDays(range as DateRange);
  return days >= 1 && days <= MAX_RANGE_DAYS && range.to <= DATA_END;
}

function rangeLabel({ from, to }: DateRange): string {
  const a = parseDay(from);
  const b = parseDay(to);
  return a.getFullYear() === b.getFullYear()
    ? `${monthDay(a)} – ${monthDay(b)}, ${b.getFullYear()}`
    : `${monthDay(a)}, ${a.getFullYear()} – ${monthDay(b)}, ${b.getFullYear()}`;
}

let custom: DateRange = { from: '2026-09-22', to: DATA_END };
export const getCustomRange = (): DateRange => custom;
/** Remembers a custom range and rewrites the Custom period's days, label and comparison. */
export function setCustomRange(range: DateRange): void {
  if (!isValidRange(range) || (range.from === custom.from && range.to === custom.to)) return;
  custom = { ...range };
  const days = rangeDays(range);
  PERIOD_META.custom = { key: 'custom', days, label: rangeLabel(range), short: 'Custom', compare: `vs the ${days} days before` };
}

/** A key for memoising anything that depends on the custom range. */
export function periodKeyOf(period: EcoPeriod): string {
  return period === 'custom' ? `custom:${custom.from}:${custom.to}` : period;
}

/** The link for a worker page (or the crew page) that keeps the period. */
export function ecoPath(target: string, period: EcoPeriod): string {
  const base = target === 'crew' ? '/discover/value' : `/discover/value/workers/${target}`;
  if (period !== 'custom') return `${base}?period=${period}`;
  return `${base}?period=custom&from=${custom.from}&to=${custom.to}`;
}

/** Plain counts scale linearly from a 30 day figure. */
export const scale30 = (value: number, days: number) => (value * days) / 30;

/* ---- Workers ---------------------------------------------------------------------------------------------------- */

export type EngineId = 'conc' | 'tr' | 'kc';
export type PageWorkerId = 'concierge' | 'resolver' | 'curator' | 'software' | 'hardware';

export const WORKER_PAGE_IDS: PageWorkerId[] = ['concierge', 'resolver', 'curator', 'software', 'hardware'];
export const isPageWorker = (id: string | undefined): id is PageWorkerId => !!id && (WORKER_PAGE_IDS as string[]).includes(id);

const ENGINE_IDS: EngineId[] = ['conc', 'tr', 'kc'];

type JobDef = { id: string; name: string; count30: number; minutes: number };
type WorkerDef = { id: EngineId; routeId: string; name: string; initials: string; base30: number; items: JobDef[] };

const WORKER_DEFS: WorkerDef[] = [
  { id: 'conc', routeId: 'concierge', name: 'Employee Concierge', initials: 'C', base30: 1420, items: [
    { id: 'how', name: 'How-to questions', count30: 480, minutes: 12 },
    { id: 'pw', name: 'Password resets', count30: 270, minutes: 12 },
    { id: 'hr', name: 'Leave and HR questions', count30: 186, minutes: 10 },
    { id: 'brief', name: 'Briefs and handoffs', count30: 570, minutes: 4 },
  ] },
  { id: 'tr', routeId: 'resolver', name: 'Ticket Resolver', initials: 'TR', base30: 1240, items: [
    { id: 'sort', name: 'Sort and route', count30: 1245, minutes: 4 },
    { id: 'cause', name: 'Find the cause', count30: 396, minutes: 10 },
    { id: 'out', name: 'Link tickets to an outage', count30: 310, minutes: 6 },
    { id: 'reply', name: 'Replies to requesters', count30: 240, minutes: 6 },
  ] },
  { id: 'kc', routeId: 'curator', name: 'Knowledge Curator', initials: 'KC', base30: 38, items: [
    { id: 'draft', name: 'Articles drafted', count30: 29, minutes: 60 },
    { id: 'fresh', name: 'Articles refreshed', count30: 42, minutes: 30 },
    { id: 'reo', name: 'Reopens prevented', count30: 70, minutes: 12 },
  ] },
];

type Paths = { auto: number; handover: number; assist: number };
const JOB_RULES: Record<string, { category: string; realizedRate: number; paths: Paths }> = {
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
};

type WorkerMeta = {
  artefact: { one: string; many: string };
  deflected30: number;
  automationPct: number | null;
  humanDecisionPct: number;
  resolutionMin: { worker: number; human: number } | null;
  agentSeconds: number;
  pendingHours: number;
  liveSince: string;
};
const WORKER_META: Record<EngineId, WorkerMeta> = {
  conc: { artefact: { one: 'conversation', many: 'Conversations' }, deflected30: 0, automationPct: 66, humanDecisionPct: 0, resolutionMin: { worker: 1.7, human: 252 }, agentSeconds: 45, pendingHours: 6, liveSince: 'Jun 2026' },
  tr: { artefact: { one: 'ticket', many: 'Tickets' }, deflected30: 936, automationPct: 58, humanDecisionPct: 14, resolutionMin: { worker: 126, human: 450 }, agentSeconds: 38, pendingHours: 14, liveSince: 'Jul 2026' },
  kc: { artefact: { one: 'article', many: 'Articles' }, deflected30: 0, automationPct: null, humanDecisionPct: 0, resolutionMin: null, agentSeconds: 240, pendingHours: 4, liveSince: 'Aug 2026' },
};

type Shape = { labels: string[]; shape: number[]; deltaPct: number; unit: string };
const PRESET_SHAPE: Record<PresetPeriod, Shape> = {
  '7': { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], shape: [0.17, 0.18, 0.17, 0.18, 0.16, 0.07, 0.07], deltaPct: 9, unit: 'day' },
  '30': { labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'], shape: [0.21, 0.24, 0.26, 0.29], deltaPct: 18, unit: 'week' },
  '90': { labels: ['Aug', 'Sep', 'Oct'], shape: [0.27, 0.33, 0.4], deltaPct: 46, unit: 'month' },
};

function customShape(): Shape {
  const { from } = getCustomRange();
  const days = PERIOD_META.custom.days;
  const start = parseDay(from);
  const unit = days <= 14 ? 'day' : days <= 92 ? 'week' : 'month';
  const parts: { label: string; weight: number }[] = [];
  for (let i = 0; i < days; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const weight = (day.getDay() === 0 || day.getDay() === 6 ? 0.4 : 1) * (0.85 + 0.3 * (i / Math.max(1, days - 1)));
    const label = unit === 'day' ? monthDay(day) : unit === 'week' ? `Week ${Math.floor(i / 7) + 1}` : monthDay(day).split(' ')[0]!;
    const last = parts[parts.length - 1];
    if (last && last.label === label) last.weight += weight;
    else parts.push({ label, weight });
  }
  const total = parts.reduce((sum, p) => sum + p.weight, 0);
  return { labels: parts.map((p) => p.label), shape: parts.map((p) => p.weight / total), deltaPct: Math.round(9 + Math.min(37, days * 0.4)), unit };
}

export const shapeFor = (period: EcoPeriod): Shape => (period === 'custom' ? customShape() : PRESET_SHAPE[period]);

export type JobRow = { id: string; name: string; category: string; minutes: number; realized: number; attempted: number; hours: number; unrealizedHours: number };
export type WorkerValue = {
  id: EngineId; routeId: string; name: string; meta: WorkerMeta; jobs: JobRow[]; hours: number; realized: number; paths: Paths;
  humanMinPerJob: number; attempted: number; unrealizedHours: number; pendingHours: number; artefacts: number; deflected: number; speedMultiple: number;
};
export type CrewValue = {
  period: EcoPeriod; workers: WorkerValue[]; paths: Paths; hours: number; unrealizedHours: number; pendingHours: number; realized: number;
  attempted: number; artefacts: number; deflected: number; deltaPct: number;
};

const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0);
const PATH_KEYS: (keyof Paths)[] = ['auto', 'handover', 'assist'];

/** In the Issue story Ticket Resolver slips most, Concierge a little, Curator not at all. */
const ISSUE_FACTOR: Record<EngineId, number> = { conc: 0.85, tr: 0.26, kc: 1 };
const ISSUE_MTTR_MIN = 234;

function workerValue(id: EngineId, period: EcoPeriod, scn: Scenario): WorkerValue {
  const def = WORKER_DEFS.find((w) => w.id === id)!;
  const issue = scn === 'issue';
  const f = issue ? ISSUE_FACTOR[id] : 1;
  const base = WORKER_META[id];
  const meta: WorkerMeta = issue
    ? { ...base, pendingHours: id === 'tr' ? 24 : base.pendingHours, resolutionMin: id === 'tr' ? { worker: ISSUE_MTTR_MIN, human: 450 } : base.resolutionMin }
    : base;
  const days = PERIOD_META[period].days;
  const paths: Paths = { auto: 0, handover: 0, assist: 0 };
  const jobs = def.items.map((item) => {
    const rule = JOB_RULES[item.id]!;
    const realized = scale30(item.count30 * f, days);
    const attempted = realized / (rule.realizedRate * (issue && id === 'tr' ? 0.88 : 1));
    const hours = (realized * item.minutes) / 60;
    PATH_KEYS.forEach((k) => { paths[k] += hours * rule.paths[k]; });
    return { id: item.id, name: item.name, category: rule.category, minutes: item.minutes, realized, attempted, hours, unrealizedHours: ((attempted - realized) * item.minutes) / 60 };
  });
  const hours = sum(jobs, (j) => j.hours);
  const realized = sum(jobs, (j) => j.realized);
  const humanMinPerJob = realized ? (hours * 60) / realized : 0;
  return {
    id, routeId: def.routeId, name: def.name, meta, jobs, hours, realized, paths, humanMinPerJob,
    attempted: sum(jobs, (j) => j.attempted), unrealizedHours: sum(jobs, (j) => j.unrealizedHours), pendingHours: meta.pendingHours,
    artefacts: scale30(def.base30 * f, days), deflected: scale30(meta.deflected30 * f, days), speedMultiple: (humanMinPerJob * 60) / meta.agentSeconds,
  };
}

export function crewValue(period: EcoPeriod, scn: Scenario = 'live'): CrewValue {
  const workers = ENGINE_IDS.map((id) => workerValue(id, period, scn));
  const paths: Paths = { auto: 0, handover: 0, assist: 0 };
  workers.forEach((w) => PATH_KEYS.forEach((k) => { paths[k] += w.paths[k]; }));
  return {
    period, workers, paths, hours: sum(workers, (w) => w.hours), unrealizedHours: sum(workers, (w) => w.unrealizedHours),
    pendingHours: sum(workers, (w) => w.pendingHours), realized: sum(workers, (w) => w.realized), attempted: sum(workers, (w) => w.attempted),
    artefacts: sum(workers, (w) => w.artefacts), deflected: sum(workers, (w) => w.deflected), deltaPct: scn === 'issue' ? -18 : shapeFor(period).deltaPct,
  };
}

/* ---- Formatting ------------------------------------------------------------------------------------------------- */

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
export const fmtHrs = (n: number) => `${fmt(n)} hrs`;
export const fmtPct = (n: number) => `${fmt(n)}%`;
/** Minutes, or hours once it passes an hour. */
export const fmtDuration = (min: number) => (min < 60 ? `${min.toFixed(min < 10 ? 1 : 0)} min` : `${(min / 60).toFixed(1)} hrs`);

/** "\u25B2 24" style delta from a current value and the percent it grew by. */
export function delta(current: number, pct: number, suffix = ''): string {
  if (pct < 0) {
    const drop = current / (1 + pct / 100) - current;
    return `\u25BC ${drop < 10 && !Number.isInteger(current) ? drop.toFixed(1) : Math.max(1, Math.round(drop)).toLocaleString('en-US')}${suffix}`;
  }
  const gain = current - current / (1 + pct / 100);
  return `\u25B2 ${!Number.isInteger(current) && gain < 10 ? gain.toFixed(1) : Math.max(1, Math.round(gain)).toLocaleString('en-US')}${suffix}`;
}

/** A gently wavy line from `from` to `to`, one point per label. */
export function wave(period: EcoPeriod, from: number, to: number): number[] {
  const n = shapeFor(period).labels.length;
  return Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(1, n - 1) + (i % 2 ? 0.04 * (to - from) : 0));
}

/* ---- Work handled, split and listed ----------------------------------------------------------------------------- */

export type FlowKey = 'deflected' | 'auto' | 'handover';
export const FLOW_KEYS: FlowKey[] = ['deflected', 'auto', 'handover'];
export const FLOW_NAME: Record<FlowKey, string> = { deflected: 'Deflection', auto: 'Auto-resolved', handover: 'Handed over' };
export const FLOW_LEGEND: Record<FlowKey, { name: string; note: string }> = {
  deflected: { name: 'Deflection', note: 'Solved in conversation, no ticket created. Counted on the Resolver' },
  auto: { name: 'Autonomous', note: 'Ticket or article completed by workers' },
  handover: { name: 'Human assisted', note: 'A person finished it' },
};
export const WORKER_NAME: Record<'concierge' | 'resolver' | 'curator', string> = { concierge: 'Employee Concierge', resolver: 'Ticket Resolver', curator: 'Knowledge Curator' };
export const ITEM_WORKERS: ('concierge' | 'resolver' | 'curator')[] = ['concierge', 'resolver', 'curator'];
const ITEM_NOUN: Record<string, string> = { concierge: 'Conversation', resolver: 'Incident', curator: 'Article' };

type Counts = Record<string, number>;
type ItemSource = {
  flow: Partial<Record<FlowKey, number>>; types?: Counts; topics: Counts; channels: Counts; reasons?: Counts; minutes: number;
};
const ITEM_SOURCES: Record<string, ItemSource> = {
  concierge: { flow: { deflected: 936, handover: 484 }, topics: { 'How-to': 480, 'Password & access': 330, 'Software & licences': 240, 'Policy & HR': 186, 'Devices & hardware': 120, Other: 64 }, channels: { Slack: 640, Teams: 470, Portal: 310 }, minutes: 9.25 },
  resolver: { flow: { auto: 983, handover: 257 }, types: { Incident: 806, 'Service request': 434 }, topics: { 'Password & access': 360, 'Software & licences': 300, 'Devices & hardware': 280, Outages: 170, Network: 130 }, channels: { Slack: 520, Teams: 390, Portal: 330 }, reasons: { Inconclusive: 112, Blocked: 83, Misrouted: 62 }, minutes: 9.9 },
  curator: { flow: { auto: 38 }, topics: { 'Knowledge articles': 38 }, channels: { Portal: 38 }, minutes: 101 },
};

/** Splits `total` across the keys of `weights`, keeping whole numbers that add up exactly. */
export function apportion(weights: Counts, total: number): Counts {
  const keys = Object.keys(weights);
  const sumW = keys.reduce((s, k) => s + weights[k]!, 0);
  const raw = keys.map((k) => (sumW ? (weights[k]! / sumW) * total : 0));
  const floors = raw.map(Math.floor);
  let left = total - floors.reduce((s, v) => s + v, 0);
  raw.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r).forEach(({ i }) => {
    if (left > 0) { floors[i]! += 1; left -= 1; }
  });
  return Object.fromEntries(keys.map((k, i) => [k, floors[i]!]));
}

/** Issue: fewer conversations deflected, far fewer tickets solved alone, more handed to people. 30 day figures. */
const ISSUE_FLOW: Record<string, Partial<Record<FlowKey, number>>> = {
  concierge: { deflected: 640, handover: 520 },
  resolver: { auto: 330, handover: 340 },
};

export type ItemSplit = {
  total: number; flow: Partial<Record<FlowKey, number>>; topics: Counts; channels: Counts; types: Counts; reasons?: Counts; minutes: number;
};

export function itemSplit(worker: 'concierge' | 'resolver' | 'curator', period: EcoPeriod, scn: Scenario = 'live'): ItemSplit {
  const base = ITEM_SOURCES[worker]!;
  const src: ItemSource = scn === 'issue' && ISSUE_FLOW[worker] ? { ...base, flow: ISSUE_FLOW[worker]! } : base;
  const days = PERIOD_META[period].days;
  const flow = Object.fromEntries(Object.entries(src.flow).map(([k, v]) => [k, Math.round(scale30(v ?? 0, days))])) as Partial<Record<FlowKey, number>>;
  const total = Object.values(flow).reduce((s, v) => s + (v ?? 0), 0);
  return {
    total, flow, topics: apportion(src.topics, total), channels: apportion(src.channels, total),
    types: apportion(src.types ?? { [ITEM_NOUN[worker]!]: total }, total), reasons: src.reasons ? apportion(src.reasons, flow.handover ?? 0) : undefined, minutes: src.minutes,
  };
}

const TITLES: Record<string, string[]> = {
  'How-to': ['How do I connect to the VPN?', 'Share my calendar with a team', 'Set up Outlook on my phone', 'Where is the expense policy?', 'Connect to the office printer'],
  'Password & access': ['Reset my password', 'Locked out after too many tries', 'Need access to the finance drive', 'MFA prompt not arriving', 'New password rejected'],
  'Software & licences': ['Request a Figma licence', 'Install Visual Studio Code', 'Adobe Acrobat keeps crashing', 'Licence expired for Tableau', 'Need Miro for a workshop'],
  'Policy & HR': ['How much leave do I have left?', 'Parental leave policy', 'Where is my payslip?', 'Change my home address', 'Public holidays next year'],
  'Devices & hardware': ['Laptop won’t turn on', 'Second monitor flickers', 'Keyboard missing keys', 'Docking station not detected', 'Phone screen cracked'],
  Outages: ['Email isn’t working', 'Can’t reach the intranet', 'Sign-in page timing out', 'Shared drive unavailable', 'Wi-Fi down in building B'],
  Network: ['VPN drops after sleep', 'Slow connection on floor 3', 'Cannot reach the build server', 'Proxy blocks a supplier site', 'DNS errors on guest Wi-Fi'],
  Other: ['Badge stopped working', 'Book a meeting room', 'Lost item at reception', 'Parking permit request', 'Desk move request'],
  'Knowledge articles': ['Set up the new SSO sign-in', 'Fix “Outlook sync paused”', 'Request a guest Wi-Fi code', 'Use the new expense tool', 'Connect to the VPN on Mac'],
};

function lcg(seed: number) {
  let t = seed >>> 0;
  return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; };
}
function shuffled(counts: Counts, rand: () => number): string[] {
  const list = Object.entries(counts).flatMap(([k, n]) => Array.from({ length: n }, () => k));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

const ID_PREFIX: Record<string, [string, number]> = { concierge: ['CNV-', 7e4], resolver: ['INC-', 48e3], curator: ['KB-', 300] };
const RECORDS_END = new Date(2026, 9, 21);

export type ItemRecord = {
  id: string; title: string; worker: 'concierge' | 'resolver' | 'curator'; type: string; flow: FlowKey; topic: string; channel: string;
  reason?: string; date: string; week: number; minutes: number;
};
export type ItemFilter = { q?: string; worker?: string; flow?: string; topic?: string; channel?: string; reason?: string; type?: string };

const recordCache = new Map<string, ItemRecord[]>();

/** The example records behind every number: one per item, spread over the period with a fixed seed. */
export function itemRecords(period: EcoPeriod, scn: Scenario = 'live'): ItemRecord[] {
  const end = period === 'custom' ? parseDay(getCustomRange().to) : RECORDS_END;
  const key = `${scn}:${periodKeyOf(period)}`;
  const hit = recordCache.get(key);
  if (hit) return hit;
  const days = PERIOD_META[period].days;
  const out: ItemRecord[] = [];
  ITEM_WORKERS.forEach((worker, wi) => {
    const split = itemSplit(worker, period, scn);
    const rand = lcg(97 + wi * 31 + days);
    const flows = shuffled(split.flow as Counts, rand);
    const topics = shuffled(split.topics, rand);
    const channels = shuffled(split.channels, rand);
    const types = shuffled(split.types, rand);
    const reasons = split.reasons ? shuffled(split.reasons, rand) : [];
    let reasonAt = 0;
    flows.forEach((flow, i) => {
      const back = Math.floor(rand() * days);
      const day = new Date(end);
      day.setDate(end.getDate() - back);
      const topic = topics[i]!;
      const titles = TITLES[topic] ?? ['Request'];
      out.push({
        id: `${ID_PREFIX[worker]![0]}${ID_PREFIX[worker]![1] + split.total - i}`,
        title: titles[i % titles.length]!,
        worker: flow === 'deflected' ? 'resolver' : worker,
        type: types[i]!, flow: flow as FlowKey, topic, channel: channels[i]!,
        reason: flow === 'handover' && reasons.length ? reasons[reasonAt++] : undefined,
        date: isoDay(day), week: Math.min(3, Math.floor((days - 1 - back) / Math.ceil(days / 4))),
        minutes: Math.max(1, Math.round(split.minutes * (0.6 + rand() * 0.8))),
      });
    });
  });
  out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  recordCache.set(key, out);
  return out;
}

export function filterRecords(rows: ItemRecord[], f: ItemFilter): ItemRecord[] {
  const q = f.q?.trim().toLowerCase();
  return rows.filter((r) =>
    (!f.worker || r.worker === f.worker) && (!f.flow || r.flow === f.flow) && (!f.topic || r.topic === f.topic) && (!f.channel || r.channel === f.channel)
    && (!f.reason || r.reason === f.reason) && (!f.type || r.type === f.type) && (!q || r.id.toLowerCase().includes(q) || r.title.toLowerCase().includes(q)));
}

/* ---- The crew page ---------------------------------------------------------------------------------------------- */

export type TopicRow = { id: string; name: string; items: number; hours: number; mttr: string };
export type ChannelRow = { id: string; name: string; items: number; deltaPct: number };
export type TypeRow = { id: string; workerId: EngineId; type: string; total: number; flow: Record<FlowKey, number> };

const TOPIC_MTTR: Record<string, string> = {
  'Password & access': '38 min', 'Software & licences': '2.6 hrs', 'How-to': '1.5 min', 'Devices & hardware': '3.4 hrs', 'Policy & HR': '2 min',
  Outages: '1.1 hrs', Network: '1.8 hrs', Other: '–', 'Knowledge articles': '–',
};
const CHANNEL_DELTA: Record<string, number> = { Slack: 22, Teams: 9, Portal: -6 };
const ISSUE_CHANNEL_DELTA: Record<string, number> = { Slack: -12, Teams: -18, Portal: -9 };
const ROUTE_OF: Record<EngineId, 'concierge' | 'resolver' | 'curator'> = { conc: 'concierge', tr: 'resolver', kc: 'curator' };
export const ROUTE_OF_ENGINE = ROUTE_OF;
export const TREE_TONE: Record<EngineId, string> = { conc: 'w1', tr: 'w2', kc: 'w3' };

function splitFlow(flow: Record<FlowKey, number>, types: Counts): Record<string, Record<FlowKey, number>> {
  const per = Object.fromEntries(FLOW_KEYS.map((k) => [k, apportion(types, flow[k])]));
  return Object.fromEntries(Object.keys(types).map((t) => [t, Object.fromEntries(FLOW_KEYS.map((k) => [k, per[k]![t]!]))])) as Record<string, Record<FlowKey, number>>;
}

const REQUESTERS_BY_PERIOD: Record<PresetPeriod, number> = { '7': 318, '30': 612, '90': 874 };
export const EMPLOYEES = 1240;
const FTE_HOURS_YEAR = 2080;
const HUMAN_MTTR_MIN = 450;

function uniqueRequesters(period: EcoPeriod): number {
  if (period !== 'custom') return REQUESTERS_BY_PERIOD[period];
  const d = PERIOD_META.custom.days;
  return d <= 7 ? Math.round((318 * d) / 7) : d <= 30 ? Math.round(318 + (294 * (d - 7)) / 23) : d <= 90 ? Math.round(612 + (262 * (d - 30)) / 60) : Math.min(EMPLOYEES, Math.round(874 + (d - 90) * 1.2));
}

export type RequesterBar = { label: string; value: number; quiet: boolean };
function requesterSeries(period: EcoPeriod): RequesterBar[] {
  if (period === '90') return Array.from({ length: 13 }, (_, i) => ({ label: `W${i + 1}`, value: 300 + i * 9 + ((i * 37) % 23), quiet: false }));
  const days = PERIOD_META[period].days;
  return Array.from({ length: days }, (_, i) => {
    const quiet = i % 7 === 5 || i % 7 === 6;
    return { label: `Day ${i + 1}`, value: quiet ? 22 + (i % 3) : 80 + Math.round(i * 0.9) + ((i * 7) % 11), quiet };
  });
}

export type CrewView = ReturnType<typeof crewView>;

export function crewView(period: EcoPeriod, scn: Scenario = 'live') {
  const issue = scn === 'issue';
  const crew = crewValue(period, scn);
  const days = PERIOD_META[period].days;
  const shape = shapeFor(period);
  const fteHours = (FTE_HOURS_YEAR * days) / 365;
  const byType: TypeRow[] = crew.workers.flatMap((w) => {
    const split = itemSplit(ROUTE_OF[w.id], period, scn);
    const flow = splitFlow({ deflected: split.flow.deflected ?? 0, auto: split.flow.auto ?? 0, handover: split.flow.handover ?? 0 }, split.types);
    return Object.entries(split.types).map(([type, total], k) => ({ id: k === 0 ? w.id : `${w.id}-${k}`, workerId: w.id, type, total, flow: flow[type]! }));
  });
  const flow: Record<FlowKey, number> = { deflected: 0, auto: 0, handover: 0 };
  byType.forEach((row) => FLOW_KEYS.forEach((k) => { flow[k] += row.flow[k]; }));

  const topics = new Map<string, TopicRow>();
  const channels = new Map<string, ChannelRow>();
  ITEM_WORKERS.forEach((worker) => {
    const split = itemSplit(worker, period, scn);
    Object.entries(split.topics).forEach(([name, n]) => {
      const row = topics.get(name) ?? { id: name, name, items: 0, hours: 0, mttr: TOPIC_MTTR[name] ?? '–' };
      row.items += n;
      row.hours += (n * split.minutes) / 60;
      topics.set(name, row);
    });
    Object.entries(split.channels).forEach(([name, n]) => {
      const row = channels.get(name) ?? { id: name.toLowerCase(), name, items: 0, deltaPct: (issue ? ISSUE_CHANNEL_DELTA : CHANNEL_DELTA)[name] ?? 0 };
      row.items += n;
      channels.set(name, row);
    });
  });

  const requesters = Math.round(uniqueRequesters(period) * (issue ? 0.82 : 1));
  const resolver = crew.workers.find((w) => w.id === 'tr');
  return {
    crew,
    fte: crew.hours / fteHours,
    workerFte: Object.fromEntries(crew.workers.map((w) => [w.id, w.hours / fteHours])) as Record<EngineId, number>,
    workHandled: byType.reduce((s, r) => s + r.total, 0),
    workDeltaPct: issue ? -22 : 12,
    flow,
    byType,
    mttr: { worker: resolver?.meta.resolutionMin?.worker ?? 0, human: HUMAN_MTTR_MIN },
    scenario: scn,
    topics: [...topics.values()].sort((a, b) => b.items - a.items),
    channels: [...channels.values()].sort((a, b) => b.items - a.items),
    requesters: { unique: requesters, sharePct: (requesters / EMPLOYEES) * 100, deltaPct: issue ? -12 : 9, series: requesterSeries(period).map((b) => ({ ...b, value: issue ? Math.max(1, Math.round(b.value * 0.82)) : b.value })) },
    capacitySeries: shape.labels.map((label, i) => ({
      label,
      byWorker: Object.fromEntries(crew.workers.map((w) => [w.id, w.hours * shape.shape[i]!])) as Record<EngineId, number>,
      total: crew.hours * shape.shape[i]!,
    })),
  };
}

/* ---- One worker's page ------------------------------------------------------------------------------------------ */

export type Drill = Partial<Omit<ItemFilter, 'q'>>;
export type BlockPart = { label: string; value: number; tone?: string; drill?: Drill };
export type Block =
  | { kind: 'kpi'; hero?: boolean; label: string; value: string; unit?: string; delta?: string; note?: string; info?: string }
  | { kind: 'flow'; title: string; meta?: string; parts: BlockPart[]; extra?: string }
  | { kind: 'donut'; title: string; meta?: string; flag?: string; percent?: boolean; parts: BlockPart[] }
  | { kind: 'bars'; title: string; meta?: string; items: { label: string; value: number; drill?: Drill }[] }
  | { kind: 'tree'; wide?: boolean; title: string; meta?: string; items: { label: string; value: number; drill?: Drill }[] }
  | { kind: 'trend'; wide?: boolean; title: string; meta?: string; value?: string; unit?: string; delta?: string; note?: string; suffix?: string; labels: string[]; series: { label: string; values: number[]; human?: boolean; tone?: string }[] };

export type WorkerPageData = {
  id: PageWorkerId; name: string; short: string; role: string; live: boolean; engineId?: EngineId; hours?: number; sentence?: string;
  minis?: { label: string; value: string; note?: string }[]; headline: Block[]; sections: { title: string; blocks: Block[] }[];
  willShow?: string[];
};

const entries = (counts: Counts, drill?: (label: string) => Drill) =>
  Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value, drill: drill?.(label) }));

const GAIN_PCT: Record<EngineId, number> = { conc: 18, tr: 22, kc: 31 };

type HandlerKind = 'software' | 'hardware';
type HandlerDef = {
  name: string; role: string; hours: number; total: number; withHandler: number; flow: Record<FlowKey, number>; mttr: { dw: number; human: number; unit: string };
  mtta: { dw: number; human: number }; sla: { dw: number; human: number }; jobs: Counts; topics: Counts; channels: Counts;
  typeA: { title: string; parts: Counts }; typeB: { title: string; parts: Counts }; reasons: Counts;
};
const HANDLERS: Record<HandlerKind, HandlerDef> = {
  software: { name: 'Software Handler', role: 'Fulfils software access and install requests', hours: 96, total: 640, withHandler: 452, flow: { deflected: 118, auto: 254, handover: 80 }, mttr: { dw: 1.4, human: 9.6, unit: 'hrs' }, mtta: { dw: 2.1, human: 22 }, sla: { dw: 9, human: 41 }, jobs: { Validate: 36, 'Select workflow': 28, Fulfil: 36 }, topics: { 'Licence request': 150, 'Install software': 112, 'Access to an app': 96, 'Licence renewal': 54, 'Remove software': 40 }, channels: { Slack: 210, Teams: 148, Portal: 94 }, typeA: { title: 'Requests by software type', parts: { SaaS: 286, Desktop: 166 } }, typeB: { title: 'Requests by publisher', parts: { Microsoft: 124, Adobe: 92, Atlassian: 78, Figma: 64, Other: 94 } }, reasons: { Inconclusive: 34, Blocked: 29, Misrouted: 17 } },
  hardware: { name: 'Hardware Handler', role: 'Fulfils hardware requests', hours: 74, total: 410, withHandler: 286, flow: { deflected: 52, auto: 168, handover: 66 }, mttr: { dw: 18, human: 52, unit: 'hrs' }, mtta: { dw: 3, human: 35 }, sla: { dw: 8, human: 29 }, jobs: { Validate: 31, 'Select workflow': 24, Fulfil: 45 }, topics: { 'New laptop': 92, 'Monitor or dock': 70, 'Replace broken device': 58, Peripherals: 42, 'Mobile phone': 24 }, channels: { Slack: 124, Teams: 98, Portal: 64 }, typeA: { title: 'Requests by device type', parts: { Laptop: 122, Monitor: 68, Peripherals: 58, Mobile: 38 } }, typeB: { title: 'Requests by location', parts: { London: 88, 'New York': 76, Bengaluru: 72, Remote: 50 } }, reasons: { Inconclusive: 21, Blocked: 16, Misrouted: 11, 'Stock unavailable': 18 } },
};

const mapValues = (counts: Counts, f: (n: number) => number): Counts => Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, f(v)]));

function handlerPage(kind: HandlerKind, period: EcoPeriod, labels: string[]): WorkerPageData {
  const r = HANDLERS[kind];
  const days = PERIOD_META[period].days;
  const i = (n: number) => Math.round(scale30(n, days));
  const hours = i(r.hours);
  const total = i(r.total);
  const withH = i(r.withHandler);
  const flow = { deflected: i(r.flow.deflected), auto: i(r.flow.auto), handover: i(r.flow.handover) };
  const sla = { dw: i(r.sla.dw), human: i(r.sla.human) };
  const short = kind === 'software' ? 'Software Handler' : 'Hardware Handler';
  const noun = kind;
  const faster = Math.round((1 - r.mttr.dw / r.mttr.human) * 100);
  return {
    id: kind, name: r.name, short, role: r.role, live: true, hours,
    sentence: `${r.name} took **${fmt(hours)} hours** off your team, deflected **${fmt(flow.deflected)} requests** before a ticket was needed, and fulfilled **${fmt(flow.auto)} ${noun} requests** on its own.`,
    minis: [
      { label: 'Deflection', value: fmt(flow.deflected), note: delta(flow.deflected, 12) },
      { label: 'Auto-resolved', value: fmt(flow.auto), note: delta(flow.auto, 15) },
      { label: 'Service requests', value: fmt(total), note: delta(total, 8) },
      { label: 'Fulfilment time', value: `${r.mttr.dw} ${r.mttr.unit}`, note: `Humans: ${r.mttr.human} ${r.mttr.unit}` },
    ],
    headline: [
      { kind: 'kpi', hero: true, label: 'Capacity created', value: fmt(hours), unit: 'hrs', delta: delta(hours, 24, ' hrs'), info: 'Capacity created by the Handler’s jobs' },
      { kind: 'kpi', label: 'Total service requests from DW', value: fmt(total), delta: delta(total, 8), note: `${fmt(withH)} touched by the Handler`, info: `${kind === 'software' ? 'Software' : 'Hardware'} service requests in the period` },
      { kind: 'kpi', label: 'Fulfilment time (MTTR)', value: String(r.mttr.dw), unit: r.mttr.unit, delta: `${faster}% faster`, note: `Humans: ${r.mttr.human} ${r.mttr.unit}`, info: 'Average fulfilment time of requests in the period, using the time rule' },
      { kind: 'tree', wide: true, title: 'Requests by topic', meta: 'Size = requests', items: entries(mapValues(r.topics, i)) },
      { kind: 'flow', title: 'Requests by flow', meta: `How the ${short}’s work ended`, parts: [
        { label: 'Deflection', value: flow.deflected, tone: 'deflected' },
        { label: 'Auto-resolved', value: flow.auto, tone: 'auto' },
        { label: 'Handed over', value: flow.handover, tone: 'handover' },
      ] },
    ],
    sections: [
      { title: 'Speed', blocks: [
        { kind: 'trend', title: 'Fulfilment time (MTTR) trend', meta: r.mttr.unit === 'hrs' ? 'Hours' : 'Minutes', labels, series: [
          { label: 'Digital worker', values: wave(period, r.mttr.dw * 1.3, r.mttr.dw * 0.85) },
          { label: 'Human equivalent', values: wave(period, r.mttr.human * 1.04, r.mttr.human * 0.96), human: true },
        ] },
        { kind: 'trend', title: 'First response (MTTA)', meta: 'Minutes', value: String(r.mtta.dw), unit: 'min', delta: `${Math.round((1 - r.mtta.dw / r.mtta.human) * 100)}% faster`, note: `Humans: ${r.mtta.human} min`, labels, series: [
          { label: 'Digital worker', values: wave(period, r.mtta.dw * 1.4, r.mtta.dw * 0.8) },
          { label: 'Human equivalent', values: wave(period, r.mtta.human * 1.05, r.mtta.human * 0.95), human: true },
        ] },
        { kind: 'trend', title: 'SLA breached', meta: 'Requests', value: fmt(sla.dw), delta: `\u25BC ${Math.max(1, Math.round((sla.dw * 0.3) / 0.7))}`, note: `Humans: ${fmt(sla.human)}`, labels, series: [
          { label: 'Digital worker', values: wave(period, (sla.dw / labels.length) * 1.4, (sla.dw / labels.length) * 0.7) },
          { label: 'Human equivalent', values: wave(period, (sla.human / labels.length) * 1.05, (sla.human / labels.length) * 0.95), human: true },
        ] },
      ] },
      { title: 'Work mix', blocks: [
        { kind: 'donut', title: `Requests with vs without the ${short}`, meta: '# and %', parts: [{ label: `With the ${short}`, value: withH }, { label: 'Without (people only)', value: total - withH, tone: 'human' }] },
        { kind: 'donut', title: 'Jobs usage', meta: 'Share of job runs', percent: true, parts: Object.entries(r.jobs).map(([label, value]) => ({ label, value })) },
      ] },
      { title: 'Demand', blocks: [{ kind: 'bars', title: 'Requests by channel', items: entries(mapValues(r.channels, i)) }] },
      { title: 'What was fulfilled', blocks: [
        { kind: 'donut', title: r.typeA.title, meta: '# and %', flag: 'TBD', parts: Object.entries(mapValues(r.typeA.parts, i)).map(([label, value]) => ({ label, value })) },
        { kind: 'bars', title: r.typeB.title, meta: 'Requests', items: entries(mapValues(r.typeB.parts, i)).sort((a, b) => +(a.label === 'Other') - +(b.label === 'Other')) },
      ] },
      { title: 'Hand-overs', blocks: [{ kind: 'bars', title: 'Handed over reasons', meta: `${fmt(flow.handover)} requests passed to a person`, items: entries(mapValues(r.reasons, i)) }] },
    ],
  };
}

export function workerPage(id: PageWorkerId, period: EcoPeriod, scn: Scenario = 'live'): WorkerPageData {
  const issue = scn === 'issue';
  const days = PERIOD_META[period].days;
  const r = (n: number) => Math.round(scale30(n, days));
  const labels = [...shapeFor(period).labels];
  const crew = crewView(period, scn);
  const hoursOf = (e: EngineId) => crew.crew.workers.find((w) => w.id === e)!.hours;
  const concierge = itemSplit('concierge', period, scn);
  const resolver = itemSplit('resolver', period, scn);
  const gainPct: Record<EngineId, number> = issue ? { conc: -8, tr: -74, kc: 31 } : GAIN_PCT;
  const conversations = issue ? concierge.total : r(1420);
  const withResolver = issue ? r(670) : r(1240);
  const peopleOnly = issue ? r(1090) : r(480);
  const incidents = issue ? withResolver + peopleOnly : r(1720);
  const heroKpi = (e: EngineId): Block => ({ kind: 'kpi', hero: true, label: 'Capacity created', value: Math.round(hoursOf(e)).toLocaleString('en-US'), unit: 'hrs', delta: delta(hoursOf(e), gainPct[e], ' hrs'), info: 'Human-equivalent hours of every job this worker did and did right' });

  if (id === 'concierge') {
    return {
      id, name: 'Employee Concierge', short: 'Employee Concierge', role: 'The employee-facing worker that understands requests and routes them', live: true, engineId: 'conc', hours: hoursOf('conc'),
      sentence: `Employee Concierge took **${Math.round(hoursOf('conc'))} hours** of work off your team across **${conversations.toLocaleString('en-US')} conversations** with employees${issue ? `, and **${(concierge.flow.handover ?? 0).toLocaleString('en-US')}** of them went on to a person` : ''}.`,
      minis: [
        { label: 'Digital FTEs', value: crew.workerFte.conc.toFixed(1), note: delta(crew.workerFte.conc, gainPct.conc) },
        { label: 'Conversations', value: conversations.toLocaleString('en-US'), note: delta(conversations, issue ? -17 : 12) },
      ],
      headline: [
        heroKpi('conc'),
        { kind: 'kpi', label: 'Digital FTEs', value: crew.workerFte.conc.toFixed(1), delta: delta(crew.workerFte.conc, gainPct.conc), info: 'Capacity created ÷ hours of one full-time person for the period (2,080 hours a year)' },
        { kind: 'kpi', label: 'Total conversations', value: conversations.toLocaleString('en-US'), delta: issue ? '\u25BC 17%' : '\u25B2 12%', info: 'Conversations started with the Concierge in the period' },
        { kind: 'tree', wide: true, title: 'Conversations by topic', meta: 'Size = conversations', items: entries(concierge.topics, (f) => ({ type: 'Conversation', topic: f })) },
      ],
      sections: [
        { title: 'Work mix', blocks: [{ kind: 'donut', title: 'Jobs usage', meta: 'Share of job runs', percent: true, parts: [
          { label: 'Understand request', value: 34 }, { label: 'Answer from knowledge', value: 29 }, { label: 'Route to a worker', value: 22 }, { label: 'Hand over with a brief', value: 15 },
        ] }] },
        { title: 'Demand', blocks: [{ kind: 'bars', title: 'Conversations by channel', items: entries(concierge.channels, (f) => ({ type: 'Conversation', channel: f })) }] },
      ],
    };
  }
  if (id === 'resolver') {
    const handed = resolver.flow.handover ?? 0;
    return {
      id, name: 'Ticket Resolver', short: 'Resolver', role: 'Deflects issues, or creates and resolves incidents', live: true, engineId: 'tr', hours: hoursOf('tr'),
      sentence: `Ticket Resolver took **${Math.round(hoursOf('tr'))} hours** off your team, deflected **${(concierge.flow.deflected ?? 0).toLocaleString('en-US')} requests** before a ticket was needed, and auto-resolved **${(resolver.flow.auto ?? 0).toLocaleString('en-US')} incidents** on its own${issue ? `. It handed **${handed.toLocaleString('en-US')}** to people, more than it solved alone` : ''}.`,
      minis: [
        { label: 'Deflection', value: (concierge.flow.deflected ?? 0).toLocaleString('en-US'), note: delta(concierge.flow.deflected ?? 0, issue ? -32 : 11) },
        { label: 'Auto-resolved', value: (resolver.flow.auto ?? 0).toLocaleString('en-US'), note: delta(resolver.flow.auto ?? 0, issue ? -66 : 14) },
        { label: 'Incidents', value: incidents.toLocaleString('en-US'), note: delta(incidents, issue ? -3 : 9) },
        { label: 'MTTR', value: issue ? '3.9 hrs' : '2.1 hrs', note: 'Humans: 7.5 hrs' },
      ],
      headline: [
        heroKpi('tr'),
        { kind: 'kpi', label: 'Total incidents from DW', value: incidents.toLocaleString('en-US'), delta: issue ? '\u25BC 3%' : '\u25B2 9%', note: `${withResolver.toLocaleString('en-US')} touched by the Resolver`, info: 'Incidents in the period, with and without the Resolver' },
        { kind: 'kpi', label: 'MTTR', value: issue ? '3.9' : '2.1', unit: 'hrs', delta: issue ? '48% faster' : '72% faster', note: 'Humans: 7.5 hrs', info: 'Average resolution time of tickets in the period, using the time rule' },
        { kind: 'tree', wide: true, title: 'Incidents by topic', meta: 'Size = incidents', items: entries(resolver.topics, (f) => ({ worker: 'resolver', type: 'Incident', topic: f })) },
        { kind: 'flow', title: 'Requests by flow', meta: 'How the Resolver’s work ended', parts: [
          { label: 'Deflection', value: concierge.flow.deflected ?? 0, tone: 'deflected', drill: { worker: 'resolver', flow: 'deflected' } },
          { label: 'Auto-resolved', value: resolver.flow.auto ?? 0, tone: 'auto', drill: { worker: 'resolver', flow: 'auto' } },
          { label: 'Handed over', value: handed, tone: 'handover', drill: { worker: 'resolver', flow: 'handover' } },
        ] },
      ],
      sections: [
        { title: 'Speed', blocks: [
          { kind: 'trend', title: 'MTTR trend', meta: 'Hours', labels, series: [
            { label: 'Digital worker', values: issue ? wave(period, 3.1, 4.4) : wave(period, 2.6, 1.7) },
            { label: 'Human equivalent', values: wave(period, 7.8, 7.2), human: true },
          ] },
          { kind: 'trend', title: 'First response (MTTA)', meta: 'Minutes', value: issue ? '5.8' : '3.3', unit: 'min', delta: issue ? '59% faster' : '77% faster', note: 'Humans: 14 min', labels, series: [
            { label: 'Digital worker', values: issue ? wave(period, 4.6, 7.0) : wave(period, 4.5, 2.2) },
            { label: 'Human equivalent', values: wave(period, 16, 13), human: true },
          ] },
          { kind: 'trend', title: 'SLA breached', meta: '% of incidents', value: issue ? '7.9%' : '3.5%', delta: issue ? '\u25BC 1.9 pts vs humans' : '\u25BC 6.3 pts vs humans', note: 'Humans: 9.8%', suffix: '%', labels, series: [
            { label: 'Digital worker', values: issue ? wave(period, 6.0, 9.4) : wave(period, 5.1, 2.3) },
            { label: 'Human equivalent', values: wave(period, 10.1, 9.5), human: true },
          ] },
        ] },
        { title: 'Work mix', blocks: [
          { kind: 'donut', title: 'Incidents with vs without the Resolver', meta: '# and %', parts: [{ label: 'With the Resolver', value: withResolver }, { label: 'Without (people only)', value: peopleOnly, tone: 'human' }] },
          { kind: 'donut', title: 'Jobs usage', meta: 'Share of job runs', percent: true, parts: [{ label: 'Triage', value: 38 }, { label: 'Resolution', value: 30 }, { label: 'Root cause (RCA)', value: 20 }, { label: 'Deflection', value: 12 }] },
        ] },
        { title: 'Demand', blocks: [{ kind: 'bars', title: 'Incidents by channel', items: entries(resolver.channels, (f) => ({ worker: 'resolver', type: 'Incident', channel: f })) }] },
        { title: 'Hand-overs', blocks: [{ kind: 'bars', title: 'Handed over reasons', meta: `${handed} incidents passed to a person`, items: entries(resolver.reasons ?? {}, (f) => ({ worker: 'resolver', flow: 'handover', reason: f })) }] },
      ],
    };
  }
  if (id === 'curator') {
    return {
      id, name: 'Knowledge Curator', short: 'Curator', role: 'Creates, refreshes and cleans up knowledge articles', live: true, engineId: 'kc', hours: hoursOf('kc'),
      sentence: `Knowledge Curator took **${Math.round(hoursOf('kc'))} hours** off your team. It drafted **${r(29)} articles**, published **${r(24)}**, and its articles were used in **${r(61)} tickets**.`,
      minis: [
        { label: 'Drafted', value: String(r(29)), note: delta(r(29), 16) },
        { label: 'Published', value: String(r(24)), note: delta(r(24), 20) },
        { label: 'Used in tickets', value: String(r(61)), note: delta(r(61), 22) },
      ],
      headline: [
        heroKpi('kc'),
        { kind: 'kpi', label: 'Articles drafted', value: String(r(29)), delta: '\u25B2 16%' },
        { kind: 'kpi', label: 'Articles published', value: String(r(24)), delta: '\u25B2 20%', note: '83% of drafted', info: 'Drafted by the Curator in the period, and published' },
        { kind: 'kpi', label: 'Used in tickets', value: String(r(61)), delta: '\u25B2 22%', note: 'articles', info: 'Curator articles inserted into a ticket or shared in a deflection or resolution at least once' },
        { kind: 'trend', wide: true, title: 'Article quality over time', meta: 'Articles whose score improved because of the Curator', labels, series: [{ label: 'Improved articles', values: wave(period, 4, 12) }] },
      ],
      sections: [
        { title: 'Work mix', blocks: [
          { kind: 'donut', title: 'Jobs usage', meta: 'Share of job runs', percent: true, parts: [{ label: 'Create', value: 41 }, { label: 'Refresh', value: 38 }, { label: 'Clean up', value: 21 }] },
          { kind: 'donut', title: 'Curator generated vs manual', meta: 'New or updated articles', parts: [{ label: 'From the Curator', value: 71 }, { label: 'From people', value: 29, tone: 'human' }] },
          { kind: 'donut', title: 'Published vs not published', meta: 'Curator articles only', flag: 'Check data', parts: [{ label: 'Published', value: r(24) }, { label: 'Draft', value: r(3), tone: 'warn' }, { label: 'Rejected', value: r(2), tone: 'danger' }] },
        ] },
        { title: 'Performance', blocks: [
          { kind: 'trend', title: 'Article views', labels, series: [{ label: 'Views of Curator articles', values: wave(period, 210, 410) }] },
          { kind: 'trend', title: 'Helpful marks', labels, series: [{ label: 'Helpful marks', values: wave(period, 38, 79), tone: 'w3' }] },
        ] },
      ],
    };
  }
  return handlerPage(id, period, labels);
}

/** Short names for the worker tabs. */
export const TAB_SHORT: Record<PageWorkerId, string> = { concierge: 'Employee Concierge', resolver: 'Resolver', curator: 'Curator', software: 'Software', hardware: 'Hardware' };

/** What the hover tip of a topic tile says. */
export const topicTip = (t: TopicRow) => `${fmt(t.hours)} hrs saved · ${fmt(t.items)} items · MTTR ${t.mttr}`;

/** A signed percent for a delta chip: up or down arrow and the size. */
export const signedPct = (pct: number) => `${pct < 0 ? '\u25BC' : '\u25B2'} ${Math.abs(pct)}%`;
/** A delta that means something got worse (a drop that is not "faster than humans"). */
export const isWorse = (text: unknown): boolean => typeof text === 'string' && text.startsWith('\u25BC') && !/faster|vs humans/.test(text);
