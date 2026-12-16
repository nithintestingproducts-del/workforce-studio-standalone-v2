/**
 * The live Monitor Dashboard's data: a small seeded simulation of the service desk (open work items, chats, drafts), a stream of
 * work items that arrive every few seconds, and the numbers the page derives from them. Ported from the product-full build
 * (`n2e`/`s2e`/`F4` the simulation, `b2e`/`d7`/`J4` the stream, `C2e` the flow counts, `g2e` the open work items, `i7`/`u2e` the
 * "How we did" series). The random numbers are drawn in the same order as the build so a fresh load reads the same.
 */
import { WORKER_META, type WorkerKey } from './shared';
import type { Scenario } from '../demo/scenario';

export type { Scenario };

/* ---- Constants the page shares ------------------------------------------------------------------------------- */

export type SimWorker = 'tr' | 'sh' | 'hh';
export const SIM_WORKERS: SimWorker[] = ['tr', 'sh', 'hh'];

export type RangeKey = 'live' | '30m' | '1h' | '1d' | '7d';
export const RANGES: { k: RangeKey; lab: string; long: string; h: number }[] = [
  { k: 'live', lab: 'Live', long: 'Live', h: 0.25 },
  { k: '30m', lab: '30 minutes', long: 'Last 30 minutes', h: 0.5 },
  { k: '1h', lab: '1 hour', long: 'Last hour', h: 1 },
  { k: '1d', lab: '1 day', long: 'Last 24 hours', h: 24 },
  { k: '7d', lab: '7 days', long: 'Last 7 days', h: 168 },
];

export type TypeKey = 'all' | 'Conversation' | 'Incident' | 'Service request';
export const TYPES: { k: TypeKey; lab: string }[] = [
  { k: 'all', lab: 'All' },
  { k: 'Conversation', lab: 'Conversations' },
  { k: 'Incident', lab: 'Incidents' },
  { k: 'Service request', lab: 'Service requests' },
];

/** The build's `R1`: a new arrival every 3 s. `KN`: the page's data revision, every 5 min. `oje`: the simulation steps every 8 s. */
export const ARRIVAL_MS = 3000;
export const REFRESH_MS = 5 * 60_000;
export const SIM_STEP_MS = 8000;
export const DELAY_MS = 5 * 60_000;
const HOUR = 36e5;

export const RANGE_SHARE: Record<RangeKey, number> = { live: 0.3, '30m': 0.4, '1h': 0.55, '1d': 0.8, '7d': 1 };
export const TREND_PER: Record<RangeKey, '1h' | '1d' | '7d'> = { live: '1h', '30m': '1h', '1h': '1h', '1d': '1d', '7d': '7d' };

/** The build's `E4` states for the crew. The Knowledge Curator is paused, the Software Handler is slowed, so neither counts as running. */
export const WORKER_STATE: Record<Exclude<WorkerKey, 'hu'>, 'running' | 'slowed' | 'paused'> = {
  wc: 'running', tr: 'running', sh: 'slowed', hh: 'running', kc: 'paused',
};
export const HELD_WORKERS: string[] = ['kc'];

export const HUMAN_SOURCES = [
  { k: 'fs', lab: 'Freshservice', long: 'Raised straight in Freshservice', c: 'var(--ch-4)' },
  { k: 'wc', lab: 'Employee Concierge', long: 'Sent straight to a Human by the Employee Concierge', c: 'color-mix(in srgb, var(--ch-4) 55%, var(--text-strong))' },
  { k: 'dw', lab: 'Digital Workers', long: 'Passed to a Human by a Digital Worker that could not resolve it', c: 'var(--ch-rest)' },
] as const;
export type HumanSource = (typeof HUMAN_SOURCES)[number]['k'];

export const PATH_COPY = {
  chat: 'Incidents and requests the Employee Concierge resolved in the chat. No ticket was created. They count as Autonomous.',
  auto: 'Resolved with no Human involved: by the Concierge in the chat, or by the Digital Worker the Concierge passed it to.',
  assist: 'A Digital Worker resolved it, but a Human had to approve it first, for example an access or purchase approval.',
  outcomes: 'The path a work item takes. Autonomous: no Human involved, the Concierge or a Digital Worker handles it. Human assisted: a Digital Worker handles it and a Human approves it. Human only: a Human handles it. Each box counts resolved and open work items; the open ones are listed under Open work items.',
  human: 'A Human resolved it. It came from one of three places: raised straight in Freshservice, sent by the Employee Concierge, or passed on by a Digital Worker that could not resolve it.',
};

/* ---- Random numbers ------------------------------------------------------------------------------------------ */

