import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PERF } from '../../lib/paths'
import { oldest, type Snap } from './sim'
import { GROUP_BY, HELD, PATHS, openRows, type Bucket, type OpenRow, type PathK } from './deskData'
import { DEF, HUMAN_SRC, humanSrc, inPath, type MapRange, type PathFilter, type WorkItem } from './workItems'
import { STEPS, TARGET, measures, outcome, pathLabel, steps } from './outcomes'
import { fdur } from './format'
import { Head, Seg } from './bits'
import { Delta } from '../../../../../../components/ui/Delta'
import type { SheetSpec } from './ItemsSheet'

// The Dashboard's sections below the work item map: open work items (grouped by any two fields, with
// SLA risk), How we did (period numbers, filtered by path) and Solution articles.

const Num = ({ v, className = '' }: { v: string | number; className?: string }) => <b key={String(v)} className={`lp-num num ${className}`}>{v}</b>
const fint = (v: number) => Math.round(v).toLocaleString('en-US')
const fpct0 = (v: number) => `${Math.round(v * 100)}%`
function fhrs(h: number) { if (h < 1) return `${Math.round(h * 60)}m`; const H = Math.floor(h), m = Math.round((h - H) * 60); return m ? `${H}h ${m}m` : `${H}h` }

const OPEN_DEF = {
  open: `${DEF.unresolved} Wherever they are: with a Digit Worker, waiting for a Human approval, or with a Human.`,
  risk: 'Unresolved work items forecast to miss their SLA within 60 minutes unless someone acts.',
  breach: 'Unresolved work items already past their SLA due time.',
}
const SLA_LAB = { ok: 'On track', risk: 'At risk', breach: 'Breached' }
export const rowsSpec = (title: string, desc: string, rows: OpenRow[]): SheetSpec => ({
  title, desc,
  chips: [['work items', rows.length], ['first response overdue', rows.filter((r) => r.frLate).length], ['resolution at risk', rows.filter((r) => r.sla === 'risk').length], ['resolution breached', rows.filter((r) => r.sla === 'breach').length]],
  head: ['Work item', 'Subject', 'Held by', 'Status', 'Priority', 'First response', 'Resolution SLA'],
  // First response overdue comes first: those are the tickets nobody has touched.
  rows: [...rows].sort((a, b) => Number(!!b.frLate) - Number(!!a.frLate) || ({ breach: 0, risk: 1, ok: 2 })[a.sla] - ({ breach: 0, risk: 1, ok: 2 })[b.sla]).map((r) => [
    <span className="num lp-muted">{r.id}</span>, r.subj, r.who, r.status, r.priority,
    r.path !== 'human' ? <span className="lp-muted">Not tracked</span> : <span className={`lp-sla is-${r.frLate ? 'breach' : 'ok'}`}>{r.frLate ? 'Overdue' : 'On track'}</span>,
    <span className={`lp-sla is-${r.sla}`}>{SLA_LAB[r.sla]}</span>,
  ]),
})

// ---------- Open work items ----------
type Grp = 'worker' | 'priority' | 'type'
const GRPS: { k: Grp; lab: string }[] = [{ k: 'worker', lab: 'Digit Worker' }, { k: 'priority', lab: 'Priority' }, { k: 'type', lab: 'Request type' }]
const WORKER_ROWS = ['Ticket Resolver', 'Software Handler', 'Hardware Handler', 'Human only'] as const
/** The Digit Worker that holds an open work item; anything a Human holds is Human only. */
const workerOf = (r: OpenRow) => (r.held === HELD[0] || r.held === HELD[1] ? r.who : 'Human only')
const ROWS: Record<Grp, { lab: string; vals: readonly string[]; of: (r: OpenRow) => string }> = {
  worker: { lab: 'Digit Worker', vals: WORKER_ROWS, of: workerOf },
  priority: { lab: GROUP_BY.priority.lab, vals: GROUP_BY.priority.vals, of: (r) => r.priority },
  type: { lab: GROUP_BY.type.lab, vals: GROUP_BY.type.vals, of: (r) => r.type },
}
const COLS = GROUP_BY.status.vals as readonly string[]
/** The unresolved work items for the page: the share that came in over the range, then the path. */
export const openShown = (s: Snap, share: number, path: PathFilter = 'all') => openRows(s).filter((_, i) => (i * 37) % 100 < share * 100).filter((r) => inPath(r, path))
/**
 * Open work items nobody has picked up yet. Human assisted: waiting for an approval that no approver has taken
 * (about one in three, fixed per work item); Human only: in a group's queue, not picked up.
 */
export const unassignedOf = (rows: OpenRow[]) => ({
  assist: rows.filter((r) => r.held === HELD[1] && Number(r.id.slice(4)) % 3 === 0),
  human: rows.filter((r) => r.path === 'human' && r.who.endsWith('not picked up')),
})
/**
 * What is open from the chosen range, as a heatmap: rows by Digit Worker, priority or request type, columns by
 * status, then Risk of breach and Total. The open work items are the ones the simulation holds, narrowed to the
 * share that came in over the range (`share`, the recent ones are the ones still open) and to the path.
 */
