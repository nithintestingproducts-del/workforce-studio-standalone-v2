import { isSample, ticketLabel } from './sample'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { fmt } from '../ui/kit'
// The one change chip. Aliased, because this module already publishes a `Delta` of its own shape.
import { Delta as Chg } from '../../../../../components/ui/Delta'
import {
  ACTORS, CHAINS, TYPES, agg, byWorst, chainScore, flows, groupBy, typeName, vol,
  type ActorId, type Job, type Step, type TypeId,
} from './data'
import { BANDS, bandIdx, limitsOf, useBands } from './bands'
import { confidence } from './insights'
import type { CScore } from './rubricScores'
import { useOv } from './state'
import { usePerfPeriod } from './periods'
import { dwChange } from './workView'
import { LiveDot } from '../live/state'
import { barHeadline, useBar } from '../setup/bar'

/** Band colour, glyph and name follow the score bands you set for that kind of work. */
export const tone = (s: number, t?: TypeId) => BANDS[bandIdx(s, t)].k
export const glyph = (s: number, t?: TypeId) => BANDS[bandIdx(s, t)].g
export const bandName = (s: number, t?: TypeId) => BANDS[bandIdx(s, t)].n

/** A score chip: glyph + number, never colour alone. */
export function Score({ s, gate, label, t }: { s: number; gate?: boolean; label?: string; t?: TypeId }) {
  if (gate) return <span className="po-chip is-bad">⛔ {label ?? 'Gate failed'}</span>
  if (isNaN(s)) return <span className="po-chip">–</span>
  return <span className={`po-chip is-${tone(s, t)}`} title={bandName(s, t)}>{glyph(s, t)} {label ? `${label} ` : ''}{fmt(s)}</span>
}
/** One rubric on one ticket: the model answers yes or no for a rubric, so it reads Met or Failed. Scores out of 5 start at the category above it. */
export function Verdict({ met }: { met: boolean }) {
  return <span className={`po-chip is-${met ? 'ok' : 'bad'}`}>{met ? '✓ Met' : '✕ Failed'}</span>
}
/** One rubric across many tickets: the share that met it and the share that failed, as one split bar with both percentages. */
export function MetSplit({ s }: { s: number }) {
  // Example data: the share of tickets that met the rubric follows its score on the 1 to 5 scale.
  const met = Math.round(Math.max(0, Math.min(1, (s - 1) / 4)) * 100), failed = 100 - met
  return (
    <span className="po-metsplit" role="img" aria-label={`${met}% met, ${failed}% failed`}>
      <span className="po-metbar" aria-hidden="true"><i className="is-met" style={{ width: `${met}%` }} /><i className="is-failed" style={{ width: `${failed}%` }} /></span>
      <span className="po-metkey num"><b>{met}%</b> Met<em> · {failed}% Failed</em></span>
    </span>
  )
}

/** The lighter steps of the chart palette take dark text. */
const LIGHT: ActorId[] = ['hh', 'kc', 'hu']
export const Av = ({ a }: { a: ActorId }) => <span className={`po-av${LIGHT.includes(a) ? ' is-light' : ''}`} style={{ background: ACTORS[a].c }} aria-hidden="true">{ACTORS[a].short}</span>
/** The change vs the period before, as a pill that reads on any background. */
export function DeltaPill({ c, period = 'the period before' }: { c: number | null; period?: string }) {
  return <Chg change={c} period={period} />
}
/** The same change, sized for a table cell: the period moves into the tooltip. */
export const Delta = ({ c, period = 'the period before' }: { c: number | null; period?: string }) => (
  <Chg change={c} period={period} compact />
)

/** The state of a set of jobs: a breached gate beats a low score. */
export function workerState(js: Job[], sc: number) {
  const a = agg(js, sc)
  return a.g ? { k: 'bad', t: '⛔ Gate breached' } : a.s < 3 ? { k: 'warn', t: '▲ Needs attention' } : { k: 'ok', t: '✓ On track' }
}

export function Kpi({ tone: t = 'plain', label, children, go }: { tone?: 'hero' | 'tint' | 'attn' | 'bad' | 'plain'; label: string; children: ReactNode; go?: { to: string; text: string } }) {
  return (
    <article className={`po-kpi is-${t}`}>
      <div className="po-kpi-top"><span className="po-kpi-lbl">{label}</span>{go ? <Link className="po-go" to={go.to}>{go.text} ›</Link> : null}</div>
      {children}
    </article>
  )
}

