import { useEffect, useState, type MouseEvent } from 'react'
import { usePlotWidth } from '../../../../../components/ui'
import { BANDS } from './bands'
import { fmtRange } from './periods'
import { LOW, type Bucket, type Cmp, type Line } from './workView'

/* The shared chart grid. The width is the container's, so one unit is one CSS pixel and the labels
   really are --fs-caption; a fixed viewBox stretched to the panel drew this chart at 1.41x, which
   put its 12px type at 17px. Only the height is fixed. L 44 holds a one-decimal tick, B 30 a row of
   dates, R 16 keeps the last mark off the edge. Series names used to live in a 170-unit right-hand
   margin; they are in the legend below now. */
const H0 = 232, T = 20, B = 30, L = 44, R = 16
/* Below this the wrapper scrolls sideways. Kept low, because the date labels thin themselves to the
   width available: scrolling pushes the y axis out of view, and a chart with no readable scale is
   worse than one with fewer dates on it. */
const MIN_W = 300
const md = (d: Date) => `${d.toLocaleDateString('en-US', { month: 'short' })} ${d.getDate()}`
/** Straight segments between the points, so each step reads as the real change from one day or week to the next. */
const straight = (pts: [number, number][]) => pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px},${py}`).join(' ')

interface Props { lines: Line[]; buckets: Bucket[]; cmp: Cmp; human: number | null; gap: boolean; target: number; /** The range average, drawn as a thin dashed line so the headline score has a place on the chart. */ avg?: number; label: string; pick: string | null; onPick: (id: string | null) => void; /** Draw the series legend under the plot. A page that brings its own legend, as toggles, turns it off. */ legend?: boolean; /** Plot height in px. */ height?: number; /** Periods whose run failed or had no tickets, by position. The line breaks there instead of dropping to zero, so an average is never pulled down by a missing run. */ missed?: boolean[] }
/** Score out of 5 per day or week for the picked period. Compare draws the other period faint and dashed on the same days;
 *  Human baseline shades the gap to Human only (by flow) or draws it as a reference line. Hollow points have few items.
 *  Hover for every line's score on a day or week; click a line to focus it. */
export function TrendChart({ lines, buckets, cmp, human, gap, target, avg, label, pick, onPick, legend = true, height = H0, missed }: Props) {
  const H = height
  const miss = (i: number) => !!missed?.[i]
  const [hv, setHv] = useState<number | null>(null)
  const [box, W] = usePlotWidth(MIN_W)
  // On a phone the chart scrolls sideways; start at the right, on the latest days.
  useEffect(() => { const el = box.current; if (el) el.scrollLeft = el.scrollWidth }, [buckets.length])
  const n = buckets.length, ref = cmp === 'human' && !gap && human !== null
  const all = lines.flatMap((l) => [...l.ys.filter((_, i) => !miss(i)), ...(l.ws ?? [])]).concat([target], avg !== undefined ? [avg] : [], ref && human !== null ? [human] : [])
  const lo = Math.floor((Math.min(...all) - 0.15) * 2) / 2, hi = Math.min(5, Math.ceil((Math.max(...all) + 0.15) * 2) / 2)
  const step = (W - L - R) / Math.max(1, n - 1), x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + i * step), y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B)
  // The points of a line in unbroken runs: a missed period ends one run and the next starts after it.
  const runs = (ys: number[]) => { const out: [number, number][][] = []; let cur: [number, number][] = []; ys.forEach((v, i) => { if (miss(i)) { if (cur.length) out.push(cur); cur = [] } else cur.push([x(i), y(v)]) }); if (cur.length) out.push(cur); return out }
  const pathOf = (ys: number[]) => runs(ys).map(straight).join(' ')
  const anyMiss = !!missed?.some(Boolean)
  const ticks = Array.from({ length: Math.round((hi - lo) * 2) + 1 }, (_, i) => lo + i / 2)
  // One date label per ~68px of plot, so they never collide and the axis stays put on a phone.
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 68))))
  const top = lines[0], base = lines.find((l) => l.human)
  const gapPath = gap && top && base && n > 1 ? (() => {
    const a = top.ys.map((v, i) => [x(i), y(v)] as [number, number]), h = base.ys.map((v, i) => [x(i), y(v)] as [number, number]).reverse()
    return `${straight(a)} ${straight(h).replace(/^M/, 'L')} Z`
  })() : null
  const move = (e: MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), vx = ((e.clientX - r.left) / r.width) * W
    setHv(n === 1 ? 0 : vx < L - step / 2 || vx > W - R + step / 2 ? null : Math.max(0, Math.min(n - 1, Math.round((vx - L) / step))))
  }
  const tipLeft = hv === null ? 0 : (x(hv) / W) * 100
  const low = hv === null ? [] : lines.filter((l) => l.vol[hv] < LOW).map((l) => l.n)
  return (
    <>
    <div className="po-chart" ref={box} onMouseLeave={() => setHv(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} onMouseMove={move} role="group" aria-label={`${label}. ${lines.map((l) => `${l.n} ${l.cur.toFixed(1)}${l.was !== null ? `, was ${l.was.toFixed(1)}` : ''}`).join('; ')}.`}>
        {n > 1 && n <= 14 ? buckets.map((_, i) => <line key={`g${i}`} x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="var(--dv-grid)" opacity={0.45} strokeDasharray="2 4" />) : null}
        {hv !== null && n > 1 ? <rect x={x(hv) - step / 2} y={T} width={step} height={H - T - B} fill="var(--pf-brand)" opacity={0.06} /> : null}
        {missed ? missed.map((m, i) => (m ? <g key={`m${i}`}><rect x={x(i) - step / 2} y={T} width={Math.max(8, step)} height={H - T - B} className="po-miss" />{step >= 56 ? <text x={x(i)} y={H - B - 8} textAnchor="middle" className="po-ax">No data</text> : null}</g> : null)) : null}
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--dv-grid)" opacity={0.7} /><text x={L - 8} y={y(v) + 4} className="po-ax" textAnchor="end">{v.toFixed(1)}</text></g>)}
        {gapPath ? <path d={gapPath} className="po-gap" /> : null}
        <line x1={L} x2={W - R} y1={y(target)} y2={y(target)} stroke="var(--dv-band-good)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={L + 6} y={y(target) - 6} className="po-halo po-ref" fill="var(--text-muted)">{BANDS[2].n} {target.toFixed(1)}</text>
        {avg !== undefined && n > 1 ? <><line x1={L} x2={W - R} y1={y(avg)} y2={y(avg)} stroke="var(--text-strong)" strokeWidth={1} strokeDasharray="2 3" opacity={0.7} /><text x={W - R - 2} y={y(avg) + (y(avg) - y(target) < 18 ? 14 : -5)} className="po-halo po-ref" textAnchor="end" fill="var(--text-strong)">Range avg {avg.toFixed(1)}</text><text x={W - R} y={10} className="po-ax" textAnchor="end">Scale starts at {lo.toFixed(1)}</text></> : null}
        {ref && human !== null ? <><line x1={L} x2={W - R} y1={y(human)} y2={y(human)} stroke="var(--dv-human)" strokeWidth={2} strokeDasharray="2 4" /><text x={L + 6} y={y(human) + 14} className="po-halo po-ref" fill="var(--dv-human)">Human baseline {human.toFixed(1)}</text></> : null}
        {gapPath && top && base ? <text x={x(n - 1) - 8} y={(y(top.ys[n - 1]) + y(base.ys[n - 1])) / 2 + 4} className="po-halo po-gap-n" textAnchor="end" fill="var(--pf-brand-text)">{top.cur - base.cur >= 0 ? '+' : ''}{(top.cur - base.cur).toFixed(1)} gap</text> : null}
        {buckets.map((b, i) => ((n - 1 - i) % every === 0 ? <text key={i} x={x(i)} y={H - 10} className="po-ax" textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{md(b.from)}</text> : null))}
        {hv !== null ? <line x1={x(hv)} x2={x(hv)} y1={T} y2={H - B} stroke="var(--line-strong)" /> : null}
        {/* One line on its own gets a soft area under it, so a single trend reads as a shape and not a thread. */}
        {lines.length === 1 && n > 1 ? (() => {
          const l = lines[0]
          return <><defs><linearGradient id="po-area-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={l.c} stopOpacity="0.22" /><stop offset="1" stopColor={l.c} stopOpacity="0" /></linearGradient></defs>{runs(l.ys).map((r, k) => <path key={k} d={`${straight(r)} L${r[r.length - 1][0]},${y(lo)} L${r[0][0]},${y(lo)} Z`} fill="url(#po-area-g)" />)}</>
        })() : null}
        {lines.map((l) => {
          const on = pick === null || pick === l.id, pts = l.ys.map((v, i) => [x(i), y(v)] as [number, number])
          const picked = pick === l.id
          const toggle = () => onPick(picked ? null : l.id)
          return (
            // A line is a real control: clicking or pressing it focuses that series and opens it in
            // the list below, so it carries a role, a tab stop and Enter/Space like any other button.
            <g
              key={l.id}
              opacity={on ? 1 : 0.25}
              className="po-ln"
              role="button"
              tabIndex={0}
              aria-pressed={picked}
              aria-label={`${l.n}, ${l.cur.toFixed(1)}. ${picked ? 'Clear the focus on this line' : 'Focus this line'}`}
              onClick={toggle}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle() } }}
            >
              {l.ws ? <path d={pathOf(l.ws)} fill="none" stroke={l.c} strokeWidth={2} strokeDasharray="5 4" strokeOpacity={0.5} /> : null}
              <path d={pathOf(l.ys)} fill="none" stroke={l.c} strokeWidth={picked ? 3.5 : 2.5} strokeLinecap="round" strokeLinejoin="round" />
              {/* A wide clear stroke so the line is easy to click. */}
              <path d={pathOf(l.ys)} fill="none" stroke="transparent" strokeWidth={14} />
              {/* 8px marks with a 2px surface ring, so overlapping series stay apart. A hollow mark
                  is the low-volume case and keeps the series colour on the outside. */}
              {pts.map(([px, py], i) => {
                if (miss(i)) return null
                const low = l.vol[i] < LOW
                return <circle key={i} cx={px} cy={py} r={hv === i ? 5.5 : i === n - 1 ? 5 : 4} fill={low ? 'var(--surface-card)' : l.c} stroke={low ? l.c : 'var(--surface-card)'} strokeWidth={2} />
              })}
            </g>
          )
        })}
      </svg>
      {hv !== null ? (
        <div className={`po-tip${tipLeft > 60 ? ' is-left' : ''}`} style={{ left: `${tipLeft}%` }} role="status">
          <b>{+buckets[hv].from === +buckets[hv].to ? md(buckets[hv].to) : fmtRange(buckets[hv])}</b>
          {miss(hv) ? <span className="po-tip-miss">Fewer than 30 tickets were available, so none were evaluated.</span> : null}
          {miss(hv) ? null : lines.map((l) => <span key={l.id}><i style={{ background: l.c }} />{l.n}<b className="num">{l.ys[hv].toFixed(1)}</b>{l.ws ? <em className="num">was {l.ws[hv].toFixed(1)}</em> : null}</span>)}
          {lines.length === 1 && !miss(hv) ? <span className="po-tip-n">Tickets evaluated<b className="num">{lines[0].vol[hv].toLocaleString()}</b></span> : null}
          {low.length && !miss(hv) ? <span className="po-tip-low">Few items for {low.join(', ')}, so read with care.</span> : null}
        </div>
      ) : null}
    </div>
    {anyMiss ? <p className="po-gapnote">A break in the line means that period had fewer than 30 tickets, so none were evaluated.</p> : null}
    {/* Zone 4: the legend sits below the plot, carries each series' current score, and focuses a
        series when picked, the same as clicking its line. It stays outside the scrolling plot. */}
    {legend ? <ul className="po-legend-row" aria-label="Series">
      {lines.map((l) => (
        <li key={l.id}>
          <button type="button" className="po-legend-b" aria-pressed={pick === l.id} onClick={() => onPick(pick === l.id ? null : l.id)}>
            <i style={{ background: l.c }} />
            <span>{l.n}</span>
            <b className="num">{l.cur.toFixed(1)}</b>
          </button>
        </li>
      ))}
      {ref && human !== null ? (
        <li>
          <span className="po-legend-b is-static">
            <i className="is-rule" />
            <span>Human baseline</span>
            <b className="num">{human.toFixed(1)}</b>
          </span>
        </li>
      ) : null}
    </ul> : null}
    </>
  )
}
