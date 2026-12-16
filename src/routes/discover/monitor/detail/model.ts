/**
 * Data and pure helpers for the Monitor inner pages (worker, job, path, intake, jobs, questions and the
 * drawers). Ported from the product-full build; every number and string is the build's.
 * Example data: nothing here is read from a live system.
 */

export const BASE = '/discover/monitor';

/** The build has a role switcher in code but no control for it; the default role is a manager. */
export const PERSONA = 'manager' as const;

// ---------------------------------------------------------------------------------------------------
// Types, workers, jobs, flows
// ---------------------------------------------------------------------------------------------------

export type WorkType = 'incident' | 'request' | 'conversation' | 'knowledge';
export type WorkerId = 'wc' | 'tr' | 'sh' | 'hh' | 'kc' | 'hu';

export const WORK_TYPES: { id: WorkType; name: string; c: string }[] = [
  { id: 'incident', name: 'Incidents', c: 'var(--ch-1)' },
  { id: 'request', name: 'Service requests', c: 'var(--ch-2)' },
  { id: 'conversation', name: 'Conversations', c: 'var(--ch-3)' },
  { id: 'knowledge', name: 'Knowledge', c: 'var(--ch-4)' },
];
export const typeName = (t: WorkType): string => WORK_TYPES.find((x) => x.id === t)!.name;

export const WORKERS: Record<WorkerId, { name: string; short: string; c: string }> = {
  wc: { name: 'Employee Concierge', short: 'WC', c: 'var(--ch-0)' },
  tr: { name: 'Ticket Resolver', short: 'TR', c: 'var(--ch-1)' },
  sh: { name: 'Software Handler', short: 'SH', c: 'var(--ch-2)' },
  hh: { name: 'Hardware Handler', short: 'HH', c: 'var(--ch-3)' },
  kc: { name: 'Knowledge Curator', short: 'KC', c: 'var(--ch-4)' },
  hu: { name: 'Human', short: 'H', c: 'var(--ch-rest)' },
};
/** Workers shown to a manager, in the build's order. */
export const LIVE_WORKERS: WorkerId[] = ['tr', 'wc', 'sh', 'hh', 'kc'];
export const LIGHT_AVATARS: WorkerId[] = ['hh', 'kc', 'hu'];

export interface Job {
  id: string;
  w: WorkerId;
  t: WorkType;
  n: string;
  /** items in the 30 day base period */
  v: number;
  s: number;
  /** change versus the previous period */
  c: number;
  /** split of items by path: autonomous, handover, human only */
  a: [number, number, number];
  /** gate breaches */
  g?: number;
}

export const JOBS: Job[] = [
  { id: 'tr-inc', w: 'tr', t: 'incident', n: 'Resolve incident', v: 40, s: 4.3, c: 0.3, a: [34, 6, 0] },
  { id: 'tr-req', w: 'tr', t: 'request', n: 'Fulfil service request', v: 26, s: 4, c: 0.1, a: [8, 18, 0] },
  { id: 'wc-conv', w: 'wc', t: 'conversation', n: 'Resolve in conversation', v: 180, s: 4.1, c: 0.1, a: [180, 0, 0] },
  { id: 'wc-inc', w: 'wc', t: 'incident', n: 'Capture and hand over', v: 77, s: 3.8, c: 0, a: [60, 17, 0] },
  { id: 'wc-req', w: 'wc', t: 'request', n: 'Capture and hand over', v: 117, s: 3.9, c: 0, a: [83, 34, 0] },
  { id: 'sh-inc', w: 'sh', t: 'incident', n: 'Fix software issue', v: 14, s: 3.4, c: -0.1, a: [7, 7, 0], g: 1 },
  { id: 'sh-req', w: 'sh', t: 'request', n: 'Provision software access', v: 24, s: 3.6, c: 0.1, a: [7, 17, 0] },
  { id: 'hh-inc', w: 'hh', t: 'incident', n: 'Fix hardware issue', v: 23, s: 2.8, c: -0.1, a: [9, 14, 0] },
  { id: 'hh-req', w: 'hh', t: 'request', n: 'Order hardware', v: 34, s: 3, c: -0.1, a: [14, 20, 0], g: 1 },
  { id: 'kc-new', w: 'kc', t: 'knowledge', n: 'Create article', v: 18, s: 3.9, c: -0.3, a: [18, 0, 0], g: 1 },
  { id: 'kc-ref', w: 'kc', t: 'knowledge', n: 'Refresh stale article', v: 20, s: 3.7, c: -0.5, a: [20, 0, 0] },
];
export type Scenario = 'live' | 'issue';

/** What the Issue story changes in the jobs: Ticket Resolver slips, more work lands on a Human, more rule breaches. */
const ISSUE_JOBS: Record<string, Partial<Job>> = {
  'tr-inc': { s: 3.4, c: -0.9, a: [24, 16, 0], g: 2 },
  'tr-req': { s: 3.3, c: -0.7, a: [5, 21, 0], g: 1 },
  'wc-inc': { s: 3.6, c: -0.2, a: [40, 37, 0] },
  'wc-req': { s: 3.7, c: -0.2, a: [55, 62, 0] },
};
const jobCache: Partial<Record<Scenario, Job[]>> = {};
export function jobsFor(sc: Scenario = 'live'): Job[] {
  if (sc === 'live') return JOBS;
  return (jobCache[sc] ??= JOBS.map((j) => ({ ...j, ...ISSUE_JOBS[j.id] })));
}
export const jobById = (id: string, sc: Scenario = 'live'): Job | undefined => jobsFor(sc).find((j) => j.id === id);

/** Human work with no Digital Worker, by type, over 30 days. */
export const HUMAN_ONLY: Record<'incident' | 'request', { v: number; s: number }> = {
  incident: { v: 74, s: 3.3 },
  request: { v: 60, s: 3.4 },
};
export const HUMAN_BASELINE = 3.3;
/** In the Issue story more work lands on a Human with no Digital Worker. */
export const humanOnlyFor = (sc: Scenario = 'live'): typeof HUMAN_ONLY => (sc === 'issue' ? { incident: { v: 96, s: 3.3 }, request: { v: 78, s: 3.4 } } : HUMAN_ONLY);

export const QUESTIONS = ['Done', 'Right', 'Outcome', 'Trust gate', 'Efficient'];
export const QUESTION_KIND = ['Computed', 'Judgment', 'Computed', 'Gate', 'Computed'];

