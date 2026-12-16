// Score bands: the user sets, per kind of work, where "Needs improvement" ends and "On target" starts.
// Scores in between are "Acceptable". Stored locally; every chip, bar and topic split reads from here.
import { useSyncExternalStore } from 'react'
import { load, save } from '../lib/store'
import type { TypeId } from './data'

export type BandType = 'incident' | 'request' | 'conversation' | 'knowledge'
/** [needs improvement below, on target from], both on the 1 to 5 scale. */
export type Bands = Record<BandType, [number, number]>
export const DEFAULT_BANDS: Bands = { incident: [3, 4], request: [3, 4], conversation: [3, 4], knowledge: [3, 4] }
export const BAND_TYPES: { id: BandType; name: string }[] = [
  { id: 'incident', name: 'Incidents' }, { id: 'request', name: 'Service requests' }, { id: 'conversation', name: 'Conversations' }, { id: 'knowledge', name: 'Knowledge' },
]
export const BANDS = [
  { k: 'warn', g: '▲', n: 'Needs improvement' },
  { k: 'brand', g: '●', n: 'Acceptable' },
  { k: 'ok', g: '✓', n: 'On target' },
] as const

let cur: Bands = { ...DEFAULT_BANDS, ...load<Partial<Bands>>('bands', {}) }
const subs = new Set<() => void>()
export const getBands = () => cur
export function setBands(b: Bands) { cur = b; save('bands', b); subs.forEach((f) => f()) }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** Re-render when the bands change. */
export const useBands = () => useSyncExternalStore(subscribe, getBands)

/** The thresholds for a kind of work. Mixed totals use the average of incidents, requests and conversations. */
export function limitsOf(t?: TypeId | BandType): [number, number] {
  if (t) return cur[t]
  const ts = [cur.incident, cur.request, cur.conversation]
  return [ts.reduce((n, x) => n + x[0], 0) / 3, ts.reduce((n, x) => n + x[1], 0) / 3]
}
/** Bands use the score as shown (one decimal), so a 3.97 shown as 4.0 is on target from 4.0. */
export const bandIdx = (s: number, t?: TypeId | BandType) => { const [lo, hi] = limitsOf(t), v = Math.round(s * 10) / 10; return v < lo - 1e-9 ? 0 : v < hi - 1e-9 ? 1 : 2 }
export const bandOfType = (s: number, t?: TypeId | BandType) => BANDS[bandIdx(s, t)]
