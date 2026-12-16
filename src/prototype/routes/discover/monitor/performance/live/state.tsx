import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { WORKER_IDS, SCOPE, type WorkerId } from '../overview/data'
import { usePersona } from '../state/app'
import { FEED, MORE, NEEDS, STATE, WORKERS, clock, type Event, type LiveWorker, type Need } from './data'

interface Live {
  workers: LiveWorker[]
  needs: Need[]
  feed: Event[]
  /** Seconds since the last update. */
  ago: number
  /** Updates are on hold, so the page holds still while you read it. */
  held: boolean
  /** Dashboard data updates every 30 minutes; `rev` counts updates, `updatedAt` is when the data is from. */
  rev: number
  updatedAt: Date
  refresh: () => void
  hold: (v: boolean) => void
  resolve: (id: string) => void
  pause: (w: WorkerId, reason: string) => void
  resume: (w: WorkerId) => void
}
const Ctx = createContext<Live | null>(null)
/** How often the Dashboard's data updates. It is not live: the pipeline delivers it up to 5 minutes behind. */
export const REFRESH_MS = 30 * 60_000
/** Live (the last 15 minutes) keeps ticking, but runs this far behind. */
export const LIVE_DELAY_MS = 5 * 60_000
export const hhmm = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
/** The last 5 minute mark, so the page opens on the most recent update. */
const lastMark = () => { const d = new Date(); d.setMinutes(d.getMinutes() - (d.getMinutes() % 5), 0, 0); return d }

/** Live state for the whole Monitor page, so Performance can show "6 waiting on you" and actions survive moving between pages. */
export function LiveProvider({ children }: { children: ReactNode }) {
  const [workers, setWorkers] = useState(WORKERS)
  const [needs, setNeeds] = useState(NEEDS)
  const [feed, setFeed] = useState(FEED)
  const [ago, setAgo] = useState(1)
  const [held, hold] = useState(false)
  const [n, setN] = useState(0)
  const [rev, setRev] = useState(0)
  const [updatedAt, setUpdatedAt] = useState(lastMark)
  // A new update every 5 minutes, skipped while the tab is hidden.
  useEffect(() => {
    if (held) return
    const t = window.setInterval(() => { if (document.hidden) return; setRev((r) => r + 1); setUpdatedAt(new Date()) }, REFRESH_MS)
    return () => window.clearInterval(t)
  }, [held])

  useEffect(() => {
    if (held) return
    const t = window.setInterval(() => setAgo((a) => (a >= 5 ? 0 : a + 1)), 1000)
    return () => window.clearInterval(t)
  }, [held])
  // Every few seconds a new event arrives and the Concierge's count moves a little.
  useEffect(() => {
    if (held || ago !== 0) return
    setN((k) => k + 1)
  }, [ago, held])
  useEffect(() => {
    if (!n) return
    const e = MORE[(n - 1) % MORE.length]
    setFeed((f) => [{ ...e, t: clock() }, ...f].slice(0, 30))
    setWorkers((ws) => ws.map((w) => (w.id === 'wc' && w.st === 'running' ? { ...w, inp: Math.max(24, Math.min(38, w.inp + (n % 3) - 1)), hr: w.hr + (n % 2) } : w)))
  }, [n])

  const v = useMemo<Live>(() => ({
    workers, needs, feed, ago, held, hold, rev, updatedAt,
    refresh: () => { setRev((r) => r + 1); setUpdatedAt(new Date()) },
    resolve: (id) => setNeeds((ns) => ns.filter((x) => x.id !== id)),
    pause: (w, reason) => {
      setWorkers((ws) => ws.map((x) => (x.id === w ? { ...x, st: 'paused', why: `Paused by you: ${reason}`, since: clock(), inp: 0 } : x)))
      setFeed((f) => [{ t: clock(), a: w, text: `Paused by you: ${reason}` }, ...f])
    },
    resume: (w) => {
      setWorkers((ws) => ws.map((x) => (x.id === w ? { ...WORKERS.find((y) => y.id === w)!, st: 'running', why: undefined, since: undefined } : x)))
      setFeed((f) => [{ t: clock(), a: w, text: 'Resumed by you' }, ...f])
    },
  }), [workers, needs, feed, ago, held, rev, updatedAt])
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}

/** Live state, limited to the Workers this persona can see. Admins see every Worker. */
export function useLive() {
  const v = useContext(Ctx)!
  const { persona } = usePersona()
  const scope: WorkerId[] = persona === 'admin' ? WORKER_IDS : SCOPE[persona]
  return {
    ...v,
    scope,
    workers: v.workers.filter((w) => scope.includes(w.id)),
    needs: v.needs.filter((x) => scope.includes(x.w)),
    feed: v.feed.filter((e) => scope.includes(e.a)),
  }
}

/** The small status dot next to a Worker's name in Score by digit worker. */
export function LiveDot({ id }: { id: WorkerId }) {
  const { workers } = useLive()
  const w = workers.find((x) => x.id === id)
  if (!w) return null
  const s = STATE[w.st]
  return <span className={`lv-dot is-${s.tone}`} title={`Live: ${s.label}`} aria-label={`Live: ${s.label}`}>{s.glyph}</span>
}