export function OpenGrid({ s, open, share, path }: { s: Snap; open: (spec: SheetSpec) => void; share: number; path: PathFilter }) {
  const [gr, setGr] = useState<Grp>('worker')
  const rows = openShown(s, share, path)
  const R = ROWS[gr]
  const grid = R.vals.map((v, pi) => {
    const inRow = rows.filter((r) => R.of(r) === v)
    return { v, pi, inRow, cells: COLS.map((c) => inRow.filter((r) => r.status === c)), risk: inRow.filter((r) => r.sla === 'risk') }
  })
  const mx = Math.max(1, ...grid.flatMap((g) => g.cells.map((c) => c.length)))
  // Shade by count: a light brand tint for few, deep brand for many; text flips to white on the deep end.
  const shade = (n: number) => { const t = n / mx; return { background: `color-mix(in srgb, var(--color-fill-brand) ${Math.round(8 + t * 62)}%, var(--surface-card))`, color: t > 0.72 ? 'var(--color-text-inverse)' : 'var(--text-strong)' } }
  const risk = rows.filter((r) => r.sla === 'risk')
  const lw = (t: string) => t.toLowerCase()
  // A cell that went up or down since the last snapshot flashes once. Worked out once per snapshot, so a
  // re-render in between (the map ticks faster) does not restart or clear the flash.
  const counts: Record<string, number> = {}
  grid.forEach((g) => { g.cells.forEach((c, i) => { counts[`${gr}|${g.v}|${i}`] = c.length }); counts[`${gr}|${g.v}|risk`] = g.risk.length })
  const prev = useRef<{ s: Snap | null; n: Record<string, number>; m: Record<string, 'up' | 'dn'>; at: number }>({ s: null, n: {}, m: {}, at: 0 })
  if (prev.current.s !== s) {
    const was = prev.current.n, m: Record<string, 'up' | 'dn'> = {}
    if (prev.current.s) for (const k in counts) if (k in was && counts[k] !== was[k]) m[k] = counts[k] > was[k] ? 'up' : 'dn'
    prev.current = { s, n: counts, m, at: prev.current.at + 1 }
  } else prev.current.n = { ...prev.current.n, ...counts }
  const fl = (k: string) => { const d = prev.current.m[`${gr}|${k}`]; return d ? <span key={`${k}-${prev.current.at}`} className={`lv3-flash is-${d}`} aria-hidden="true" /> : null }
  return (
    <section className="lp-sec2" aria-labelledby="lp-open-h">
      <Head id="lp-open-h" title="Unresolved work items" tip={DEF.unresolved} note={<span className="lp-cnt num">{rows.length}</span>}>
        <Seg label="Rows" value={gr} options={GRPS} onChange={setGr} />
      </Head>
      <div className="lp-card lp-ogrid">
        <div className="lv3-mxwrap">
          <table className="lv3-mx lp-omx">
            <colgroup><col className="is-lab" />{COLS.map((v) => <col key={v} />)}<col /><col className="is-tot" /></colgroup>
            <thead><tr><th scope="col">{R.lab}</th>{COLS.map((v) => <th key={v} scope="col">{v}</th>)}<th scope="col" className="lp-th-risk">Risk of breach</th><th scope="col">Total</th></tr></thead>
            <tbody>
              {grid.map((g) => (
                <tr key={g.v}>
                  <th scope="row">{gr === 'priority' ? <span className="lv3-pri" style={{ background: `var(--lp-p${g.pi + 1})` }} aria-hidden="true" /> : null}{g.v}</th>
                  {g.cells.map((c, i) => (
                    <td key={i}>{c.length
                      ? <button type="button" className="lv3-cell lp-cellb num" style={shade(c.length)} onClick={() => open(rowsSpec(`${g.v} · ${COLS[i]}`, `Unresolved work items where ${lw(R.lab)} is ${g.v} and the status is ${COLS[i]}.`, c))} aria-label={`${g.v}, ${COLS[i]}: ${c.length} work items. Show them`}>{c.length}{fl(`${g.v}|${i}`)}</button>
                      : <span className="lv3-cell is-zero">–{fl(`${g.v}|${i}`)}</span>}</td>
                  ))}
                  <td>{g.risk.length ? <button type="button" className="lv3-cell lp-cellb lp-cell-risk num" onClick={() => open(rowsSpec(`${g.v} · risk of SLA breach`, OPEN_DEF.risk, g.risk))} aria-label={`${g.v} at risk of breach: ${g.risk.length}. Show them`}>{g.risk.length}{fl(`${g.v}|risk`)}</button> : <span className="lv3-cell is-zero">–{fl(`${g.v}|risk`)}</span>}</td>
                  <td className="is-tot"><button type="button" className="lp-tot num" onClick={() => open(rowsSpec(g.v, `All unresolved work items where ${lw(R.lab)} is ${g.v}.`, g.inRow))}>{g.inRow.length}</button></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {COLS.map((c, i) => { const a = rows.filter((r) => r.status === c); return <td key={i}><button type="button" className="lp-tot num" onClick={() => open(rowsSpec(c, `All unresolved work items with the status ${c}.`, a))}>{a.length}</button></td> })}
                <td><button type="button" className="lp-tot lp-tot-risk num" onClick={() => open(rowsSpec('Risk of SLA breach', OPEN_DEF.risk, risk))}>{risk.length}</button></td>
                <td className="is-tot"><button type="button" className="lp-tot num" onClick={() => open(rowsSpec('Unresolved work items', OPEN_DEF.open, rows))}>{rows.length}</button></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="lv3-mxfoot"><span className="lv3-scale"><span />Fewer to more work items. Amber is the risk of missing the SLA.</span></div>
      </div>
    </section>
  )
}

// ---------- How we did ----------
const HOW_DEF = {
  defl: 'Work items resolved with no Human involved, including chats closed in the Employee Concierge conversation. The same as the Autonomous path.',
  res: 'Work items created in the range that are now resolved, against the same length of time before it.',
  mttr: 'Mean time to resolve: from when a work item comes in to when it is resolved. Lower is better.',
  mtta: 'Mean time to acknowledge: how long a requester waits for the first response. Lower is better.',
  esat: 'Share of requesters who rated the outcome positively, out of those who rated it.',
  sla: 'Share of work items that met their SLA: resolved before the resolution due time, and answered before the first response due time.',
  hsrc: 'Where Human only work came from: raised straight in the Service desk, sent straight to a Human by the Employee Concierge, or passed on by a Digit Worker that could not resolve it.',
}

type Tip = { at: 'ty'; x: number; y: number; t: ReactNode } | null

/** A round step for 4 or 5 gridlines up to `m`. */
const niceStep = (m: number) => { const raw = Math.max(1, m) / 4, p = 10 ** Math.max(0, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p }

/** One series in the trend: a path, or a Human only source when Human only is picked. */
type Series = { k: string; lab: string; c: string; v: number[] }
type ChartK = 'bar' | 'line'
const CHART_TABS: { k: ChartK; lab: string }[] = [{ k: 'bar', lab: 'Bar' }, { k: 'line', lab: 'Line' }]

/**
 * Resolution trend, as stacked bars (one bar per period step, a segment per series) or as lines (one line per
 * series, Total when more than one, the comparison dashed). Lines for 1 hour are a running total, since a few
 * items per 5 minutes would only jitter; bars always show each step on its own.
 */
function Trend({ cur, prv, series, run, unit, prevName }: { cur: Bucket[]; prv: number[]; series: Series[]; run: boolean; unit: string; prevName: string }) {
  // `prv` is the comparison total, the same length as `cur`; `prevName` says what it is ("previous day", "same days 4 weeks earlier").
  const [mode, setMode] = useState<ChartK>('bar')
  const [hvRaw, setHv] = useState<{ i: number; px: number } | null>(null)
  // The chart is drawn at its real width, so its labels keep the page's type sizes instead of scaling with the card.
  const plot = useRef<HTMLDivElement>(null), [pw, setPw] = useState(640)
  useLayoutEffect(() => {
    const el = plot.current; if (!el) return
    const ro = new ResizeObserver(() => setPw(Math.round(el.clientWidth) || 640)); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const bar = mode === 'bar', cum = run && !bar
  const acc = (a: number[]) => (cum ? a.map((_, i) => a.slice(0, i + 1).reduce((x, y) => x + y, 0)) : a)
  const n = cur.length
  const lines: (Series & { w: number; dash?: string })[] = series.map((x) => ({ ...x, v: acc(x.v), w: 2 }))
  const totV = cur.map((_, i) => series.reduce((t, x) => t + x.v[i], 0))
  // Total is the envelope, not a fourth path, and Human only is neutral ink too, so the two are told
  // apart by weight rather than by hue: Total is the heaviest line on the chart.
  if (series.length > 1) lines.push({ k: 'tot', lab: 'Total', c: 'var(--text-strong)', v: acc(totV), w: 3.5 })
  const prev = { k: 'prev', lab: prevName.charAt(0).toUpperCase() + prevName.slice(1), c: 'var(--text-muted)', v: acc(prv), w: 1.5, dash: '5 4' }
  const all = [...lines, prev]
  const mxv = bar ? Math.max(...totV) : Math.max(...all.flatMap((l) => l.v))
  const st = niceStep(mxv), top = Math.max(st, Math.ceil(mxv / st) * st)
  // The shared chart grid. The width stays live so labels keep the page's type size rather than
  // scaling with the card; the margins are the same set every chart uses. R used to flip between 4
  // and 118 by mode, to make room for end-of-line labels that now live in the legend below.
  const W = Math.max(320, pw), H = 240, L = 44, R = 16, T = 24, B = 32
  const bw = (W - L - R) / Math.max(1, n), cx = (i: number) => L + bw * (i + 0.5)
  const x = (i: number) => (bar ? cx(i) : L + (n < 2 ? 0 : (i * (W - L - R)) / (n - 1))), y = (v: number) => T + (1 - v / top) * (H - T - B)
  const d = (v: number[]) => v.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q).toFixed(1)}`).join(' ')
  const ticks = Array.from({ length: Math.round(top / st) + 1 }, (_, i) => i * st)
  const every = Math.max(1, Math.ceil(n / (bar ? 8 : 6)))
  const move = (e: React.MouseEvent<SVGRectElement>) => {
    const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(), box = (e.currentTarget.closest('.lv3-tipbox') as HTMLElement).getBoundingClientRect()
    const vx = ((e.clientX - r.left) / r.width) * W
    const i = Math.max(0, Math.min(n - 1, bar ? Math.floor((vx - L) / bw) : Math.round(((vx - L) / (W - L - R)) * (n - 1))))
    setHv({ i, px: Math.min(e.clientX - box.left + 14, box.width - 230) })
  }
  // A hover left over from a longer range points past the end; drop it.
  const hv = hvRaw && hvRaw.i < n ? hvRaw : null
  const yTitle = cum ? 'Resolved so far' : `Resolved per ${unit}`
  // Zone 4: one legend, below the plot. Bars do not draw the comparison, so they list the series only.
  const legendItems: { k: string; lab: string; c: string; dash?: string }[] = bar ? series : all
  // Bars: segments stack from the first series up, with a 2px gap between them; the top one is rounded.
  // Capped, so a range with only a handful of steps draws bars rather than slabs.
  const GAP = 2, bwi = Math.min(72, Math.max(2, bw * 0.86))
  const stack = (i: number) => {
    let base = 0
    return series.map((s, j) => {
      const v = s.v[i], y0 = y(base), y1 = y(base + v); base += v
      const top1 = series.slice(j + 1).every((q) => !q.v[i])
      return v ? <rect key={s.k} x={cx(i) - bwi / 2} y={y1} width={bwi} height={Math.max(0, y0 - y1 - (j ? GAP : 0))} rx={top1 ? 3 : 1} fill={s.c} /> : null
    })
  }
  return (
    <div className="lp-card lv3-tipbox" onMouseLeave={() => setHv(null)}>
      <div className="lp-trend-h">
        <div className="lv3-ch"><h4>Resolution trend</h4><p>{cum ? 'Running total of work items resolved over the hour' : `Work items resolved per ${unit}`}{bar ? '' : `, against the ${prevName} (dashed)`}</p></div>
        <span className="lp-trend-tools">
          <Seg label="Chart" value={mode} options={CHART_TABS} onChange={setMode} />
        </span>
      </div>
      <div className="lv3-plot" ref={plot}>
        <svg className="lv3-line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yTitle}, ${cur[0]?.label} to ${cur[n - 1]?.label}. ${series.map((l) => `${l.lab} ${fint(l.v.reduce((a, b) => a + b, 0))}`).join(', ')}`}>
          <text x={L - 8} y={10} className="lp-ax lv3-ytitle">{yTitle}</text>
          {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className={t ? 'lv3-grid' : 'lv3-base'} /><text x={L - 8} y={y(t) + 3.5} textAnchor="end" className="lp-ax">{fint(t)}</text></g>)}
          {cur.map((b, i) => (i % every === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < every / 2)
            ? <text key={i} x={x(i)} y={H - 8} textAnchor={bar ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="lp-ax">{b.label}</text> : null)}
          {bar ? (
            <g key={`b${series.map((s) => s.k).join()}`} className="lv3-bars">
              {cur.map((_, i) => <g key={i} className={hv && hv.i !== i ? 'is-dim' : ''}>{stack(i)}</g>)}
            </g>
          ) : (
            <>
              {hv ? <line x1={x(hv.i)} x2={x(hv.i)} y1={T} y2={H - B} className="lv3-cross" /> : null}
              {all.map((l) => <path key={l.k} d={d(l.v)} fill="none" stroke={l.c} strokeWidth={l.w} strokeDasharray={l.dash} strokeLinejoin="round" strokeLinecap="round" className="lv3-ln" />)}
              {/* 8px end marks with a 2px surface ring, so series that finish together stay apart. */}
              {all.map((l) => <circle key={l.k} cx={x(n - 1)} cy={y(l.v[n - 1])} r={l.dash ? 3 : 4} fill={l.dash ? 'var(--surface-card)' : l.c} stroke={l.dash ? l.c : 'var(--surface-card)'} strokeWidth="2" />)}
              {hv ? all.map((l) => <circle key={`h${l.k}`} cx={x(hv.i)} cy={y(l.v[hv.i])} r="5" fill="var(--surface-card)" stroke={l.c} strokeWidth="2" />) : null}
            </>
          )}
          <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" onMouseMove={move} />
        </svg>
      </div>
      <ul className="po-legend-row" aria-label="Series">
        {legendItems.map((l) => (
          <li key={l.k}>
            <span className="po-legend-b is-static">
              {/* A rule for the lines that are references (the comparison, the Total envelope) and a
                  square for the paths, so the legend says which marks are series and which are not. */}
              <i style={l.dash ? { width: 14, height: 0, borderRadius: 0, borderTop: `2px dashed ${l.c}` }
                : l.k === 'tot' ? { width: 14, height: 0, borderRadius: 0, borderTop: `3px solid ${l.c}` }
                  : { background: l.c }} />
              <span>{l.lab}</span>
            </span>
          </li>
        ))}
      </ul>
      {hv ? (
        <div className="lv3-tip" style={{ transform: `translate(${hv.px}px, 108px)` }} role="status">
          <b>{cum ? `Up to ${cur[hv.i].label}` : unit === 'week' ? `Week of ${cur[hv.i].label}` : cur[hv.i].label}</b>
          {lines.map((l) => <span key={l.k} className={l.k === 'tot' ? 'is-tot' : ''}>{l.k === 'tot' ? null : <i style={{ background: l.c }} />}{l.lab}<em>{fint(l.v[hv.i])}</em></span>)}
          <span className="is-sub">{prev.lab}<em>{fint(prev.v[hv.i])}</em></span>
        </div>
      ) : null}
    </div>
  )
}

const tm = (x: WorkItem) => new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
/** The resolved work items behind a How we did number, with the fields that number is made of. */
export function resolvedSpec(title: string, desc: string, items: WorkItem[]): SheetSpec {
  const os = items.map(outcome)
  return {
    title, desc,
    chips: [['work items', items.length], ['autonomous', items.filter((x) => x.end === 'auto').length], ['SLA met', os.filter((o) => o.slaRes).length]],
    head: ['Work item', 'Subject', 'Type', 'Path', 'Created', 'Time to resolve', 'First reply', 'Resolution SLA', 'Rating'],
    rows: [...items].sort((a, b) => b.at - a.at).map((x) => {
      const o = outcome(x)
      return [<span className="num lp-muted">{x.id}</span>, x.subj, x.route === 'chat' ? 'Conversation' : x.type, pathLabel(x), tm(x), fhrs(o.resH), fhrs(o.frH),
        <span className={`lp-sla is-${o.slaRes ? 'ok' : 'breach'}`}>{o.slaRes ? 'Met' : 'Missed'}</span>, o.rated ? (o.positive ? 'Positive' : 'Negative') : 'Not rated']
    }),
  }
}

/**
 * How we did: the resolved work items the page shows (the range, the work type and the path from the bar at the top),
 * with every tile, chart and list made from the same rows. Each tile opens the work items behind it.
 */
export function HowWeDid({ rng, now, items, prior, path, open, windowLab }: { rng: MapRange; now: number; items: WorkItem[]; prior: WorkItem[]; path: PathFilter; open: (spec: SheetSpec) => void; windowLab: string }) {
  const [tip, setTip] = useState<Tip>(null)
  const S = STEPS[rng]
  const ks: PathK[] = path === 'all' ? ['auto', 'assist', 'human'] : [path]
  const M = measures(items), P = measures(prior)
  const pct = (a: number, b: number) => (b ? `${Math.abs(((a - b) / b) * 100).toFixed(1)}%` : '')
  const auto = items.filter((x) => x.end === 'auto'), rated = items.filter((x) => outcome(x).rated)
  const defl = ks.includes('auto')
  const dash = '–'
  const tiles: { l: string; s: string; v: string; up: boolean; good: boolean; d: string; sub: string; met?: boolean; tip: string; spec: () => SheetSpec }[] = [
    { l: 'Deflection', s: 'No Human involved', v: defl ? fint(M.auto) : dash, up: M.auto >= P.auto, good: M.auto >= P.auto, d: defl ? pct(M.auto, P.auto) : '', sub: defl ? `${fpct0(M.auto / Math.max(1, M.n))} of all resolved` : 'Only Autonomous work counts', tip: HOW_DEF.defl,
      spec: () => resolvedSpec('Deflection', `${HOW_DEF.defl} Created ${windowLab}.`, auto) },
    { l: 'Resolved', s: 'Work items resolved', v: fint(M.n), up: M.n >= P.n, good: M.n >= P.n, d: pct(M.n, P.n), sub: `vs ${S.prev}`, tip: HOW_DEF.res,
      spec: () => resolvedSpec('Resolved', `Work items created ${windowLab} that are now resolved.`, items) },
    { l: 'MTTR', s: 'Time to resolve', v: M.mttr === null ? dash : fhrs(M.mttr), up: (M.mttr ?? 0) > (P.mttr ?? 0), good: (M.mttr ?? 0) <= (P.mttr ?? Infinity), d: M.mttr !== null && P.mttr ? pct(M.mttr, P.mttr) : '', sub: `Target ${fhrs(TARGET.mttrH)}`, met: M.mttr === null ? undefined : M.mttr <= TARGET.mttrH, tip: HOW_DEF.mttr,
      spec: () => resolvedSpec('MTTR', `${HOW_DEF.mttr} The mean of Time to resolve over these work items, created ${windowLab}.`, items) },
    { l: 'MTTA', s: 'Time to first reply', v: M.mtta === null ? dash : fhrs(M.mtta), up: (M.mtta ?? 0) > (P.mtta ?? 0), good: (M.mtta ?? 0) <= (P.mtta ?? Infinity), d: M.mtta !== null && P.mtta !== null ? `${Math.abs(Math.round((M.mtta - P.mtta) * 60))}m` : '', sub: `Target ${fhrs(TARGET.mttaH)}`, met: M.mtta === null ? undefined : M.mtta <= TARGET.mttaH, tip: HOW_DEF.mtta,
      spec: () => resolvedSpec('MTTA', `${HOW_DEF.mtta} The mean of First reply over these work items, created ${windowLab}.`, items) },
    { l: 'ESAT', s: 'Requester satisfaction', v: M.esat === null ? dash : `${(M.esat * 100).toFixed(1)}%`, up: (M.esat ?? 0) >= (P.esat ?? 0), good: (M.esat ?? 0) >= (P.esat ?? 0), d: M.esat !== null && P.esat !== null ? `${Math.abs((M.esat - P.esat) * 100).toFixed(1)} pts` : '', sub: `${fint(M.rated)} rated · target ${fpct0(TARGET.esat)}`, met: M.esat === null ? undefined : Math.round(M.esat * 1000) >= TARGET.esat * 1000, tip: HOW_DEF.esat,
      spec: () => resolvedSpec('ESAT', `${HOW_DEF.esat} Only the work items with a rating, created ${windowLab}.`, rated) },
  ]
  const at = (e: React.MouseEvent, t: ReactNode, where: 'ty' = 'ty') => {
    const box = (e.currentTarget.closest('.lv3-tipbox') as HTMLElement).getBoundingClientRect()
    setTip({ at: where, x: Math.min(e.clientX - box.left, box.width - 230), y: Math.min(e.clientY - box.top, box.height - 130), t })
  }
  const off = () => setTip(null)
  const tipEl = (where: 'ty') => tip?.at === where ? <div className="lv3-tip" style={{ transform: `translate(${tip.x}px, ${tip.y}px)` }} role="status">{tip.t}</div> : null

  // The trend: the same work items in the range's steps, by created date. Human only on its own is split by where it came from.
  const cur = steps(items, rng, now), prv = steps(prior, rng, now, 1)
  const buckets: Bucket[] = cur.map((b) => {
    const c = (k: PathK) => b.items.filter((x) => x.end === k).length
    return { label: b.label, auto: c('auto'), assist: c('assist'), human: c('human'), total: b.items.length }
  })
  const WHO = PATHS.filter((x) => ks.includes(x.k))
  const series: Series[] = path === 'human'
    ? HUMAN_SRC.map((x) => ({ k: x.k, lab: x.lab, c: x.c, v: cur.map((b) => b.items.filter((i) => humanSrc(i) === x.k).length) }))
    : WHO.map((x) => ({ k: x.k, lab: x.lab, c: x.c, v: buckets.map((b) => b[x.k]) }))
  const src = HUMAN_SRC.map((x) => ({ ...x, v: items.filter((i) => humanSrc(i) === x.k).length }))
  const srcTot = Math.max(1, src.reduce((t, x) => t + x.v, 0))
  const byType = ['Incident', 'Service request', 'Conversation'].map((t) => {
    const mine = items.filter((x) => (x.route === 'chat' ? 'Conversation' : x.type) === t)
    return { t, mine, v: { auto: mine.filter((x) => x.end === 'auto').length, assist: mine.filter((x) => x.end === 'assist').length, human: mine.filter((x) => x.end === 'human').length } as Record<PathK, number> }
  })
  // The path key used to float at the top of the section, away from any one chart. It now sits
  // under By request type, which is the chart that needs it; every other chart carries its own.
  const pathKey = (
    <ul className="po-legend-row" aria-label="Paths">
      {PATHS.filter((x) => ks.includes(x.k)).map((x) => (
        <li key={x.k}><span className="po-legend-b is-static"><i style={{ background: x.c }} /><span>{x.lab}</span></span></li>
      ))}
    </ul>
  )
  return (
    <section className="lp-sec2" aria-labelledby="lp-how-h">
      <Head id="lp-how-h" title="How we did" note={<span className="lp-cnt">Resolved work, created {windowLab}</span>} />
      <div className="lp-card lp-how-card">
      <div className="lp-card lv3-ks">
        {tiles.map((t) => (
          <button key={t.l} type="button" className="lv3-k lp-kbtn" title={t.tip} onClick={() => open(t.spec())} aria-label={`${t.l}: ${t.v}. Show the work items behind it`}>
            <span className="lv3-kh"><span className="lp-kl">{t.l}</span>{t.met === undefined ? null : <span className={`lv3-met${t.met ? '' : ' is-miss'}`}>{t.met ? '✓ Met' : '✕ Missed'}</span>}</span>
            <span className="lp-ksub">{t.s}</span>
            <Num v={t.v} className="lp-kn" />
            {/* One change chip, shared with the Performance tab. `good` and `up` are already tracked
                separately per tile, which is exactly what goodWhen expresses: MTTR and MTTA are good
                when they fall, so the arrow still points down and the tone still reads as a win. */}
            <span className="lv3-kd">{t.d ? <Delta change={null} amount={t.d} direction={parseFloat(t.d) === 0 ? 'flat' : t.up ? 'up' : 'down'} goodWhen={t.good === t.up ? 'up' : 'down'} label={`vs ${S.prev}`} compact /> : null}<span>{t.sub}</span></span>
            <span className="lp-kmore" aria-hidden="true">View work items ›</span>
          </button>
        ))}
      </div>
      {ks.includes('human') ? (
        <div className="lp-card lp-hstrip">
          <span className="lp-hstrip-h" title={HOW_DEF.hsrc}>Human only by source</span>
          <span className="lp-hsplit-bar" role="img" aria-label={src.map((x) => `${x.lab} ${x.v}`).join(', ')}>
            {src.map((x) => (x.v ? <i key={x.k} style={{ flexGrow: x.v, background: x.c }} /> : null))}
          </span>
          {/* Zone 4, the same legend as every other chart on the page: below the bar, left aligned,
              carrying each source's count and share. It used to sit in a third grid column. */}
          <ul className="po-legend-row" aria-label="Human only sources">
            {src.map((x) => (
              <li key={x.k}>
                <span className="po-legend-b is-static" title={x.long}>
                  <i style={{ background: x.c }} />
                  <span>{x.lab}</span>
                  <b className="num">{fint(x.v)}</b>
                  <em className="num">{Math.round((x.v / srcTot) * 100)}%</em>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="lp-hstack">
        <Trend cur={buckets} prv={prv.map((b) => b.items.length)} series={series} run={S.run} unit={S.unit} prevName={S.prev} />
        <div className="lp-pair">
        <div className="lp-card lv3-tipbox" onMouseLeave={off}>
          <div className="lv3-ch"><h4>By request type</h4></div>
          <div className="lv3-rts">
            {byType.map((t) => {
              const vs = PATHS.map((x) => (ks.includes(x.k) ? t.v[x.k] : 0)), n = vs.reduce((a, b) => a + b, 0)
              return n ? (
                <button key={t.t} type="button" className="lv3-rt lp-rtbtn" onClick={() => open(resolvedSpec(t.t, `Resolved ${t.t.toLowerCase()}s, created ${windowLab}.`, t.mine))} aria-label={`${t.t}: ${n} resolved. Show them`}>
                  <span className="lv3-rtn">{t.t}</span>
                  <b className="num">{fint(n)}</b>
                  <span className="lv3-rtb">
                    {vs.map((v, j) => {
                      const x = PATHS[j], sh = v / Math.max(1, n)
                      return v ? (
                        <i key={x.k} style={{ flexGrow: v, background: x.c, color: x.ink }}
                          onMouseMove={(e) => at(e, <><b>{t.t}</b><span><i style={{ background: x.c }} />{x.lab}<em>{fint(v)} · {fpct0(sh)}</em></span></>, 'ty')}>
                          {sh >= 0.14 ? fpct0(sh) : ''}
                        </i>
                      ) : null
                    })}
                  </span>
                </button>
              ) : null
            })}
            {items.length ? null : <p className="lp-empty">Nothing resolved in this range.</p>}
          </div>
          {items.length ? pathKey : null}
          {tipEl('ty')}
        </div>
        <SlaTrend cur={cur} run={S.run} unit={S.unit} />
        </div>
      </div>
      <p className="po-note lv2-more">Quality scores and longer trends are in <Link to={PERF}>Performance →</Link></p>
      </div>
    </section>
  )
}

// ---------- SLA compliance ----------
// Two measures, so two slots, and for a pair the family separates best at 2 and 4: brand blue
// against violet, dE 18.3 to normal vision and 13.2 under protanopia. These used to be success
// green and a warning/grey mix, which read as "good" and "warning" wherever the lines actually sat;
// status colour is reserved for state and never carries a series.
const SLA_LINES = [
  { k: 'res', lab: 'Resolution SLA compliance', c: 'var(--ch-1)' },
  { k: 'fr', lab: 'First response compliance', c: 'var(--ch-3)' },
] as const
/**
 * Share of the work items that met their resolution SLA and their first response SLA, per step of the range, made
 * from the same work items as the rest of How we did. Short ranges have few items per step, so they show the
 * running share; a step with no work items carries the last value forward.
 */
function SlaTrend({ cur, run, unit }: { cur: { label: string; items: WorkItem[] }[]; run: boolean; unit: string }) {
  const n = cur.length
  const share = (xs: WorkItem[], k: 'res' | 'fr') => (xs.length ? xs.filter((x) => (k === 'res' ? outcome(x).slaRes : outcome(x).slaFr)).length / xs.length : null)
  const lines = SLA_LINES.map((l) => {
    let last: number | null = null
    const v = cur.map((_, i) => { const xs = run ? cur.slice(0, i + 1).flatMap((b) => b.items) : cur[i].items; const q = share(xs, l.k); if (q !== null) last = q; return last })
    const first = v.find((q) => q !== null) ?? null
    return { ...l, v: v.map((q) => q ?? first) }
  })
  const has = lines.some((l) => l.v.some((q) => q !== null))
  const [hv, setHv] = useState<{ i: number; px: number } | null>(null)
  const plot = useRef<HTMLDivElement>(null), [pw, setPw] = useState(420)
  useLayoutEffect(() => {
    const el = plot.current; if (!el) return
    const ro = new ResizeObserver(() => setPw(Math.round(el.clientWidth) || 420)); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const vals = lines.flatMap((l) => l.v.filter((q): q is number => q !== null))
  // The axis starts at the 10% step below the lowest value, so the lines are not squashed at the top.
  const lo = Math.min(0.9, Math.floor(Math.min(1, ...vals) * 10) / 10), hi = 1
  const ticks = Array.from({ length: Math.round((hi - lo) * 10) + 1 }, (_, i) => lo + i / 10)
  // The shared half-panel grid, same margins as every other chart.
  const W = Math.max(300, pw), H = 200, L = 44, R = 16, T = 24, Bt = 32
  const x = (i: number) => L + (n < 2 ? 0 : (i * (W - L - R)) / (n - 1)), y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - Bt)
  const every = Math.max(1, Math.ceil(n / Math.max(3, Math.floor((W - L - R) / 72))))
  const move = (e: React.MouseEvent<SVGRectElement>) => {
    const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(), box = (e.currentTarget.closest('.lv3-tipbox') as HTMLElement).getBoundingClientRect()
    const i = Math.max(0, Math.min(n - 1, Math.round(((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * (n - 1))))
    setHv({ i, px: Math.min(e.clientX - box.left + 14, box.width - 250) })
  }
  const p = (v: number | null) => (v === null ? '–' : `${(v * 100).toFixed(1)}%`)
  return (
    <div className="lp-card lv3-tipbox lp-sla-card" onMouseLeave={() => setHv(null)}>
      <div className="lv3-ch"><h4 title={HOW_DEF.sla}>SLA compliance</h4>{run ? <p>Running share over the range</p> : null}</div>
      {has ? (
        <div className="lv3-plot" ref={plot}>
          <svg className="lv3-line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`SLA compliance per ${unit}. ${lines.map((l) => `${l.lab} latest ${p(l.v[n - 1])}`).join(', ')}`}>
            {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className={t === lo ? 'lv3-base' : 'lv3-grid'} /><text x={L - 8} y={y(t) + 3.5} textAnchor="end" className="lp-ax">{Math.round(t * 100)}%</text></g>)}
            {cur.map((b, i) => (i % every === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < every)
              ? <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="lp-ax">{b.label}</text> : null)}
            {hv ? <line x1={x(hv.i)} x2={x(hv.i)} y1={T} y2={H - Bt} className="lv3-cross" /> : null}
            {lines.map((l) => <path key={l.k} d={l.v.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q ?? lo).toFixed(1)}`).join(' ')} fill="none" stroke={l.c} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="lv3-ln" />)}
            {n <= 31 ? lines.map((l) => l.v.map((q, i) => (q === null ? null : <circle key={`${l.k}${i}`} cx={x(i)} cy={y(q)} r={hv?.i === i ? 5 : 4} fill={hv?.i === i ? 'var(--surface-card)' : l.c} stroke={hv?.i === i ? l.c : 'var(--surface-card)'} strokeWidth="2" />))) : null}
            <rect x={L} y={T} width={W - L - R} height={H - T - Bt} fill="transparent" onMouseMove={move} />
          </svg>
        </div>
      ) : <p className="lp-empty">Nothing resolved in this range.</p>}
      {has ? (
        <ul className="po-legend-row" aria-label="Series">
          {lines.map((l) => (
            <li key={l.k}>
              <span className="po-legend-b is-static">
                <i style={{ background: l.c }} />
                <span>{l.lab}</span>
                <b className="num">{p(l.v[n - 1])}</b>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {hv ? (
        <div className="lv3-tip" style={{ transform: `translate(${hv.px}px, 76px)` }} role="status">
          <b>{cur[hv.i].label}{run ? ', running' : ''}</b>
          {lines.map((l) => <span key={l.k}><i style={{ background: l.c }} />{l.lab}<em>{p(l.v[hv.i])}</em></span>)}
        </div>
      ) : null}
    </div>
  )
}

// ---------- Solution articles ----------
/** The Knowledge Curator's section at the bottom of the page. */
export function Articles({ s }: { s: Snap }) {
  const drafts = s.cur.length, total = s.kb.pub + drafts
  const oldestDraft = oldest(s.cur)
  return (
    <div className="lp-card lv3-kb1 lp-kc-card">
      <div className="lv3-ch"><h4>Solution articles</h4><span className="po-note"><b className="lp-strong num">{fint(total)}</b> articles · {fint(s.kb.pub)} published · {drafts} drafts</span></div>
      <div className="lv3-pipe"><div>In SME review<Num v={s.kb.review} /></div><div>Ready to publish<Num v={s.kb.ready} /></div><div>Oldest draft<Num v={oldestDraft >= 86400 ? `${Math.floor(oldestDraft / 86400)} d` : fdur(oldestDraft)} /></div></div>
      {s.kb.folders.map((f) => (
        <div key={f.f} className="lv3-fr"><span>{f.f}</span><span className="lv3-s"><i style={{ flexGrow: f.pub, background: 'var(--ch-1)' }} /><i style={{ flexGrow: f.un, background: 'var(--ch-3)' }} /></span><span className="po-note"><b className="lp-strong">{f.pub}</b> · {f.un} drafts</span></div>
      ))}
    </div>
  )
}
