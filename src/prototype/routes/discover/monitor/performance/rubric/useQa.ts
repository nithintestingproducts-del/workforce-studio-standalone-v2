import { useCallback, useEffect, useMemo } from 'react'
import { usePersona, useStored, useToast } from '../state/app'
import { PEOPLE } from '../data/registry'
import { BALANCE, MIN_TICKETS, MSG_BALANCE_LOW, USED_BEFORE, clampScope, clone, freqGap, initialState, issues, readQa, scopeChanges, SEED_LOG, fmtRunDate, type PeriodId, type QaConfig, type QaState, type RunState, type ScopeLog } from './qa'
import { usePlan } from './plan'

const INITIAL = initialState()
/** Who is making the change: the person behind the current persona. */
const PERSON: Record<string, string> = { manager: 'p-maya', director: 'p-sam', admin: 'p-ravi', supervisor: 'p-omar' }
const entry = (who: { by: string; role: string }, title: string, period: PeriodId, changes: ScopeLog['changes'], note?: string): ScopeLog =>
  ({ id: `l${Date.now()}`, at: new Date().toISOString(), ...who, title, period, changes, ...(note ? { note } : {}) })

/** The quality rubric: a draft you edit and the saved version new tickets are scored with. Saved in this browser. */
/** What a Save button covers: one area's rubrics, or the data scope. */
export type Part = 'tickets' | 'knowledge' | 'scope'

export function useQa() {
  const [raw, setRaw] = useStored<QaState>('rubric.qa.v1', INITIAL)
  const st = readQa(raw) ?? INITIAL
  const toast = useToast()
  const [plan] = usePlan()
  const { persona } = usePersona()
  const me = PEOPLE.find((x) => x.id === PERSON[persona]), who = { by: me?.name ?? 'You', role: me?.role ?? '' }

  const set = useCallback((fn: (s: QaState) => void) => {
    setRaw((cur) => { const s = clone(readQa(cur) ?? INITIAL); fn(s); return s })
  }, [setRaw])
  /** Change a copy of the draft. */
  const edit = useCallback((fn: (d: QaConfig) => void) => set((s) => fn(s.draft)), [set])

  /** Anything unsaved, in any part. */
  const dirty = useMemo(() => JSON.stringify(st.draft) !== JSON.stringify(st.saved), [st])
  // What would be saved is judged as the plan lets it through, so a Pro scope is checked at Pro's limits.
  const problems = useMemo(() => issues({ ...st.draft, scope: clampScope(st.draft.scope, plan) }), [st.draft, plan])
  const left = BALANCE - USED_BEFORE - st.used

  /** Has this part changed since it was saved? The run switch applies at once, so it never counts. */
  const dirtyOf = (p: Part) => p === 'scope'
    ? JSON.stringify({ ...st.draft.scope, run: 0 }) !== JSON.stringify({ ...st.saved.scope, run: 0 })
    : JSON.stringify(st.draft.areas[p]) !== JSON.stringify(st.saved.areas[p])
  const problemsOf = (p: Part) => problems.filter((i) => (p === 'scope' ? i.scope : i.area === p))

  /** Saves one part of the draft when it is valid; otherwise says what to fix. Returns whether it saved. */
  const save = (p: Part, opt?: { later?: boolean }) => {
    const bad = problemsOf(p)
    if (bad.length) { toast(bad[0].msg); return false }
    // Saving starts runs that draw on the balance; with too little left a run could not be a representative sample.
    if (left < MIN_TICKETS) { toast(MSG_BALANCE_LOW); return false }
    set((s) => {
      if (p === 'scope') {
        const run = s.saved.scope.run, was = s.saved.scope.period, to = s.draft.scope.period
        const changes = scopeChanges(s.saved.scope, s.draft.scope)
        s.saved.scope = clone(s.draft.scope); s.saved.scope.run = run
        s.saved.scope.next = undefined
        // keep the current frequency until the next cycle starts, so no tickets are skipped
        const g = opt?.later && to !== was ? freqGap(was, to) : null
        if (g) { s.saved.scope.period = was; s.saved.scope.next = { period: to, on: g.nextCycleIso } }
        s.draft.scope = clone(s.saved.scope)
        if (changes.length) {
          const later = g ? `The new frequency starts on ${fmtRunDate(new Date(s.saved.scope.next!.on + 'T00:00'))}, with the next cycle.` : 'Applies from the next run.'
          s.log = [entry(who, changes.length === 1 ? `${changes[0].what} changed` : `${changes.length} settings changed`, to, changes, later), ...(s.log ?? clone(SEED_LOG))]
        }
      }
      else s.saved.areas[p] = clone(s.draft.areas[p])
      s.savedAt = new Date().toISOString()
    })
    toast(p === 'scope' && opt?.later ? 'Saved. The new frequency starts with the next cycle.' : p === 'scope' ? 'Saved. The data scope applies from the next run.' : 'Saved. New tickets are scored with it from now on.')
    return true
  }
  const discard = (p: Part) => set((s) => { if (p === 'scope') { const run = s.draft.scope.run; s.draft.scope = clone(s.saved.scope); s.draft.scope.run = run } else s.draft.areas[p] = clone(s.saved.areas[p]) })
  /** Each ticket scored, by a preview or a grounding check, uses one ticket from the balance. */
  const spendRun = (n = 1) => { if (left < n) return false; set((s) => { s.used += n }); return true }
  /** Pause, stop or resume scoring. This is a switch, not a setting, so it applies to the saved scope straight away. */
  const setRun = (r: RunState) => set((s) => {
    if ((s.saved.scope.run ?? 'running') !== r) s.log = [entry(who, r === 'paused' ? 'Scoring paused' : 'Scoring resumed', s.saved.scope.period, [{ what: 'Scoring', from: r === 'paused' ? 'Running' : 'Paused', to: r === 'paused' ? 'Paused' : 'Running' }], r === 'paused' ? 'Scheduled runs are skipped until it is resumed.' : 'Scheduled runs are back on.'), ...(s.log ?? clone(SEED_LOG))]
    s.draft.scope.run = r; s.saved.scope.run = r
  })
  /** Drop a frequency change that is waiting for the next cycle. */
  const cancelNext = () => set((s) => { s.saved.scope.next = undefined; s.draft.scope.next = undefined })
  // a waiting frequency change takes over on its start day
  const due = st.saved.scope.next
  useEffect(() => {
    if (due && due.on <= new Date().toLocaleDateString('en-CA')) set((s) => { const n = s.saved.scope.next; if (n) { s.saved.scope.period = n.period; s.saved.scope.next = undefined; s.draft.scope.period = n.period; s.draft.scope.next = undefined } })
  }, [due, set])
  const hideMap = () => set((s) => { s.mapHidden = true })

  const log = st.log ?? SEED_LOG
  return { st, log, draft: st.draft, edit, dirty, dirtyOf, problems, save, discard, left, spendRun, setRun, hideMap, cancelNext }
}
export type QaApi = ReturnType<typeof useQa>