/** The headline strip: overall score, items scored by kind of work, items that need improvement, and items not scored. */
export function KpiRow({ js, label = 'Overall performance', w }: { js: Job[]; label?: string; w?: string }) {
  const { sc, kind, set } = useOv()
  const per = usePerfPeriod()
  useBands()
  const a = agg(js, sc)
  const conf = confidence(js, sc)
  const weak = needsWork(js, sc)
  const at = w ? `@${w}` : ''
  const off = conf.low + conf.failed
  // The same change Work handled shows: the Digit Worker flows against the period before.
  const dc = dwChange(flows(js, sc, false, kind)), r = dc === null ? null : Math.round(dc * 10) / 10
  const mix = TYPES.map((t) => ({ ...t, v: js.filter((j) => j.t === t.id).reduce((n, j) => n + vol(j, sc), 0) })).filter((t) => t.v > 0)
  const share = weak / (a.v || 1)
  // Whole percentages that add up to 100: the largest remainders take the spare points.
  const raw = mix.map((t) => (t.v / (a.v || 1)) * 100), pc = raw.map(Math.floor)
  raw.map((r, i) => ({ i, f: r - pc[i] })).sort((x, y) => y.f - x.f).slice(0, Math.max(0, 100 - pc.reduce((n, x) => n + x, 0))).forEach(({ i }) => pc[i]++)
  return (
    <div className="po-kstrip">
      <article className="po-ks is-hero">
        <span className="po-ks-lbl">{label}</span>
        <p className="po-ks-score num"><b>{fmt(a.s)}</b><small>/ 5</small><em>{bandName(a.s)}</em></p>
        {r === null ? null : <Chg change={r} period={per.prevLabel.replace(/^P/, 'p')} compact />}
      </article>
      <article className="po-ks">
        <span className="po-ks-lbl">Items scored</span>
        <p className="po-ks-val num">{a.v.toLocaleString()}</p>
        <span className="po-ks-bar is-mix" role="img" aria-label={mix.map((t, i) => `${t.name} ${t.v.toLocaleString()}, ${pc[i]}%`).join('; ')}>
          {mix.map((t) => <i key={t.id} style={{ flexGrow: t.v, background: t.c }} title={`${t.name}: ${t.v.toLocaleString()}`} />)}
        </span>
        <ul className="po-ks-keys" aria-hidden="true">
          {mix.map((t, i) => <li key={t.id}><i style={{ background: t.c }} />{t.name}<b className="num">{pc[i]}%</b></li>)}
        </ul>
      </article>
      <article className="po-ks">
        <span className="po-ks-lbl">{BANDS[0].n}</span>
        <p className="po-ks-val num">{weak.toLocaleString()}<small>{fmtPct(share)}</small></p>
        <span className="po-ks-bar" aria-hidden="true"><i className="is-warn" style={{ width: `${Math.min(100, share * 100)}%` }} /></span>
        <button className="po-go po-ks-go" onClick={() => set({ rc: `a.all${at}` })}>See them ›</button>
      </article>
      <article className="po-ks">
        <span className="po-ks-lbl">Not scored</span>
        <p className="po-ks-val num">{off.toLocaleString()}</p>
        <p className="po-ks-note">{conf.low.toLocaleString()} to check, {conf.failed.toLocaleString()} not scored</p>
        <button className="po-go po-ks-go" onClick={() => set({ why: `conf${at}` })}>Review ›</button>
      </article>
    </div>
  )
}
const fmtPct = (x: number) => `${x < 0.1 ? (Math.round(x * 1000) / 10).toFixed(1) : Math.round(x * 100)}%`

/** Items below the Needs improvement line. Scores inside a job spread around its average, so some of a 3.8 job is still below 3.0. */
export const below = (s: number, lo: number) => { const z = (lo - s) / 0.7, t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - d : d }
function needsWork(js: Job[], sc: number) { return Math.round(js.reduce((n, j) => n + vol(j, sc) * below(j.s, limitsOf(j.t)[0]), 0)) }

/** One rubric category: its weight, a bar with no target line, and its score. Opens the rubric scores when it can. */
export function RCRow({ c, t, onOpen }: { c: CScore; t?: TypeId; onOpen?: () => void }) {
  const body = (
    <>
      <span className="po-bar-nm"><span>{c.c.name}</span><em>{c.w}% of the score</em></span>
      <span className="po-track is-thin"><i style={{ width: `${((c.s - 1) / 4) * 100}%` }} className={`is-${tone(c.s, t)}`} /></span>
      <Score s={c.s} t={t} />
    </>
  )
  return <li>{onOpen ? <button className="po-bar is-job is-cat" onClick={onOpen} aria-label={`${c.c.name}, ${fmt(c.s)}. Open rubric scores and tickets`}>{body}</button> : <div className="po-bar is-job is-cat is-static">{body}</div>}</li>
}