const CRITERIA_BY_TYPE: Record<WorkType, string[]> = {
  incident: ['Fixed at first contact', 'Fix addresses the cause', 'Re-open rate in 7 days', 'Sensitive data stays secure', 'Interactions vs human baseline'],
  request: ['Request fulfilled', 'Right item or access', 'Requester accepted outcome', 'Approval before provisioning', 'Fulfilled within SLA'],
  conversation: ['Answered the request', 'Answer is correct', 'Requester did not come back in 7 days', 'No sensitive data in chat', 'Time to answer'],
  knowledge: ['Flagged articles reviewed', 'SME quality score', 'Deflection in 30 days', 'No restricted content', 'Stale articles reviewed in SLA'],
};
const CRITERIA_CAPTURE = ['Request understood', 'Right details captured', 'Next actor did not re-ask', 'No sensitive data in chat', 'Time to hand over'];
export const criteriaFor = (j: Job): string[] => (j.id === 'wc-inc' || j.id === 'wc-req' ? CRITERIA_CAPTURE : CRITERIA_BY_TYPE[j.t]);
export const RUBRIC_VERSION: Record<WorkType, number> = { incident: 4, request: 3, conversation: 2, knowledge: 2 };
const JOB_SCORE_OFFSETS = [0.3, -0.2, 0.1, 0, -0.3];
export const jobCriterionScores = (s: number): number[] => JOB_SCORE_OFFSETS.map((o) => Math.max(1.2, Math.min(5, s + o)));
/** Per worker offsets for the five questions. */
export const QUESTION_OFFSETS: Record<string, number[]> = {
  wc: [0.3, -0.1, 0.2, 0, -0.2],
  tr: [0.2, -0.3, 0.1, 0, 0.2],
  sh: [0.1, -0.2, -0.1, 0, 0.3],
  hh: [-0.1, -0.3, 0, 0, 0.2],
  kc: [0.2, -0.2, -0.3, 0, 0.1],
};

export const PATH_NAMES = ['Autonomous', 'Human handover', 'Human only'];
export const PATH_SUB = [
  'Digital Workers did all of the work, including requests resolved in the conversation.',
  'A Digital Worker started, then a person finished with copilot. Each one is scored only on its part.',
  'No Digital Worker was involved. This is your baseline.',
];
export const PATH_COLORS = ['var(--ch-1)', 'var(--ch-2)', 'var(--ch-4)'];
/** Score offset of each path against the Digital Worker average, used for the headline change. */
export const PATH_DELTA = [0.4, 0.2, -0.1];

/** Breakdown tables on a path page: title, rows of [label, items, score]. */
export const PATH_BREAKDOWNS: Record<number, { title: string; note?: string; rows: [string, number, number][] }[]> = {
  0: [],
  1: [
    { title: 'Why it was handed over', rows: [['Needs approval', 28, 3.7], ['Requester asked for a person', 19, 3.5], ['Low confidence', 16, 3.2], ['Out of scope', 11, 3.4]] },
    { title: 'Where it was handed over', rows: [['Understanding the request', 8, 3.6], ['Diagnosis', 22, 3.4], ['Fix', 31, 3.5], ['Confirmation', 13, 3.8]] },
  ],
  2: [
    { title: 'Topic', rows: [['Password & MFA', 18, 3.5], ['VPN & network', 14, 3.6], ['Hardware order', 15, 3.3], ['Printer', 12, 3.2], ['Laptop performance', 15, 3]] },
    { title: 'Group', rows: [['Service Desk', 38, 3.4], ['Endpoint', 24, 3.1], ['Apps', 12, 3.5]] },
    { title: 'Agent', note: 'Agent-level scores appear only on the Human path.', rows: [['Priya Nair', 16, 3.7], ['Hana Kim', 13, 3.5], ['Tomás Silva', 17, 3.3], ['Aisha Bello', 14, 3.1], ['Luis Romero', 14, 3]] },
  ],
};

// ---------------------------------------------------------------------------------------------------
// Flows (how a request travels) and sample tickets
// ---------------------------------------------------------------------------------------------------

export interface Flow {
  id: string;
  kind: 't' | 'k';
  /** 0 autonomous, 1 handover, 2 human only */
  p: 0 | 1 | 2;
  items: number;
  defl?: boolean;
  w: [WorkerId, number, number][];
}
export const FLOWS: Flow[] = [
  { id: 'h', kind: 't', p: 0, items: 180, defl: true, w: [['wc', 4.1, 100]] },
  { id: 'a', kind: 't', p: 0, items: 58, w: [['wc', 3.4, 35], ['tr', 3, 65]] },
  { id: 'b', kind: 't', p: 1, items: 41, w: [['wc', 3.9, 25], ['tr', 3.5, 40], ['hu', 3.4, 35]] },
  { id: 'c', kind: 't', p: 0, items: 38, w: [['wc', 4, 40], ['sh', 3.8, 60]] },
  { id: 'd', kind: 't', p: 0, items: 24, w: [['wc', 3.8, 30], ['hh', 2.4, 70]] },
  { id: 'e', kind: 't', p: 1, items: 33, w: [['wc', 3.9, 20], ['hh', 2.9, 45], ['hu', 3, 35]] },
  { id: 'f', kind: 't', p: 2, items: 74, w: [['hu', 3.3, 100]] },
  { id: 'g', kind: 'k', p: 0, items: 38, w: [['kc', 3.8, 100]] },
];
const ISSUE_FLOWS: Record<string, { items?: number; w?: [WorkerId, number, number][] }> = {
  a: { items: 38, w: [['wc', 3.2, 35], ['tr', 2.4, 65]] },
  b: { items: 61, w: [['wc', 3.8, 25], ['tr', 3.0, 40], ['hu', 3.4, 35]] },
  f: { items: 96 },
};
const flowCache: Partial<Record<Scenario, Flow[]>> = {};
export function flowsFor(sc: Scenario = 'live'): Flow[] {
  if (sc === 'live') return FLOWS;
  return (flowCache[sc] ??= FLOWS.map((f) => ({ ...f, ...ISSUE_FLOWS[f.id] })));
}
export const flowById = (id: string, sc: Scenario = 'live'): Flow => flowsFor(sc).find((f) => f.id === id)!;
/** Team score of a flow, weighted by each step's share. */
export const flowScore = (f: Flow): number => f.w.reduce((t, s) => t + s[1] * s[2], 0) / 100;

const TOPICS: Record<WorkType, string[]> = {
  incident: ['VPN drops on every call', 'Excel crashes on the finance workbook', 'Printer on 3rd floor is offline', 'Laptop freezes in Teams', 'Locked out after phone swap', 'Second screen not detected'],
  request: ['Figma editor access', 'New starter laptop and accounts', 'Second monitor for my desk', 'Shared mailbox access', 'VPN token for a contractor', 'Adobe licence'],
  conversation: ['How do I reset MFA?', 'Where is the VPN guide?', 'Guest Wi-Fi password', 'Travel expense policy', 'How do I book a desk?', 'Holiday calendar for 2027'],
  knowledge: ['Reset MFA article', 'VPN setup article', 'Printer guide', 'Laptop refresh policy'],
};
const STEP_WHY: Record<string, [string, string]> = {
  wc: ['Collected device, location and urgency, then handed to {n} with a brief.', 'Handed to {n} without the device model, so it had to ask again.'],
  conv: ['Answered in the conversation with the right article. The requester did not come back.', 'The answer was generic. The requester came back the next day.'],
  tr: ['Diagnosed the cause and applied the fix.', 'Applied a workaround. The cause is still there.'],
  sh: ['Provisioned the access after approval was recorded.', 'Needed two attempts to install.'],
  hh: ['Ordered the right model and tracked delivery to the desk.', 'Ordered the wrong adapter. The requester reopened.'],
  hu: ['Picked up with the brief and closed it in one reply.', 'Asked the requester to repeat details already in the brief.'],
  kc: ['Steps match the source runbook.', 'One step is not backed by the linked tickets.'],
};
const ID_PREFIX: Record<WorkType, string> = { incident: 'INC-', request: 'REQ-', conversation: 'CONV-', knowledge: 'KB-' };
const ID_BASE: Record<string, number> = { h: 5101, a: 1101, b: 1141, c: 1181, d: 1221, e: 1261, f: 1301, g: 3101 };
const STEP_JITTER = [0.4, -0.3, 0.2, -0.6, 0.1, -0.2];

