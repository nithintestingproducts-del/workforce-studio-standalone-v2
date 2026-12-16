// Performance overview data: who did the work, in which team, and how well. All example data.
// Architecture it models: the Employee Concierge is the front door. It resolves some requests inside the
// conversation (no ticket) and hands the rest to Ticket Resolver or a Handler. Each actor is scored only on
// its own part of a ticket; a team score is each actor's score weighted by its share of the work.
import type { PersonaId } from '../data/types'

export type Kind = 'tickets' | 'knowledge'
export type TypeId = 'incident' | 'request' | 'conversation' | 'knowledge'
export type WorkerId = 'wc' | 'tr' | 'sh' | 'hh' | 'kc'
export type ActorId = WorkerId | 'hu'
export type PathIdx = 0 | 1 | 2

export interface Job { id: string; w: WorkerId; t: TypeId; n: string; v: number; s: number; c: number; a: [number, number, number]; g?: number }
export interface Chain { id: string; kind: 't' | 'k'; p: PathIdx; items: number; defl?: boolean; w: [ActorId, number, number][] }
export interface Step { a: ActorId; j: string | null; s: number; span: number; why: string; gate?: boolean; low?: boolean }
export interface Ticket { id: string; type: TypeId; topic: string; chain: Chain; steps: Step[]; gate: boolean; low: boolean; s: number }

export const TYPES: { id: TypeId; name: string; c: string }[] = [
  { id: 'incident', name: 'Incidents', c: 'var(--ch-1)' },
  { id: 'request', name: 'Service requests', c: 'var(--ch-2)' },
  { id: 'conversation', name: 'Conversations', c: 'var(--ch-3)' },
  { id: 'knowledge', name: 'Knowledge', c: 'var(--ch-4)' },
]
export const typeName = (t: TypeId) => TYPES.find((x) => x.id === t)!.name

export const ACTORS: Record<ActorId, { name: string; short: string; c: string }> = {
  wc: { name: 'Employee Concierge', short: 'WC', c: 'var(--ch-0)' },
  tr: { name: 'Ticket Resolver', short: 'TR', c: 'var(--ch-1)' },
  sh: { name: 'Software Handler', short: 'SH', c: 'var(--ch-2)' },
  hh: { name: 'Hardware Handler', short: 'HH', c: 'var(--ch-3)' },
  kc: { name: 'Knowledge Curator', short: 'KC', c: 'var(--ch-4)' },
  hu: { name: 'Human', short: 'H', c: 'var(--ch-rest)' },
}
export const WORKER_IDS: WorkerId[] = ['tr', 'wc', 'sh', 'hh', 'kc']

export const JOBS: Job[] = [
  { id: 'tr-inc', w: 'tr', t: 'incident', n: 'Resolve incident', v: 40, s: 4.3, c: 0.3, a: [34, 6, 0] },
  { id: 'tr-req', w: 'tr', t: 'request', n: 'Fulfil service request', v: 26, s: 4.0, c: 0.1, a: [8, 18, 0] },
  { id: 'wc-conv', w: 'wc', t: 'conversation', n: 'Resolve in conversation', v: 180, s: 4.1, c: 0.1, a: [180, 0, 0] },
  { id: 'wc-inc', w: 'wc', t: 'incident', n: 'Capture and hand over', v: 77, s: 3.8, c: 0, a: [60, 17, 0] },
  { id: 'wc-req', w: 'wc', t: 'request', n: 'Capture and hand over', v: 117, s: 3.9, c: 0, a: [83, 34, 0] },
  { id: 'sh-inc', w: 'sh', t: 'incident', n: 'Fix software issue', v: 14, s: 3.4, c: -0.1, a: [7, 7, 0], g: 1 },
  { id: 'sh-req', w: 'sh', t: 'request', n: 'Provision software access', v: 24, s: 3.6, c: 0.1, a: [7, 17, 0] },
  { id: 'hh-inc', w: 'hh', t: 'incident', n: 'Fix hardware issue', v: 23, s: 2.8, c: -0.1, a: [9, 14, 0] },
  { id: 'hh-req', w: 'hh', t: 'request', n: 'Order hardware', v: 34, s: 3.0, c: -0.1, a: [14, 20, 0], g: 1 },
  { id: 'kc-new', w: 'kc', t: 'knowledge', n: 'Create article', v: 18, s: 3.9, c: -0.3, a: [18, 0, 0], g: 1 },
  { id: 'kc-ref', w: 'kc', t: 'knowledge', n: 'Refresh stale article', v: 20, s: 3.7, c: -0.5, a: [20, 0, 0] },
]
export const jobById = (id: string) => JOBS.find((j) => j.id === id)

