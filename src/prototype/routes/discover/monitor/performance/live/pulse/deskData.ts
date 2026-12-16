// Service desk numbers for Live's Advanced view.
// Open work is built from the live simulation, so it always matches the band and the map.
// Resolved work, times, SLA and CSAT are weekly history (seeded, stable between loads).
import { PRI, type Snap, type WorkState } from './sim'

export type PathK = 'auto' | 'assist' | 'human'
/**
 * Handling paths, in the Economics family: sky, brand blue, violet. In this order (brand in the middle)
 * every adjacent pair passes the colour-blind and normal-vision checks; the gradient's own stops are too
 * close to tell apart as categories, so single-series bars use the gradient instead.
 */
export const PATHS: { k: PathK; lab: string; c: string; ink: string }[] = [
  { k: 'auto', lab: 'Autonomous', c: 'var(--ch-0)', ink: 'var(--dv-c1-ink)' },
  { k: 'assist', lab: 'Human assisted', c: 'var(--ch-2)', ink: 'var(--dv-c3-ink)' },
  { k: 'human', lab: 'Human only', c: 'var(--ch-4)', ink: 'var(--dv-c5-ink)' },
]
/** Share of resolved tickets at each priority (the weekly history has no priority of its own). */
export const PRI_SHARE = [0.05, 0.2, 0.48, 0.27]
export const TYPES = ['Incident', 'Service request', 'Conversation']
export const STATUS = ['Open', 'In progress', 'Pending', 'Waiting on requester', 'Waiting for approval']

// ---------- weekly history ----------
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const avg = (a: number[]) => sum(a) / a.length

export interface Week {
  d: Date; label: string; auto: number; assist: number; human: number; total: number
  byType: Record<string, Record<PathK, number>>
  resMed: number; resP90: number; fr: Record<PathK, number>; frMed: number
  sla: number; breached: number; csat: number; rr: number
}
const NW = 26
export const WEEKS: Week[] = (() => {
  const R = mulberry32(11), nz = () => R() * 2 - 1, end = new Date(2026, 9, 19)
  return Array.from({ length: NW }, (_, i) => {
    const t = i / (NW - 1), d = new Date(end); d.setDate(d.getDate() - 7 * (NW - 1 - i))
    const total = Math.round(1150 + 230 * t + nz() * 55)
    const share: Record<string, number> = { Incident: 0.42, 'Service request': 0.38, Conversation: 0.2 }
    const autoShare: Record<string, number> = { Incident: 0.18 + 0.1 * t, 'Service request': 0.36 + 0.12 * t, Conversation: 0.55 + 0.12 * t }
    const byType: Week['byType'] = {}; let A = 0, S = 0, H = 0
    for (const ty of TYPES) {
      const n = Math.round(total * share[ty] * (1 + nz() * 0.04)), a = Math.round(n * (autoShare[ty] + nz() * 0.02)), s = Math.round(n * (0.31 + nz() * 0.02))
      byType[ty] = { auto: a, assist: s, human: n - a - s }; A += a; S += s; H += n - a - s
    }
    const resMed = 6.9 - 1.9 * t + nz() * 0.25
    const fr = { auto: (1.6 + nz() * 0.3) / 60, assist: (15 - 4 * t + nz() * 1.5) / 60, human: 2.2 - 0.5 * t + nz() * 0.12 }
    const tot = A + S + H
    return {
      d, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), auto: A, assist: S, human: H, total: tot, byType,
      resMed, resP90: resMed * 3.3 + nz() * 1.2, fr, frMed: ((fr.auto * A + fr.assist * S + fr.human * H) / tot) * 0.62,
      sla: 0, breached: 0, csat: 0.862 + 0.04 * t + nz() * 0.01, rr: 0.172 + 0.04 * t + nz() * 0.008,
    }
  }).map((w, i) => { const sla = 0.874 + 0.055 * (i / (NW - 1)) + Math.sin(i * 2.3) * 0.008; return { ...w, sla, breached: Math.round(w.total * (1 - sla)) } })
})()

/** The current period (k = 0) or the one before it (k = 1), `weeks` long. */
export const windowOf = (weeks: number, k = 0) => WEEKS.slice(NW - weeks * (k + 1), NW - weeks * k)

