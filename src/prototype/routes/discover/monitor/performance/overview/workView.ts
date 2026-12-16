// Work handled: one trend chart, viewed by flow, group or rubric category, optionally compared with the
// previous period, the same period a month earlier, or the Human only baseline. All example data, built so every line's
// points average back to the score shown beside it.
import { agg, flows, type Flow, type Job, type Kind, type TypeId } from './data'
import type { QCategory } from '../rubric/qa'
import { groupSplit, spread } from './rubricScores'
import { addDays, fmtRange, type Range } from './periods'

export type ViewBy = 'flow' | 'group' | 'cat'
export const VIEWS: { id: ViewBy; n: string; of: string }[] = [
  { id: 'flow', n: 'Work handled', of: 'how the work was handled' },
  { id: 'group', n: 'Group', of: 'group' }, { id: 'cat', n: 'Rubric category', of: 'rubric category' },
]
export type Cmp = 'none' | 'prev' | 'month' | 'human'
/** Points with fewer items than this are drawn hollow: too few to read much into. */
export const LOW = 4

/** The period on screen, as Work handled needs it. */
export interface WorkPeriod { days: number; range: Range; prev: Range; label: string; name: string; prevLabel: string }
export interface Bucket { from: Date; to: Date }
/** One point per day for 7 days or less, per week up to 90 days, per 30 days beyond. Steps run forward from the first day, so the last one may be shorter. */
export function bucketsOf(per: WorkPeriod): Bucket[] {
  const step = per.days <= 7 ? 1 : per.days <= 90 ? 7 : 30, out: Bucket[] = []
  for (let f = per.range.from; f <= per.range.to; f = addDays(f, step)) { const t = addDays(f, step - 1); out.push({ from: f, to: t > per.range.to ? per.range.to : t }) }
  return out
}
const len = (b: Bucket) => Math.round((+b.to - +b.from) / 864e5) + 1

/** What Compare can offer for this period. A month back would overlap 90 days, so it is left out there; Human baseline needs a Human only score. */
export function compareOptions(per: WorkPeriod, human: number | null) {
  const mon: Range = { from: addDays(per.range.from, -28), to: addDays(per.range.to, -28) }
  return [
    { id: 'none' as Cmp, n: 'No comparison' },
    { id: 'prev' as Cmp, n: per.prevLabel },
    ...(per.days < 90 ? [{ id: 'month' as Cmp, n: `Same ${per.name} last month (${fmtRange(mon)})` }] : []),
    ...(human !== null ? [{ id: 'human' as Cmp, n: 'Human baseline (Human only)' }] : []),
  ]
}

export interface Row { id: string; n: string; sub?: string; c: string; s: number; v: number; d: number; dm: number; human?: boolean; flow?: Flow; cat?: string }
export interface Line extends Row { ys: number[]; ws: number[] | null; vol: number[]; cur: number; was: number | null }

const hash = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
const seedOf = (s: string) => [...s].reduce((a, ch) => a + ch.charCodeAt(0), 0)
const clamp = (n: number) => Math.max(1, Math.min(5, n))
const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / (xs.length || 1)
/** A change against the period before, between -0.3 and +0.4, the same for the same row every time. */
const changeOf = (id: string) => Math.round((hash(seedOf(id)) * 0.7 - 0.3) * 10) / 10
/** How each flow moved against the period before: Autonomous gains most, Human only slips a little. */
export const FLOW_CHANGE = [0.4, 0.2, -0.1]
// Three series skip a step (0, 2, 4) so neighbours of the ramp never sit next to each other; five
// have to take it in order, and every row is directly labelled with its name and score.
const GROUP_C = ['var(--ch-0)', 'var(--ch-2)', 'var(--ch-4)'], CAT_C = ['var(--ch-0)', 'var(--ch-1)', 'var(--ch-2)', 'var(--ch-3)', 'var(--ch-4)']

/** The change the KPI card shows: Digit Worker flows (Human only is the baseline), weighted by items. */
export function dwChange(parts: Flow[]) {
  const dw = parts.filter((p) => p.i !== 2), v = dw.reduce((a, p) => a + p.v, 0)
  return v ? dw.reduce((a, p) => a + FLOW_CHANGE[p.i] * p.v, 0) / v : null
}

/** The rows for a view: what each line is, its score, its items, and how it moved. */
export function rowsFor(by: ViewBy, o: { jobs: Job[]; sc: number; kind: Kind; t?: TypeId; withHuman: boolean; cats: QCategory[]; seed: string }): Row[] {
  const js = o.jobs.filter((j) => !o.t || j.t === o.t)
  if (by === 'flow') return flows(o.jobs, o.sc, o.withHuman, o.kind, o.t).map((p) => ({ id: `f${p.i}`, n: p.n, c: p.c, s: p.s, v: p.v, d: FLOW_CHANGE[p.i], dm: FLOW_CHANGE[p.i] * 1.2, human: p.i === 2, flow: p }))
  const all = agg(js, o.sc)
  if (by === 'group') return groupSplit(o.cats, all.s, all.v, o.seed).map((g, i) => ({ id: g.n, n: g.n, c: GROUP_C[i % 3], s: g.s, v: g.v, d: changeOf(g.n), dm: changeOf(`${g.n}m`) }))
  return spread(o.cats, all.s, o.seed).map((c, i) => ({ id: c.c.id, n: c.c.name, sub: `${c.w}% of the score`, c: CAT_C[i % CAT_C.length], s: c.s, v: all.v, d: changeOf(c.c.id), dm: changeOf(`${c.c.id}m`), cat: c.c.id }))
}

/** Points for each row: they average to the row's score; with Compare the faint line averages to the score less its change. */
export function linesFor(rows: Row[], bs: Bucket[], per: WorkPeriod, cmp: Cmp): Line[] {
  const n = bs.length, amp = per.days <= 7 ? 0.22 : 0.14, full = per.days <= 7 ? 1 : per.days <= 90 ? 7 : 30
  const tot = rows.reduce((a, r) => a + r.v, 0) || 1
  const make = (want: number, trend: number, seed: number) => {
    const raw = bs.map((_, i) => want + trend * (i / Math.max(1, n - 1) - 0.5) + amp * (Math.sin(i * 1.6 + seed) * 0.6 + (hash(i * 7 + seed * 13) - 0.5) * 0.8))
    const off = want - mean(raw)
    return raw.map((x) => clamp(x + off))
  }
  return rows.map((r) => {
    const seed = seedOf(r.id) % 97, back = cmp === 'prev' ? r.d : cmp === 'month' ? r.dm : 0
    const ys = make(r.s, r.d * 0.6, seed), ws = cmp === 'prev' || cmp === 'month' ? make(r.s - back, r.d * 0.4, seed + 40) : null
    // Items behind each point: the row's items spread across the points, thinner at weekends and in a short last step.
    const each = r.v / n
    const vol = bs.map((b, i) => Math.max(1, Math.round(each * (len(b) / full) * (0.75 + hash(i + seed) * 0.5) * (full === 1 && [0, 6].includes(b.to.getDay()) ? 0.35 : 1))))
    return { ...r, ys, ws, vol, cur: mean(ys), was: ws ? mean(ws) : null, v: r.v || Math.round(tot / rows.length) }
  })
}