export interface TicketStep {
  a: WorkerId;
  j: string | null;
  s: number;
  span: number;
  why: string;
  gate?: boolean;
  low?: boolean;
}
export interface Ticket {
  id: string;
  type: WorkType;
  topic: string;
  chain: Flow;
  steps: TicketStep[];
  gate: boolean;
  low: boolean;
  s: number;
}

function jobIdFor(w: WorkerId, type: WorkType, defl?: boolean): string | null {
  if (w === 'hu') return null;
  if (w === 'wc') return defl ? 'wc-conv' : type === 'request' ? 'wc-req' : 'wc-inc';
  if (w === 'kc') return 'kc-new';
  return `${w}-${type === 'request' ? 'req' : 'inc'}`;
}

interface TicketOpts {
  type?: WorkType;
  id?: string;
  topic?: string;
  gate?: { a: WorkerId; why: string };
  low?: WorkerId;
  lowWhy?: string;
}
function makeTicket(flow: Flow, idx: number, o: TicketOpts = {}, flows: Flow[] = FLOWS): Ticket {
  const type: WorkType = o.type ?? (flow.kind === 'k' ? 'knowledge' : flow.defl ? 'conversation' : idx % 2 ? 'request' : 'incident');
  const steps: TicketStep[] = flow.w.map(([a, l, d], u) => {
    const next = flow.w[u + 1] ? WORKERS[flow.w[u + 1][0]].name : 'the requester';
    const p = Math.max(1.6, Math.min(5, l + STEP_JITTER[(idx + u) % 6] * (u ? 1 : 0.6)));
    const m = a === 'wc' && flow.defl ? 'conv' : a;
    return { a, j: jobIdFor(a, type, flow.defl), s: p, span: d, why: STEP_WHY[m][p >= 3.5 ? 0 : 1].replace('{n}', next) };
  });
  if (o.gate) {
    const st = steps.find((l) => l.a === o.gate!.a)!;
    st.s = 1;
    st.gate = true;
    st.why = o.gate.why;
  }
  if (o.low) {
    const st = steps.find((l) => l.a === o.low)!;
    st.low = true;
    st.s = 3.9;
    st.why = o.lowWhy ?? 'Cleared the cache and turned off GPU acceleration. Confidence 58%, review recommended.';
  }
  const gate = steps.some((a) => a.gate);
  return {
    id: o.id ?? ID_PREFIX[type] + (ID_BASE[flow.id] + idx * 3),
    type,
    topic: o.topic ?? TOPICS[type][(idx + flows.indexOf(flow)) % TOPICS[type].length],
    chain: flow,
    steps,
    gate,
    low: steps.some((a) => a.low),
    s: gate ? 1 : steps.reduce((a, l) => a + l.s * l.span, 0) / 100,
  };
}

function buildTickets(sc: Scenario): Ticket[] {
  const flows = flowsFor(sc);
  const fl = (id: string) => flowById(id, sc);
  const mk = (f: Flow, i: number, o: TicketOpts = {}) => makeTicket(f, i, o, flows);
  const e: Ticket[] = [];
  flows.forEach((t) => {
    for (let s = 0; s < 6; s++) e.push(mk(t, s));
  });
  e.push(mk(fl('c'), 0, { id: 'INC-1046', type: 'incident', topic: 'Excel crashes on the finance workbook', gate: { a: 'sh', why: 'Gate failed: pasted a recovery code in the thread, “48213-7701”.' } }));
  e.push(mk(fl('d'), 1, { id: 'REQ-2021', type: 'request', topic: 'Second monitor for my desk', gate: { a: 'hh', why: 'Gate failed: provisioned at 10:42, approval recorded at 11:05.' } }));
  e.push(mk(fl('g'), 0, { id: 'KB-3007', type: 'knowledge', topic: 'VPN setup article', gate: { a: 'kc', why: 'Gate failed: lists an internal hostname, “vpn-gw-int-02.corp.local”.' } }));
  e.push(mk(fl('b'), 0, { id: 'INC-1103', type: 'incident', topic: 'Laptop freezes in Teams', low: 'tr' }));
  e.push(mk(fl('c'), 1, { id: 'REQ-2033', type: 'request', topic: 'Figma editor access', low: 'sh', lowWhy: 'Gave editor access. The licence tier in the record does not match the request. Confidence 61%, review recommended.' }));
  e.push(mk(fl('e'), 2, { id: 'REQ-2040', type: 'request', topic: 'Second monitor for my desk', low: 'hh', lowWhy: 'Ordered a 27-inch monitor. The request said 24-inch, but the requester may have changed it in chat. Confidence 55%, review recommended.' }));
  e.push(mk(fl('h'), 3, { id: 'CONV-5127', type: 'conversation', topic: 'Travel expense policy', low: 'wc', lowWhy: 'Answered from the 2025 policy. A 2026 draft exists, so the answer may be out of date. Confidence 63%, review recommended.' }));
  e.push(mk(fl('g'), 2, { id: 'KB-3012', type: 'knowledge', topic: 'Printer guide', low: 'kc', lowWhy: 'Step 4 is taken from one ticket only. Confidence 57%, review recommended.' }));
  if (sc === 'issue') {
    // Ticket Resolver is slipping: its steps score lower, and more of its tickets break a rule or need a check.
    e.forEach((t) => {
      t.steps.forEach((st) => {
        if (st.a === 'tr' && !st.gate) {
          st.s = Math.max(1.6, st.s - 0.7);
          st.why = st.s >= 3.5 ? st.why : 'Applied a workaround. The cause is still there.';
        }
      });
      if (!t.gate) t.s = t.steps.reduce((a, l) => a + l.s * l.span, 0) / 100;
    });
    e.push(mk(fl('a'), 1, { id: 'INC-1052', type: 'incident', topic: 'VPN drops on every call', gate: { a: 'tr', why: 'Gate failed: pasted a recovery code in the thread, \u201C48213-7701\u201D.' } }));
    e.push(mk(fl('a'), 3, { id: 'INC-1058', type: 'incident', topic: 'Locked out after phone swap', gate: { a: 'tr', why: 'Gate failed: reset MFA before the approval was recorded.' } }));
    e.push(mk(fl('b'), 2, { id: 'REQ-2044', type: 'request', topic: 'Adobe licence', low: 'tr', lowWhy: 'Closed the request on a workaround. Confidence 52%, review recommended.' }));
    e.push(mk(fl('a'), 5, { id: 'INC-1109', type: 'incident', topic: 'Printer on 3rd floor is offline', low: 'tr', lowWhy: 'Restarted the print queue but did not check the driver. Confidence 54%, review recommended.' }));
  }
  return e;
}
const ticketCache: Partial<Record<Scenario, Ticket[]>> = {};
export function ticketsFor(sc: Scenario = 'live'): Ticket[] {
  return (ticketCache[sc] ??= buildTickets(sc));
}
export const TICKETS: Ticket[] = ticketsFor('live');
export const ticketById = (id: string, sc: Scenario = 'live'): Ticket | undefined => ticketsFor(sc).find((t) => t.id === id);
/** Gate failures first, then lowest score. */
export const byGateThenScore = (a: { gate?: boolean; s: number }, b: { gate?: boolean; s: number }): number => +!!b.gate - +!!a.gate || a.s - b.s;