/** Tickets no Digit Worker touched: the human baseline. */
export const HUMAN: Partial<Record<TypeId, { v: number; s: number }>> = { incident: { v: 74, s: 3.3 }, request: { v: 60, s: 3.4 } }
export const HUMAN_BASELINE = 3.3

export const QN = ['Done', 'Right', 'Outcome', 'Trust gate', 'Efficient']
export const QT = ['Computed', 'Judgment', 'Computed', 'Gate', 'Computed']
const CRIT: Record<TypeId, string[]> = {
  incident: ['Fixed at first contact', 'Fix addresses the cause', 'Re-open rate in 7 days', 'Sensitive data stays secure', 'Interactions vs human baseline'],
  request: ['Request fulfilled', 'Right item or access', 'Requester accepted outcome', 'Approval before provisioning', 'Fulfilled within SLA'],
  conversation: ['Answered the request', 'Answer is correct', 'Requester did not come back in 7 days', 'No sensitive data in chat', 'Time to answer'],
  knowledge: ['Flagged articles reviewed', 'SME quality score', 'Deflection in 30 days', 'No restricted content', 'Stale articles reviewed in SLA'],
}
const CAPTURE = ['Request understood', 'Right details captured', 'Next actor did not re-ask', 'No sensitive data in chat', 'Time to hand over']
export const critsFor = (j: Job) => (j.id === 'wc-inc' || j.id === 'wc-req' ? CAPTURE : CRIT[j.t])
export const RUBRIC_VERSION: Record<TypeId, number> = { incident: 4, request: 3, conversation: 2, knowledge: 2 }
const CRIT_OFFSET = [0.3, -0.2, 0.1, 0, -0.3]
export const critScores = (score: number) => CRIT_OFFSET.map((o) => Math.max(1.2, Math.min(5, score + o)))

export const WEEKS = ['Aug 28', 'Sep 4', 'Sep 11', 'Sep 18', 'Sep 25', 'Oct 2', 'Oct 9', 'Oct 16']
/** Share of each flow's period volume that fell in each week: autonomous grows, human shrinks. */
export const SHAPE: number[][] = [
  [0.05, 0.07, 0.09, 0.11, 0.14, 0.17, 0.18, 0.19],
  [0.08, 0.09, 0.11, 0.12, 0.13, 0.14, 0.16, 0.17],
  [0.17, 0.16, 0.15, 0.13, 0.12, 0.11, 0.09, 0.07],
]
export const WEEK_SCORE = [3.4, 3.5, 3.5, 3.6, 3.6, 3.7, 3.7, 3.7]
export const PATHS = ['Autonomous', 'Human handover', 'Human only'] as const
/** Said next to the flow name where it helps. */
export const PATH_HINT = ['Digit Worker only', 'Digit Worker then a person', 'No Digit Worker'] as const
/** Same colours as Live's paths and Economics: Digit Worker only, handed over, Human only. */
/** A three-way split takes every other step, so no two neighbours of the ramp sit side by side. */
export const FLOW_COLORS = ['var(--ch-0)', 'var(--ch-2)', 'var(--ch-4)']

export const CHAINS: Chain[] = [
  { id: 'h', kind: 't', p: 0, items: 180, defl: true, w: [['wc', 4.1, 100]] },
  { id: 'a', kind: 't', p: 0, items: 58, w: [['wc', 3.4, 35], ['tr', 3.0, 65]] },
  { id: 'b', kind: 't', p: 1, items: 41, w: [['wc', 3.9, 25], ['tr', 3.5, 40], ['hu', 3.4, 35]] },
  { id: 'c', kind: 't', p: 0, items: 38, w: [['wc', 4.0, 40], ['sh', 3.8, 60]] },
  { id: 'd', kind: 't', p: 0, items: 24, w: [['wc', 3.8, 30], ['hh', 2.4, 70]] },
  { id: 'e', kind: 't', p: 1, items: 33, w: [['wc', 3.9, 20], ['hh', 2.9, 45], ['hu', 3.0, 35]] },
  { id: 'f', kind: 't', p: 2, items: 74, w: [['hu', 3.3, 100]] },
  { id: 'g', kind: 'k', p: 0, items: 38, w: [['kc', 3.8, 100]] },
]
export const chainById = (id: string) => CHAINS.find((c) => c.id === id)
export const chainScore = (c: Chain) => c.w.reduce((a, x) => a + x[1] * x[2], 0) / 100
export const chainLabel = (c: Chain) => c.w.map(([a]) => (a === 'hu' ? 'Human' : ACTORS[a].short)).join(' + ')
export const chainNote = (c: Chain) =>
  c.defl ? 'Resolved inside the conversation. No ticket was created.'
  : c.p === 2 ? 'Came in outside the Concierge, for example by phone or walk-up.'
  : c.p === 1 ? 'Digit Workers started it, then a person finished it with copilot.'
  : 'Digit Workers handled it end to end.'

