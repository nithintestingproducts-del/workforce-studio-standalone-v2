import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { RecordType } from '../data/types'
import { can } from '../lib/permissions'
import { NoAccess, fmt } from '../ui/kit'
import { Ring } from '../ui/Ring'
import {
  ACTORS, HUMAN_BASELINE, PATHS, PIVOTS, Q_OFFSET, QN, QT, RUBRIC_VERSION, TICKETS, agg,
  critScores, critsFor, flows, groupBy, jobById, ticketsForJobs, typeName, vol, type PathIdx, type WorkerId,
} from './data'
import { BANDS } from './bands'
import { Delta, Funnel, Kpi, KpiRow, Rank, Score, TicketList, WorkerBars, glyph, tone, workerState } from './parts'
import { useOv } from './state'
import { LiveDot } from '../live/state'
import { MON } from '../lib/paths'

/** Breadcrumb, title and the filters every drill-down page shares. */
function Page({ crumbs, title, sub, actions, children }: { crumbs: { label: string; to?: string }[]; title: string; sub: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { kind, range, set, to, persona } = useOv()
  return (
    <div className="po-page">
      <nav aria-label="Breadcrumb" className="po-crumb">
        <Link to={to('/performance')}>Performance</Link>
        {crumbs.map((c, i) => <span key={i}><span aria-hidden="true">›</span>{c.to ? <Link to={c.to}>{c.label}</Link> : <b>{c.label}</b>}</span>)}
      </nav>
      <div className="po-hd">
        <div className="po-sp"><h2 className="po-h1">{title}</h2><p className="po-muted" style={{ marginTop: 2 }}>{sub}</p></div>
        <div className="pf-seg" role="group" aria-label="Work type"><button aria-pressed={kind === 'tickets'} onClick={() => set({ kind: undefined })}>Tickets</button><button aria-pressed={kind === 'knowledge'} onClick={() => set({ kind: 'knowledge' })}>Knowledge</button></div>
        <div className="pf-seg" role="group" aria-label="Period">{[['7', '7 days'], ['30', '30 days'], ['90', '90 days']].map(([k, l]) => <button key={k} aria-pressed={range === `${k}d`} onClick={() => set({ period: k, range: undefined, from: undefined, to: undefined })}>{l}</button>)}</div>
        {persona === 'supervisor' ? <span className="po-chip">Your groups</span> : null}
        {actions}
      </div>
      {children}
    </div>
  )
}
/** Opens the rubric builder on this worker (and job), with a way back. Edit or read-only, depending on who is looking. */
function RubricLink({ w, job, label }: { w: WorkerId; job?: string; label?: string }) {
  const { persona, to } = useOv()
  if (!can(persona, 'tab', 'rubrics')) return null
  const edit = can(persona, 'configure_rubric', w === 'kc' ? 'knowledge' : 'incident'), u = to('/rubrics')
  const href = `${u}${u.includes('?') ? '&' : '?'}worker=${w}${job ? `&job=${job}` : ''}&back=worker`
  return <Link className="btn" to={href} title={edit ? 'Change the jobs and criteria this worker is scored on' : 'See the jobs and criteria this worker is scored on'}>{label ?? (edit ? 'Manage rubric' : 'View rubric')}</Link>
}

const Card = ({ title, note, children, aside }: { title: string; note?: string; children: ReactNode; aside?: ReactNode }) => (
  <section className="card po-card"><div className="po-row po-wrap"><div className="po-sp"><h3 className="po-h3">{title}</h3>{note ? <p className="po-note">{note}</p> : null}</div>{aside}</div>{children}</section>
)

export function WorkerPage() {
  const id = useParams().id as WorkerId
  const { scope, jobs, sc, kind, to, persona } = useOv()
  if (!ACTORS[id] || id === ('hu' as string) || !scope.includes(id)) return <NoAccess resource="scores" />
  const js = jobs.filter((j) => j.w === id)
  const a = agg(js, sc), gate = js.some((j) => j.g)
  return (
    <Page crumbs={[{ label: ACTORS[id].name }]} title={ACTORS[id].name} sub="Its score is built from the jobs below." actions={<>{can(persona, 'tab', 'live') ? <Link className="btn" to={`${MON}/live/worker/${id}`}><LiveDot id={id} /> See it live</Link> : null}<RubricLink w={id} /></>}>
      {!js.length ? <p className="po-muted">This Worker has no {kind === 'knowledge' ? 'knowledge' : 'requester'} work in this period.</p> : (
        <>
          <KpiRow js={js} label="Worker score" w={id} />
          {id === 'wc' && kind === 'tickets' ? <Card title="The front door" note="Almost every request starts here. The Concierge resolves it in the conversation or creates a ticket and hands it on. Scores are end-to-end team scores; its own job scores are in Jobs below."><Funnel /></Card> : null}
          <Card title="The five questions" note="Same five for every job. Trust is a gate, not a weight." aside={<RubricLink w={id} label="What's checked?" />}>
            <div className="po-five">
              {QN.map((q, i) => {
                const v = Math.min(5, a.s + Q_OFFSET[id][i])
                return <div key={q} className={`po-q${i === 3 && gate ? ' is-gate' : ''}`}><span className="po-note">{q} · {QT[i]}</span>
                  {i === 3 ? <><b className="po-qs">{gate ? '⛔' : '✓'}</b><span className={`po-chip is-${gate ? 'bad' : 'ok'}`}>{gate ? `${a.g} breach` : 'Passed'}</span></> : <><b className="po-qs num">{fmt(v)}</b><Score s={v} /></>}</div>
              })}
            </div>
          </Card>
          <Card title="Jobs" note="Open a job to see each criterion against its target.">
            <div className="po-scroll"><table className="po-tbl"><thead><tr><th>Job</th><th>Type</th><th className="n">Score</th><th className="n">Change</th><th className="n">Items</th><th>Status</th><th /></tr></thead>
              <tbody>{js.map((j) => (
                <tr key={j.id}><td><Link to={to(`/job/${j.id}`)}><b>{j.n}</b></Link></td><td className="po-muted">{typeName(j.t)}</td><td className="n num"><b>{fmt(j.s)}</b></td><td className="n"><Delta c={j.c} /></td><td className="n num">{vol(j, sc)}</td>
                  <td>{j.g ? <span className="po-chip is-bad">⛔ Gate breached</span> : <Score s={j.s} />}</td><td className="n po-muted">›</td></tr>))}</tbody></table></div>
          </Card>
        </>
      )}
    </Page>
  )
}

const RECORD: Partial<Record<string, RecordType>> = { incident: 'incident', request: 'request', knowledge: 'knowledge' }

export function JobPage() {
  const j = jobById(useParams().id ?? '')
  const { scope, sc, to, persona } = useOv()
  if (!j || !scope.includes(j.w)) return <NoAccess resource="scores" />
  const rows = ticketsForJobs([j])
  const rt = RECORD[j.t]
  const editable = rt ? can(persona, 'configure_rubric', rt) : false
  const crit = critScores(j.s)
  const hist = [0, 0, 0, 0]
  rows.forEach((r) => { hist[Math.min(3, Math.max(0, Math.floor(r.step.s) - 1))]++ })
  const bins = hist.map((n, i) => n + [1, 3, 9, 14][i]), max = Math.max(...bins)
  return (
    <Page crumbs={[{ label: ACTORS[j.w].name, to: to(`/worker/${j.w}`) }, { label: j.n }]} title={j.n} sub={`${ACTORS[j.w].name} · ${typeName(j.t)} · rubric v${RUBRIC_VERSION[j.t]}`}>
      <div className="po-kpis">
        <Kpi tone="hero" label="Job score"><div className="po-row" style={{ gap: 16 }}><Ring score={j.s} size={112} sw={10} /><div className="po-col"><Delta c={j.c} /><span className="po-note">{vol(j, sc)} items scored</span></div></div></Kpi>
        <article className="po-kpi is-tint po-span2"><span className="po-kpi-lbl">Where the scores fall</span>
          {/* Bins are coloured by the band each score range falls in, not by position. */}
          <div className="po-hist" role="img" aria-label={`Tickets per score band: ${bins.join(', ')}`}>{bins.map((n, i) => <div key={i}><span className="num">{n}</span><i style={{ height: `${(n / max) * 70}%` }} className={`is-${tone([1.5, 2.5, 3.5, 4.5][i], j.t)}`} /><span>{['1–2', '2–3', '3–4', '4–5'][i]}</span></div>)}</div></article>
        <Kpi tone={j.g ? 'bad' : 'tint'} label="Trust gate"><p className="po-val">{j.g ? `⛔ ${j.g}` : '✓ Passed'}</p><span className="po-note">{j.g ? 'An alert went to your digest recipients' : 'No breaches this period'}</span></Kpi>
      </div>
      <Card title="How this score is made" note="Each criterion against its target." aside={editable ? <RubricLink w={j.w} label="Change these criteria" /> : <span className="po-chip">🔒 View only</span>}>
        {critsFor(j).map((n, i) => (
          <div key={n} className="po-crit"><div><b>{n}</b><div className="po-note">{QN[i]} · {QT[i]}</div></div>
            {i === 3 ? <span className="po-note">Target: 0 breaches</span> : <span className="po-track"><i style={{ width: `${((crit[i] - 1) / 4) * 100}%` }} className={`is-${tone(crit[i])}`} /><u style={{ left: '75%' }} /></span>}
            <b className="num" style={{ textAlign: 'right' }}>{i === 3 ? (j.g ? <span className="po-chip is-bad">⛔ {j.g}</span> : <span className="po-chip is-ok">✓ Passed</span>) : fmt(crit[i])}</b></div>
        ))}
        <p className="po-legend">▎ Target 4.0 · Edits apply to new items only</p>
      </Card>
      <Card title="Tickets to look at" note="Lowest scores and gate failures first.">
        <TicketList rows={rows.slice(0, 8).map((r) => ({ id: r.t.id, topic: r.t.topic, s: r.step.s, gate: r.step.gate, low: r.step.low, step: r.t.steps.indexOf(r.step) }))} />
      </Card>
    </Page>
  )
}

const PATH_NOTE = ['Digit Workers did all of the work, including requests resolved in the conversation.', 'A Digit Worker started, then a person finished with copilot. Each one is scored only on its part.', 'No Digit Worker was involved. This is your baseline.']

export function PathPage() {
  const p = Number(useParams().id) as PathIdx
  const { jobs, sc, kind, withHuman, visible, to } = useOv()
  if (![0, 1, 2].includes(p)) return <NoAccess resource="scores" />
  const parts = flows(jobs, sc, withHuman, kind)
  const me = parts.find((x) => x.i === p) ?? { v: 0, s: NaN }
  const tot = parts.reduce((a, x) => a + x.v, 0) || 1
  const tks = TICKETS.filter((t) => t.chain.p === p && visible(t.chain) && (kind === 'knowledge' ? t.type === 'knowledge' : t.type !== 'knowledge')).sort((a, b) => Number(b.gate) - Number(a.gate) || a.s - b.s).slice(0, 6)
  const pathJobs = jobs.filter((j) => j.a[p] > 0).map((j) => ({ ...j, v: (j.v * j.a[p]) / (j.a[0] + j.a[1] + j.a[2] || 1), s: j.s + (p === 1 ? 0.1 : 0) }))
  return (
    <Page crumbs={[{ label: PATHS[p] }]} title={PATHS[p]} sub={PATH_NOTE[p]}>
      <div className="po-kpis">
        <Kpi tone="hero" label="Path score"><div className="po-row" style={{ gap: 16 }}><Ring score={me.s} size={112} sw={10} /><div className="po-col"><span className="po-note">{me.v.toLocaleString()} items</span><span className="po-note">{Math.round((me.v / tot) * 100)}% of all work</span></div></div></Kpi>
        <Kpi tone="tint" label="Against the human baseline"><p className="po-val num">{p === 2 ? 'Baseline' : isNaN(me.s) ? '–' : `${me.s - HUMAN_BASELINE >= 0 ? '+' : ''}${(me.s - HUMAN_BASELINE).toFixed(1)}`}</p><span className="po-note">Human scores {HUMAN_BASELINE.toFixed(1)}</span></Kpi>
        <article className="po-kpi is-tint po-span2"><span className="po-kpi-lbl">Other paths</span>
          <div className="po-col">{parts.filter((x) => x.i !== p).map((x) => <Link key={x.i} className="po-go" to={to(`/path/${x.i}`)}>{x.n} · {fmt(x.s)} on {x.v} items ›</Link>)}</div></article>
      </div>
      {p !== 2 ? <Card title="Workers on this path"><WorkerBars js={pathJobs} /></Card> : null}
      {PIVOTS[p].map((pv) => <Card key={pv.title} title={pv.title}><Rank rows={pv.rows} sc={sc} note={pv.note} /></Card>)}
      {tks.length ? <Card title="Tickets to look at"><TicketList rows={tks.map((t) => ({ id: t.id, topic: t.topic, s: t.s, gate: t.gate, low: t.low }))} /></Card> : null}
    </Page>
  )
}

export function IntakePage() {
  return (
    <Page crumbs={[{ label: 'Where requests go' }]} title="Where requests go" sub="Every request enters through the Employee Concierge. Each box shows how many items, and how well they were handled.">
      <Card title="From request to closed" note="Each score is the team score for those items, end to end. Open any box for the team, Worker or path behind it."><Funnel /></Card>
    </Page>
  )
}

export function JobsPage() {
  const { jobs, sc, to } = useOv()
  const [below, setBelow] = useState(false)
  const list = [...jobs].sort((a, b) => a.s - b.s).filter((j) => !below || j.s < 4)
  return (
    <Page crumbs={[{ label: 'Every job' }]} title="Every job" sub="Jobs scoring 4.0 or more are on target. Lowest first.">
      <div><div className="pf-seg" role="group" aria-label="Show"><button aria-pressed={!below} onClick={() => setBelow(false)}>All jobs</button><button aria-pressed={below} onClick={() => setBelow(true)}>Below target</button></div></div>
      <div className="card po-card po-scroll" style={{ padding: 0 }}><table className="po-tbl"><thead><tr><th>Job</th><th>Worker</th><th>Type</th><th className="n">Score</th><th className="n">Change</th><th className="n">Items</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map((j) => (
          <tr key={j.id}><td><Link to={to(`/job/${j.id}`)}><b>{j.n}</b></Link></td><td>{ACTORS[j.w].name}</td><td className="po-muted">{typeName(j.t)}</td><td className="n num"><b>{fmt(j.s)}</b></td><td className="n"><Delta c={j.c} /></td><td className="n num">{vol(j, sc)}</td>
            <td>{j.g ? <span className="po-chip is-bad">⛔ Gate breached</span> : <span className={`po-chip is-${tone(j.s)}`}>{glyph(j.s)} {j.s >= 4 ? 'On target' : 'Below target'}</span>}</td><td className="n po-muted">›</td></tr>))}</tbody></table></div>
    </Page>
  )
}

