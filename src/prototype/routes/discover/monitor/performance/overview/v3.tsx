import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Banner, Icon, Popover } from '@freshworks/dew-components'
import { usePlan } from '../rubric/plan'
import { HUMAN, agg, flows, type Job, type TypeId } from './data'
import { BANDS, bandIdx, limitsOf, useBands } from './bands'
import { Score, bandName, below } from './parts'
import { Card, Segmented } from '../../../../../components/ui'
import { confidence } from './insights'
import { TrendChart } from './charts'
import { addDays, fmtRange, usePerfPeriod, type Range } from './periods'
import { InfoPopover, METRIC_ARTICLES } from '../../../economics/InfoPopover'
import { rubricSeed, spread, useRubric, useSavedScope } from './rubricScores'
import { fmtRunDate, runPlan } from '../rubric/qa'
import type { QCategory } from '../rubric/qa'
import { Figures, GoodBad, type Note } from './GoodBad'
import { actorReason, actorsOf, pickActor } from './actors'
import { NoSummary } from './NoSummary'
import { useOv } from './state'
import { useRunMode, MIN_TICKETS } from './runs'
import { useNavigate } from 'react-router-dom'
import { dwChange, linesFor, type Bucket, type Row } from './workView'
import './v3.css'

/** The three paths, named as Monitor names them, so a ticket keeps one name from Monitor to here. */
const PATH = [
  { n: 'Autonomous', c: 'var(--ch-0)' },
  { n: 'Human assisted', c: 'var(--ch-2)' },
  { n: 'Human only', c: 'var(--ch-4)' },
]
const BAND_TONE = ['var(--po-warn)', 'var(--pf-brand)', 'var(--po-ok)']

interface Path { i: number; v: number; s: number; bands: [number, number, number] }

/** A repeatable nudge for one picked day (-0.3 to +0.3), so a single day shows its own score instead of the range average. A longer range averages the days out, so it gets none. */
function dayShift(range: Range): number {
  if (+range.from !== +range.to) return 0
  const n = Math.floor(+range.to / 864e5), x = Math.sin(n * 12.9898) * 43758.5453
  return (x - Math.floor(x) - 0.5) * 0.6
}

/** Everything V3 reads: the tickets in view, how each path ended and scored, and how its tickets fall into the bands. No score is ever kept per Digital Worker. */
export function useTickets() {
  const { jobs, sc, kind, wt, withHuman } = useOv()
  const [plan] = usePlan()
  const per = usePerfPeriod()
  const adj = dayShift(per.range)
  // Only the human run is done: no Digital Worker has worked a ticket, so Autonomous and Human assisted have nothing to score.
  const [rm] = useRunMode()
  const enabled = rm.mode === 'enabled' && kind === 'tickets'
  const human = (rm.mode === 'human' || enabled) && kind === 'tickets'
  useBands()
  const t: TypeId | undefined = kind === 'knowledge' ? 'knowledge' : wt === 'all' ? undefined : wt
  const js = jobs.filter((j) => !t || j.t === t)
  const [lo, hi] = limitsOf(t)
  const add = (p: Path, n: number, s: number) => {
    s = Math.min(5, Math.max(1, s + adj))
    const a = below(s, lo), b = below(s, hi)
    p.v += n; p.s += n * s; p.bands[0] += n * a; p.bands[1] += n * (b - a); p.bands[2] += n * (1 - b)
  }
  const paths: Path[] = [0, 1, 2].map((i) => ({ i, v: 0, s: 0, bands: [0, 0, 0] }))
  if (!human) js.forEach((j: Job) => {
    const k = (Math.round(j.v * sc) / j.v) || 0
    add(paths[0], j.a[0] * k, j.s)
    add(paths[1], j.a[1] * k, j.s + 0.1)
  })
  if ((withHuman || human) && kind === 'tickets') Object.entries(HUMAN).filter(([ty]) => !t || ty === t).forEach(([, h]) => add(paths[2], Math.round(h!.v * sc), h!.s))
  // Pro scores autonomous work only.
  const shown = paths.filter((p) => p.v >= 1 && (plan === 'enterprise' || p.i === 0 || human)).map((p) => ({ ...p, s: p.s / p.v }))
  // Human only is scored like the other paths, so it counts in the total and in the overall score.
  const total = shown.reduce((n, p) => n + p.v, 0)
  const locked = human ? (plan === 'enterprise' ? [0, 1] : [0]) : []
  const all = agg(js, sc)
  const overall = shown.some((p) => p.i === 2) && total ? shown.reduce((n, p) => n + p.v * p.s, 0) / total : Math.min(5, Math.max(1, all.s + adj))
  return { enabled, js, t, lo, hi, paths: shown, locked, scored: shown, total, overall, kind, wt, sc }
}