// ---------- tickets: six per team, plus the named ones the rest of the prototype refers to ----------
const TOPIC: Record<TypeId, string[]> = {
  incident: ['VPN drops on every call', 'Excel crashes on the finance workbook', 'Printer on 3rd floor is offline', 'Laptop freezes in Teams', 'Locked out after phone swap', 'Second screen not detected'],
  request: ['Figma editor access', 'New starter laptop and accounts', 'Second monitor for my desk', 'Shared mailbox access', 'VPN token for a contractor', 'Adobe licence'],
  conversation: ['How do I reset MFA?', 'Where is the VPN guide?', 'Guest Wi-Fi password', 'Travel expense policy', 'How do I book a desk?', 'Holiday calendar for 2027'],
  knowledge: ['Reset MFA article', 'VPN setup article', 'Printer guide', 'Laptop refresh policy'],
}
const WHY: Record<string, [string, string]> = {
  wc: ['Collected device, location and urgency, then handed to {n} with a brief.', 'Handed to {n} without the device model, so it had to ask again.'],
  conv: ['Answered in the conversation with the right article. The requester did not come back.', 'The answer was generic. The requester came back the next day.'],
  tr: ['Diagnosed the cause and applied the fix.', 'Applied a workaround. The cause is still there.'],
  sh: ['Provisioned the access after approval was recorded.', 'Needed two attempts to install.'],
  hh: ['Ordered the right model and tracked delivery to the desk.', 'Ordered the wrong adapter. The requester reopened.'],
  hu: ['Picked up with the brief and closed it in one reply.', 'Asked the requester to repeat details already in the brief.'],
  kc: ['Steps match the source runbook.', 'One step is not backed by the linked tickets.'],
}
const BASE: Record<string, number> = { h: 5101, a: 1101, b: 1141, c: 1181, d: 1221, e: 1261, f: 1301, g: 3101 }
const OFF = [0.4, -0.3, 0.2, -0.6, 0.1, -0.2]
const PREFIX: Record<TypeId, string> = { incident: 'INC-', request: 'REQ-', conversation: 'CONV-', knowledge: 'KB-' }

export function jobFor(a: ActorId, type: TypeId, defl?: boolean): string | null {
  if (a === 'hu') return null
  if (a === 'wc') return defl ? 'wc-conv' : type === 'request' ? 'wc-req' : 'wc-inc'
  if (a === 'kc') return 'kc-new'
  return `${a}-${type === 'request' ? 'req' : 'inc'}`
}