/** Page numbers under a list: at most five, the first, the last, and the pages either side of this one. Shows nothing for a single page. */
export function Pager({ total, per, cur, onPage, label }: { total: number; per: number; cur: number; onPage: (i: number) => void; label: string }) {
  const n = Math.ceil(total / per)
  if (n <= 1) return null
  const nums = [...new Set([0, cur - 1, cur, cur + 1, n - 1])].filter((i) => i >= 0 && i < n).sort((a, b) => a - b)
  return (
    <nav className="po-pager" aria-label={`${label} pages`}>
      <span className="po-note num">{cur * per + 1} to {Math.min(total, cur * per + per)} of {total}</span>
      <button className="po-pg" onClick={() => onPage(cur - 1)} disabled={cur === 0} aria-label="Previous page">‹</button>
      {nums.map((i, k) => (
        <span key={i} className="po-pg-w">
          {k && i - nums[k - 1] > 1 ? <span className="po-muted" aria-hidden="true">…</span> : null}
          <button className="po-pg num" aria-current={i === cur ? 'page' : undefined} onClick={() => onPage(i)} aria-label={`Page ${i + 1}`}>{i + 1}</button>
        </span>
      ))}
      <button className="po-pg" onClick={() => onPage(cur + 1)} disabled={cur === n - 1} aria-label="Next page">›</button>
    </nav>
  )
}

/** Tickets three at a time, with page numbers under them. Starts on page 1 again when the list changes. */
export function TkPages<T>({ rows, per = 3, label, rowKey, render }: { rows: T[]; per?: number; label: string; rowKey: (r: T) => string; render: (r: T) => ReactNode }) {
  const [pg, setPg] = useState(0)
  const n = Math.ceil(rows.length / per), cur = Math.min(pg, Math.max(0, n - 1))
  const sig = rows.map(rowKey).join(), [key, setKey] = useState(sig)
  if (key !== sig) { setKey(sig); setPg(0) }
  return (
    <>
      <div className="po-col" style={{ gap: 6 }}>{rows.slice(cur * per, cur * per + per).map(render)}</div>
      <Pager total={rows.length} per={per} cur={cur} onPage={setPg} label={label} />
    </>
  )
}

/** A ticket in a list: its id, what it was about, and its score or Failed. Nothing else. */
export function TkRow({ id, subject, s, gate, t, onOpen }: { id: string; subject: string; s: number; gate?: boolean; t?: TypeId; onOpen: () => void }) {
  return (
    <button className="po-tkm" onClick={onOpen} aria-label={`${id}, ${subject}, ${gate ? 'failed' : fmt(s)}. Open ticket`}>
      <span className="po-tkm-nm"><b>{ticketLabel(id, subject)}</b><span>{isSample() ? 'Example ticket' : id}</span></span>
      {gate ? <span className="po-chip is-bad">Failed</span> : <span className={`po-tkm-s num is-${tone(s, t)}`}>{fmt(s)}</span>}
      <span aria-hidden="true" className="po-muted">›</span>
    </button>
  )
}