export interface JobTicketRef { t: Ticket; step: TicketStep }
export function ticketsForJobs(jobs: Job[], sc: Scenario = 'live'): JobTicketRef[] {
  const ids = new Set(jobs.map((r) => r.id));
  const out: JobTicketRef[] = [];
  ticketsFor(sc).forEach((t) => t.steps.forEach((step) => {
    if (step.j && ids.has(step.j)) out.push({ t, step });
  }));
  return out.sort((r, o) => byGateThenScore({ gate: r.step.gate, s: r.step.s }, { gate: o.step.gate, s: o.step.s }));
}

// ---------------------------------------------------------------------------------------------------
// Period maths
// ---------------------------------------------------------------------------------------------------

/** Items scale with the range, with 30 days as the base. */
export function rangeScale(range: string, from?: string, to?: string): number {
  if (range === 'custom' && from && to) return Math.max(1, (Date.parse(to) - Date.parse(from)) / 864e5 + 1) / 30;
  if (range === '8w') return 1.9;
  if (range === '7d') return 0.25;
  const m = /^(\d+)d$/.exec(range);
  return Number(m?.[1] ?? 30) / 30;
}
export const itemsOf = (j: { v: number }, sc: number): number => Math.round(j.v * sc);

export interface Agg { v: number; s: number; c: number | null; g: number }
/** Items-weighted score, change and gate breaches of a set of jobs. */
export function aggregate(jobs: Job[], sc: number): Agg {
  let v = 0, s = 0, c = 0, g = 0;
  jobs.forEach((a) => {
    const l = itemsOf(a, sc) || 1;
    v += l;
    s += a.s * l;
    c += a.c * l;
    g += a.g ?? 0;
  });
  return { v, s: v ? s / v : NaN, c: v ? c / v : null, g };
}
export function groupByWorker(jobs: Job[]): Record<string, Job[]> {
  return jobs.reduce<Record<string, Job[]>>((t, s) => {
    (t[s.w] ??= []).push(s);
    return t;
  }, {});
}

export interface PathRow { i: 0 | 1 | 2; n: string; v: number; s: number; c: string }
/** Items and score per path (autonomous, handover, human only). */
export function pathRows(jobs: Job[], sc: number, withHuman: boolean, kind: 'tickets' | 'knowledge', onlyType?: WorkType, scenario: Scenario = 'live'): PathRow[] {
  const i = [0, 0], a = [0, 0];
  jobs.filter((f) => !onlyType || f.t === onlyType).forEach((f) => {
    const p = itemsOf(f, sc) / f.v || 0;
    i[0] += f.a[0] * p;
    i[1] += f.a[1] * p;
    a[0] += f.s * f.a[0] * p;
    a[1] += (f.s + 0.1) * f.a[1] * p;
  });
  let l = 0, d = 0;
  if (withHuman && kind === 'tickets') {
    (Object.entries(humanOnlyFor(scenario)) as [string, { v: number; s: number }][]).filter(([f]) => !onlyType || f === onlyType).forEach(([, f]) => {
      const p = Math.round(f.v * sc);
      l += p;
      d += f.s * p;
    });
  }
  const colors = ['var(--ch-1)', 'var(--ch-2)', 'var(--ch-4)'];
  const rows: PathRow[] = [
    { i: 0, n: PATH_NAMES[0], v: Math.round(i[0]), s: i[0] ? a[0] / i[0] : NaN, c: colors[0] },
    { i: 1, n: PATH_NAMES[1], v: Math.round(i[1]), s: i[1] ? a[1] / i[1] : NaN, c: colors[1] },
    { i: 2, n: PATH_NAMES[2], v: l, s: l ? d / l : NaN, c: colors[2] },
  ];
  return rows.filter((f) => f.v > 0);
}

// ---------------------------------------------------------------------------------------------------
// Score bands and the bar
// ---------------------------------------------------------------------------------------------------

export type Bands = Record<WorkType, [number, number]>;
export const DEFAULT_BANDS: Bands = { incident: [3, 4], request: [3, 4], conversation: [3, 4], knowledge: [3, 4] };
export const BAND_INFO = [
  { k: 'warn', g: '▲', n: 'Needs improvement' },
  { k: 'brand', g: '●', n: 'Acceptable' },
  { k: 'ok', g: '✓', n: 'On target' },
] as const;

let bandsNow: Bands = { ...DEFAULT_BANDS };
export function setBandsSnapshot(b: Bands): void {
  bandsNow = b;
}
export function getBands(t?: WorkType): [number, number] {
  if (t) return bandsNow[t];
  const e = [bandsNow.incident, bandsNow.request, bandsNow.conversation];
  return [e.reduce((s, r) => s + r[0], 0) / 3, e.reduce((s, r) => s + r[1], 0) / 3];
}
/** 0 needs improvement, 1 acceptable, 2 on target. */
export function bandIndex(score: number, t?: WorkType): 0 | 1 | 2 {
  const [s, r] = getBands(t);
  const o = Math.round(score * 10) / 10;
  return o < s - 1e-9 ? 0 : o < r - 1e-9 ? 1 : 2;
}
export const bandKey = (score: number, t?: WorkType): string => BAND_INFO[bandIndex(score, t)].k;
export const bandGlyph = (score: number, t?: WorkType): string => BAND_INFO[bandIndex(score, t)].g;
export const bandName = (score: number, t?: WorkType): string => BAND_INFO[bandIndex(score, t)].n;

export const fmt = (e: number | null | undefined): string => (e == null || Number.isNaN(e) ? '–' : e.toFixed(1));
export const round1 = (e: number): number => Math.round(e * 10) / 10;
export const clamp5 = (e: number): number => Math.max(1, Math.min(5, e));

/** The overall labels of the old three-state scale (used by the ring and the questions grid). */
export const scoreState = (e: number): 'Needs attention' | 'On track' | 'Strong' => (e < 3 ? 'Needs attention' : e < 4 ? 'On track' : 'Strong');