/** Mulberry32, the build's `e2e`, `x2e` and `c2e`. */
export function seeded(seed: number): () => number {
  let e = seed;
  return () => {
    e |= 0;
    e = (e + 1831565813) | 0;
    let t = Math.imul(e ^ (e >>> 15), 1 | e);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- The simulated service desk ------------------------------------------------------------------------------ */

export type WorkState = 'intake' | 'working' | 'wreq' | 'wapp' | 'handed';

export interface SimItem {
  id: number;
  kind: 'work' | 'conv' | 'cur';
  w: WorkerKey;
  state: string;
  since: number;
  ch?: string;
  pri?: number;
  grp?: string;
  stage?: number;
  due: number;
  subj?: string;
  apg?: string;
  reason?: string;
  assigned?: boolean;
  folder?: string;
}

export interface HumanQueue { open: number; un: number; od: number }

export interface Sim {
  items: SimItem[];
  hq: Record<string, HumanQueue>;
  pub: Record<string, number>;
  seq: number;
  rnd: () => number;
  clock: number;
  scenario: Scenario;
}

export const STAGES = ['Deflection', 'Triage', 'RCA', 'Resolution', 'Closure / Fulfilment'];
export const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
export const STATUSES = ['Open', 'In progress', 'Pending', 'Waiting on requester', 'Awaiting approval'];
export const REQUEST_TYPES = ['Incident', 'Service request', 'Conversation'];
export const GROUPS = ['Service desk L1', 'End-user computing', 'Apps support', 'Network ops', 'Identity & access'];
const APPROVERS = ['IT managers', 'Finance approvers', 'Security review', 'Line managers'];
const REASONS = ['Connector error', 'Low confidence', 'Policy exception', 'Requester asked', 'Needs physical access'];
const FOLDERS = ['Software access', 'VPN & network', 'Hardware', 'HR policies'];
const SUBJECTS = [
  "Can't log into NetSuite", 'Figma seat for new designer', 'VPN dropping every 10 min', 'Laptop battery swelling', 'Okta MFA reset', 'Adobe licence transfer',
  'Monitor flickering', 'New hire laptop', 'Jira access for contractor', 'Printer on 4th floor offline', 'Zoom Rooms not pairing', 'Salesforce role change',
  'Docking station not detected', 'Keyboard replacement', 'Slack guest access', 'GitHub org invite', 'Lost badge', 'Mailbox size limit', 'Phone not syncing mail', 'Tableau Creator seat',
];
const SIM_CHANNELS: [string, number][] = [['Slack', 30], ['Teams', 20], ['Web', 20], ['Email', 15], ['Mobile', 10], ['WhatsApp', 5]];
const SIM_GROUPS: Record<SimWorker, [string, number][]> = {
  tr: [['Service desk L1', 5], ['Identity & access', 3], ['Apps support', 2]],
  sh: [['Apps support', 4], ['Service desk L1', 3], ['Identity & access', 2]],
  hh: [['End-user computing', 6], ['Service desk L1', 2], ['Network ops', 2]],
};

const randInt = (sim: Sim, lo: number, hi: number) => lo + Math.floor(sim.rnd() * (hi - lo + 1));
const pick = <T,>(sim: Sim, list: T[]): T => list[Math.floor(sim.rnd() * list.length)] as T;
function weighted<T>(rnd: () => number, list: [T, number][]): T {
  let r = rnd() * list.reduce((sum, entry) => sum + entry[1], 0);
  for (const [value, weight] of list) {
    r -= weight;
    if (r <= 0) return value;
  }
  return list[0]![0];
}
const wpick = <T,>(sim: Sim, list: [T, number][]): T => weighted(sim.rnd, list);

function makeWork(sim: Sim, w: SimWorker, state: WorkState, fresh = false): SimItem {
  const issue = sim.scenario === 'issue';
  const item: SimItem = {
    id: ++sim.seq, kind: 'work', w, ch: wpick(sim, SIM_CHANNELS), pri: wpick(sim, [[0, 8], [1, 22], [2, 46], [3, 24]]), grp: wpick(sim, SIM_GROUPS[w]), stage: 0, state,
    since: fresh ? 0 : randInt(sim, 30, 1500),
    due: fresh ? randInt(sim, 90, 480) : wpick(sim, [[-randInt(sim, 1, 40), issue ? 16 : 4], [randInt(sim, 0, 60), 10], [randInt(sim, 61, 140), 20], [randInt(sim, 141, 600), issue ? 54 : 66]]),
    subj: pick(sim, SUBJECTS),
  };
  if (state !== 'intake') item.stage = wpick(sim, [[0, 2], [1, 3], [2, 2], [3, 4], [4, 3]]);
  if (state === 'wapp') { item.apg = wpick(sim, [['IT managers', 5], ['Finance approvers', 3], ['Security review', 3], ['Line managers', 2]]); item.since = randInt(sim, 1800, 1e5); item.stage = 4; }
  if (state === 'wreq') item.since = randInt(sim, 300, 1e5);
  if (state === 'handed') { item.reason = w === 'sh' && sim.rnd() < 0.5 ? 'Connector error' : pick(sim, REASONS); item.assigned = sim.rnd() < (issue ? 0.3 : 0.6); item.since = randInt(sim, 60, 2400); }
  return item;
}

const makeConv = (sim: Sim, state: 'active' | 'asked'): SimItem => ({
  id: ++sim.seq, kind: 'conv', w: 'wc', ch: wpick(sim, [['Slack', 40], ['Teams', 25], ['Web', 15], ['Mobile', 10], ['WhatsApp', 10]]), state,
  since: randInt(sim, 10, 900), grp: state === 'asked' ? 'Service desk L1' : undefined, due: 0,
});

const makeDraft = (sim: Sim): SimItem => ({ id: ++sim.seq, kind: 'cur', w: 'kc', state: wpick(sim, [['review', 3], ['publish', 1]]), folder: pick(sim, FOLDERS), since: randInt(sim, 3600, 28e4), due: 0 });

export function createSim(seed = 7, scenario: Scenario = 'live'): Sim {
  const sim: Sim = { items: [], hq: {}, pub: {}, seq: 4800, rnd: seeded(seed), clock: 0, scenario };
  const plan: Record<SimWorker, Partial<Record<WorkState, number>>> = {
    tr: scenario === 'issue' ? { intake: 3, working: 16, wreq: 12, handed: 16 } : { intake: 2, working: 26, wreq: 12, handed: 6 },
    sh: { intake: 7, working: 18, wreq: 7, wapp: 9, handed: 9 },
    hh: { intake: 1, working: 11, wreq: 4, wapp: 5, handed: 4 },
  };
  for (const w of SIM_WORKERS) for (const [state, count] of Object.entries(plan[w])) for (let i = 0; i < (count ?? 0); i++) sim.items.push(makeWork(sim, w, state as WorkState));
  for (let i = 0; i < 46; i++) sim.items.push(makeConv(sim, 'active'));
  for (let i = 0; i < 3; i++) sim.items.push(makeConv(sim, 'asked'));
  for (let i = 0; i < 14; i++) sim.items.push(makeDraft(sim));
  sim.hq = scenario === 'issue'
    ? {
      'Service desk L1': { open: 96, un: 20, od: 7 }, 'End-user computing': { open: 52, un: 13, od: 6 }, 'Apps support': { open: 36, un: 8, od: 4 },
      'Network ops': { open: 33, un: 5, od: 3 }, 'Identity & access': { open: 24, un: 3, od: 3 },
    }
    : {
      'Service desk L1': { open: 84, un: 9, od: 4 }, 'End-user computing': { open: 46, un: 6, od: 3 }, 'Apps support': { open: 31, un: 3, od: 2 },
      'Network ops': { open: 31, un: 2, od: 1 }, 'Identity & access': { open: 22, un: 1, od: 0 },
    };
  sim.pub = { 'Software access': 42, 'VPN & network': 28, Hardware: 35, 'HR policies': 51 };
  return sim;
}

/** One half-minute of the desk. `hold` is the workers that are paused or down: nothing of theirs moves. */
export function stepSim(sim: Sim, hold: string[]): void {
  const remove = (item: SimItem) => { sim.items.splice(sim.items.indexOf(item), 1); };
  const respawn = () => { sim.items.push(makeWork(sim, wpick(sim, [['tr', 5], ['sh', 3], ['hh', 2]] as [SimWorker, number][]), 'intake', true)); };
  sim.clock += 30;
  for (const item of sim.items) {
    item.since += 30;
    if (item.kind === 'work' && item.state !== 'handed') item.due -= 0.5;
  }
  const work = sim.items.filter((item) => item.kind === 'work');
  for (let i = 0; i < 6; i++) {
    const l = pick(sim, work);
    if (!l || hold.includes(l.w) || !sim.items.includes(l)) continue;
    const d = sim.rnd();
    if (l.state === 'intake') {
      if (d < 0.45 && l.since > 40) { l.state = 'working'; l.since = 0; l.stage = d < 0.2 ? 0 : 1; }
    } else if (l.state === 'working') {
      if (d < 0.33 && (l.stage ?? 0) < 4) l.stage = (l.stage ?? 0) + 1;
      else if (d < 0.45) { l.state = 'wreq'; l.since = 0; }
      else if (d < 0.5 && l.w !== 'tr' && (l.stage ?? 0) >= 3) { l.state = 'wapp'; l.apg = pick(sim, APPROVERS); l.since = 0; }
      else if (d < (l.w === 'sh' ? 0.66 : l.w === 'tr' && sim.scenario === 'issue' ? 0.72 : 0.56)) {
        l.state = 'handed'; l.assigned = false; l.since = 0;
        l.reason = l.w === 'sh' && sim.rnd() < 0.6 ? 'Connector error' : pick(sim, REASONS);
      } else if (l.stage === 4 && d < 0.9) { remove(l); respawn(); }
    } else if (l.state === 'wreq') {
      if (d < 0.25) { l.state = 'working'; l.since = 0; }
    } else if (l.state === 'wapp') {
      if (d < 0.12) { l.state = 'working'; l.since = 0; }
    } else if (l.state === 'handed') {
      const slow = sim.scenario === 'issue';
      if (!l.assigned && d < (slow ? 0.12 : 0.22)) l.assigned = true;
      else if (l.assigned && d < (slow ? 0.1 : 0.2)) { remove(l); respawn(); }
    }
  }
  for (const item of work) {
    if (sim.items.includes(item) && item.state !== 'handed' && (item.due < -90 || (item.due < 0 && sim.rnd() < 0.1))) { remove(item); respawn(); }
  }
  if (!hold.includes('wc')) {
    const convs = sim.items.filter((item) => item.kind === 'conv');
    if (sim.rnd() < (convs.length < 48 ? 0.7 : 0.35)) { const c = makeConv(sim, 'active'); c.since = 0; sim.items.push(c); }
    const active = convs.filter((item) => item.state === 'active');
    if (active.length && sim.rnd() < (convs.length > 48 ? 0.7 : 0.35)) remove(pick(sim, active));
    if (active.length && sim.rnd() < 0.07) {
      const c = pick(sim, active);
      if (sim.items.includes(c)) { c.state = 'asked'; c.since = 0; c.grp = 'Service desk L1'; }
    }
    for (const c of convs) if (c.state === 'asked' && c.since > 120 && sim.rnd() < 0.12 && sim.items.includes(c)) remove(c);
  }
  if (!hold.includes('kc')) {
    const drafts = sim.items.filter((item) => item.kind === 'cur');
    const review = drafts.filter((item) => item.state === 'review');
    const publish = drafts.filter((item) => item.state === 'publish');
    if (review.length && sim.rnd() < 0.08) pick(sim, review).state = 'publish';
    if (publish.length && sim.rnd() < 0.06) {
      const d = pick(sim, publish);
      remove(d);
      sim.pub[d.folder!] = (sim.pub[d.folder!] ?? 0) + 1;
      sim.items.push(makeDraft(sim));
    }
  }
  for (const g of GROUPS) {
    if (sim.rnd() < 0.2) {
      const q = sim.hq[g]!;
      q.open = Math.max(3, q.open + randInt(sim, -1, 1));
      q.un = Math.max(0, q.un + randInt(sim, -1, 1));
      if (sim.rnd() < 0.3) q.od = Math.max(0, q.od + randInt(sim, -1, 1));
    }
  }
}

const oldest = (list: SimItem[]) => (list.length ? Math.max(...list.map((item) => item.since)) : 0);
export { oldest as oldestSince };

export interface Snapshot {
  work: SimItem[];
  conv: SimItem[];
  cur: SimItem[];
  held: SimItem[];
  handed: SimItem[];
  working: SimItem[];
  groups: ({ g: string } & HumanQueue)[];
  kb: { pub: number; folders: { f: string; pub: number; un: number }[]; review: number; ready: number };
  clock: number;
}

/** The build's `F4`, with only what the page reads. */
export function snapshot(sim: Sim, scope: string[]): Snapshot {
  const mine = sim.items.filter((item) => scope.includes(item.w));
  const work = mine.filter((item) => item.kind === 'work');
  const cur = mine.filter((item) => item.kind === 'cur');
  return {
    work, conv: mine.filter((item) => item.kind === 'conv'), cur,
    held: work.filter((item) => item.state !== 'handed'),
    handed: work.filter((item) => item.state === 'handed'),
    working: work.filter((item) => item.state === 'working'),
    groups: GROUPS.map((g) => ({ g, ...sim.hq[g]! })),
    kb: {
      pub: Object.values(sim.pub).reduce((a, b) => a + b, 0),
      folders: FOLDERS.map((f) => ({ f, pub: sim.pub[f]!, un: cur.filter((item) => item.folder === f).length })),
      review: cur.filter((item) => item.state === 'review').length,
      ready: cur.filter((item) => item.state === 'publish').length,
    },
    clock: sim.clock,
  };
}

/* ---- The stream of work items ------------------------------------------------------------------------------- */

export type Route = 'chat' | 'dw' | 'human' | 'direct' | 'kc';
export type End = 'auto' | 'assist' | 'human';
export interface StreamItem {
  route: Route; end: End; w?: WorkerKey; type: string; at: number; id: string; ch: string; subj: string;
}

type RouteDef = [{ route: Route; end: End; w?: WorkerKey }, number][];
const ROUTES: RouteDef = [
  [{ route: 'chat', end: 'auto', w: 'wc' }, 40], [{ route: 'dw', end: 'auto', w: 'tr' }, 13.3], [{ route: 'dw', end: 'assist', w: 'tr' }, 6.2],
  [{ route: 'dw', end: 'auto', w: 'sh' }, 6.2], [{ route: 'dw', end: 'assist', w: 'sh' }, 4.4], [{ route: 'dw', end: 'auto', w: 'hh' }, 7.1],
  [{ route: 'dw', end: 'assist', w: 'hh' }, 6.2], [{ route: 'dw', end: 'human', w: 'tr' }, 2.6], [{ route: 'dw', end: 'human', w: 'sh' }, 1.2],
  [{ route: 'dw', end: 'human', w: 'hh' }, 1.4], [{ route: 'human', end: 'human' }, 12.5], [{ route: 'direct', end: 'human' }, 14],
];
/** The Issue story: the Ticket Resolver hands far more to a Human, so about 58% of work ends with one. */
const ROUTES_ISSUE: RouteDef = [
  [{ route: 'chat', end: 'auto', w: 'wc' }, 16], [{ route: 'dw', end: 'auto', w: 'tr' }, 3], [{ route: 'dw', end: 'assist', w: 'tr' }, 7],
  [{ route: 'dw', end: 'auto', w: 'sh' }, 5.5], [{ route: 'dw', end: 'assist', w: 'sh' }, 4], [{ route: 'dw', end: 'auto', w: 'hh' }, 6.5],
  [{ route: 'dw', end: 'assist', w: 'hh' }, 5.5], [{ route: 'dw', end: 'human', w: 'tr' }, 20], [{ route: 'dw', end: 'human', w: 'sh' }, 2],
  [{ route: 'dw', end: 'human', w: 'hh' }, 2], [{ route: 'human', end: 'human' }, 16], [{ route: 'direct', end: 'human' }, 24],
];
const DIRECT_CHANNELS: [string, number][] = [['Email', 6], ['Portal', 5], ['Phone', 3]];
const CHAT_SUBJECTS = ['How do I reset MFA?', 'Where is the VPN guide?', 'Guest Wi-Fi password', 'Printer driver for a Mac', 'Outlook will not sync', 'Request a software licence', 'Access to the finance share', 'Book a meeting room screen'];
const WORK_SUBJECTS = ["Can't log into NetSuite", 'Figma seat for new designer', 'VPN dropping every 10 min', 'Laptop battery swelling', 'Okta MFA reset', 'Adobe licence transfer', 'Monitor flickering', 'New hire laptop', 'Jira access for contractor', 'Printer on 4th floor offline', 'Docking station not detected', 'Slack guest access'];
const ARTICLE_SUBJECTS = ['Reset MFA on a new phone', 'Connect to the office VPN', 'Request a second monitor', 'Fix Outlook search', 'Book a meeting room', 'Set up a new laptop'];

let streamSeq = 5100;

function makeStreamItem(rnd: () => number, at: number, scenario: Scenario = 'live'): StreamItem {
  const base = weighted(rnd, scenario === 'issue' ? ROUTES_ISSUE : ROUTES);
  const type = rnd() < 0.52 ? 'Incident' : 'Service request';
  const prefix = base.route === 'chat' ? 'CH' : type === 'Incident' ? 'INC' : 'SR';
  const ch = weighted(rnd, base.route === 'direct' ? DIRECT_CHANNELS : SIM_CHANNELS);
  const subjects = base.route === 'chat' ? CHAT_SUBJECTS : WORK_SUBJECTS;
  return { ...base, type, at, id: `${prefix}-${streamSeq++}`, ch, subj: subjects[Math.floor(rnd() * subjects.length)]! };
}

/** New arrivals between ticks: none, one or two, as the build's `J4`. */
export function arrivals(at: number, rnd: () => number = Math.random, scenario: Scenario = 'live'): StreamItem[] {
  const count = rnd() < 0.45 ? 0 : rnd() < 0.85 ? 1 : 2;
  return Array.from({ length: count }, () => makeStreamItem(rnd, at - Math.floor(rnd() * 2000), scenario));
}

const histories: Partial<Record<Scenario, StreamItem[]>> = {};
/** The last 12 hours, built once from a fixed seed (the build's `b2e`). */
export function historyStream(scenario: Scenario = 'live'): StreamItem[] {
  const cached = histories[scenario];
  if (cached) return cached;
  const now = Date.now();
  const rnd = seeded(29);
  const list: StreamItem[] = [];
  for (let s = 0; s < 720 * 60; s++) {
    const t = now - s * 6e4;
    const d = new Date(t);
    const hour = d.getHours();
    const day = d.getDay() % 6 === 0 ? 0.35 : 1;
    const p = (hour >= 8 && hour < 18 ? 0.36 : hour >= 6 && hour < 21 ? 0.14 : 0.04) * day;
    if (rnd() < p) list.push(makeStreamItem(rnd, t - Math.floor(rnd() * 6e4), scenario));
  }
  for (const s of [3, 15, 30, 60, 100, 170, 260, 330, 420, 520, 610, 700]) {
    list.push({ type: 'Article', route: 'kc', end: 'auto', w: 'kc', at: now - s * HOUR, id: `KB-${streamSeq++}`, ch: '–', subj: ARTICLE_SUBJECTS[s % ARTICLE_SUBJECTS.length]! });
  }
  histories[scenario] = list;
  return list;
}

export const ageHours = (item: StreamItem, now: number) => Math.max(0, (now - item.at) / HOUR);
export const inRange = (item: StreamItem, now: number, range: RangeKey) => ageHours(item, now) < RANGES.find((r) => r.k === range)!.h;
export const matchesType = (item: StreamItem, type: TypeKey) =>
  type === 'all' ? item.type !== 'Article' : type === 'Conversation' ? item.route === 'chat' : item.type === type && item.route !== 'chat';

/** What a scope can see: the Concierge's chats and routed work only when the Concierge is in scope. */
export function inScope(items: StreamItem[], scope: string[]): StreamItem[] {
  const wc = scope.includes('wc');
  return items.filter((item) => (item.route === 'direct' ? true : item.route === 'dw' || item.route === 'kc' ? scope.includes(item.w ?? '') : wc));
}

/* ---- Where work goes: the counts -------------------------------------------------------------------------- */

const S0 = 6000;
const N0 = 15000;
const sinceDw = (item: StreamItem) => (item.route === 'dw' ? N0 : S0);
const settleMs = (item: StreamItem) => (item.route === 'chat' ? S0 : item.end === 'human' ? sinceDw(item) + N0 - S0 : N0);

export const humanSourceOf = (item: StreamItem): HumanSource | null =>
  item.end !== 'human' ? null : item.route === 'direct' ? 'fs' : item.route === 'dw' ? 'dw' : 'wc';

export interface FlowCounts {
  total: number; viaWc: number; direct: number; chat: number; passed: number; human: number; humanDone: number;
  src: Record<HumanSource, number>;
  per: Record<SimWorker, { auto: number; assist: number; moved: number; wip: number }>;
  channels: { c: string; n: number; wc: number; fs: number }[];
  auto: number; assist: number;
}

/** The build's `C2e`. With a `now`, a work item is still on its way until it has had time to travel; with Infinity everything has landed. */
export function flowCounts(items: StreamItem[], now = Infinity): FlowCounts {
  const count = (fn: (item: StreamItem) => boolean) => items.filter(fn).length;
  const age = (item: StreamItem) => now - item.at;
  const settled = (item: StreamItem) => age(item) >= settleMs(item);
  const started = (item: StreamItem) => age(item) >= S0;
  const arrived = (item: StreamItem) => age(item) >= sinceDw(item);
  const per = Object.fromEntries(SIM_WORKERS.map((w) => [w, {
    auto: count((i) => i.w === w && i.end === 'auto' && settled(i)),
    assist: count((i) => i.w === w && i.end === 'assist' && settled(i)),
    moved: count((i) => i.w === w && i.end === 'human' && arrived(i)),
    wip: count((i) => i.w === w && started(i) && age(i) < N0),
  }])) as FlowCounts['per'];
  const chat = count((i) => i.route === 'chat' && settled(i));
  const direct = count((i) => i.route === 'direct');
  const passed = count((i) => i.route !== 'direct' && i.route !== 'chat' && started(i));
  const src = Object.fromEntries(HUMAN_SOURCES.map((s) => [s.k, count((i) => humanSourceOf(i) === s.k && arrived(i))])) as Record<HumanSource, number>;
  const humanDone = count((i) => i.end === 'human' && settled(i));
  const names = [...new Set([...SIM_CHANNELS.map(([c]) => c), ...DIRECT_CHANNELS.map(([c]) => c)])];
  const channels = names.map((c) => ({ c, n: count((i) => i.ch === c), wc: count((i) => i.ch === c && i.route !== 'direct'), fs: count((i) => i.ch === c && i.route === 'direct') }));
  return {
    total: items.length, viaWc: items.length - direct, direct, chat, passed, human: src.fs + src.wc + src.dw, humanDone, src, per, channels,
    auto: chat + SIM_WORKERS.reduce((sum, w) => sum + per[w].auto, 0), assist: SIM_WORKERS.reduce((sum, w) => sum + per[w].assist, 0),
  };
}

/* ---- Open work items --------------------------------------------------------------------------------------- */

export type SlaState = 'ok' | 'risk' | 'breach';
export interface OpenItem {
  id: string; subj: string; status: string; path: 'auto' | 'assist' | 'human'; held: string; priority: string; group?: string; type: string; sla: SlaState; who: string;
  /** Issue only: one of the 31 open Human only items the Overview counts (23 past SLA, 12 with no owner). Shown whatever the range. */
  pin?: boolean;
}

export const HELD = ['Digital Worker', 'Awaiting Human approval', 'Human only · Freshservice', 'Human only · Concierge', 'Human only · Digital Workers'];
const HUMAN_MIX = { fs: 0.46, wc: 0.33 };
const hash = (e: number) => { const t = Math.sin(e * 12.9898) * 43758.5453; return t - Math.floor(t); };
const typeOf = (e: number) => (hash(e) < 0.45 ? 'Incident' : hash(e) < 0.85 ? 'Service request' : 'Conversation');
const priorityOf = (e: number) => { const t = hash(e + 7); return PRIORITIES[t < 0.05 ? 0 : t < 0.25 ? 1 : t < 0.73 ? 2 : 3]!; };
const STATUS_OF: Record<string, string> = { intake: 'Open', working: 'In progress', wreq: 'Waiting on requester', wapp: 'Awaiting approval' };
const OPEN_SUBJECTS = ['Outlook keeps asking for a password', 'New starter access pack', 'Wi-Fi drops in meeting room 3', 'Shared drive permission', 'Laptop will not charge', 'Teams calls echo', 'SAP role for finance', 'Badge not opening the garage'];
const slaOf = (due: number, window: number): SlaState => (due < 0 ? 'breach' : due <= window ? 'risk' : 'ok');

/** The build's `g2e`. */
export function openItems(snap: Pick<Snapshot, 'held' | 'handed' | 'groups'>, window = 60, scenario: Scenario = 'live'): OpenItem[] {
  const out: OpenItem[] = [];
  const [breach, risk] = scenario === 'issue' ? [0.1, 0.22] : [0.04, 0.11];
  for (const r of snap.held) {
    out.push({ id: `INC-${3e4 + r.id}`, subj: r.subj!, status: STATUS_OF[r.state]!, path: r.state === 'wapp' ? 'assist' : 'auto', held: r.state === 'wapp' ? HELD[1]! : HELD[0]!, priority: PRIORITIES[r.pri!]!, group: r.grp, type: typeOf(r.id), sla: slaOf(r.due, window), who: WORKER_META[r.w].name });
  }
  for (const r of snap.handed) {
    out.push({ id: `INC-${3e4 + r.id}`, subj: r.subj!, status: r.assigned ? 'In progress' : 'Open', path: 'human', held: HELD[4]!, priority: PRIORITIES[r.pri!]!, group: r.grp, type: typeOf(r.id), sla: slaOf(r.due, window), who: r.assigned ? r.grp! : `${r.grp}, not picked up` });
  }
  snap.groups.forEach((g, gi) => {
    for (let i = 0; i < g.open; i++) {
      const a = gi * 1e3 + i;
      const l = hash(a + 11);
      const held = hash(a + 17) < HUMAN_MIX.fs / (HUMAN_MIX.fs + HUMAN_MIX.wc) ? HELD[2]! : HELD[3]!;
      out.push({
        id: `INC-${21e3 + a}`, subj: OPEN_SUBJECTS[Math.floor(hash(a + 5) * OPEN_SUBJECTS.length)]!, status: i < g.un ? 'Open' : hash(a + 3) < 0.22 ? 'Pending' : 'In progress', path: 'human', held,
        priority: priorityOf(a), group: g.g, type: typeOf(a), sla: l < breach ? 'breach' : l < risk ? 'risk' : 'ok', who: i < g.un ? `${g.g}, not picked up` : g.g,
      });
    }
  });
  return out;
}

/** Issue anchors, shared with the Overview: 31 open Human only items, 23 of them past SLA and 12 of them with no owner. On the Live range every other Human only item is on time and owned; on longer ranges the scaled values stand, so Issue is never below Live. */
export const ISSUE_ANCHORS = { open: 31, pastSla: 23, unowned: 12 } as const;
function anchorHumanOnly(list: OpenItem[], share: number) {
  const exact = share <= RANGE_SHARE.live;
  let rank = 0;
  for (const item of list) {
    if (item.path !== 'human') continue;
    const pinned = rank < ISSUE_ANCHORS.open;
    rank++;
    if (!pinned && !exact) continue; // longer ranges keep the scaled values, which are never below the anchors
    const unowned = pinned && rank - 1 < 30 && ((rank - 1) % 5 === 0 || (rank - 1) % 5 === 3);
    item.sla = pinned && rank - 1 < ISSUE_ANCHORS.pastSla ? 'risk' : exact ? 'ok' : item.sla;
    if (unowned) { item.who = `${item.group}, not picked up`; item.status = 'Open'; }
    else if (exact || pinned) { item.who = item.group ?? item.who; if (item.status === 'Open') item.status = 'In progress'; }
    if (pinned) item.pin = true;
  }
}

/** The share of the desk the range shows, then the type filter (the build's `p7`). */
const anchored = (list: OpenItem[], scenario: Scenario, share: number) => { if (scenario === 'issue') anchorHumanOnly(list, share); return list; };
export const openForRange = (snap: Snapshot, share: number, type: 'all' | string, scenario: Scenario = 'live'): OpenItem[] =>
  anchored(openItems(snap, 60, scenario), scenario, share).filter((item, i) => item.pin || ((i * 37) % 100) < share * 100).filter((item) => type === 'all' || item.type === type);

export const HEAT_ROWS = {
  worker: { lab: 'Digital Worker', vals: ['Ticket Resolver', 'Software Handler', 'Hardware Handler', 'Human only'], of: (e: OpenItem) => (e.held === HELD[0] || e.held === HELD[1] ? e.who : 'Human only') },
  priority: { lab: 'Priority', vals: PRIORITIES, of: (e: OpenItem) => e.priority },
  type: { lab: 'Request type', vals: REQUEST_TYPES, of: (e: OpenItem) => e.type },
} as const;
export type HeatGroup = keyof typeof HEAT_ROWS;

/** The open work items on the Autonomous / assisted / human paths, by what the flow's path boxes list. */
export const openByPath = (open: OpenItem[], counts: { auto: number; assist: number; human: number }, scenario: Scenario = 'live', anchorOnly = true) => ({
  auto: open.filter((s) => s.path === 'auto').slice(0, Math.max(0, counts.auto)),
  assist: open.filter((s) => s.path === 'assist').slice(0, Math.max(0, counts.assist)),
  human: scenario === 'issue' ? open.filter((s) => s.pin || (!anchorOnly && s.path === 'human' && open.filter((r) => r.path === 'human').indexOf(s) < counts.human)) : open.filter((s) => s.path === 'human').slice(0, Math.max(0, counts.human)),
});
export const unassigned = (open: OpenItem[]) => ({
  assist: open.filter((s) => s.held === HELD[1] && Number(s.id.slice(4)) % 3 === 0),
  human: open.filter((s) => s.path === 'human' && s.who.endsWith('not picked up')),
});

/* ---- How we did ---------------------------------------------------------------------------------------- */

export const OUTCOME_KEYS = [
  { k: 'auto', lab: 'Autonomous', c: 'var(--ch-1)' },
  { k: 'assist', lab: 'Human assisted', c: 'var(--ch-2)' },
  { k: 'human', lab: 'Human only', c: 'var(--ch-4)' },
] as const;
export type OutcomeKey = (typeof OUTCOME_KEYS)[number]['k'];

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const mean = (list: number[]) => sum(list) / list.length;
const WEEKS = 26;

export interface Week {
  d: Date; label: string; auto: number; assist: number; human: number; total: number; byType: Record<string, Record<OutcomeKey, number>>;
  resMed: number; resP90: number; fr: Record<OutcomeKey, number>; frMed: number; sla: number; breached: number; csat: number; rr: number;
}

export const WEEK_SERIES: Week[] = (() => {
  const rnd = seeded(11);
  const t = () => rnd() * 2 - 1;
  const start = new Date(2026, 9, 19);
  const share: Record<string, number> = { Incident: 0.42, 'Service request': 0.38, Conversation: 0.2 };
  const rows = Array.from({ length: WEEKS }, (_, o) => {
    const i = o / (WEEKS - 1);
    const d = new Date(start);
    d.setDate(d.getDate() - 7 * (WEEKS - 1 - o));
    const l = Math.round(1150 + 230 * i + t() * 55);
    const u: Record<string, number> = { Incident: 0.18 + 0.1 * i, 'Service request': 0.36 + 0.12 * i, Conversation: 0.55 + 0.12 * i };
    const byType: Week['byType'] = {};
    let p = 0, m = 0, g = 0;
    for (const k of REQUEST_TYPES) {
      const j = Math.round(l * share[k]! * (1 + t() * 0.04));
      const S = Math.round(j * (u[k]! + t() * 0.02));
      const C = Math.round(j * (0.31 + t() * 0.02));
      byType[k] = { auto: S, assist: C, human: j - S - C };
      p += S; m += C; g += j - S - C;
    }
    const y = 6.9 - 1.9 * i + t() * 0.25;
    const w = { auto: (1.6 + t() * 0.3) / 60, assist: (15 - 4 * i + t() * 1.5) / 60, human: 2.2 - 0.5 * i + t() * 0.12 };
    const b = p + m + g;
    return {
      d, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), auto: p, assist: m, human: g, total: b, byType, resMed: y, resP90: y * 3.3 + t() * 1.2, fr: w,
      frMed: ((w.auto * p + w.assist * m + w.human * g) / b) * 0.62, sla: 0, breached: 0, csat: 0.862 + 0.04 * i + t() * 0.01, rr: 0.172 + 0.04 * i + t() * 8e-3,
    } as Week;
  });
  return rows.map((r, o) => {
    const i = 0.874 + 0.055 * (o / (WEEKS - 1)) + Math.sin(o * 2.3) * 8e-3;
    return { ...r, sla: i, breached: Math.round(r.total * (1 - i)) };
  });
})();

const weeksAt = (n: number, back = 0) => WEEK_SERIES.slice(WEEKS - n * (back + 1), WEEKS - n * back);

export interface WeekSummary { cur: Week[]; prev: Week[]; res: number; resPrev: number; fr: number; frPrev: number; frPath: number[]; csat: number; csatPrev: number }
export function weekSummary(n: number, scenario: Scenario = 'live'): WeekSummary {
  const cur = weeksAt(n);
  const prev = weeksAt(n, 1);
  const k = scenario === 'issue' ? { res: 1.55, fr: 1.8, csat: 0.8 } : { res: 1, fr: 1, csat: 1 };
  const avg = (list: Week[], fn: (w: Week) => number) => mean(list.map(fn));
  return {
    cur, prev, res: avg(cur, (w) => w.resMed) * k.res, resPrev: avg(prev, (w) => w.resMed), fr: avg(cur, (w) => w.frMed) * k.fr, frPrev: avg(prev, (w) => w.frMed),
    frPath: OUTCOME_KEYS.map((o) => avg(cur, (w) => w.fr[o.k]) * k.fr), csat: avg(cur, (w) => w.csat) * k.csat, csatPrev: avg(prev, (w) => w.csat),
  };
}

export interface Bucket { label: string; auto: number; assist: number; human: number; total: number }
const DAY_SHAPE = [0.17, 0.18, 0.18, 0.17, 0.16, 0.08, 0.06];
const wobble = (e: number, t: number) => 1 + 0.07 * Math.sin(e * 1.9 + t * 2.3);
const hourWeight = (e: number) => (e >= 8 && e < 18 ? 1 : (e >= 6 && e < 8) || (e >= 18 && e < 21) ? 0.4 : 0.1);
const DAY_WEIGHT = Array.from({ length: 24 }, (_, i) => hourWeight(i)).reduce((a, b) => a + b, 0);

export interface TrendSeries { items: Bucket[]; inP: number; unit: string; units: string; step: number }
/** The build's `i7`: resolved work items per bucket for the range. */
export function trendSeries(per: '1h' | '1d' | '7d' | '30d', now = Date.now(), scenario: Scenario = 'live'): TrendSeries {
  const series = trendSeriesLive(per, now);
  if (scenario !== 'issue' || per === '30d') return series;
  // Issue: the current period resolves less on its own and more with a Human. The period before is unchanged, so the tiles show the dip.
  const items = series.items.map((b, i) => {
    if (i < series.items.length - series.inP) return b;
    const auto = Math.round(b.auto * 0.6); const assist = Math.round(b.assist * 0.8); const human = Math.round(b.human * 1.25);
    return { ...b, auto, assist, human, total: auto + assist + human };
  });
  return { ...series, items };
}

function trendSeriesLive(per: '1h' | '1d' | '7d' | '30d', now: number): TrendSeries {
  const last = WEEK_SERIES[WEEKS - 1]!;
  const keys: OutcomeKey[] = ['auto', 'assist', 'human'];
  const make = (label: string, fn: (k: OutcomeKey) => number): Bucket => {
    const v = { auto: Math.round(fn('auto')), assist: Math.round(fn('assist')), human: Math.round(fn('human')) };
    return { label, ...v, total: v.auto + v.assist + v.human };
  };
  const d0 = new Date(now);
  const days = (n: number) => Array.from({ length: 2 * n }, (_, f) => {
    const p = 2 * n - 1 - f;
    const date = new Date(now - p * 864e5);
    const wk = WEEK_SERIES[Math.max(0, WEEKS - 1 - Math.floor(p / 7))]!;
    return make(date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), (k) => wk[k] * DAY_SHAPE[(date.getDay() + 6) % 7]! * wobble(f, keys.indexOf(k)));
  });
  if (per === '30d') return { items: days(30), inP: 30, unit: 'day', units: 'days', step: 5 };
  if (per === '7d') return { items: days(7), inP: 7, unit: 'day', units: 'days', step: 1 };
  if (per === '1d') {
    return {
      items: Array.from({ length: 48 }, (_, f) => {
        const p = (d0.getHours() - (47 - f) + 48) % 24;
        return make(`${String(p).padStart(2, '0')}:00`, (k) => (last[k] / 7) * (hourWeight(p) / DAY_WEIGHT) * wobble(f, keys.indexOf(k)));
      }),
      inP: 24, unit: 'hour', units: 'hours', step: 6,
    };
  }
  return {
    items: Array.from({ length: 24 }, (_, u) => {
      const f = new Date(now - (23 - u) * 3e5);
      const p = f.getHours();
      return make(`${String(p).padStart(2, '0')}:${String(Math.floor(f.getMinutes() / 5) * 5).padStart(2, '0')}`, (k) => (last[k] / 7) * (hourWeight(p) / DAY_WEIGHT) / 12 * wobble(u, keys.indexOf(k)));
    }),
    inP: 12, unit: '5 minutes', units: '5 minute blocks', step: 4,
  };
}