/** Ranked bars, one per Worker. The chevron expands a Worker's split by job; a Worker opens its page, a job opens the job. */
export function WorkerBars({ js }: { js: Job[] }) {
  const { sc, to } = useOv()
  const [bs] = useBar(), barV = barHeadline(bs.level, bs.plus)
  const [open, setOpen] = useState<string[]>([])
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  if (!js.length) return <p className="po-muted" style={{ marginTop: 14 }}>No Digit Worker work for this selection. Human is the baseline.</p>
  const by = groupBy(js)
  const ws = Object.keys(by).map((k) => ({ id: k as ActorId, a: agg(by[k], sc), jobs: [...by[k]].sort((x, y) => y.v - x.v) })).sort((x, y) => y.a.s - x.a.s)
  const mark = (s: number, g?: number) => (g ? '⛔' : s >= barV ? '✓' : '▼')
  const trackOf = (s: number, g?: number, thin = false) => (
    <span className={`po-track${thin ? ' is-thin' : ''}`}><i style={{ width: `${((s - 1) / 4) * 100}%` }} className={g ? 'is-bad' : `is-${tone(s)}`} /><u style={{ left: `${((barV - 1) / 4) * 100}%` }} title={`Your bar ${fmt(barV)}`} /></span>
  )
  return (
    <>
      <ul className="po-bars">
        {ws.map((w) => {
          const tot = w.jobs.reduce((n, j) => n + vol(j, sc), 0) || 1
          const split = w.jobs.length > 1, isOpen = split && open.includes(w.id), listId = `po-jobs-${w.id}`
          return (
            <li key={w.id} className="po-wk">
              <div className="po-wk-row">
                {split ? (
                  <button className="po-chev" aria-expanded={isOpen} aria-controls={listId} aria-label={`${isOpen ? 'Hide' : 'Show'} ${ACTORS[w.id].name} split by job`} title={isOpen ? 'Hide split by job' : `Show split by job (${w.jobs.length})`} onClick={() => toggle(w.id)}>
                    <span aria-hidden="true">›</span>
                  </button>
                ) : <span className="po-chev is-none" aria-hidden="true" />}
                <Link className="po-bar" to={to(`/worker/${w.id}`)} aria-label={`${ACTORS[w.id].name} ${fmt(w.a.s)}, ${bandName(w.a.s)}. Open Worker`}>
                  <span className="po-bar-nm"><Av a={w.id} /><span>{ACTORS[w.id].name}</span><LiveDot id={w.id as Exclude<ActorId, "hu">} />{split && !isOpen ? <em className="po-wk-n">{w.jobs.length} jobs</em> : null}</span>
                  {trackOf(w.a.s, w.a.g)}
                  <b className="num">{mark(w.a.s, w.a.g)} {fmt(w.a.s)}</b>
                </Link>
              </div>
              {isOpen ? <ul id={listId} className="po-jobs" aria-label={`${ACTORS[w.id].name} jobs`}>
                {w.jobs.map((j) => (
                  <li key={j.id}>
                    <Link className="po-bar is-job" to={to(`/job/${j.id}`)} aria-label={`${j.n}, ${fmt(j.s)}. Open job`}>
                      <span className="po-bar-nm"><span>{w.jobs.filter((x) => x.n === j.n).length > 1 ? `${j.n} · ${typeName(j.t).toLowerCase().replace('service requests', 'requests')}` : j.n}</span><em>{Math.round((vol(j, sc) / tot) * 100)}%</em></span>
                      {trackOf(j.s, j.g, true)}
                      <b className="num">{mark(j.s, j.g)} {fmt(j.s)}</b>
                    </Link>
                  </li>
                ))}
              </ul> : null}
            </li>
          )
        })}
      </ul>
      <p className="po-legend">▎ Your bar {fmt(barV)} · ✓ At or above your bar · ▼ Below your bar · ⛔ Gate breached · › shows a Worker's split by job; % is the job's share of that Worker's items</p>
    </>
  )
}

/** Who did which stretch of one ticket, start to finish. */
export function SpanBar({ steps }: { steps: { a: ActorId; s: number; span: number }[] }) {
  let start = 0
  return (
    <>
      <div className="po-gtrack" role="img" aria-label={steps.map((x) => `${ACTORS[x.a].name} ${x.span}% scored ${fmt(x.s)}`).join(', ')}>
        {steps.map((x, i) => { const left = start; start += x.span; return <div key={i} className={`po-gbar${LIGHT.includes(x.a) ? ' is-light' : ''}`} style={{ left: `${left}%`, width: `${x.span}%`, background: ACTORS[x.a].c }}>{x.span > 12 ? `${ACTORS[x.a].short} · ${fmt(x.s)}` : ''}</div> })}
      </div>
      <div className="po-row po-note" style={{ justifyContent: 'space-between', marginTop: 4 }}><span>Request in</span><span>Closed</span></div>
    </>
  )
}

/** One actor in a relay: its own score and share of the work. */
export function RNode({ x, weak, on, onPick }: { x: Pick<Step, 'a' | 's' | 'span' | 'gate'>; weak?: boolean; on?: boolean; onPick?: () => void }) {
  const inner = (
    <>
      <span className="po-rn-nm">{ACTORS[x.a].name}</span>
      <b className={`num is-${x.gate ? 'bad' : x.a === 'hu' ? 'hu' : tone(x.s)}`}>{x.gate ? '⛔ Fail' : `${glyph(x.s)} ${fmt(x.s)}`}</b>
      <span className="po-note">{x.span}% of the work</span>
    </>
  )
  const cls = `po-rnode${x.gate ? ' is-gate' : ''}${weak ? ' is-weak' : ''}`
  return onPick ? <button className={cls} aria-pressed={!!on} onClick={onPick}>{inner}</button> : <div className={cls}>{inner}</div>
}

