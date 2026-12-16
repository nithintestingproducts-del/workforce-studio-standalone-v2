import { useEffect } from 'react'
import { Icon, TextButton } from '@freshworks/dew-components'
import { useNavigate } from 'react-router-dom'
import { Portal } from '../ui/kit'
import { useStored } from '../state/app'
import { MON } from '../lib/paths'
import { RUN_TIME, estimate, fmtRunDate, runPlan } from '../rubric/qa'
import { useSavedScope } from './rubricScores'
import { usePlan } from '../rubric/plan'
import { lastScheduled } from './periods'

/** The schedule as a calendar would say it: "Every Sunday, 6:00 AM". A one-off run has no time to repeat at. */
export function recurrence(plan: ReturnType<typeof runPlan>) {
  const when = plan.when.replace(/^on /, '')
  return `${when[0].toUpperCase()}${when.slice(1)}, ${RUN_TIME}`
}

/** The static signal: when scoring repeats, and when it runs next. The first-run banner never repeats this. */
export function RunNote({ edit = false }: { edit?: boolean } = {}) {
  const nav = useNavigate()
  const plan = runPlan(useSavedScope())
  const rule = recurrence(plan)
  const next = plan.run === 'running' ? fmtRunDate(plan.next) : null
  const state = plan.run === 'paused' ? 'Paused' : null
  return (
    <span className="po-run" role="note" aria-label={`Scoring runs ${rule.toLowerCase()}${next ? `. Next run ${next}` : state ? `. ${state}` : ''}`}>
      <svg className="po-run-ic" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><rect x="2" y="3.2" width="12" height="10.6" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M2 6.6h12M5.4 1.8v2.6M10.6 1.8v2.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      <b>{rule}</b>
      {next ? <><span className="po-run-sep" aria-hidden="true" /><span className="po-run-next">Next run {next}</span></> : null}
      {state ? <><span className="po-run-sep" aria-hidden="true" /><span className={`po-run-state is-${plan.run}`}>{state}</span></> : null}
      {edit ? <><span className="po-run-sep" aria-hidden="true" /><button type="button" className="po-run-edit" onClick={() => nav(`${MON}/rubrics?tab=scope`)}>Change schedule</button></> : null}
    </span>
  )
}