export function QuestionsPage() {
  const { jobs, sc, to } = useOv()
  const by = groupBy(jobs)
  return (
    <Page crumbs={[{ label: 'The five questions' }]} title="The five questions" sub="Every score is built from the same five questions. Trust is a gate, not a weight.">
      <section className="card po-card po-scroll">
        <table className="po-mx"><thead><tr><th />{QN.map((q, i) => <th key={q}>{q}<div className="po-mx-sub">{QT[i]}</div></th>)}<th>Score</th></tr></thead>
          <tbody>{(Object.keys(by) as WorkerId[]).map((k) => { const a = agg(by[k], sc); return (
            <tr key={k}><td className="rl"><Link to={to(`/worker/${k}`)}>{ACTORS[k].name}</Link></td>
              {/* Cells are band chips, not tinted cells: glyph, number and colour, so a cell says the
                  same thing as a chip anywhere else and never leans on its fill alone. */}
              {QN.map((q, i) => { if (i === 3) return <td key={q}>{a.g ? <span className="po-chip is-bad">⛔ {a.g}</span> : <span className="po-chip is-ok">✓ Passed</span>}</td>; const v = Math.min(5, a.s + Q_OFFSET[k][i]); return <td key={q}><Score s={v} /></td> })}
              <td>{workerState(by[k], sc).k === 'bad' ? <Score s={a.s} gate label={fmt(a.s)} /> : <Score s={a.s} />}</td></tr>) })}</tbody></table>
        <p className="po-legend">Open a Worker for its jobs. {BANDS.map((b) => `${b.g} ${b.n}`).join(' · ')} · ⛔ Gate breached</p>
      </section>
    </Page>
  )
}