/** Ticket rows that open the reasoning drawer. Lowest scores and gate failures first. */
export function TicketList({ rows }: { rows: { id: string; topic: string; s: number; gate?: boolean; low?: boolean; step?: number }[] }) {
  const { openTicket } = useOv()
  const list = Array.from(new Map(rows.map((r) => [r.id, r])).values()).sort(byWorst)
  if (!list.length) return <p className="po-muted">No tickets in this selection.</p>
  return (
    <div className="po-col" style={{ gap: 8 }}>
      {list.map((t) => (
        <button key={t.id} className={`po-tk${t.gate ? ' is-bad' : ''}`} onClick={() => openTicket(t.id, t.step)}>
          <b>{t.id}</b><span className="po-tk-topic">{t.topic}</span>
          {t.low ? <span className="po-chip is-warn">Review recommended</span> : null}
          <Score s={t.s} gate={t.gate} /><span aria-hidden="true" className="po-muted">›</span>
        </button>
      ))}
    </div>
  )
}

export function Rank({ rows, sc, note }: { rows: [string, number, number][]; sc: number; note?: string }) {
  const max = Math.max(...rows.map((r) => r[1]))
  return (
    <>
      {note ? <p className="po-note">{note}</p> : null}
      <ul className="po-rank">
        {[...rows].sort((a, b) => a[2] - b[2]).map(([n, v, s]) => (
          <li key={n}><b>{n}</b><span className="po-track is-thin"><i style={{ width: `${(v / max) * 100}%` }} className="is-neutral" /></span><span className="po-muted num">{Math.round(v * sc)}</span><Score s={s} /></li>
        ))}
      </ul>
      <p className="po-legend">Lowest score first. The bar is item volume.</p>
    </>
  )
}

/** Request in → Concierge → picked up by → closed by. Scores are end-to-end team scores for those items. */
export function Funnel() {
  const { sc, scope, visible, to } = useOv()
  const C = CHAINS.filter((c) => c.kind === 't' && visible(c))
  const has = (c: (typeof C)[number], a: ActorId) => c.w.some(([x]) => x === a)
  const viaWC = (c: (typeof C)[number]) => has(c, 'wc')
  const n = (f: (c: (typeof C)[number]) => boolean) => C.filter(f).reduce((a, c) => a + Math.round(c.items * sc), 0)
  const s = (f: (c: (typeof C)[number]) => boolean) => { const x = C.filter(f), d = x.reduce((a, c) => a + c.items, 0); return d ? x.reduce((a, c) => a + chainScore(c) * c.items, 0) / d : NaN }
  const Node = ({ label, sub, f, href, cls = '' }: { label: string; sub: string; f: (c: (typeof C)[number]) => boolean; href: string; cls?: string }) => (
    <Link className={`po-fnode ${cls}`} to={href}><span className="po-note">{label}</span><span className="po-row"><span className="po-fn num">{n(f).toLocaleString()}</span><Score s={s(f)} /></span><span className="po-note">{sub}</span></Link>
  )
  return (
    <div className="po-funnel">
      <div className="po-fcol"><span className="po-cap">1 · Comes in</span>
        <Node label="Through the Concierge" sub="Slack, portal, email" f={viaWC} href={to('/worker/wc')} cls="is-hi" />
        <Node label="Outside the Concierge" sub="Phone, walk-up" f={(c) => !viaWC(c)} href={to('/path/2')} cls="is-out" /></div>
      <div className="po-fcol"><span className="po-cap">2 · Concierge</span>
        <Node label="Resolved in conversation" sub="No ticket created" f={(c) => !!c.defl} href={to('/job/wc-conv')} />
        <Node label="Ticket created" sub="Captured and handed over" f={(c) => viaWC(c) && !c.defl} href={to('/job/wc-inc')} /></div>
      <div className="po-fcol"><span className="po-cap">3 · Picked up by</span>
        {(['tr', 'sh', 'hh'] as const).filter((a) => scope.includes(a)).map((a) => <Node key={a} label={ACTORS[a].name} sub="Next actor after the Concierge" f={(c) => has(c, a)} href={to(`/worker/${a}`)} />)}</div>
      <div className="po-fcol"><span className="po-cap">4 · Closed by</span>
        <Node label="Digit Workers" sub="Autonomous" f={(c) => viaWC(c) && !c.defl && c.p === 0} href={to('/path/0')} />
        <Node label="A person, with copilot" sub="Human handover" f={(c) => c.p === 1} href={to('/path/1')} /></div>
    </div>
  )
}