/** When the next scheduled run is, as a date: "Sun, Nov 30" style, from the saved schedule. */
function useNextRun() { return fmtRunDate(runPlan(useSavedScope()).next) }

/** One point per day for a short range, per week for a longer one, per month beyond. The chart covers the range that is picked, not a fixed number of weeks. */
function periodBuckets(range: Range): { buckets: Bucket[]; step: number } {
  const days = Math.round((+range.to - +range.from) / 864e5) + 1, step = days <= 14 ? 1 : days <= 90 ? 7 : 30, out: Bucket[] = []
  for (let f = range.from; f <= range.to; f = addDays(f, step)) { const t = addDays(f, step - 1); out.push({ from: f, to: t > range.to ? range.to : t }) }
  return { buckets: out, step }
}

/** Which periods had no run or no tickets. A few, never the first or the last, the same every time for the same dates. */
function missedPeriods(bs: Bucket[], latest: boolean): boolean[] {
  const n = bs.length
  // The latest run is the one the page opens on, and it ran. Earlier runs and long ranges can hold a miss.
  if (latest || n < 6) return bs.map(() => false)
  const h = (i: number) => { const x = Math.sin((+bs[i].from / 864e5) * 12.9898) * 43758.5453; return x - Math.floor(x) }
  // A short range misses at most one period, so the line stays readable.
  const most = Math.max(1, Math.floor(n / 6))
  const out = bs.map(() => false)
  bs.map((_, i) => i).filter((i) => i > 0 && i < n - 1 && h(i) < 0.15).slice(0, most).forEach((i) => { out[i] = true })
  if (!out.some(Boolean)) out[Math.round(n * 0.55)] = true
  return out
}

/** The band name on the score card, as a button: it says where the band's edges are, and where to move them. */
function BandLabel({ score, t }: { score: number; t?: TypeId }) {
  const [lo, hi] = limitsOf(t), i = bandIdx(score, t)
  const rows = [
    { n: BANDS[0].n, r: `below ${lo.toFixed(1)}`, c: BAND_TONE[0] },
    { n: BANDS[1].n, r: `${lo.toFixed(1)} to ${(Math.round((hi - 0.1) * 10) / 10).toFixed(1)}`, c: BAND_TONE[1] },
    { n: BANDS[2].n, r: `${hi.toFixed(1)} and up`, c: BAND_TONE[2] },
  ]
  return (
    <Popover mode="click" placement="bottom-start" showArrow>
      <Popover.Trigger asChild>
        <button type="button" className="v3-bandbtn" aria-label={`${bandName(score, t)}. What the score bands are`}>{bandName(score, t)}</button>
      </Popover.Trigger>
      <Popover.Content showArrow>
        <div className="proto"><div className="v3-bandpop">
          <p className="v3-bp-t">Score bands</p>
          {rows.map((x, k) => <div key={x.n} className={`v3-bp-r${k === i ? ' is-here' : ''}`}><span>{x.n}{k === i ? <em>you are here</em> : null}</span><b className="num">{x.r}</b></div>)}
          <p className="v3-bp-n">These ranges come from the score bands you set.</p>
          <button type="button" className="v3-link" onClick={() => window.dispatchEvent(new Event('perf:open-bands'))}>Edit score bands ›</button>
        </div></div>
      </Popover.Content>
    </Popover>
  )
}

