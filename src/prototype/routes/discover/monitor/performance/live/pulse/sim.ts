// Live: one item-level simulation feeds every number on the page (band, map and advanced cards),
// so the same thing always shows the same value. Mock, generated in the browser, nothing leaves it.
import type { WorkerId } from '../../overview/data'

export type HoldId = 'tr' | 'sh' | 'hh'
export const HOLD: HoldId[] = ['tr', 'sh', 'hh']
export const STAGES = ['Deflection', 'Triage', 'RCA', 'Resolution', 'Closure / Fulfilment']
export const PRI = ['Urgent', 'High', 'Medium', 'Low']
/** Waiting on requester, by how long it has waited (seconds). */
export const AGE_BANDS: [string, number, number][] = [['Under 1 hour', 0, 3600], ['1–4 hours', 3600, 14400], ['4–24 hours', 14400, 86400], ['Over 24 hours', 86400, Infinity]]
export const CHANNELS = ['Slack', 'Teams', 'Web', 'Mobile', 'WhatsApp', 'Email']
/** Channels the Concierge answers first; the rest go straight to a Worker. */
export const CHAT = ['Slack', 'Teams', 'Mobile', 'WhatsApp']
export const GROUPS = ['Service desk L1', 'End-user computing', 'Apps support', 'Network ops', 'Identity & access']
export const APPROVERS = ['IT managers', 'Finance approvers', 'Security review', 'Line managers']
export const REASONS = ['Connector error', 'Low confidence', 'Policy exception', 'Requester asked', 'Needs physical access']
export const FOLDERS = ['Software access', 'VPN & network', 'Hardware', 'HR policies']
/** Agents and their share of their group's assigned tickets. */
export const AGENTS: [string, string, number][] = [
  ['Priya Raman', 'Service desk L1', 0.3], ['Marcus Lee', 'Service desk L1', 0.26], ['Ana Souza', 'Service desk L1', 0.24], ['Tom Becker', 'Service desk L1', 0.2],
  ['Kenji Sato', 'End-user computing', 0.55], ['Lena Novak', 'End-user computing', 0.45], ['Omar Haddad', 'Apps support', 0.6], ['Grace Kim', 'Apps support', 0.4],
  ['Diego Morales', 'Network ops', 1], ['Sara Lind', 'Identity & access', 1],
]
const SUBJ = ["Can't log into NetSuite", 'Figma seat for new designer', 'VPN dropping every 10 min', 'Laptop battery swelling', 'Okta MFA reset', 'Adobe licence transfer', 'Monitor flickering', 'New hire laptop', 'Jira access for contractor', 'Printer on 4th floor offline', 'Zoom Rooms not pairing', 'Salesforce role change', 'Docking station not detected', 'Keyboard replacement', 'Slack guest access', 'GitHub org invite', 'Lost badge', 'Mailbox size limit', 'Phone not syncing mail', 'Tableau Creator seat']

export type WorkState = 'intake' | 'working' | 'wreq' | 'wapp' | 'handed'
export interface Work { id: number; kind: 'work'; w: HoldId; ch: string; pri: number; grp: string; stage: number; state: WorkState; since: number; due: number; subj: string; apg?: string; reason?: string; assigned?: boolean }
export interface Conv { id: number; kind: 'conv'; w: 'wc'; ch: string; state: 'active' | 'asked'; since: number; grp?: string }
export interface Cur { id: number; kind: 'cur'; w: 'kc'; state: 'review' | 'publish'; folder: string; since: number }
export type Item = Work | Conv | Cur
/** One thing a Digit Worker did, for the live activity feed. `t` is simulated seconds. */
export interface Ev { n: number; t: number; w: WorkerId; what: string; tone: 'ok' | 'hand' | 'wait' | 'move'; id?: number; subj?: string }
export interface World { items: Item[]; hq: Record<string, { open: number; un: number; od: number }>; pub: Record<string, number>; seq: number; rnd: () => number; clock: number; log: Ev[] }

