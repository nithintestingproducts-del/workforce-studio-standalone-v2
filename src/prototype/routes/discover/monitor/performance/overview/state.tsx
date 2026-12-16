import { createContext, useContext, useState, type ReactNode } from 'react'
import { MON } from '../lib/paths'
import { qs, useFilters, usePersona } from '../state/app'
import { JOBS, PATHS, SCOPE, WEEKS, scaleOf, type Chain, type Kind } from './data'
import { WORK_TABS, type WorkTab } from './rubricScores'

/** Everything a Performance overview screen needs: persona scope, the Tickets / Knowledge switch, the period, links. */
export function useOv() {
  const { persona } = usePersona()
  const { f, sp, set } = useFilters()
  const kind: Kind = sp.get('kind') === 'knowledge' ? 'knowledge' : 'tickets'
  const sc = f.range === 'custom' && f.from && f.to ? Math.max(1, (Date.parse(f.to) - Date.parse(f.from)) / 864e5 + 1) / 30 : scaleOf(f.range)
  /** The Work handled tab (?wt=): all requester work, or one kind of it. Knowledge has no tabs. */
  const wt: WorkTab = kind === 'tickets' ? (WORK_TABS.find((x) => x.id === sp.get('wt'))?.id ?? 'all') : 'all'
  const scope = SCOPE[persona]
  const jobs = JOBS.filter((j) => scope.includes(j.w) && (kind === 'tickets' ? j.t !== 'knowledge' : j.t === 'knowledge'))
  const visible = (c: Chain) => c.w.every(([a]) => a === 'hu' || scope.includes(a))
  /** Supervisors see their groups' Workers only, so the human baseline is left out of their totals. */
  const withHuman = persona !== 'supervisor'
  /** A link inside Monitor that keeps the current filters and closes any open ticket. */
  const to = (path: string) => `${MON}${path}${qs(sp, { tk: undefined, tks: undefined })}`
  const openTicket = (id: string, step?: number) => set({ tk: id, tks: step === undefined ? undefined : String(step) })
  return { persona, kind, wt, sc, scope, jobs, visible, withHuman, to, openTicket, sp, set, range: f.range }
}

/** The Work handled selection (a flow, a week, or both), highlighted on the chart. */
interface Sel { fl: number | null; wk: number | null; set: (fl: number | null, wk: number | null) => void }
const SelCtx = createContext<Sel>({ fl: null, wk: null, set: () => undefined })
export function SelProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<{ fl: number | null; wk: number | null }>({ fl: null, wk: null })
  return <SelCtx.Provider value={{ ...s, set: (fl, wk) => setS({ fl, wk }) }}>{children}</SelCtx.Provider>
}
export const useSel = () => useContext(SelCtx)
export const selLabel = (fl: number | null, wk: number | null) =>
  (fl !== null ? PATHS[fl] : 'All flows') + (wk !== null ? ` · week of ${WEEKS[wk]}` : '')