/** A and B in one container: the score and where it stands against target on the left, its trend for the picked dates on the right. Kept plain: ink for the number, green for the band, nothing else coloured. */
function ScoreCard({ d, onMetric, onPath }: { d: ReturnType<typeof useTickets>; onMetric: (id: string) => void; onPath: (i: number) => void }) {
  const { set } = useOv()
  const { cats } = useRubric(d.kind)
  const per = usePerfPeriod()
  const ch = dwChange(flows(d.js, d.sc, false, d.kind)), r = ch === null ? null : Math.round(ch * 10) / 10
  const conf = confidence(d.js, d.sc)
  const notScored = conf.low + conf.failed
  // The change is against the run before, named by the rubric's schedule. A custom range has no run behind it, so it says how many days it was set against.
  const vs = per.summary ? `vs previous ${per.cadence === '1d' ? 'day' : per.cadence === '1w' ? 'week' : 'month'}` : `vs previous ${per.days} days`
  const unitName = d.kind === 'knowledge' ? 'articles' : 'tickets'
  const weak = [...spread(cats, d.overall, rubricSeed(null, d.wt, d.kind))].sort((a, b) => a.s - b.s)[0]
  const wp = [...d.scored].sort((a, b) => a.s - b.s)[0]
  const band = bandIdx(d.overall, d.t)
  const { buckets, step } = useMemo(() => periodBuckets(per.range), [per.range])
  // The card is named for what it scores: tickets or knowledge.
  const name = d.kind === 'knowledge' ? 'Knowledge quality score' : 'Ticket quality score'
  const row: Row = { id: 'overall', n: name, c: 'var(--pf-brand)', s: d.overall, v: d.total, d: 0.2, dm: 0.2 }
  const span = { days: step === 1 ? 7 : step === 7 ? 30 : 120, range: { from: buckets[0].from, to: buckets[buckets.length - 1].to }, prev: per.prev, label: per.label, name: per.label, prevLabel: per.prevLabel }
  const unit = step === 1 ? 'day' : step === 7 ? 'week' : 'month'
  // A run that failed or found no tickets leaves a break in the line, never a zero. These periods are example misses.
  const isLatest = +per.range.from === +per.latest.from && +per.range.to === +per.latest.to
  const missed = useMemo(() => missedPeriods(buckets, isLatest), [buckets, isLatest])
  return (
    <section className="v3-card v3-scorecard" aria-label={name}>
      <div className="v3-sc-l">
        <span className="v3-eyebrow">{name}
          <InfoPopover mode="click" label={`How the ${name.toLowerCase()} is calculated`} title={`How the ${name.toLowerCase()} is calculated`} href={METRIC_ARTICLES.ticketScore}>
            {d.kind === 'knowledge' ? (
              <ul>
                <li>Each article is scored against your knowledge rubric. Every rubric is answered Met or Failed.</li>
                <li>Rubrics add up by weight into categories, and the categories into a score from 1 to 5 for that article.</li>
                <li>A broken rule scores the article 1, whatever else it got.</li>
                <li>Tickets are scored separately, with their own rubric.</li>
                <li>The knowledge quality score is the average of every article scored in these dates. Articles that could not be scored are left out.</li>
              </ul>
            ) : (
              <ul>
                <li>Each ticket is scored against your rubric. Every rubric is answered Met or Failed.</li>
                <li>Rubrics add up by weight into categories, and the categories into a score from 1 to 5 for that ticket.</li>
                <li>A broken rule scores the ticket 1, whatever else it got.</li>
                <li>Knowledge is scored separately, with its own rubric.</li>
                <li>The ticket quality score is the average of every ticket scored in these dates. Only Resolved and Closed tickets are considered. Tickets that could not be scored are left out.</li>
              </ul>
            )}
          </InfoPopover>
        </span>
        <div className={`v3-score is-${BANDS[band].k}`}><b className="num">{Number.isNaN(d.overall) ? '–' : d.overall.toFixed(1)}</b><span>/ 5</span><BandLabel score={d.overall} t={d.t} /></div>
        {r === null ? null : <span className={`v3-chg${r > 0 ? ' is-up' : r < 0 ? ' is-down' : ''}`}><b className="num">{r > 0 ? '▲ +' : r < 0 ? '▼ −' : ''}{Math.abs(r).toFixed(1)}</b> {vs}</span>}
        <dl className="v3-facts">
          {weak ? <div><dt>Weakest category</dt><dd><button type="button" className="v3-fact" onClick={() => onMetric(weak.c.id)} aria-label={`Weakest category: ${weak.c.name}, ${weak.s.toFixed(1)}. Show its rubrics`}>{weak.c.name} <span className="num">{weak.s.toFixed(1)}</span><i aria-hidden="true">›</i></button></dd></div> : null}
          {wp && d.paths.length > 1 ? <div><dt>Weakest path</dt><dd><button type="button" className="v3-fact" onClick={() => onPath(wp.i)} aria-label={`Weakest path: ${PATH[wp.i].n}, ${wp.s.toFixed(1)}. Show how its tickets scored`}>{PATH[wp.i].n} <span className="num">{wp.s.toFixed(1)}</span><i aria-hidden="true">›</i></button></dd></div> : null}
        </dl>
        {/* Scored and not scored, in one plain style. */}
        <ul className="v3-meta">
          <li><b className="num">{d.total.toLocaleString()}</b> {unitName} scored</li>
          {notScored > 0 ? <li><button type="button" className="v3-meta-btn" onClick={() => set({ why: 'conf' })} aria-label={`${notScored} ${unitName} not scored. Review them`}><b className="num">{notScored.toLocaleString()}</b> not scored ›</button></li> : null}
        </ul>
      </div>
      <div className="v3-sc-r">
        <div className="v3-head"><h3>Score trend</h3></div>
        <TrendChart legend={false} height={248} missed={missed} lines={linesFor([row], buckets, span, 'none')} buckets={buckets} cmp="none" human={null} gap={false} target={d.hi} avg={Number.isNaN(d.overall) ? undefined : d.overall} label={`${name} per ${unit}, ${fmtRange(per.range)}`} pick={null} onPick={() => undefined} />
      </div>
    </section>
  )
}

