// How each work item turned out: time to resolve, time to first reply, SLA and the requester's rating.
// Fixed per work item (seeded by its id), so How we did's tiles, its charts and the work items behind every
// number are all the same rows and always add up. Mock, nothing leaves the browser.
import { HUMAN_SRC, humanSrc, type End, type MapRange, type WorkItem } from './workItems'

export interface Outcome { resH: number; frH: number; slaRes: boolean; slaFr: boolean; rated: boolean; positive: boolean }

/** A stable value in [0, 1) for a work item and a salt. */
function u(id: string, salt: number) {
  let h = 2166136261 ^ salt
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return ((h >>> 0) % 100_000) / 100_000
}
/** Between lo and hi, with a long tail: most work items are quick, a few take much longer. */
const tail = (lo: number, hi: number, r: number) => lo + (hi - lo) * r ** 1.8

/** Hours, by path. A chat closes in minutes; a Human only ticket can take a working day. */
const RES: Record<End, [number, number]> = { auto: [0.08, 1.2], assist: [1, 10], human: [1.5, 16] }
const FR: Record<End, [number, number]> = { auto: [0.5 / 60, 2 / 60], assist: [2 / 60, 25 / 60], human: [6 / 60, 90 / 60] }
const SLA_RES: Record<End, number> = { auto: 0.995, assist: 0.95, human: 0.87 }
const SLA_FR: Record<End, number> = { auto: 0.995, assist: 0.9, human: 0.74 }
const POSITIVE: Record<End, number> = { auto: 0.95, assist: 0.91, human: 0.85 }

const cache = new Map<string, Outcome>()
export function outcome(x: WorkItem): Outcome {
  const hit = cache.get(x.id); if (hit) return hit
  const chat = x.route === 'chat'
  const res = chat ? tail(1 / 60, 8 / 60, u(x.id, 1)) : tail(...RES[x.end], u(x.id, 1))
  const fr = chat ? 0.25 / 60 : Math.min(res, tail(...FR[x.end], u(x.id, 2)))
  const o: Outcome = {
    resH: res, frH: fr, slaRes: u(x.id, 3) < SLA_RES[x.end], slaFr: u(x.id, 4) < SLA_FR[x.end],
    rated: u(x.id, 5) < 0.34, positive: u(x.id, 6) < POSITIVE[x.end],
  }
  cache.set(x.id, o)
  return o
}

export const TARGET = { mttrH: 6, mttaH: 0.25, esat: 0.9 }

/** How we did for a set of work items. */
export function measures(items: WorkItem[]) {
  const os = items.map(outcome), n = items.length, rated = os.filter((o) => o.rated)
  const mean = (f: (o: Outcome) => number) => (n ? os.reduce((t, o) => t + f(o), 0) / n : null)
  return {
    n, auto: items.filter((x) => x.end === 'auto').length,
    mttr: mean((o) => o.resH), mtta: mean((o) => o.frH),
    esat: rated.length ? rated.filter((o) => o.positive).length / rated.length : null, rated: rated.length,
    slaRes: mean((o) => (o.slaRes ? 1 : 0)), slaFr: mean((o) => (o.slaFr ? 1 : 0)),
  }
}

/** The steps of each range's charts: Live by the minute, the short ranges by 5 minutes, a day by the hour, 7 days by the day. */
export const STEPS: Record<MapRange, { n: number; ms: number; unit: string; run: boolean; prev: string }> = {
  live: { n: 15, ms: 60_000, unit: 'minute', run: true, prev: 'previous 15 minutes' },
  '30m': { n: 6, ms: 300_000, unit: '5 minutes', run: true, prev: 'previous 30 minutes' },
  '1h': { n: 12, ms: 300_000, unit: '5 minutes', run: true, prev: 'previous hour' },
  '1d': { n: 24, ms: 3_600_000, unit: 'hour', run: false, prev: 'previous 24 hours' },
  '7d': { n: 7, ms: 86_400_000, unit: 'day', run: false, prev: 'previous 7 days' },
}

/** Work items split into the range's steps by created date, oldest first. `back` 1 is the window before. */
export function steps(items: WorkItem[], r: MapRange, end: number, back = 0) {
  const S = STEPS[r], start = end - (back + 1) * S.n * S.ms
  const out = Array.from({ length: S.n }, (_, i) => {
    const d = new Date(start + i * S.ms)
    const label = S.ms >= 86_400_000 ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    return { label, items: [] as WorkItem[] }
  })
  for (const x of items) { const i = Math.floor((x.at - start) / S.ms); if (i >= 0 && i < S.n) out[i].items.push(x) }
  return out
}

/** Where a Human only work item came from, as a label: "Human only · Service desk". */
export const pathLabel = (x: WorkItem) => x.end === 'auto' ? 'Autonomous' : x.end === 'assist' ? 'Human assisted'
  : `Human only · ${HUMAN_SRC.find((h) => h.k === humanSrc(x))?.lab ?? 'Service desk'}`