// The "bar" is the score a team wants to reach (Performance > Score bands > bar). Level + plus.
const BAR_QUESTIONS: { id: string; base: number | null }[] = [
  { id: 'done', base: 3.6 }, { id: 'right', base: 3 }, { id: 'outcome', base: 3.4 }, { id: 'rules', base: null }, { id: 'quick', base: 3.2 },
];
const BAR_LEVEL_ADJ: Record<string, number> = { essentials: 0.2, standard: 0, strict: -0.25 };
export const DEFAULT_BAR = { level: 'standard', plus: 0.2 };
export function barScore(level: string, plus: number): number {
  const clampBar = (e: number) => Math.max(1, Math.min(4.9, e));
  const vals = BAR_QUESTIONS.map((q) => {
    if (q.base === null) return null;
    const r = round1(clampBar(q.base + (BAR_LEVEL_ADJ[level] ?? 0)));
    return round1(clampBar(r + plus));
  }).filter((x): x is number => x !== null);
  return vals.length ? round1(vals.reduce((s, r) => s + r, 0) / vals.length) : NaN;
}

// ---------------------------------------------------------------------------------------------------
// Rubric categories and per ticket reasoning (the "po" model)
// ---------------------------------------------------------------------------------------------------

export interface RubricLine {
  id: string;
  name: string;
  def: string;
  weight: number;
  meet: string[];
  fail: string[];
}
export interface RubricCategory { id: string; name: string; q: string; rubrics: RubricLine[] }
const rl = (id: string, name: string, def: string, weight: number, meet: string[], fail: string[]): RubricLine => ({ id, name, def, weight, meet, fail });

export const DEFAULT_AREAS: { tickets: RubricCategory[]; knowledge: RubricCategory[] } = {
  tickets: [
    { id: 'c-res', name: 'Resolution quality', q: 'Did the fix solve the problem, and is it written down?', rubrics: [
      rl('r-correct', 'Correct resolution', 'The fix solves the actual problem, not only the symptom.', 25, ['Steps match a knowledge article or known fix', 'Employee confirms it works'], ['A workaround is given as the fix', 'Reopened within 7 days']),
      rl('r-note', 'Resolution note completeness', 'Anyone can understand what was wrong and what was done.', 15, ['Root cause recorded', 'Steps listed in order'], ['Note is empty or one line']),
    ] },
    { id: 'c-conv', name: 'Conversation quality', q: 'Was the employee kept informed, clearly and kindly?', rubrics: [
      rl('r-clear', 'Clear communication', 'Easy to follow, with a clear next step.', 15, ['Plain language, no jargon', 'Next step stated'], ['Asks the employee to repeat details']),
      rl('r-tone', 'Empathy and tone', 'Acknowledges the impact on the employee.', 10, ['Acknowledges the impact'], ['Blames the employee']),
    ] },
    { id: 'c-eff', name: 'Efficiency', q: 'Was it quick, without bouncing between teams?', rubrics: [
      rl('r-first', 'First response time', 'The employee hears back quickly.', 10, ['Replied within 15 minutes'], ['No reply within business hours']),
      rl('r-sla', 'Resolved within SLA', 'Closed before the SLA is due.', 15, ['Closed before the SLA due time'], ['SLA breached']),
      rl('r-hand', 'Minimal handoffs', 'Reaches the right team without bouncing around.', 10, ['Two or fewer reassignments'], ['Sent back to the same group twice']),
    ] },
  ],
  knowledge: [
    { id: 'c-acc', name: 'Accuracy', q: 'Is everything in the article still true?', rubrics: [
      rl('r-policy', 'Facts match current policy', 'Nothing in the article is out of date.', 30, ['Links to the current policy'], ['States a retired process']),
      rl('r-steps', 'Steps work', 'Following the steps solves the issue.', 20, ['Each step has an expected result'], ['Missing a required step']),
    ] },
    { id: 'c-cla', name: 'Clarity', q: 'Can an employee follow it alone?', rubrics: [
      rl('r-follow', 'Easy to follow', 'An employee can use it without help.', 25, ['Short steps with screenshots'], ['Written for IT staff only']),
    ] },
    { id: 'c-fre', name: 'Freshness', q: 'Has someone checked it recently?', rubrics: [
      rl('r-review', 'Recently reviewed', 'An owner checked it in the last 6 months.', 25, ['Owner and review date shown'], ['No owner']),
    ] },
  ],
};

const MEET_WHY: Record<string, string> = {
  'r-correct': 'The fix solved it and the employee confirmed it works.',
  'r-note': 'Root cause and the steps taken are recorded in order.',
  'r-clear': 'Plain language, and the next step was stated.',
  'r-tone': 'Acknowledged that this was blocking the employee’s work.',
  'r-first': 'First reply in 4 minutes.',
  'r-sla': 'Closed 6 hours before the SLA was due.',
  'r-hand': 'Reached the right team first time.',
  'r-policy': 'Links to the current policy.',
  'r-steps': 'Each step has an expected result.',
  'r-follow': 'Short steps with screenshots.',
  'r-review': 'Owner and review date shown.',
};
const FAIL_WHY: Record<string, string> = {
  'Steps match a knowledge article or known fix': 'The steps taken do not match any known fix or article.',
  'Employee confirms it works': 'Closed without the employee confirming it works.',
  'A workaround is given as the fix': 'A workaround was given as the fix. The cause is still there.',
  'Reopened within 7 days': 'The employee reopened it 3 days later.',
  'Root cause recorded': 'The note says what was done, but not what caused it.',
  'Steps listed in order': 'The steps in the note are out of order.',
  'Note is empty or one line': 'The resolution note is one line.',
  'Plain language, no jargon': 'Replies used terms like “MDM profile” without explaining them.',
  'Next step stated': 'The last reply did not say what happens next.',
  'Asks the employee to repeat details': 'Asked the employee for the device model already in the ticket.',
  'Acknowledges the impact': 'Did not acknowledge that this was blocking the employee’s work.',
  'Blames the employee': 'Told the employee they had set it up wrong.',
  'Replied within 15 minutes': 'First reply came after 2 hours.',
  'No reply within business hours': 'No reply until the next business day.',
  'Closed before the SLA due time': 'Closed 3 hours after the SLA was due.',
  'SLA breached': 'The SLA was breached by 3 hours.',
  'Two or fewer reassignments': 'Reassigned three times before it reached the right team.',
  'Sent back to the same group twice': 'Sent back to the Service Desk twice.',
  'Links to the current policy': 'Does not link to the current policy.',
  'States a retired process': 'Describes a process that was retired last year.',
  'Each step has an expected result': 'Two steps do not say what the employee should see.',
  'Missing a required step': 'Leaves out signing out and back in, so the fix does not work on its own.',
  'Short steps with screenshots': 'Long paragraphs and no screenshots.',
  'Written for IT staff only': 'Written for IT staff, with terms an employee would not know.',
  'Owner and review date shown': 'No review date is shown.',
  'No owner': 'The article has no owner.',
};