/** What is going well and what needs attention on the flow card, worked out from the same scores as the nodes below it. */
function flowNotes(d: ReturnType<typeof useTickets>, cats: QCategory[], focus: number | null, bands: [number, number, number], of: number): { good: Note; bad: Note; s: number } | null {
  const p = focus !== null ? d.paths.find((x) => x.i === focus) ?? null : null
  const s = p ? p.s : d.overall
  const cs = [...spread(cats, s, rubricSeed(focus, d.wt, d.kind))].sort((x, y) => x.s - y.s)
  const weakC = cs[0], strongC = cs[cs.length - 1]
  if (!weakC || !strongC || Number.isNaN(s)) return null
  const pct = (n: number) => `${Math.round((n / (of || 1)) * 100)}%`
  const unit = d.kind === 'knowledge' ? 'articles' : 'tickets'
  // Who is responsible: a Digital Worker for Autonomous work, an agent group for Human assisted and Human only, and the path's own for All scored.
  const who = (path: number | null, good: boolean, ps: number, pv: number): { note: [string, string] | null } => {
    const seed = rubricSeed(path, d.wt, d.kind), a = pickActor(actorsOf(path, d.kind, cats, ps, pv, seed), good)
    return { note: a ? ['', actorReason(a, cats, seed, good, unit)] : null }
  }
  const ranked = focus === null && d.paths.length > 1 ? [...d.scored].sort((x, y) => x.s - y.s) : []
  if (ranked.length > 1) {
    const hi = ranked[ranked.length - 1], lo = ranked[0], g = who(hi.i, true, hi.s, hi.v).note, b = who(lo.i, false, lo.s, lo.v).note
    return { s,
      good: [`${PATH[hi.i].n} leads`, g ? g[1] : `${PATH[hi.i].n} leads. It handled ${Math.round((hi.v / (d.total || 1)) * 100)}% of ${unit} and averages ${hi.s.toFixed(1)}.`],
      bad: [`${PATH[lo.i].n} needs attention`, b ? b[1] : `${PATH[lo.i].n} scored lowest, averaging ${lo.s.toFixed(1)}.`] }
  }
  const g = who(focus, true, s, of).note, b = who(focus, false, s, of).note
  return { s,
    good: [`${strongC.c.name} is strongest`, g ? g[1] : `${pct(bands[2])} of ${unit} reached the target. ${strongC.c.name} is the strongest category at ${strongC.s.toFixed(1)}.`],
    bad: [`${weakC.c.name} holds it back`, b ? b[1] : `${pct(bands[0])} of ${unit} need improvement. ${weakC.c.name} is the weakest category at ${weakC.s.toFixed(1)}.`] }
}