export function period(weeks: number) {
  const cur = windowOf(weeks), prev = windowOf(weeks, 1)
  const agg = (a: Week[]) => ({ auto: sum(a.map((w) => w.auto)), assist: sum(a.map((w) => w.assist)), human: sum(a.map((w) => w.human)) })
  const C = agg(cur), P = agg(prev), ct = C.auto + C.assist + C.human, pt = P.auto + P.assist + P.human
  const m = (a: Week[], f: (w: Week) => number) => avg(a.map(f))
  const end = new Date(cur[cur.length - 1].d.getTime() + 6 * 864e5)
  return {
    cur, prev, C, ct, pt, autoShare: C.auto / ct, autoSharePrev: P.auto / pt,
    range: `${cur[0].label} – ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`,
    types: TYPES.map((t) => { const v = PATHS.map((p) => sum(cur.map((w) => w.byType[t][p.k]))); return { t, v, n: sum(v) } }),
    res: m(cur, (w) => w.resMed), resPrev: m(prev, (w) => w.resMed), p90: m(cur, (w) => w.resP90),
    fr: m(cur, (w) => w.frMed), frPrev: m(prev, (w) => w.frMed), frPath: PATHS.map((p) => m(cur, (w) => w.fr[p.k])),
    sla: m(cur, (w) => w.sla), slaPrev: m(prev, (w) => w.sla),
    breached: sum(cur.map((w) => w.breached)), breachedPrev: sum(prev.map((w) => w.breached)),
    // Deflected: resolved by a Resolver or Handler with no Human at any point (the Concierge routing a request is not a deflection).
    deflected: C.auto, deflectedPrev: P.auto,
    csat: m(cur, (w) => w.csat), csatPrev: m(prev, (w) => w.csat), rr: m(cur, (w) => w.rr),
  }
}

// ---------- open work items, from the live simulation ----------
export type Sla = 'ok' | 'risk' | 'breach'
/** Who holds an open work item now. Human only is split by where it came from. */
export const HELD = ['Digit Worker', 'Waiting for Human approval', 'Human only · Service desk', 'Human only · Concierge', 'Human only · Digit Workers'] as const
/** Human only by source, as a share of Human only work: raised straight in the Service desk, sent by the Concierge, moved by a Digit Worker. */
export const HUMAN_SPLIT = { fs: 0.46, wc: 0.33, dw: 0.21 } as const
export interface OpenRow { id: string; subj: string; status: string; path: PathK; held: string; priority: string; group: string; type: string; sla: Sla; who: string; /** The Digit Worker that passed it to a Human, on items it could not resolve. */ from?: string; /** First response overdue: nobody has picked it up and it has waited past the first response target. */ frLate?: boolean }
/**
 * The open work items on each path of the map. A path cannot have more open than it has in all, so a short range
 * (few work items) caps what the open work items show; `cap` is each path's total on the map.
 */
export const openOnPaths = (rows: OpenRow[], cap: Record<PathK, number>): Record<PathK, OpenRow[]> => ({
  auto: rows.filter((r) => r.path === 'auto').slice(0, Math.max(0, cap.auto)),
  assist: rows.filter((r) => r.path === 'assist').slice(0, Math.max(0, cap.assist)),
  human: rows.filter((r) => r.path === 'human').slice(0, Math.max(0, cap.human)),
})
/** Stable pseudo-random value for a number, so a ticket keeps its attributes between updates. */
const h = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
const typeOf = (n: number) => (h(n) < 0.45 ? 'Incident' : h(n) < 0.85 ? 'Service request' : 'Conversation')
const priOf = (n: number) => { const r = h(n + 7); return PRI[r < 0.05 ? 0 : r < 0.25 ? 1 : r < 0.73 ? 2 : 3] }
const STATE_TO_STATUS: Record<Exclude<WorkState, 'handed'>, string> = { intake: 'Open', working: 'In progress', wreq: 'Waiting on requester', wapp: 'Waiting for approval' }
/** SLA from minutes to breach: past due, or due inside the risk window. */
/** Minutes an unassigned ticket may wait for a first response before it counts as overdue. */
export const FIRST_RESPONSE_MIN = 15
const slaOf = (due: number, win: number): Sla => (due < 0 ? 'breach' : due <= win ? 'risk' : 'ok')
const HSUBJ = ['Outlook keeps asking for a password', 'New starter access pack', 'Wi-Fi drops in meeting room 3', 'Shared drive permission', 'Laptop will not charge', 'Teams calls echo', 'SAP role for finance', 'Badge not opening the garage']
const NAMES: Record<string, string> = { tr: 'Ticket Resolver', sh: 'Software Handler', hh: 'Hardware Handler' }

/**
 * Every open work item: Workers' items are with a Digit Worker, or waiting for a Human approval (Human
 * assisted); items a Worker could not resolve are with a Human (Human only, from Digit Workers); and each
 * agent group's own queue is Human only, raised straight in the Service desk or sent by the Concierge.
 */
