// A preview run outlives the Preview sheet. The real scorer takes a few minutes, so a person can close the sheet, go to another page and come back:
// the run keeps going here, is saved in this browser, and the Preview button, the Rubric button and the sidebar show where it is.
import { useSyncExternalStore } from 'react'
import { load, save } from '../lib/store'
import type { Area, Result } from './qa'

/** How long the example scorer takes. It stands in for the few minutes the real one needs. */
export const PREVIEW_MS = 25_000
export interface PreviewRun {
  status: 'idle' | 'running' | 'ready' | 'failed'
  area: Area
  /** The sample ticket or article the run is for. */
  sid: string
  /** The rubric as it was when the run started, so a result can say it is for an earlier version. */
  sig: string
  startedAt: number
  /** Worked out when the run starts and held back until the run ends. */
  result: Result | null
  /** Has the person looked at the end of the run? Until then the badges stay. */
  seen: boolean
}
const IDLE: PreviewRun = { status: 'idle', area: 'tickets', sid: '', sig: '', startedAt: 0, result: null, seen: true }

const settle = (r: PreviewRun): PreviewRun => (r.status === 'running' && Date.now() - r.startedAt >= PREVIEW_MS ? { ...r, status: 'ready', seen: false } : r)
let cur: PreviewRun = settle(load<PreviewRun>('preview.run', IDLE))
const subs = new Set<() => void>()
const done = new Set<(r: PreviewRun) => void>()
let timer: number | undefined

function set(next: PreviewRun) {
  const was = cur.status
  cur = next
  save('preview.run', cur)
  subs.forEach((f) => f())
  if (was === 'running' && cur.status !== 'running') done.forEach((f) => f(cur))
  watch()
}
/** While a run is going, check the clock a few times a second: it moves the progress and ends the run. */
function watch() {
  if (cur.status !== 'running') { window.clearInterval(timer); timer = undefined; return }
  if (timer !== undefined) return
  timer = window.setInterval(() => {
    const next = settle(cur)
    if (next !== cur) set(next); else { cur = { ...cur }; subs.forEach((f) => f()) }
  }, 250)
}
if (typeof window !== 'undefined') watch()

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const get = () => cur

export function startPreview(area: Area, sid: string, sig: string, result: Result) {
  if (cur.status === 'running') return
  set({ status: 'running', area, sid, sig, startedAt: Date.now(), result, seen: true })
}
export function failPreview(area: Area, sid: string, sig: string) {
  set({ status: 'failed', area, sid, sig, startedAt: Date.now(), result: null, seen: false })
}
/** The person has seen how the run ended. */
export function markPreviewSeen() { if (!cur.seen) set({ ...cur, seen: true }) }
/** Called once when a run ends, wherever the person is. */
export function onPreviewDone(f: (r: PreviewRun) => void) { done.add(f); return () => { done.delete(f) } }

/** The run, and how far along it is (0 to 100). */
export function usePreviewRun() {
  const run = useSyncExternalStore(subscribe, get, get)
  const pct = run.status === 'running' ? Math.min(99, Math.floor(((Date.now() - run.startedAt) / PREVIEW_MS) * 100)) : run.status === 'ready' ? 100 : 0
  return { run, pct }
}
/** What the badges say: running, ready to look at, failed, or nothing. */
export function previewBadge(run: PreviewRun): 'running' | 'ready' | 'failed' | null {
  if (run.status === 'running') return 'running'
  if (run.status === 'ready' && !run.seen) return 'ready'
  if (run.status === 'failed' && !run.seen) return 'failed'
  return null
}