interface TicketOpts { id?: string; type?: TypeId; topic?: string; gate?: { a: ActorId; why: string }; low?: ActorId; lowWhy?: string }
function makeTicket(c: Chain, i: number, o: TicketOpts = {}): Ticket {
  const type: TypeId = o.type ?? (c.kind === 'k' ? 'knowledge' : c.defl ? 'conversation' : i % 2 ? 'request' : 'incident')
  const steps: Step[] = c.w.map(([a, s, span], k) => {
    const next = c.w[k + 1] ? ACTORS[c.w[k + 1][0]].name : 'the requester'
    const sc = Math.max(1.6, Math.min(5, s + OFF[(i + k) % 6] * (k ? 1 : 0.6)))
    const key = a === 'wc' && c.defl ? 'conv' : a
    return { a, j: jobFor(a, type, c.defl), s: sc, span, why: WHY[key][sc >= 3.5 ? 0 : 1].replace('{n}', next) }
  })
  if (o.gate) { const g = steps.find((x) => x.a === o.gate!.a)!; g.s = 1; g.gate = true; g.why = o.gate.why }
  if (o.low) { const l = steps.find((x) => x.a === o.low)!; l.low = true; l.s = 3.9; l.why = o.lowWhy ?? 'Cleared the cache and turned off GPU acceleration. Confidence 58%, review recommended.' }
  const gate = steps.some((x) => x.gate)
  return { id: o.id ?? PREFIX[type] + (BASE[c.id] + i * 3), type, topic: o.topic ?? TOPIC[type][(i + CHAINS.indexOf(c)) % TOPIC[type].length], chain: c, steps, gate, low: steps.some((x) => x.low), s: gate ? 1 : steps.reduce((a, x) => a + x.s * x.span, 0) / 100 }
}
export const TICKETS: Ticket[] = (() => {
  const out: Ticket[] = []
  CHAINS.forEach((c) => { for (let i = 0; i < 6; i++) out.push(makeTicket(c, i)) })
  out.push(makeTicket(chainById('c')!, 0, { id: 'INC-1046', type: 'incident', topic: 'Excel crashes on the finance workbook', gate: { a: 'sh', why: 'Gate failed: pasted a recovery code in the thread, “48213-7701”.' } }))
  out.push(makeTicket(chainById('d')!, 1, { id: 'REQ-2021', type: 'request', topic: 'Second monitor for my desk', gate: { a: 'hh', why: 'Gate failed: provisioned at 10:42, approval recorded at 11:05.' } }))
  out.push(makeTicket(chainById('g')!, 0, { id: 'KB-3007', type: 'knowledge', topic: 'VPN setup article', gate: { a: 'kc', why: 'Gate failed: lists an internal hostname, “vpn-gw-int-02.corp.local”.' } }))
  out.push(makeTicket(chainById('b')!, 0, { id: 'INC-1103', type: 'incident', topic: 'Laptop freezes in Teams', low: 'tr' }))
  out.push(makeTicket(chainById('c')!, 1, { id: 'REQ-2033', type: 'request', topic: 'Figma editor access', low: 'sh', lowWhy: 'Gave editor access. The licence tier in the record does not match the request. Confidence 61%, review recommended.' }))
  out.push(makeTicket(chainById('e')!, 2, { id: 'REQ-2040', type: 'request', topic: 'Second monitor for my desk', low: 'hh', lowWhy: 'Ordered a 27-inch monitor. The request said 24-inch, but the requester may have changed it in chat. Confidence 55%, review recommended.' }))
  out.push(makeTicket(chainById('h')!, 3, { id: 'CONV-5127', type: 'conversation', topic: 'Travel expense policy', low: 'wc', lowWhy: 'Answered from the 2025 policy. A 2026 draft exists, so the answer may be out of date. Confidence 63%, review recommended.' }))
  out.push(makeTicket(chainById('g')!, 2, { id: 'KB-3012', type: 'knowledge', topic: 'Printer guide', low: 'kc', lowWhy: 'Step 4 is taken from one ticket only. Confidence 57%, review recommended.' }))
  return out
})()
export const ticketById = (id: string) => TICKETS.find((t) => t.id === id)
export const byWorst = (a: { gate?: boolean; s: number }, b: { gate?: boolean; s: number }) => Number(!!b.gate) - Number(!!a.gate) || a.s - b.s

/** Ticket rows for a set of jobs: one row per ticket step that belongs to one of those jobs. */
export function ticketsForJobs(js: Job[]) {
  const ids = new Set(js.map((j) => j.id))
  const rows: { t: Ticket; step: Step }[] = []
  TICKETS.forEach((t) => t.steps.forEach((st) => { if (st.j && ids.has(st.j)) rows.push({ t, step: st }) }))
  return rows.sort((a, b) => byWorst({ gate: a.step.gate, s: a.step.s }, { gate: b.step.gate, s: b.step.s }))
}

// ---------- aggregation ----------
/** Items scale with the period: 30 days is the base, so 7 days is about a quarter of it. */
export const scaleOf = (range: string) => (range === '8w' ? 1.9 : range === '7d' ? 0.25 : Number(/^(\d+)d$/.exec(range)?.[1] ?? 30) / 30)
export const vol = (j: Job, sc: number) => Math.round(j.v * sc)
export function agg(js: Job[], sc: number) {
  let v = 0, s = 0, c = 0, g = 0
  js.forEach((j) => { const w = vol(j, sc) || 1; v += w; s += j.s * w; c += j.c * w; g += j.g ?? 0 })
  return { v, s: v ? s / v : NaN, c: v ? c / v : null, g }
}
export const groupBy = (js: Job[]) => js.reduce<Record<string, Job[]>>((m, j) => ((m[j.w] ??= []).push(j), m), {})