/* ---- Small formatters the page uses --------------------------------------------------------------------- */

export const fmtInt = (e: number) => Math.round(e).toLocaleString('en-US');
export const fmtPct = (e: number) => `${Math.round(e * 100)}%`;
export function fmtHours(e: number): string {
  if (e < 1) return `${Math.round(e * 60)}m`;
  const h = Math.floor(e);
  const m = Math.round((e - h) * 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}
export function fmtAge(seconds: number): string {
  const e = Math.max(0, Math.round(seconds));
  if (e < 60) return `${e}s`;
  const m = Math.floor(e / 60);
  if (m < 60) return `${m}m ${String(e % 60).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${m % 60}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}
export const agoText = (hours: number) => (hours < 1 / 60 ? 'just now' : hours < 1 ? `${Math.max(1, Math.round(hours * 60))}m ago` : `${Math.round(hours)}h ago`);
/** MTTR text: "1.7 min" or "4.2 hrs". */
export const fmtMttr = (min: number) => (min < 60 ? `${min.toFixed(min < 10 ? 1 : 0)} min` : `${(min / 60).toFixed(1)} hrs`);

/** Worker MTTR in minutes, worker against Human (the build's `Z2e`). */
export const MTTR: Partial<Record<WorkerKey, { worker: number; human: number }>> = {
  wc: { worker: 1.7, human: 252 }, tr: { worker: 126, human: 450 }, sh: { worker: 204, human: 520 }, hh: { worker: 408, human: 760 },
};

/** The build's `q2e`-driven SLA lines for the compliance chart. */
const slaNoise = (e: number) => { const t = Math.sin(e * 78.233) * 43758.5453; return t - Math.floor(t); };
export const slaLines = (scenario: Scenario = 'live') => SLA_LINES.map((l) => (scenario === 'issue' ? { ...l, base: l.k === 'res' ? 0.8 : 0.62 } : l));
export const mttrFor = (scenario: Scenario = 'live'): typeof MTTR => (scenario === 'issue' ? { ...MTTR, tr: { worker: 234, human: 450 } } : MTTR);
export const SLA_LINES = [
  { k: 'res', lab: 'Resolution SLA compliance', c: 'var(--color-fill-semantic-success-bold)', base: 0.918, amp: 0.012 },
  { k: 'fr', lab: 'First response compliance', c: 'color-mix(in srgb, var(--color-fill-semantic-warning-bold) 55%, var(--text-muted))', base: 0.762, amp: 0.035 },
];
export { slaNoise };