/** C: from how a ticket ended (the path Monitor shows) to the band its score fell in, with a written line for each band. A path can be picked to focus the page on it. */
function PathFlow({ d, focus, weak, onFocus }: { d: ReturnType<typeof useTickets>; focus: number | null; weak: number | null; onFocus: (i: number | null) => void }) {
  const { set } = useOv()
  const nav = useNavigate()
  const { cats } = useRubric(d.kind)
  const per = usePerfPeriod()
  const next = useNextRun()
  // The bands on the right are for the path picked, or every scored path when none is.
  const sel = focus !== null ? d.paths.find((p) => p.i === focus) ?? null : null
  const bandTotal = sel ? sel.bands : ([0, 1, 2].map((b) => d.scored.reduce((n, p) => n + p.bands[b], 0)) as [number, number, number])
  const of = sel ? sel.v : d.total
  const max = Math.max(1, ...d.paths.flatMap((p) => p.bands))
  const pc = (n: number) => `${Math.round((n / (d.total || 1)) * 100)}%`
  const pcOf = (n: number) => `${Math.round((n / (of || 1)) * 100)}%`
  const notes = flowNotes(d, cats, focus, bandTotal, of)
  const open = (fl: number | null, bd?: number) => set({ rc: `${fl ?? 'a'}.${d.wt}`, bd: bd === undefined ? undefined : String(bd) })
  // The path cards are as tall as what is in them, so the lines are drawn from where the cards really are, and again when they change size.
  const flowRef = useRef<HTMLDivElement>(null)
  const [geo, setGeo] = useState<{ w: number; h: number; items: { k: string; d: string; sw: number; b: number; dim: boolean }[] }>({ w: 0, h: 0, items: [] })
  const measure = useCallback(() => {
    const flow = flowRef.current
    if (!flow || !flow.clientWidth) return
    const fr = flow.getBoundingClientRect(), pn = flow.querySelectorAll<HTMLElement>('[data-pn]'), bn = flow.querySelectorAll<HTMLElement>('[data-bn]')
    const items: { k: string; d: string; sw: number; b: number; dim: boolean }[] = []
    d.paths.forEach((p, pi) => p.bands.forEach((n, b) => {
      const pr = pn[pi]?.getBoundingClientRect(), br = bn[b]?.getBoundingClientRect()
      if (!pr || !br || n < 0.5) return
      const y1 = pr.top - fr.top + (Math.min(pr.height, 92) * (b + 1)) / 4, y2 = br.top - fr.top + (br.height * (pi + 1)) / (d.paths.length + 1), x1 = pr.right - fr.left, x2 = br.left - fr.left, m = (x1 + x2) / 2
      items.push({ k: `${p.i}-${b}`, d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`, sw: Math.max(3, (n / max) * 28), b, dim: focus !== null && focus !== p.i })
    }))
    setGeo({ w: flow.clientWidth, h: flow.clientHeight, items })
  }, [d.paths, focus, max])
  useLayoutEffect(() => {
    measure()
    const flow = flowRef.current
    if (!flow || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(flow)
    flow.querySelectorAll('[data-pn]').forEach((n) => ro.observe(n))
    return () => ro.disconnect()
  }, [measure, notes?.good[0], notes?.bad[0]])
  return (
    <section id="v3-flow" className="v3-part" aria-labelledby="v3-flow-h">
      <div className="v3-sechead v3-titlebar">
        <div className="v3-head"><h3 id="v3-flow-h">How tickets ended, and how they scored</h3></div>
        <div className="v3-sw">
          <Segmented size="mini" label="Show the score of" value={focus === null ? 'all' : String(focus)} onChange={(id) => onFocus(id === 'all' ? null : Number(id))}
            options={[{ id: 'all', label: 'All scored' }, ...d.paths.map((p) => ({ id: String(p.i), label: PATH[p.i].n }))]} />
        </div>
      </div>
      <div className="v3-flowscroll">
        <div className="v3-flow" ref={flowRef}>
          <span className="v3-col">How it ended</span><span className="v3-col is-r">{sel ? `Why ${PATH[sel.i].n} tickets scored that way` : 'Why all scored tickets scored that way'}</span>
          <svg className="v3-bands" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`} aria-hidden="true">
            {geo.items.map((it) => <path key={it.k} d={it.d} fill="none" stroke={BAND_TONE[it.b]} strokeOpacity={it.dim ? 0.05 : 0.22} strokeWidth={it.sw} strokeLinecap="round" />)}
          </svg>
          <div className="v3-lcol">
            {d.locked.map((i) => (
              <div key={`l${i}`} className="v3-node is-path is-locked">
                <div className="v3-nrow"><span className="v3-nt">{PATH[i].n}</span><span className="v3-lock-tag">Not scored</span></div>
                {d.enabled ? <p className="v3-lock-wait"><svg className="v3-clock" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg><span>Digital Worker is on. Scores start at the next run, <b>{next}</b>.</span></p> : <button type="button" className="v3-lock-go" onClick={() => nav('/discover/roster')}><svg className="v3-warn" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 2.2 14.5 13.5h-13z" fill="currentColor" fillOpacity=".16" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /><path d="M8 6.4v3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="8" cy="11.6" r=".9" fill="currentColor" /></svg>Enable a Digital Worker<i aria-hidden="true">›</i></button>}
              </div>
            ))}
            {d.paths.map((p) => (
              <div key={p.i} data-pn className={`v3-node is-path${focus === p.i ? ' is-sel' : ''}${focus !== null && focus !== p.i ? ' is-dim' : ''}`} onClick={() => onFocus(focus === p.i ? null : p.i)}>
                <div className="v3-nrow">
                  <button type="button" className="v3-nt v3-nsel" aria-pressed={focus === p.i} onClick={(e) => { e.stopPropagation(); onFocus(focus === p.i ? null : p.i) }}>{PATH[p.i].n}{weak === p.i ? <span className="v3-weak">Weakest</span> : null}</button>
                  <Score s={p.s} t={d.t} />
                </div>
                <div className="v3-nrow">
                  <span className="v3-nv"><b className="num">{Math.round(p.v).toLocaleString()}</b><span>tickets · {pc(p.v)}</span></span>
                  <button type="button" className="v3-link v3-see" onClick={(e) => { e.stopPropagation(); open(p.i) }} aria-label={`See why for ${PATH[p.i].n}`}>See why ›</button>
                </div>
                {focus === p.i && !d.locked.length ? (per.summary ? (notes ? <GoodBad stack label={`Summary of ${PATH[p.i].n} tickets`} good={notes.good} bad={notes.bad} /> : null) : <NoSummary compact />) : null}
              </div>
            ))}
          </div>
          <div />
          <div className="v3-rcol">
            {[0, 1, 2].map((b) => (
              <div key={b} data-bn className={`v3-node is-band is-${BANDS[b].k}`}>
                <span className="v3-nt"><i style={{ background: BAND_TONE[b] }} />{BANDS[b].n}<small>{b === 0 ? `below ${d.lo.toFixed(1)}` : b === 1 ? `${d.lo.toFixed(1)} to ${d.hi.toFixed(1)}` : `${d.hi.toFixed(1)} and up`}</small></span>
                <div className="v3-nrow">
                  <span className="v3-nv"><b className="num">{Math.round(bandTotal[b]).toLocaleString()}</b><span>tickets ({pcOf(bandTotal[b])})</span></span>
                  <button type="button" className="v3-link v3-see" onClick={() => open(focus, b)} aria-label={`See why for ${BANDS[b].n} tickets`}>See why ›</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/** D: score by category. Each category is one bar on the 1 to 5 scale with the target marked across them, weakest first, with its weight. Rubrics stay out of sight until a category is picked; its three weakest open on the right. */
function Why({ d, focus, sel, setSel }: { d: ReturnType<typeof useTickets>; focus: number | null; sel: string | null; setSel: (id: string | null) => void }) {
  const { set } = useOv()
  const { cats } = useRubric(d.kind)
  const p = focus !== null ? d.paths.find((x) => x.i === focus) : null
  const base = p ?? { i: null as number | null, v: d.total, s: d.overall }
  const cs = [...spread(cats, base.s, rubricSeed(base.i, d.wt, d.kind))].sort((a, b) => a.s - b.s)
  const W = cs.reduce((n, c) => n + c.w, 0) || 1
  const under = (c: { s: number }) => Math.max(0, d.hi - c.s)
  const tgt = `${(d.hi / 5) * 100}%`
  const open = cs.find((c) => c.c.id === sel) ?? null
  const rubs = open ? open.rs.map((x) => {
    const met = Math.round(Math.max(0, Math.min(1, (x.s - 1) / 4)) * 100)
    return { r: x.r, met, failed: Math.round(((100 - met) / 100) * base.v) }
  }).sort((a, b) => a.met - b.met).slice(0, 3) : []
  const pick = (id: string) => setSel(sel === id ? null : id)
  return (
    <section id="v3-why" className="v3-part" aria-labelledby="v3-why-h">
      <div className="v3-sechead is-inline"><div className="v3-head"><h3 id="v3-why-h">Score by category{p ? ` · ${PATH[p.i].n}` : ''}</h3></div></div>
      <div className={`v3-why${open ? ' is-open' : ''}`}>
        <div className="v3-gapcol">
          <div className="v3-bul" role="list">
            <div className="v3-bul-ax" aria-hidden="true"><span /><span className="v3-axis">{[0, 1, 2, 3, 4, 5].map((n) => <em key={n} className="is-n" style={{ left: `${(n / 5) * 100}%` }}>{n}</em>)}<em style={{ left: tgt }} className="is-t">Target {d.hi.toFixed(1)}</em></span><span /><span /></div>
            {cs.map((c, i) => (
              <button key={c.c.id} type="button" role="listitem" className={`v3-bul-row ${under(c) > 0 ? 'is-under' : 'is-met'}${sel === c.c.id ? ' is-sel' : ''}`} aria-pressed={sel === c.c.id} aria-expanded={sel === c.c.id} onClick={() => pick(c.c.id)}
                aria-label={`${c.c.name}, score ${c.s.toFixed(1)} of 5, target ${d.hi.toFixed(1)}, ${Math.round((c.w / W) * 100)}% weight`}>
                <span className="v3-mn"><b>{c.c.name}</b>{i === 0 ? <span className="v3-tag">Weakest</span> : null}<small>{Math.round((c.w / W) * 100)}% weight · <span className="v3-st">{under(c) > 0 ? `${under(c).toFixed(1)} under target` : 'On target'}</span></small></span>
                <span className="v3-track" aria-hidden="true">{under(c) > 0 ? <u style={{ left: `${(c.s / 5) * 100}%`, width: `${(under(c) / 5) * 100}%` }} /> : null}<i style={{ width: `${(c.s / 5) * 100}%` }} /><em style={{ left: tgt }} /></span>
                <span className="v3-ms num">{c.s.toFixed(1)}<small> / 5</small></span>
                <svg className="v3-chev" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            ))}
          </div>
        </div>
        {open ? (
          <div className="v3-rpanel">
            <div className="v3-rhd"><div className="v3-head"><h4>{open.c.name}</h4><p>Weakest rubrics</p></div><button type="button" className="v3-x" onClick={() => setSel(null)} aria-label="Hide rubrics">×</button></div>
            {rubs.map((x) => (
              <div key={x.r.id} className="v3-rub">
                <div className="v3-rt"><b>{x.r.name}</b><button type="button" className="v3-link" onClick={() => set({ rc: `${base.i ?? 'a'}.${d.wt}.${open.c.id}` })}>{x.failed.toLocaleString()} failed ›</button></div>
                <span className="v3-meter" role="img" aria-label={`${x.met}% met, ${100 - x.met}% failed`}><i style={{ width: `${x.met}%` }} /></span>
                <small><b className="num">{x.met}%</b> met</small>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** Said once, above the page, when part of the range had too few tickets to run: those periods are the breaks in the trend. */
function MissedBanner() {
  const per = usePerfPeriod()
  const isLatest = +per.range.from === +per.latest.from && +per.range.to === +per.latest.to
  const missed = useMemo(() => { const b = periodBuckets(per.range).buckets, m = missedPeriods(b, isLatest); return b.filter((_, i) => m[i]) }, [per.range, isLatest])
  // Closing it holds for this range; another range brings its own.
  const key = `${+per.range.from}-${+per.range.to}`
  const [closed, setClosed] = useState('')
  if (!missed.length || closed === key) return null
  const name = (b: Bucket) => (+b.from === +b.to ? fmtRange({ from: b.from, to: b.to }) : fmtRange(b))
  const shown = missed.slice(0, 3).map(name).join(', ') + (missed.length > 3 ? ` and ${missed.length - 3} more` : '')
  return (
    <div className="v3-missed">
      <Banner onClose={() => setClosed(key)} closeButtonAriaLabel="Close" message={{ variant: 'warning', content: <><strong>Not enough tickets for {missed.length === 1 ? 'one period' : `${missed.length} periods`}.</strong> {shown}: fewer than {MIN_TICKETS} resolved tickets were available, so those periods were not evaluated. They show as a break in the score trend.</> }} />
    </div>
  )
}

/** The summary of the whole run, at the top of the page like Value's: one lead sentence, then what is going well and what needs attention. Written per run, so a custom range has none; with no Digital Worker on there is none either. */
function TopSummary({ d }: { d: ReturnType<typeof useTickets> }) {
  const next = useNextRun()
  const { cats } = useRubric(d.kind)
  const per = usePerfPeriod()
  const nav = useNavigate()
  const bands = [0, 1, 2].map((b) => d.scored.reduce((n, p) => n + p.bands[b], 0)) as [number, number, number]
  const notes = flowNotes(d, cats, null, bands, d.total)
  if (!per.summary) return <NoSummary />
  if (Number.isNaN(d.overall)) return null
  const unit = d.kind === 'knowledge' ? 'articles' : 'tickets'
  const good = notes ? <Figures text={notes.good[1]} /> : null
  const bad = notes ? <Figures text={notes.bad[1]} /> : null
  const both = !d.enabled && !d.locked.length && notes
  const lead = <><b>{d.total.toLocaleString()} {unit}</b> scored this run, averaging <b>{d.overall.toFixed(1)}</b> of 5.</>
  const other = d.enabled
    ? <p className="eco-summary-text">Going well and needs attention notes for Digital Workers start after the next run, {next}.</p>
    : d.locked.length
      ? <p className="eco-summary-text">Going well and needs attention notes need a Digital Worker. <button type="button" className="v3-link" onClick={() => nav('/discover/roster')}>Enable one</button></p>
      : null
  // One lead line, then two plain columns split by a divider.
  return (
    <Card className="v3-topsum v3-s2" aria-label="Summary">
      <p className="v3-s2-lead">{lead}</p>
      {both ? (
        <div className="v3-s2-cols">
          <div className="is-good"><h3><Icon name="CircleCheck" size="sm" color="currentColor" aria-hidden />Going well</h3><p>{good}</p></div>
          <div className="is-bad"><h3><Icon name="Warning" size="sm" color="currentColor" aria-hidden />Needs attention</h3><p>{bad}</p></div>
        </div>
      ) : other}
    </Card>
  )
}

/** V3: service quality, answered top to bottom. Is it good enough, can I trust it, where is it weak, why, and which topics. */
export function V3Page() {
  const d = useTickets()
  // The page opens on All scored. A path is only picked when the reader picks it, or follows the Weakest path link on the score card.
  const weak = d.paths.length > 1 ? [...d.scored].sort((a, b) => a.s - b.s)[0]?.i ?? null : null
  const [picked, setFocus] = useState<number | null>(null)
  const f = d.paths.some((p) => p.i === picked) ? picked : null
  // The metric whose rubrics are open. The score card's links set it, so they land on the answer, not just the section.
  const [metric, setMetric] = useState<string | null>(null)
  const go = (id: string) => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }), 60)
  }
  return (
    <div className="v3">
      <MissedBanner />
      <TopSummary d={d} />
      <ScoreCard d={d} onMetric={(id) => { setMetric(id); go('v3-why') }} onPath={(i) => { setFocus(i); go('v3-flow') }} />
      <div className="v3-card v3-merged">
        <PathFlow d={d} focus={f} weak={weak} onFocus={setFocus} />
        <Why d={d} focus={f} sel={metric} setSel={setMetric} />
      </div>
    </div>
  )
}