export function openRows(s: Snap, win = 60): OpenRow[] {
  const rows: OpenRow[] = []
  for (const i of s.held) rows.push({ id: `INC-${30000 + i.id}`, subj: i.subj, status: STATE_TO_STATUS[i.state as Exclude<WorkState, 'handed'>], path: i.state === 'wapp' ? 'assist' : 'auto', held: i.state === 'wapp' ? HELD[1] : HELD[0], priority: PRI[i.pri], group: i.grp, type: typeOf(i.id), sla: slaOf(i.due, win), who: NAMES[i.w] })
  for (const i of s.handed) rows.push({ id: `INC-${30000 + i.id}`, subj: i.subj, status: i.assigned ? 'In progress' : 'Open', path: 'human', held: HELD[4], priority: PRI[i.pri], group: i.grp, type: typeOf(i.id), sla: slaOf(i.due, win), who: i.assigned ? i.grp : `${i.grp}, not picked up`, from: NAMES[i.w], frLate: !i.assigned && i.since > FIRST_RESPONSE_MIN })
  s.groups.forEach((g, gi) => {
    for (let k = 0; k < g.open; k++) {
      const n = gi * 1000 + k, r = h(n + 11), q = h(n + 17)
      // A group's own queue came straight into the Service desk or from the Concierge; Workers' items are the handed rows above.
      const held = q < HUMAN_SPLIT.fs / (HUMAN_SPLIT.fs + HUMAN_SPLIT.wc) ? HELD[2] : HELD[3]
      rows.push({ id: `INC-${21000 + n}`, subj: HSUBJ[Math.floor(h(n + 5) * HSUBJ.length)], status: k < g.un ? 'Open' : h(n + 3) < 0.22 ? 'Pending' : 'In progress', path: 'human', held, priority: priOf(n), group: g.g, type: typeOf(n), sla: r < 0.04 ? 'breach' : r < 0.11 ? 'risk' : 'ok', who: k < g.un ? `${g.g}, not picked up` : g.g, frLate: k < g.un && h(n + 23) < 0.45 })
    }
  })
  return rows
}
/** What the open work items grid can group rows and columns by. */
export const GROUP_BY = {
  priority: { lab: 'Priority', vals: PRI },
  status: { lab: 'Status', vals: STATUS },
  type: { lab: 'Request type', vals: TYPES },
  group: { lab: 'Agent group', vals: ['Service desk L1', 'End-user computing', 'Apps support', 'Network ops', 'Identity & access'] },
  held: { lab: 'Held by', vals: HELD },
} as const
export type GroupKey = keyof typeof GROUP_BY

// ---------- the trend chart, by period ----------
export interface Bucket { label: string; auto: number; assist: number; human: number; total: number }
/** Hour of day weights (working hours busiest), normalised below. */
const HW = (h: number) => (h >= 8 && h < 18 ? 1 : (h >= 6 && h < 8) || (h >= 18 && h < 21) ? 0.4 : 0.1)
const HSUM = Array.from({ length: 24 }, (_, h) => HW(h)).reduce((a, b) => a + b, 0)
const DOW = [0.17, 0.18, 0.18, 0.17, 0.16, 0.08, 0.06]
const wob = (i: number, k: number) => 1 + 0.07 * Math.sin(i * 1.9 + k * 2.3)
/**
 * Resolved work in buckets for the chosen period, oldest first, with the current period in the last `inP`
 * buckets and the same length before it ahead of them. The weekly history is the source: days and hours
 * are shares of the last two weeks, so every period adds up to the same desk.
 */
export function buckets(per: '1h' | '1d' | '7d' | '30d', now = Date.now()) {
  const last = WEEKS[NW - 1], K = ['auto', 'assist', 'human'] as const
  const mk = (label: string, f: (k: (typeof K)[number]) => number): Bucket => {
    const v = { auto: Math.round(f('auto')), assist: Math.round(f('assist')), human: Math.round(f('human')) }
    return { label, ...v, total: v.auto + v.assist + v.human }
  }
  const d = new Date(now)
  // 7 and 30 days are daily: each day is its week's total times that weekday's share (Monday first).
  const daily = (n: number) => Array.from({ length: 2 * n }, (_, i) => {
    const back = 2 * n - 1 - i, day = new Date(now - back * 864e5), w = WEEKS[Math.max(0, NW - 1 - Math.floor(back / 7))]
    return mk(day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), (k) => w[k] * DOW[(day.getDay() + 6) % 7] * wob(i, K.indexOf(k)))
  })
  if (per === '30d') return { items: daily(30), inP: 30, unit: 'day', units: 'days', step: 5 }
  if (per === '7d') return { items: daily(7), inP: 7, unit: 'day', units: 'days', step: 1 }
  if (per === '1d') {
    const items = Array.from({ length: 48 }, (_, i) => {
      const h = (d.getHours() - (47 - i) + 48) % 24
      return mk(`${String(h).padStart(2, '0')}:00`, (k) => (last[k] / 7) * (HW(h) / HSUM) * wob(i, K.indexOf(k)))
    })
    return { items, inP: 24, unit: 'hour', units: 'hours', step: 6 }
  }
  const items = Array.from({ length: 24 }, (_, i) => {
    const t = new Date(now - (23 - i) * 300_000), h = t.getHours()
    return mk(`${String(h).padStart(2, '0')}:${String(Math.floor(t.getMinutes() / 5) * 5).padStart(2, '0')}`, (k) => ((last[k] / 7) * (HW(h) / HSUM)) / 12 * wob(i, K.indexOf(k)))
  })
  return { items, inP: 12, unit: '5 minutes', units: '5 minute blocks', step: 4 }
}
