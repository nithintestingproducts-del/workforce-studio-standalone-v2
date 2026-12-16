import { api } from '../lib/api'
import { can } from '../lib/permissions'
import { useAsync, useFilters, usePersona } from '../state/app'
import { Empty, ErrorState, Loading, LowData } from '../ui/kit'
import { useNavigate } from 'react-router-dom'
import { TextButton } from '@freshworks/dew-components'
import { DewSelect } from '../../../../../../components/ui/DewSelect'
import { CHANNELS, setFilters as setEco, useFilters as useEco } from '../../../economics/filters'
import { RangePicker } from '../overview/RangePicker'
import { usePerfPeriod } from '../overview/periods'
import { Builder } from '../rubric/Builder'
import { MON } from '../lib/paths'
import { AgentTicket } from './AgentTicket'
import { ExecDigest } from './ExecDigest'
import { V3Page } from '../overview/v3'
import { RunDot } from '../rubric/RunStatus'
import { RunBanner, RunNote, useBannerOpen, useFirstRun, useOffKinds, useRunMode } from '../overview/runs'
import { NotEnabled } from '../overview/notEnabled'
import { WaitingForFirstRun } from '../overview/waiting'
import { SampleBanner } from '../overview/SampleBanner'
import { setSampleMode } from '../overview/sample'
import { BandsSheet } from '../overview/BandsSheet'
import { useEffect, useState } from 'react'
import { SelProvider } from '../overview/state'
import '../../../economics/economics.css'
import '../../../economics/crew/crew.css'
import '../overview/ov.css'