const REPLAY = 'perf:first-run-replay'
const CLOSE = 'perf:first-run-close'
/** Where the first run is: still ahead (Digital Workers were switched on today, and the first run happens at midnight), or done. `at` is when they were switched on. */
export type RunMode = { mode: 'ready' | 'waiting' | 'short' | 'human' | 'enabled'; at: number; first?: boolean }
/** The account states the page can be in, for the switcher, in the order an account goes live. The first run is always the human baseline, before any Digital Worker is on. waiting: that baseline run is scoring the agents' tickets. short: too few resolved tickets for it to run. human: the baseline is ready, no Digital Workers on. enabled: a Digital Worker was just switched on, its first scores arrive at the next scheduled run. first: the Digital Workers' first run is complete. live: everything on. */
const SCENES = [['short', 'Not enough tickets'], ['waiting', 'First run in progress'], ['human', 'First run complete, no Digital Workers'], ['enabled', 'Digital Worker enabled, next run pending'], ['live', 'Live scores']] as const
/** The fewest resolved tickets a run needs: the same minimum the data scope checks. */
export { MIN_TICKETS } from '../rubric/qa'
// Every fresh load of the prototype opens on Live scores. The Scenario switcher is for the session, so a scenario picked earlier is not carried over a reload.
try { localStorage.removeItem('run.mode.v1'); localStorage.removeItem('run.first.v2') } catch { /* private mode */ }
export function useRunMode() { return useStored<RunMode>('run.mode.v1', { mode: 'ready', at: 0 }) }
/** Which tabs have no Digital Worker switched on behind them. Knowledge Curator is the usual one. */
export type OffKind = 'tickets' | 'knowledge'
export function useOffKinds() { return useStored<OffKind[]>('run.off.v1', []) }
const OFF_STEPS: OffKind[][] = [[], ['knowledge']]
const OFF_NAME = ['All on', 'Knowledge Curator off']
/** Bottom right of Monitor: a Pro or Enterprise preview, and a way to play a first visit again (the first-run card on the page). */
export function FirstRunButton() {
  const [plan, setPlan] = usePlan()
  const [mode, setMode] = useRunMode()
  const [off, setOff] = useOffKinds()
  const at = Math.max(0, OFF_STEPS.findIndex((x) => x.join() === off.join()))
  return (
    <Portal>
      <div className="pf-switcher pf-switcher-row">
        <div className="pf-plan" role="group" aria-label="Plan preview"><span>Plan</span>
          {(['pro', 'enterprise'] as const).map((id) => <button key={id} type="button" aria-pressed={plan === id} onClick={() => setPlan(id)}>{id === 'pro' ? 'Pro' : 'Enterprise'}</button>)}
        </div>
        <button className="pf-switcher-btn" onClick={() => setOff(OFF_STEPS[(at + 1) % OFF_STEPS.length])}><span>Workers</span><strong>{OFF_NAME[at]}</strong></button>
        <label className="pf-switcher-btn"><span>Scenario</span>
          <select aria-label="Scenario" value={mode.mode === 'ready' ? 'live' : mode.mode}
            onChange={(e) => {
              const v = e.target.value
              if (v === 'live') { setMode({ mode: 'ready', at: 0 }); window.dispatchEvent(new Event(CLOSE)) }
              else setMode({ mode: v as RunMode['mode'], at: Date.now() })
            }}>
            {SCENES.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
          </select>
        </label>
      </div>
    </Portal>
  )
}

interface Seen { first: string; closed: boolean }

/** The first run happens on the first visit, the day the product was set up. The page loads straight away, and a card at the top says so until it is closed. */
export function useFirstRun() {
  const [seen, setSeen] = useStored<Seen | null>('run.first.v2', null)
  // The page opens on Live scores, so the first-run card starts closed; the Scenario switcher opens it again.
  useEffect(() => { if (!seen) setSeen({ first: new Date().toISOString(), closed: true }) }, [seen, setSeen])
  useEffect(() => {
    const again = () => setSeen({ first: new Date().toISOString(), closed: false })
    const shut = () => setSeen((x) => (x ? { ...x, closed: true } : x))
    window.addEventListener(REPLAY, again); window.addEventListener(CLOSE, shut)
    return () => { window.removeEventListener(REPLAY, again); window.removeEventListener(CLOSE, shut) }
  }, [setSeen])
  return {
    seen,
    close: () => seen && setSeen({ ...seen, closed: true }),
  }
}

/** The banner shows until the first scheduled run after the first one has happened, then it goes away by itself. */
export function useBannerOpen(seen: Seen | null) {
  const scope = useSavedScope()
  if (!seen || seen.closed) return false
  const f = new Date(seen.first), first = new Date(f.getFullYear(), f.getMonth(), f.getDate())
  return lastScheduled(scope.period, new Date()) <= first
}

/** The first-visit card, one slim row: a picture of the idea (whoever resolved a ticket, it goes through the same rubric into one score), the headline, and the first run as one small tag. Got it closes it; it also leaves by itself after the next run. */
export function RunBanner({ onClose, human = false }: { first: string; onClose: () => void; human?: boolean }) {
  const total = estimate(useSavedScope())
  return (
    <section className="po-hello" aria-labelledby="po-first-h" role="status">
      <span className="po-hello-ico" aria-hidden="true"><Icon name="CircleInfo" color="var(--color-icon-semantic-info)" /></span>
      <div className="po-hello-body">
        <h2 id="po-first-h">See how well every ticket was resolved, whoever resolved it</h2>
        <p className="po-hello-sub">Agents and Digital Workers are scored on the same criteria. <b>{human ? 'Baseline ready:' : 'First run complete:'}</b> <b className="num">{total.toLocaleString()}</b> {human ? 'agent tickets' : 'tickets'} scored.</p>
      </div>
      <TextButton variant="link" type="button" onClick={onClose}>Got it</TextButton>
    </section>
  )
}