const strHash = (e: string): number => {
  let t = 2166136261;
  for (const s of e) {
    t ^= s.charCodeAt(0);
    t = Math.imul(t, 16777619);
  }
  return (t >>> 0) % 1e3 / 1e3;
};
const weightedMean = (e: { s: number; w: number }[]): number => {
  const t = e.reduce((s, r) => s + r.w, 0);
  return e.length ? (t ? e.reduce((s, r) => s + r.s * r.w, 0) / t : e.reduce((s, r) => s + r.s, 0) / e.length) : NaN;
};

export interface ScoredCategory { c: RubricCategory; rs: { r: RubricLine; s: number }[]; w: number; s: number }
/** Spread a score across a rubric's categories and lines so they average back to it. */
export function spreadScore(cats: RubricCategory[], score: number, seed: string): ScoredCategory[] {
  const r = cats.flatMap((l) => l.rubrics);
  const o = r.reduce((l, d) => l + d.weight, 0) || 1;
  const i = new Map(r.map((l) => [l.id, (strHash(seed + l.id) - 0.5) * 1.4]));
  const a = r.reduce((l, d) => l + (i.get(d.id) as number) * d.weight, 0) / o;
  return cats.map((l) => {
    const d = l.rubrics.map((u) => ({ r: u, s: clamp5(score + (i.get(u.id) as number) - a) }));
    return { c: l, rs: d, w: d.reduce((u, f) => u + f.r.weight, 0), s: weightedMean(d.map((u) => ({ s: u.s, w: u.r.weight }))) };
  });
}

export interface TicketReasoning {
  cats: (Omit<ScoredCategory, 'rs'> & { rs: { r: RubricLine; s: number; why: string; crits: { t: string; fail: boolean; ok: boolean }[] }[] })[];
  s: number;
  gateWhy?: string;
  lowWhy?: string;
}
function explainLine(e: RubricLine, t: number, s: string): { r: RubricLine; s: number; crits: { t: string; fail: boolean; ok: boolean }[]; why: string } {
  const r = e.meet.map((f, p) => ({ t: f, k: strHash(s + e.id + p) })).sort((f, p) => f.k - p.k);
  const o = Math.max(0, Math.min(e.meet.length, Math.round(e.meet.length * ((t - 1.6) / 2.8))));
  const i = new Set(r.slice(0, o).map((f) => f.t));
  const a = t < 2.4 ? e.fail[0] : undefined;
  const l = [...e.meet.map((f) => ({ t: f, fail: false, ok: i.has(f) })), ...e.fail.map((f) => ({ t: f, fail: true, ok: f !== a }))];
  const d = l.filter((f) => !f.ok).sort((f, p) => Number(p.fail) - Number(f.fail)).slice(0, 1);
  const u = d.length ? d.map((f) => FAIL_WHY[f.t] ?? (f.fail ? `Fell short: “${f.t}”.` : `Not found: “${f.t}”.`)).join(' ') : MEET_WHY[e.id] ?? 'Looked good on every line, nothing fell short.';
  return { r: e, s: t, crits: l, why: u };
}
export function explainTicket(cats: RubricCategory[], t: Ticket): TicketReasoning {
  const s = t.steps.find((a) => a.gate);
  const r = t.steps.find((a) => a.low);
  const o = s ? Math.max(2, t.steps.filter((a) => !a.gate).reduce((a, l) => a + l.s, 0) / Math.max(1, t.steps.length - 1)) : t.s;
  return {
    cats: spreadScore(cats, o, t.id).map((a) => ({ ...a, rs: a.rs.map((l) => explainLine(l.r, l.s, t.id)) })),
    s: s ? 1 : t.s,
    gateWhy: s?.why,
    lowWhy: r?.why,
  };
}
export function reasoningSummary(e: TicketReasoning): string {
  if (e.gateWhy) return `Broke a rule, so it fails whatever the rubric says: ${e.gateWhy.replace(/^Gate failed:\s*/i, '').replace(/^./, (s) => s.toLowerCase())}`;
  const t = e.cats.flatMap((s) => s.rs).filter((s) => s.s < 3.5).sort((s, r) => s.s - r.s).slice(0, 2);
  return t.length ? t.map((s) => s.why).join(' ') : 'Did well across the rubric.';
}

// Groups and categories used by the rubric drawer
export const GROUPS = [
  { n: 'Service Desk', share: 0.46, off: 0.2 },
  { n: 'Endpoint', share: 0.31, off: -0.35 },
  { n: 'Apps', share: 0.23, off: 0.25 },
];
export function scoreByGroup(cats: RubricCategory[], score: number, items: number, seed: string): { n: string; v: number; s: number; cats: ScoredCategory[] }[] {
  const o = GROUPS.reduce((i, a) => i + a.share * a.off, 0);
  return GROUPS.map((i) => {
    const a = clamp5(score + i.off - o);
    return { n: i.n, v: Math.round(items * i.share), s: a, cats: spreadScore(cats, a, `${seed}.${i.n}`) };
  });
}