/** Small seeded generator so a page load (and a test) is repeatable. */
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const int = (w: World, a: number, b: number) => a + Math.floor(w.rnd() * (b - a + 1))
const pick = <T,>(w: World, a: T[]) => a[Math.floor(w.rnd() * a.length)]
function weighted<T>(w: World, p: [T, number][]): T {
  let r = w.rnd() * p.reduce((s, x) => s + x[1], 0)
  for (const [v, n] of p) { if ((r -= n) <= 0) return v }
  return p[0][0]
}
export const CH_W: [string, number][] = [['Slack', 30], ['Teams', 20], ['Web', 20], ['Email', 15], ['Mobile', 10], ['WhatsApp', 5]]
const GR_W: Record<HoldId, [string, number][]> = {
  tr: [['Service desk L1', 5], ['Identity & access', 3], ['Apps support', 2]],
  sh: [['Apps support', 4], ['Service desk L1', 3], ['Identity & access', 2]],
  hh: [['End-user computing', 6], ['Service desk L1', 2], ['Network ops', 2]],
}

function mkWork(wd: World, w: HoldId, state: WorkState, fresh = false): Work {
  const it: Work = {
    id: ++wd.seq, kind: 'work', w, ch: weighted(wd, CH_W), pri: weighted(wd, [[0, 8], [1, 22], [2, 46], [3, 24]]), grp: weighted(wd, GR_W[w]), stage: 0, state,
    since: fresh ? 0 : int(wd, 30, 1500), due: fresh ? int(wd, 90, 480) : weighted(wd, [[-int(wd, 1, 40), 4], [int(wd, 0, 60), 10], [int(wd, 61, 140), 20], [int(wd, 141, 600), 66]]), subj: pick(wd, SUBJ),
  }
  if (state !== 'intake') it.stage = weighted(wd, [[0, 2], [1, 3], [2, 2], [3, 4], [4, 3]])
  if (state === 'wapp') { it.apg = weighted(wd, [['IT managers', 5], ['Finance approvers', 3], ['Security review', 3], ['Line managers', 2]]); it.since = int(wd, 1800, 100000); it.stage = 4 }
  if (state === 'wreq') it.since = int(wd, 300, 100000)
  if (state === 'handed') { it.reason = w === 'sh' && wd.rnd() < 0.5 ? 'Connector error' : pick(wd, REASONS); it.assigned = wd.rnd() < 0.6; it.since = int(wd, 60, 2400) }
  return it
}
const mkConv = (wd: World, state: Conv['state']): Conv => ({ id: ++wd.seq, kind: 'conv', w: 'wc', ch: weighted(wd, [['Slack', 40], ['Teams', 25], ['Web', 15], ['Mobile', 10], ['WhatsApp', 10]]), state, since: int(wd, 10, 900), grp: state === 'asked' ? 'Service desk L1' : undefined })
const mkCur = (wd: World): Cur => ({ id: ++wd.seq, kind: 'cur', w: 'kc', state: weighted(wd, [['review', 3], ['publish', 1]]), folder: pick(wd, FOLDERS), since: int(wd, 3600, 280000) })

export function createWorld(seed = 7): World {
  const wd: World = { items: [], hq: {}, pub: {}, seq: 4800, rnd: mulberry32(seed), clock: 0, log: [] }
  const plan: Record<HoldId, Partial<Record<WorkState, number>>> = { tr: { intake: 2, working: 26, wreq: 12, handed: 6 }, sh: { intake: 7, working: 18, wreq: 7, wapp: 9, handed: 9 }, hh: { intake: 1, working: 11, wreq: 4, wapp: 5, handed: 4 } }
  for (const w of HOLD) for (const [st, n] of Object.entries(plan[w])) for (let i = 0; i < (n ?? 0); i++) wd.items.push(mkWork(wd, w, st as WorkState))
  for (let i = 0; i < 46; i++) wd.items.push(mkConv(wd, 'active'))
  for (let i = 0; i < 3; i++) wd.items.push(mkConv(wd, 'asked'))
  for (let i = 0; i < 14; i++) wd.items.push(mkCur(wd))
  wd.hq = { 'Service desk L1': { open: 84, un: 9, od: 4 }, 'End-user computing': { open: 46, un: 6, od: 3 }, 'Apps support': { open: 31, un: 3, od: 2 }, 'Network ops': { open: 31, un: 2, od: 1 }, 'Identity & access': { open: 22, un: 1, od: 0 } }
  wd.pub = { 'Software access': 42, 'VPN & network': 28, Hardware: 35, 'HR policies': 51 }
  return wd
}