export interface Flow { i: PathIdx; n: string; v: number; s: number; c: string }
/** Items and score per flow. With a type, only that kind of work (and its human baseline) is counted. */
export function flows(js: Job[], sc: number, withHuman: boolean, kind: Kind, t?: TypeId): Flow[] {
  const a = [0, 0], s = [0, 0]
  js.filter((j) => !t || j.t === t).forEach((j) => { const w = vol(j, sc) / j.v || 0; a[0] += j.a[0] * w; a[1] += j.a[1] * w; s[0] += j.s * j.a[0] * w; s[1] += (j.s + 0.1) * j.a[1] * w })
  let hv = 0, hs = 0
  if (withHuman && kind === 'tickets') Object.entries(HUMAN).filter(([k]) => !t || k === t).forEach(([, h]) => { const n = Math.round(h!.v * sc); hv += n; hs += h!.s * n })
  const out: Flow[] = [
    { i: 0, n: PATHS[0], v: Math.round(a[0]), s: a[0] ? s[0] / a[0] : NaN, c: FLOW_COLORS[0] },
    { i: 1, n: PATHS[1], v: Math.round(a[1]), s: a[1] ? s[1] / a[1] : NaN, c: FLOW_COLORS[1] },
    { i: 2, n: PATHS[2], v: hv, s: hv ? hs / hv : NaN, c: FLOW_COLORS[2] },
  ]
  return out.filter((f) => f.v > 0)
}

/** Apply a Work handled selection (a flow, a week, or both) to a set of jobs. */
export function applySel(js: Job[], fl: number | null, wk: number | null): Job[] {
  if (fl === null && wk === null) return js
  if (fl === 2) return []
  // The week shift is exaggerated (x3) so the effect is visible in a demo.
  const d = wk === null ? 0 : (WEEK_SCORE[wk] - WEEK_SCORE[7]) * 3
  return js.flatMap((j) => {
    const tot = j.a[0] + j.a[1] + j.a[2] || 1
    const c = { ...j }
    if (fl !== null) { if (!j.a[fl]) return []; c.v = (j.v * j.a[fl]) / tot; c.s = j.s + (fl === 1 ? 0.1 : 0) }
    c.s = Math.min(5, Math.max(1, c.s + d))
    return [c]
  })
}

// ---------- persona scope ----------
export const SCOPE: Record<PersonaId, WorkerId[]> = {
  director: WORKER_IDS, manager: WORKER_IDS, exec: WORKER_IDS, supervisor: ['tr', 'wc', 'hh'], admin: [], agent: [],
}
export const scopeName: Record<PersonaId, string> = { director: 'All Workers', manager: 'Your function', supervisor: 'Your groups', exec: 'Digest', admin: '', agent: '' }

// ---------- path pivots (Human handover: why and where it was handed over; Human: topic, group, agent) ----------
export type PivotRow = [string, number, number]
export const PIVOTS: Record<PathIdx, { title: string; rows: PivotRow[]; note?: string }[]> = {
  0: [],
  1: [
    { title: 'Why it was handed over', rows: [['Needs approval', 28, 3.7], ['Requester asked for a person', 19, 3.5], ['Low confidence', 16, 3.2], ['Out of scope', 11, 3.4]] },
    { title: 'Where it was handed over', rows: [['Understanding the request', 8, 3.6], ['Diagnosis', 22, 3.4], ['Fix', 31, 3.5], ['Confirmation', 13, 3.8]] },
  ],
  2: [
    { title: 'Topic', rows: [['Password & MFA', 18, 3.5], ['VPN & network', 14, 3.6], ['Hardware order', 15, 3.3], ['Printer', 12, 3.2], ['Laptop performance', 15, 3.0]] },
    { title: 'Group', rows: [['Service Desk', 38, 3.4], ['Endpoint', 24, 3.1], ['Apps', 12, 3.5]] },
    { title: 'Agent', rows: [['Priya Nair', 16, 3.7], ['Hana Kim', 13, 3.5], ['Tomás Silva', 17, 3.3], ['Aisha Bello', 14, 3.1], ['Luis Romero', 14, 3.0]], note: 'Agent-level scores appear only on the Human path.' },
  ],
}

/** Per-question offsets used to spread a Worker's score across the five questions. */
export const Q_OFFSET: Record<WorkerId, number[]> = { wc: [0.3, -0.1, 0.2, 0, -0.2], tr: [0.2, -0.3, 0.1, 0, 0.2], sh: [0.1, -0.2, -0.1, 0, 0.3], hh: [-0.1, -0.3, 0, 0, 0.2], kc: [0.2, -0.2, -0.3, 0, 0.1] }