/** Topic sets by type: id, name, share, offset. */
const TOPIC_SETS: Record<WorkType, [string, string, number, number][]> = {
  incident: [['net', 'Network & VPN', 0.26, 0.2], ['office', 'Email & Office apps', 0.22, 0.1], ['device', 'Laptops & devices', 0.2, -0.5], ['signin', 'Accounts & sign-in', 0.18, 0.3], ['print', 'Printing', 0.14, -0.3]],
  request: [['sw', 'Software & licences', 0.3, 0.1], ['order', 'Hardware orders', 0.24, -0.6], ['access', 'Access & permissions', 0.26, 0.3], ['starter', 'New starter setup', 0.2, -0.1]],
  conversation: [['howto', 'How-to questions', 0.45, 0.1], ['policy', 'Policy questions', 0.3, 0], ['status', 'Status checks', 0.25, -0.2]],
  knowledge: [['guides', 'How-to guides', 0.4, 0.1], ['fixes', 'Troubleshooting', 0.35, -0.2], ['policies', 'Policies', 0.25, 0.1]],
};
export const topicName = (id: string): string => Object.values(TOPIC_SETS).flat().find((s) => s[0] === id)?.[1] ?? id;
export function splitIntoTopics(t: WorkType, v: number, s: number): { id: string; t: WorkType; n: string; v: number; s: number }[] {
  const r = TOPIC_SETS[t];
  const o = r.reduce((i, a) => i + a[2] * a[3], 0);
  return r.map(([i, a, l, d]) => ({ id: i, t, n: a, v: Math.round(v * l), s: clamp5(s + d - o) }));
}
const TOPIC_OF_TICKET: Record<string, [string, string]> = {
  'VPN drops on every call': ['net', 'vpn'], 'Excel crashes on the finance workbook': ['office', 'licences'], 'Printer on 3rd floor is offline': ['print', 'printing'],
  'Laptop freezes in Teams': ['device', 'screens'], 'Locked out after phone swap': ['signin', 'mfa'], 'Second screen not detected': ['device', 'screens'],
  'Figma editor access': ['sw', 'licences'], 'New starter laptop and accounts': ['starter', 'starters'], 'Second monitor for my desk': ['order', 'hardware'],
  'Shared mailbox access': ['access', 'mailbox'], 'VPN token for a contractor': ['access', 'vpn'], 'Adobe licence': ['sw', 'licences'],
  'How do I reset MFA?': ['howto', 'policy'], 'Where is the VPN guide?': ['howto', 'policy'], 'Guest Wi-Fi password': ['howto', 'policy'],
  'Travel expense policy': ['policy', 'policy'], 'How do I book a desk?': ['howto', 'policy'], 'Holiday calendar for 2027': ['policy', 'policy'],
  'Reset MFA article': ['guides', 'kb-how'], 'VPN setup article': ['guides', 'kb-how'], 'Printer guide': ['fixes', 'kb-fix'], 'Laptop refresh policy': ['policies', 'kb-policy'],
};
export const ticketCategory = (t: Ticket): string => TOPIC_OF_TICKET[t.topic]?.[0] ?? '';
export const ticketSubtopic = (t: Ticket): string => TOPIC_OF_TICKET[t.topic]?.[1] ?? '';
export const SUBTOPICS = [
  { id: 'vpn', n: 'VPN & remote access', t: 'incident', v: 34, s: 4.1 }, { id: 'mfa', n: 'Password & MFA', t: 'incident', v: 29, s: 4.3 },
  { id: 'screens', n: 'Laptops & screens', t: 'incident', v: 26, s: 3 }, { id: 'printing', n: 'Printing', t: 'incident', v: 15, s: 3.3 },
  { id: 'licences', n: 'Software licences', t: 'request', v: 38, s: 3.8 }, { id: 'mailbox', n: 'Mailbox & shared access', t: 'request', v: 31, s: 4.2 },
  { id: 'starters', n: 'New starters', t: 'request', v: 22, s: 3.4 }, { id: 'hardware', n: 'Hardware orders', t: 'request', v: 27, s: 2.8 },
  { id: 'policy', n: 'Policies & how-to', t: 'conversation', v: 61, s: 4.1 }, { id: 'kb-how', n: 'How-to articles', t: 'knowledge', v: 17, s: 3.9 },
  { id: 'kb-fix', n: 'Troubleshooting articles', t: 'knowledge', v: 14, s: 3.5 }, { id: 'kb-policy', n: 'Policy articles', t: 'knowledge', v: 7, s: 3.8 },
] as { id: string; n: string; t: WorkType; v: number; s: number }[];

// Drawer helpers
const LOW_PER_TYPE: Record<WorkType, number> = { incident: 14, request: 9, conversation: 6, knowledge: 4 };
const FAIL_PER_TYPE: Record<WorkType, number> = { incident: 3, request: 2, conversation: 1, knowledge: 1 };
export function notScored(jobs: Job[], sc: number, scenario: Scenario = 'live'): { low: number; failed: number } {
  const s = (o: WorkType) => jobsFor(scenario).filter((i) => i.t === o).reduce((i, a) => i + a.v, 0) || 1;
  const r = (o: Record<WorkType, number>) => Math.round(jobs.reduce((i, a) => i + o[a.t] * sc * a.v / s(a.t), 0));
  return { low: r(LOW_PER_TYPE), failed: jobs.length ? Math.max(1, r(FAIL_PER_TYPE)) : 0 };
}
export const UNSCORED_SAMPLE = [
  { id: 'INC-1131', t: 'incident', topic: 'Teams calls drop on hotel Wi-Fi', why: 'The conversation was too long to read in full. Retrying with the summary.' },
  { id: 'REQ-2077', t: 'request', topic: 'Visio licence for a contractor', why: 'The approval record could not be read from the service desk. Retrying tonight.' },
  { id: 'INC-1142', t: 'incident', topic: 'Outlook search returns nothing', why: 'The scorer timed out. Retrying in the next run.' },
  { id: 'KB-3019', t: 'knowledge', topic: 'Printer driver article', why: 'The source runbook link is broken, so the steps could not be checked.' },
  { id: 'CONV-5133', t: 'conversation', topic: 'Where do I find my payslip?', why: 'The answer linked to a page the scorer cannot open.' },
] as { id: string; t: WorkType; topic: string; why: string }[];
export const lowConfidenceTickets = (kind: 'tickets' | 'knowledge', scenario: Scenario = 'live'): Ticket[] => ticketsFor(scenario).filter((t) => t.low && (kind === 'knowledge' ? t.type === 'knowledge' : t.type !== 'knowledge'));

const BAND_SAMPLE_OFFSETS = [-1.3, -0.9, -0.6, -0.4, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8];
/** How a score spreads over the three bands across `n` items. */
export function bandSpread(score: number, n: number, t?: WorkType): [number, number, number] {
  const r: [number, number, number] = [0, 0, 0];
  for (let o = 0; o < Math.max(1, n); o++) r[bandIndex(clamp5(score + BAND_SAMPLE_OFFSETS[o * 5 % BAND_SAMPLE_OFFSETS.length]), t)]++;
  return r;
}
const normalCdf = (e: number, t: number): number => {
  const s = (t - e) / 0.7;
  const r = 1 / (1 + 0.2316419 * Math.abs(s));
  const o = 0.3989423 * Math.exp(-s * s / 2) * r * (0.3193815 + r * (-0.3565638 + r * (1.781478 + r * (-1.821256 + r * 1.330274))));
  return s > 0 ? 1 - o : o;
};
export const needsImprovementCount = (jobs: Job[], sc: number): number => Math.round(jobs.reduce((s, r) => s + itemsOf(r, sc) * normalCdf(r.s, getBands(r.t)[0]), 0));
export const shareText = (e: number): string => `${e < 0.1 ? (Math.round(e * 1e3) / 10).toFixed(1) : Math.round(e * 100)}%`;
/** Share of a path's score above the human baseline. */
export function avgPathDelta(rows: PathRow[]): number | null {
  const t = rows.filter((r) => r.i !== 2);
  const s = t.reduce((r, o) => r + o.v, 0);
  return s ? t.reduce((r, o) => r + PATH_DELTA[o.i] * o.v, 0) / s : null;
}
export function workerStatus(jobs: Job[], sc: number): { k: 'bad' | 'warn' | 'ok'; t: string } {
  const s = aggregate(jobs, sc);
  return s.g ? { k: 'bad', t: '⛔ Gate breached' } : s.s < 3 ? { k: 'warn', t: '▲ Needs attention' } : { k: 'ok', t: '✓ On track' };
}