/** 30 s of simulated time. Paused or down Workers do not move their items. */
export function step(wd: World, stopped: WorkerId[] = []) {
  const remove = (i: Item) => wd.items.splice(wd.items.indexOf(i), 1)
  const spawn = () => wd.items.push(mkWork(wd, weighted<HoldId>(wd, [['tr', 5], ['sh', 3], ['hh', 2]]), 'intake', true))
  // Logging takes no random numbers, so the simulation runs the same with or without the feed.
  const note = (w: WorkerId, what: string, tone: Ev['tone'], i?: Work) => { wd.log.push({ n: wd.log.length ? wd.log[wd.log.length - 1].n + 1 : 1, t: wd.clock, w, what, tone, id: i?.id, subj: i?.subj }); if (wd.log.length > 80) wd.log.shift() }
  wd.clock += 30
  for (const i of wd.items) { i.since += 30; if (i.kind === 'work' && i.state !== 'handed') i.due -= 0.5 }
  const work = wd.items.filter((i): i is Work => i.kind === 'work')
  for (let k = 0; k < 6; k++) {
    const i = pick(wd, work)
    if (!i || stopped.includes(i.w) || !wd.items.includes(i)) continue
    const r = wd.rnd()
    if (i.state === 'intake') { if (r < 0.45 && i.since > 40) { i.state = 'working'; i.since = 0; i.stage = r < 0.2 ? 0 : 1; note(i.w, 'Picked up', 'move', i) } }
    else if (i.state === 'working') {
      if (r < 0.33 && i.stage < 4) { i.stage++; note(i.w, `Moved to ${STAGES[i.stage]}`, 'move', i) }
      else if (r < 0.45) { i.state = 'wreq'; i.since = 0; note(i.w, 'Asked the requester for details', 'wait', i) }
      else if (r < 0.5 && i.w !== 'tr' && i.stage >= 3) { i.state = 'wapp'; i.apg = pick(wd, APPROVERS); i.since = 0; note(i.w, `Sent for approval to ${i.apg}`, 'wait', i) }
      else if (r < (i.w === 'sh' ? 0.66 : 0.56)) { i.state = 'handed'; i.assigned = false; i.since = 0; i.reason = i.w === 'sh' && wd.rnd() < 0.6 ? 'Connector error' : pick(wd, REASONS); note(i.w, `Handed to Human: ${i.reason}`, 'hand', i) }
      else if (i.stage === 4 && r < 0.9) { note(i.w, 'Resolved', 'ok', i); remove(i); spawn() }
    }
    else if (i.state === 'wreq') { if (r < 0.25) { i.state = 'working'; i.since = 0; note(i.w, 'Requester replied, back at work', 'move', i) } }
    else if (i.state === 'wapp') { if (r < 0.12) { note(i.w, `Approved by ${i.apg}`, 'ok', i); i.state = 'working'; i.since = 0 } }
    else if (i.state === 'handed') { if (!i.assigned && r < 0.22) i.assigned = true; else if (i.assigned && r < 0.2) { remove(i); spawn() } }
  }
  // Breached items get picked up by a person or closed, so the count does not only grow.
  for (const i of work) if (wd.items.includes(i) && i.state !== 'handed' && (i.due < -90 || (i.due < 0 && wd.rnd() < 0.1))) { remove(i); spawn() }
  if (!stopped.includes('wc')) {
    const conv = wd.items.filter((i): i is Conv => i.kind === 'conv')
    if (wd.rnd() < (conv.length < 48 ? 0.7 : 0.35)) { const c = mkConv(wd, 'active'); c.since = 0; wd.items.push(c) }
    const act = conv.filter((c) => c.state === 'active')
    if (act.length && wd.rnd() < (conv.length > 48 ? 0.7 : 0.35)) { const c = pick(wd, act); remove(c); note('wc', `Answered a chat on ${c.ch}`, 'ok') }
    if (act.length && wd.rnd() < 0.07) { const c = pick(wd, act); if (wd.items.includes(c)) { c.state = 'asked'; c.since = 0; c.grp = 'Service desk L1'; note('wc', `Chat on ${c.ch} asked for a Human`, 'hand') } }
    for (const c of conv) if (c.state === 'asked' && c.since > 120 && wd.rnd() < 0.12 && wd.items.includes(c)) remove(c)
  }
  if (!stopped.includes('kc')) {
    const cur = wd.items.filter((i): i is Cur => i.kind === 'cur')
    const rev = cur.filter((c) => c.state === 'review'), rdy = cur.filter((c) => c.state === 'publish')
    if (rev.length && wd.rnd() < 0.08) { const c = pick(wd, rev); c.state = 'publish'; note('kc', `Draft in ${c.folder} passed SME review`, 'move') }
    if (rdy.length && wd.rnd() < 0.06) { const c = pick(wd, rdy); remove(c); wd.pub[c.folder]++; wd.items.push(mkCur(wd)); note('kc', `Published an article in ${c.folder}`, 'ok') }
  }
  for (const g of GROUPS) if (wd.rnd() < 0.2) { const q = wd.hq[g]; q.open = Math.max(3, q.open + int(wd, -1, 1)); q.un = Math.max(0, q.un + int(wd, -1, 1)); if (wd.rnd() < 0.3) q.od = Math.max(0, q.od + int(wd, -1, 1)) }
}