/* ---------------- the page ---------------- */
function LivePage() {
  const { persona } = usePersona()
  const { f, sp, set } = useFilters()
  const fail = sp.get('err') === '1'
  const hasScores = can(persona, 'tab', 'overview')
  const kind = sp.get('kind') === 'knowledge' ? 'knowledge' : 'tickets'
  const [kSeen, setKSeen] = useState(() => { try { return localStorage.getItem('perf:knowledge-seen') === '1' } catch { return true } })
  useEffect(() => { if (kind === 'knowledge' && !kSeen) { try { localStorage.setItem('perf:knowledge-seen', '1') } catch { /* private mode */ } setKSeen(true) } }, [kind, kSeen])
  const [bands, setBandsOpen] = useState(false)
  const per = usePerfPeriod()
  const eco = useEco()
  const nav = useNavigate()
  const run = useFirstRun()
  const bannerOn = useBannerOpen(run.seen)
  const [runMode, setRunMode] = useRunMode()
  // Landing on the page always starts on Live scores. A scenario picked in the switcher lasts only while the page is open.
  useEffect(() => { setRunMode({ mode: 'ready', at: 0 }); return () => setRunMode({ mode: 'ready', at: 0 }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Before the first run there is nothing to score: the tabs stay, the filters and scores give way to a note about when scores arrive.
  const [offKinds] = useOffKinds()
  // A tab whose Digital Worker is not switched on has nothing to score, and says so before anything about waiting.
  const off = hasScores && (offKinds.includes(kind) || ((runMode.mode === 'human' || runMode.mode === 'enabled' || runMode.mode === 'waiting' || runMode.mode === 'short') && kind === 'knowledge'))
  const human = runMode.mode === 'human' || runMode.mode === 'enabled'
  const waiting = hasScores && !off && (runMode.mode === 'waiting' || runMode.mode === 'short')
  const [sample, setSample] = useState(false)
  const sampleOn = sample
  // The sample page names things as placeholders (Group 1, Date 1 to Date 2). The flag is set before anything below renders.
  setSampleMode(sampleOn)
  useEffect(() => () => setSampleMode(false), [])
  useEffect(() => { if (runMode.mode !== 'waiting' && runMode.mode !== 'short') setSample(false) }, [runMode.mode])
  const [humanOpen, setHumanOpen] = useState(true)
  useEffect(() => { if (human) setHumanOpen(true) }, [human, runMode.at])
  const bare = off || (waiting && !sampleOn)
  // The band label on the score card asks for the bands sheet.
  useEffect(() => { const open = () => setBandsOpen(true); window.addEventListener('perf:open-bands', open); return () => window.removeEventListener('perf:open-bands', open) }, [])
  // The address always carries the range on screen, so the numbers below follow it. With none picked it is the latest run's window.
  useEffect(() => { if (!per.picked) per.set(per.range) }, [per.picked, per.range.from.getTime(), per.range.to.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  // V3 has no kind-of-work filter, so a choice left over from V1 is cleared, or it would narrow the page with nothing to show it.
  useEffect(() => { if (sp.get('wt')) set({ wt: undefined }) }, [sp.get('wt')]) // eslint-disable-line react-hooks/exhaustive-deps
  const { data, loading, error, retry } = useAsync(() => (hasScores ? api.overview(persona, f, fail) : Promise.resolve(null)), [persona, JSON.stringify(f), fail])
  return (
    <>
      {/* What is being scored comes first: Tickets and Knowledge each have their own rubric, bands and results, so this is a scope (tabs under the title), not a filter. */}
      {hasScores ? (
        <div className="pf-scope" role="tablist" aria-label="What is scored">
          {([['tickets', 'Tickets'], ['knowledge', 'Knowledge']] as const).map(([k, label]) => (
            <button key={k} type="button" role="tab" id={`pf-scope-${k}`} aria-selected={kind === k} tabIndex={kind === k ? 0 : -1}
              onClick={() => set({ kind: k === 'knowledge' ? 'knowledge' : undefined })}
              onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); set({ kind: kind === 'knowledge' ? undefined : 'knowledge' }); requestAnimationFrame(() => document.getElementById(`pf-scope-${kind === 'knowledge' ? 'tickets' : 'knowledge'}`)?.focus()) } }}>
              {label}{k === 'knowledge' && !kSeen ? <i className="pf-scope-dot" title="Has its own rubric" aria-label="Has its own rubric, not opened yet" /> : null}
            </button>
          ))}
          {bannerOn || bare || sampleOn || (human && humanOpen) ? null : waiting ? null : <RunNote edit />}
        </div>
      ) : null}
      {off ? <NotEnabled kind={kind} /> : null}
      {waiting && !sampleOn ? <WaitingForFirstRun at={runMode.at} kind={kind} short={runMode.mode === 'short'} onSample={() => setSample(true)} /> : null}
      {sample ? <SampleBanner title="You are viewing sample data." onBack={() => setSample(false)}>These are example numbers, not your {kind === 'knowledge' ? 'articles' : 'tickets'}. Your scores replace them after the first run.</SampleBanner> : null}
      {hasScores && human && humanOpen && !off ? <RunBanner human first="" onClose={() => setHumanOpen(false)} /> : null}
      {hasScores && bannerOn && !bare && !human && !sampleOn && run.seen ? <RunBanner first={run.seen.first} onClose={run.close} /> : null}
      {/* Date range and channel. Channel is shared with Value and is an example: it does not change the mock scores yet. */}
      {bare ? null : <div className="eco-toolbar pf-ecobar" role="group" aria-label="Filters">
        <RangePicker />
        <div className="eco-select">
          <span>Channel</span>
          <DewSelect label="Channel" value={eco.channel} onChange={(c) => setEco({ channel: c })} options={CHANNELS} />
        </div>
        <div className="eco-toolbar-actions">
          {hasScores && !sampleOn ? <TextButton variant="secondary" type="button" onClick={() => setBandsOpen(true)}>{kind === 'knowledge' ? 'Knowledge' : 'Ticket'} score bands</TextButton> : null}
          {can(persona, 'tab', 'rubrics') && !sampleOn ? <TextButton variant="secondary" type="button" onClick={() => nav(`${MON}/rubrics`)}>{kind === 'knowledge' ? 'Knowledge rubric' : 'Ticket rubric'}<RunDot /></TextButton> : null}
        </div>
      </div>}
      {bare ? null : hasScores && loading && !data ? <Loading label="Loading scores" /> : error ? <ErrorState message={error} retry={retry} /> : (
        <div className={`pf-page${loading ? ' is-busy' : ''}${sampleOn ? ' pf-sample' : ''}`}>
          {data && data.evaluated < 20 ? <LowData n={data.evaluated} /> : null}
          {data && data.evaluated === 0 ? <Empty title="No scored items in this selection" hint="Try a wider date range." /> : null}
          <SelProvider key={`${sp.get('kind') ?? 'tickets'}${sampleOn ? '-sample' : ''}`}>{data && data.evaluated === 0 ? null : <V3Page />}</SelProvider>
        </div>
      )}
      {bands ? <BandsSheet kind={kind} onClose={() => setBandsOpen(false)} /> : null}
    </>
  )
}

export function Briefing() {
  const { persona } = usePersona()
  if (persona === 'exec') return <ExecDigest />
  if (persona === 'agent') return <AgentTicket />
  // Worker builder / admin has no scores: they land on the Rubric builder (Live is still a work in progress).
  if (!can(persona, 'tab', 'overview')) return can(persona, 'tab', 'rubrics') ? <Builder embedded /> : <Empty title="No scores for this role" hint="Switch to a manager or director to read scores." />
  return <LivePage />
}