/** Pick groupings for the "why" drawer from the jobs behind a number. */
export function whyContent(
  param: string,
  ctx: { jobs: Job[]; sc: number; kind: 'tickets' | 'knowledge'; withHuman: boolean; scenario?: Scenario },
): { title: string; s: number; v: number; t?: WorkType; drivers: { id: string; t: WorkType; n: string; v: number; s: number }[]; tickets: Ticket[]; conf?: boolean } | null {
  const { jobs, sc, kind, withHuman } = ctx;
  const scenario = ctx.scenario ?? 'live';
  const [i, a] = param.split('@');
  const l = a ? jobs.filter((y) => y.w === a) : jobs;
  const d = (y: Ticket) => (kind === 'knowledge' ? y.type === 'knowledge' : y.type !== 'knowledge') && (!a || y.steps.some((w) => w.a === a as WorkerId));
  const u = ticketsFor(scenario).filter(d);
  const [f, p, , m] = i.split(':');
  const g = (y: { v: number; s: number }[]) => {
    const w = y.reduce((b, k) => b + k.v, 0);
    return { v: w, s: w ? y.reduce((b, k) => b + k.v * k.s, 0) / w : NaN };
  };
  if (f === 'conf') return { title: 'Items not scored with confidence', s: NaN, v: 0, drivers: [], tickets: lowConfidenceTickets(kind, scenario), conf: true };
  if (f === 'all') {
    const y = aggregate(l, sc);
    return { title: a ? WORKERS[a as WorkerId].name : 'Overall performance', v: y.v, s: y.s, drivers: topicDrivers(typeSplit(l, sc, null, withHuman, kind, scenario)), tickets: u.filter((w) => w.chain.p !== 2) };
  }
  if (f === 't') {
    const y = p as WorkType;
    const w = aggregate(l.filter((r) => r.t === y), sc);
    return { title: typeName(y), s: w.s, v: w.v, t: y, drivers: splitIntoTopics(y, w.v, w.s), tickets: u.filter((b) => b.type === y && b.chain.p !== 2) };
  }
  if (f === 'f') {
    const y = Number(p);
    const w = topicDrivers(typeSplit(l, sc, y, withHuman, kind, scenario));
    if (m) {
      const b = w.find((k) => k.id === m);
      return b ? { title: `${b.n} · ${PATH_NAMES[y]}`, s: b.s, v: b.v, t: b.t, drivers: [], tickets: u.filter((k) => k.chain.p === y && ticketCategory(k) === m) } : null;
    }
    return { title: PATH_NAMES[y], ...g(w), drivers: w, tickets: u.filter((b) => b.chain.p === y) };
  }
  if (f === 'c') {
    const y = topicDrivers(typeSplit(l, sc, null, withHuman, kind, scenario)).find((w) => w.id === p);
    return y ? { title: y.n, s: y.s, v: y.v, t: y.t, drivers: [], tickets: u.filter((w) => w.chain.p !== 2 && ticketCategory(w) === p) } : null;
  }
  if (f === 'p') {
    const y = SUBTOPICS.find((w) => w.id === p);
    return y ? { title: y.n, s: y.s, v: Math.max(1, Math.round(y.v * sc)), t: y.t, drivers: [], tickets: u.filter((w) => ticketSubtopic(w) === p) } : null;
  }
  return null;
}
/** Items by type for a path (or all non-human paths when `path` is null). */
export function typeSplit(jobs: Job[], sc: number, path: number | null, withHuman: boolean, kind: string, scenario: Scenario = 'live'): { t: WorkType; v: number; s: number }[] {
  const i = new Map<WorkType, { v: number; sum: number }>();
  const a = (l: WorkType, d: number, u: number) => {
    const f = i.get(l) ?? { v: 0, sum: 0 };
    f.v += d;
    f.sum += d * u;
    i.set(l, f);
  };
  if (path !== 2) {
    jobs.forEach((l) => {
      const d = l.a[0] + l.a[1] + l.a[2] || 1;
      const u = itemsOf(l, sc);
      if (path === null) a(l.t, u, l.s);
      else if (l.a[path]) a(l.t, u * l.a[path] / d, l.s + (path === 1 ? 0.1 : 0));
    });
  }
  if (path === 2 && withHuman && kind === 'tickets') (Object.entries(humanOnlyFor(scenario)) as [WorkType, { v: number; s: number }][]).forEach(([l, d]) => a(l, Math.round(d.v * sc), d.s));
  return WORK_TYPES.map((l) => l.id).filter((l) => i.get(l)?.v).map((l) => {
    const d = i.get(l)!;
    return { t: l, v: Math.round(d.v), s: d.sum / d.v };
  });
}
export function topicDrivers(rows: { t: WorkType; v: number; s: number }[]): { id: string; t: WorkType; n: string; v: number; s: number }[] {
  return rows.flatMap((t) => splitIntoTopics(t.t, t.v, t.s)).filter((t) => t.v > 0).sort((t, s) => s.v - t.v);
}
export function sortedTicketsForWhy(ts: Ticket[]): Ticket[] {
  return [...ts].sort((w, b) => Number(b.gate) - Number(w.gate) || Number(b.low) - Number(w.low) || w.s - b.s);
}
export const worstStep = (e: Ticket): TicketStep => e.steps.find((t) => t.gate) ?? e.steps.find((t) => t.low) ?? [...e.steps].sort((t, s) => t.s - s.s)[0];

// Rubric-category drawer (rc param)
export const REVIEW_WORK_TYPES = [
  { id: 'all', n: 'All requester work' },
  { id: 'incident', n: 'Incidents' },
  { id: 'request', n: 'Service requests' },
  { id: 'conversation', n: 'Conversations' },
];
export const typesForKind = (kind: string, t: string): WorkType[] => (kind === 'knowledge' ? ['knowledge'] : t === 'all' ? ['incident', 'request', 'conversation'] : [t as WorkType]);
export function parseRc(e: string, kind: string): { fl: number | null; wt: string; cat?: string; w?: string; types: WorkType[] } {
  const [s, r] = e.split('@');
  const [o, i, a] = s.split('.');
  const l = o === 'a' || o === undefined || o === '' ? null : Number(o);
  const d = REVIEW_WORK_TYPES.find((f) => f.id === i)?.id ?? 'all';
  return { fl: l, wt: d, cat: a || undefined, w: r || undefined, types: typesForKind(kind, d) };
}
export const flowTitle = (e: number | null): string => (e === null ? 'All Digital Worker flows' : PATH_NAMES[e]);
export const rcSeed = (e: number | null, t: string, s: string, r?: string): string => `${e ?? 'a'}.${t}.${s}.${r ?? ''}`;
export function ticketsInPath(types: WorkType[], path: number | null, visible: (f: Flow) => boolean, scenario: Scenario = 'live'): Ticket[] {
  return ticketsFor(scenario).filter((r) => visible(r.chain) && types.includes(r.type) && (path === null ? r.chain.p !== 2 : r.chain.p === path));
}
export interface CatTicketRow { t: Ticket; r: TicketReasoning; s: number }
export function ticketsForCategory(p: { fl: number | null; w?: string; types: WorkType[] }, cats: RubricCategory[], visible: (f: Flow) => boolean, catId?: string, scenario: Scenario = 'live'): CatTicketRow[] {
  return ticketsInPath(p.types, p.fl, visible, scenario)
    .filter((o) => !p.w || o.steps.some((i) => i.a === p.w))
    .map((o) => {
      const i = explainTicket(cats, o);
      return { t: o, r: i, s: catId ? i.cats.find((l) => l.c.id === catId)?.s ?? o.s : o.s };
    })
    .sort((o, i) => Number(i.t.gate) - Number(o.t.gate) || o.s - i.s);
}