export const oldest = (a: { since: number }[]) => (a.length ? Math.max(...a.map((i) => i.since)) : 0)
const mostOf = <T,>(a: T[], f: (x: T) => string, d: string) => {
  const c: Record<string, number> = {}
  for (const x of a) c[f(x)] = (c[f(x)] ?? 0) + 1
  return Object.entries(c).sort((p, q) => q[1] - p[1])[0]?.[0] ?? d
}

export type Snap = ReturnType<typeof snapshot>
/** Everything the page shows, for the Workers this persona can see. `win` is the SLA risk window in minutes. */
export function snapshot(wd: World, scope: WorkerId[], win = 60) {
  const mine = wd.items.filter((i) => scope.includes(i.w))
  const work = mine.filter((i): i is Work => i.kind === 'work')
  const conv = mine.filter((i): i is Conv => i.kind === 'conv')
  const cur = mine.filter((i): i is Cur => i.kind === 'cur')
  const held = work.filter((i) => i.state !== 'handed')
  const of = (s: WorkState) => work.filter((i) => i.state === s)
  const handed = of('handed'), un = handed.filter((i) => !i.assigned)
  const asked = conv.filter((c) => c.state === 'asked')
  const breach = held.filter((i) => i.due < 0)
  const risk = held.filter((i) => i.due >= 0 && i.due <= win)
  const hold = HOLD.filter((w) => scope.includes(w))
  const groups = GROUPS.map((g) => ({ g, ...wd.hq[g] }))
  const hum = { open: groups.reduce((s, g) => s + g.open, 0), un: groups.reduce((s, g) => s + g.un, 0), od: groups.reduce((s, g) => s + g.od, 0) }
  return {
    hold, work, conv, cur, held, handed, un, asked, breach, risk,
    intake: of('intake'), working: of('working'), wreq: of('wreq'), wapp: of('wapp'),
    active: conv.filter((c) => c.state === 'active'),
    /** Items Workers hold, closest to breach first. */
    sla: [...breach, ...risk].sort((a, b) => a.due - b.due),
    handedGroups: GROUPS.map((g) => { const a = un.filter((i) => i.grp === g); return { g, n: a.length, old: oldest(a), reason: mostOf(a, (i) => i.reason ?? '', ''), w: mostOf(a, (i) => i.w, 'tr') as HoldId } }),
    approvers: APPROVERS.map((g) => { const a = of('wapp').filter((i) => i.apg === g); return { g, n: a.length, old: oldest(a) } }),
    ages: AGE_BANDS.map(([label, lo, hi]) => ({ label, n: of('wreq').filter((i) => i.since >= lo && i.since < hi).length })),
    groups, hum,
    // Only assigned work sits with an agent; unassigned stays with the group.
    agents: AGENTS.map(([n, g, s]) => ({ n, g, open: Math.round((wd.hq[g].open - wd.hq[g].un) * s), od: Math.round(wd.hq[g].od * s) })).sort((a, b) => b.open - a.open),
    /** Newest first, for the Workers in scope. */
    log: wd.log.filter((e) => scope.includes(e.w)).slice(-30).reverse(), clock: wd.clock,
    kb: { pub: Object.values(wd.pub).reduce((s, n) => s + n, 0), folders: FOLDERS.map((f) => ({ f, pub: wd.pub[f], un: cur.filter((c) => c.folder === f).length })), review: cur.filter((c) => c.state === 'review').length, ready: cur.filter((c) => c.state === 'publish').length },
  }
}
