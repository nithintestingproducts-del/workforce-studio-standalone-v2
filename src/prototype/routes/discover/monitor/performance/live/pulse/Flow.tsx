import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { ACTORS, type WorkerId } from '../../overview/data'
import { EASE_OUT, staggerChild, staggerParent, useReducedMotion } from '../../../../../onboarding/motion'
import { Count, InfoTip } from './bits'
import { DEF, DW, HUMAN_SRC, flowOf, type DwId, type WorkItem } from './workItems'
import { FIRST_RESPONSE_MIN, HELD, openOnPaths, type OpenRow } from './deskData'
import { unassignedOf } from './Views'

// "Where work goes", compact (A1): Channel (the three busiest, the rest as Others), Intake (Employee Concierge, Service desk), Handled by (the Digit Workers
// and the Human), Path (Autonomous, Human assisted, Human only, each with its resolved and open counts). Each box is one pill: name and number
// on one row, one detail line under it. Pills are measured after layout and joined by curves whose thickness
// is the number of work items. Every number opens the work items behind it (`open(key)`).

/** Keys the page turns into a list: all, in:wc, r:chat, w:tr, e:auto, e:assist, e:human, h:fs / h:wc / h:dw, ch:Slack, cho:Mobile|Phone (Others). */
export type FlowKey = string
// The same three steps as Work handled on the Performance tab, so a path is one colour on both.
const PATH_C = { auto: 'var(--ch-0)', assist: 'var(--ch-2)', human: 'var(--ch-4)' }
type Pt = { l: number; r: number; y: number }
/** Channels shown by name; the rest fold into Others. */
const CH_MAX = 3
/** How long a "+n" stays, matching the lp-bump animation. */
const BUMP_MS = 1600

/** A small dot before a detail line: green when the Digit Worker is running. */
const Dot = ({ on }: { on?: boolean }) => <i className={`lp-pdot${on ? ' is-on' : ''}`} aria-hidden="true" />
/** The chevron after a Path name: it opens that path's work items. */
const Chev = <span className="lp-chev" aria-hidden="true">›</span>

/** What the map counts: everything, only conversations settled in the chat (no ticket), or only tickets. */
export type FlowUnit = 'all' | 'conv' | 'tix'
export const FLOW_UNITS: { k: FlowUnit; lab: string }[] = [{ k: 'all', lab: 'Everything' }, { k: 'conv', lab: 'Conversations' }, { k: 'tix', lab: 'Tickets' }]
/** A small label that says which unit a card counts. */
const Tag = ({ kind }: { kind: 'cv' | 'tk' }) => <span className={`lp-tag is-${kind}`}>{kind === 'cv' ? 'Conversations' : 'Tickets'}</span>

export function Flow({ items, scope, running, open, openRows = [], showRows, live = false, now, unit = 'all', before, prevLab = 'the previous period' }: { before?: WorkItem[]; prevLab?: string; unit?: FlowUnit; now?: number; unres?: Set<string>; items: WorkItem[]; scope: WorkerId[]; running: Record<string, boolean>; open: (k: FlowKey) => void; openRows?: OpenRow[]; showRows?: (title: string, desc: string, rows: OpenRow[]) => void; live?: boolean }) {
  const reduce = useReducedMotion()
  // In Live, pass the clock so new work moves across the map instead of landing in every column at once.
  const f = flowOf(items, live && now ? now : Infinity), N = Math.max(1, f.total)
  const held = (w: DwId) => f.per[w].auto + f.per[w].assist + f.per[w].moved + f.per[w].wip
  // The previous period, only when the user asks to compare: each card then shows its change.
  const pf = before ? flowOf(before, Infinity) : null
  // Others opens a small panel listing the channels it holds: on hover, or pinned by a click.
  const [pinned, setPinned] = useState(false), [hover, setHover] = useState(false)
  const othersOpen = pinned || hover, othersEl = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!pinned) return
    const away = (e: MouseEvent) => { if (!othersEl.current?.contains(e.target as Node)) setPinned(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setPinned(false) }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [pinned])
  const wc = scope.includes('wc'), ws = DW.filter((w) => scope.includes(w))
  // What the cards call the things they count, so the switch changes the words as well as the numbers.
  const things = { all: 'requests', conv: 'conversations', tix: 'tickets' }[unit]
  const pct = (v: number) => `${Math.round((v / N) * 100)}%`

  // Measure the cards so the curves meet their edges, and again whenever the layout or the numbers change.
  const box = useRef<HTMLDivElement>(null), els = useRef<Record<string, HTMLElement | null>>({})
  const [pts, setPts] = useState<Record<string, Pt>>({})
  const set = (id: string, el: HTMLElement | null) => { els.current[id] = el }
  // What is still open on each path comes from the open work items, never more than the path has on the map.
  // Open work nobody has picked up: the one queue on this map that needs a person.
  const op = openOnPaths(openRows, { auto: f.auto - f.chat, assist: f.assist, human: f.humanDone })
  const un = unassignedOf([...op.assist, ...op.human])
  const unRows = [...un.assist, ...un.human]
  // What a Service desk manager acts on first: Human work past its SLA, and work that breaches within the hour.
  const frLate = [...unRows].filter((r) => r.frLate)
  // Open Human work by each SLA. First response: overdue, or on track. Resolution: breached, at risk, or on track.
  const hOpen = op.human
  const frSplit = { late: frLate.length, ok: Math.max(0, hOpen.length - frLate.length) }
  const resSplit = { breach: hOpen.filter((r) => r.sla === 'breach'), risk: hOpen.filter((r) => r.sla === 'risk'), ok: hOpen.filter((r) => r.sla === 'ok').length }
  const pastSla = op.human.filter((r) => r.sla === 'breach'), dueSoon = op.human.filter((r) => r.sla === 'risk')
  const sig = JSON.stringify(f) + unit + openRows.length + unRows.length
  useLayoutEffect(() => {
    const measure = () => {
      const b = box.current?.getBoundingClientRect(); if (!b) return
      const next: Record<string, Pt> = {}
      for (const [k, el] of Object.entries(els.current)) { if (!el) continue; const r = el.getBoundingClientRect(); next[k] = { l: r.left - b.left, r: r.right - b.left, y: r.top - b.top + r.height / 2 } }
      setPts(next)
    }
    measure()
    // The cards rise into place on first show, so measure again once they have settled.
    const t = window.setTimeout(measure, 700)
    const ro = new ResizeObserver(measure); if (box.current) ro.observe(box.current)
    return () => { ro.disconnect(); window.clearTimeout(t) }
  }, [sig, wc, ws.length])

  // Channels: the busiest three by name, the rest folded into one Others pill.
  const chs = f.channels.filter((c) => c.n).sort((a, b) => b.n - a.n)
  const rest = chs.slice(CH_MAX)
  const chRows = [
    ...chs.slice(0, CH_MAX).map((c) => ({ id: `ch-${c.c}`, k: `ch:${c.c}`, name: c.c, n: c.n, wc: c.wc, fs: c.fs, names: '' })),
    ...(rest.length ? [{ id: 'ch-rest', k: `cho:${rest.map((c) => c.c).join('|')}`, name: 'Others', n: rest.reduce((s, c) => s + c.n, 0), wc: rest.reduce((s, c) => s + c.wc, 0), fs: rest.reduce((s, c) => s + c.fs, 0), names: rest.map((c) => c.c).join(', ') }] : []),
  ]

  // Where a conversation turns into a ticket: the gap between the Concierge and the Workers.
  const edges: { a: string; b: string; v: number; c: string; lab: string }[] = []
  chRows.forEach((c) => {
    if (wc) edges.push({ a: c.id, b: 'wc', v: c.wc, c: 'var(--ch-rest)', lab: `${c.wc} from ${c.name} to the Employee Concierge` })
    edges.push({ a: c.id, b: 'fs', v: c.fs, c: 'var(--ch-rest)', lab: `${c.fs} from ${c.name} raised in the Service desk` })
  })
  // Human only fills from all three sources: Service desk, the Concierge and the Digit Workers.
  if (wc) {
    edges.push({ a: 'wc', b: 'auto', v: f.chat, c: PATH_C.auto, lab: `${f.chat} answered in chat` })
    ws.forEach((w) => edges.push({ a: 'wc', b: w, v: held(w), c: ACTORS[w].c, lab: `Sent to ${ACTORS[w].name}` }))
    edges.push({ a: 'wc', b: 'hu', v: f.src.wc, c: PATH_C.human, lab: `${f.src.wc} sent straight to a Human by the Concierge` })
  }
  edges.push({ a: 'fs', b: 'hu', v: f.src.fs, c: PATH_C.human, lab: `${f.src.fs} raised straight in the Service desk` })
  ws.forEach((w) => {
    edges.push({ a: w, b: 'auto', v: f.per[w].auto, c: PATH_C.auto, lab: `${f.per[w].auto} resolved by ${ACTORS[w].name} alone` })
    edges.push({ a: w, b: 'assist', v: f.per[w].assist, c: PATH_C.assist, lab: `${f.per[w].assist} resolved by ${ACTORS[w].name} after a Human approval` })
    edges.push({ a: w, b: 'hu', v: f.per[w].moved, c: PATH_C.human, lab: `${f.per[w].moved} ${ACTORS[w].name} could not resolve, passed to a Human` })
  })
  edges.push({ a: 'hu', b: 'human', v: f.humanDone, c: PATH_C.human, lab: `${f.humanDone} resolved by a Human` })
  const width = (v: number) => Math.max(1.5, Math.min(16, Math.round((v / N) * 44)))

  // Live ticking: a number that went up since the previous tick shows a "+n" that floats up and fades.
  // A bump is kept for its whole animation, so a re-render (the map re-measures after each tick) does not cut it short.
  const prev = useRef<Record<string, number>>({})
  const bumps = useRef<Record<string, { d: number; v: number; until: number }>>({})
  const seen: Record<string, number> = {}
  useEffect(() => { prev.current = { ...prev.current, ...seen } })
  const bump = (k: string, v: number) => {
    seen[k] = v
    const was = prev.current[k], t = Date.now()
    if (live && was !== undefined && v > was && bumps.current[k]?.v !== v) bumps.current[k] = { d: v - was, v, until: t + BUMP_MS }
    const b = bumps.current[k]
    return live && b && b.until > t ? b : null
  }
  /** One pill: a button with the name and number (opens its work items), then one detail line. */
  /** What a card was in the previous period, or undefined when not comparing. */
  const prevOf = (id: string): number | undefined => {
    if (!pf) return undefined
    if (id.startsWith('ch-') && id !== 'ch-rest') return pf.channels.find((c) => c.c === id.slice(3))?.n ?? 0
    if (id === 'ch-rest') return rest.reduce((t, c) => t + (pf.channels.find((q) => q.c === c.c)?.n ?? 0), 0)
    if (id === 'wc') return pf.viaWc
    if (id === 'fs') return pf.direct
    if (id === 'hu') return pf.human
    if (id === 'auto') return pf.auto
    if (id === 'assist') return pf.assist
    if (id === 'human') return pf.humanDone
    if ((DW as readonly string[]).includes(id)) { const w = id as DwId; return pf.per[w].auto + pf.per[w].assist + pf.per[w].moved + pf.per[w].wip }
    return undefined
  }
  const deltaOf = (id: string, cur: number) => {
    const was = prevOf(id)
    if (was === undefined) return null
    const p = was ? Math.round(((cur - was) / was) * 100) : cur ? 100 : 0
    const dir = !was && cur ? 'new' : p > 0 ? 'up' : p < 0 ? 'dn' : 'same'
    // Green and red only where the direction means something: more Autonomous is good, more Human only is not. Volume cards stay neutral.
    const tone = id === 'auto' ? (dir === 'up' ? 'good' : dir === 'dn' ? 'bad' : '') : id === 'human' ? (dir === 'up' ? 'bad' : dir === 'dn' ? 'good' : '') : ''
    return (
      <span className={`lp-delta is-${dir}${tone ? ` is-${tone}` : ''}`} title={`${was} in ${prevLab}`}>
        {dir === 'new' ? 'new' : dir === 'same' ? 'no change' : <>{dir === 'up' ? '▲' : '▼'} {Math.abs(p)}%</>}
      </span>
    )
  }
  const pill = (id: string, k: FlowKey, name: string, v: number, sub: ReactNode, tone = '', lead: ReactNode = null, tail: ReactNode = null, hint?: string, after: ReactNode = null) => {
    const b = bump(k, v)
    // Only Handled by and Path open their work items; Channel and Intake are context.
    const linked = !(k.startsWith('ch:') || k.startsWith('cho:') || k === 'in:wc' || k === 'h:fs')
    const inner = <>{lead}<b>{name}</b>{after}<span className="lp-pill-n"><Count v={v} />{b ? <span key={`${k}-${b.v}`} className="lp-bump" aria-hidden="true">+{b.d}</span> : null}</span></>
    const isRest = id === 'ch-rest'
    return (
      <motion.div key={id} ref={(el: HTMLDivElement | null) => { set(id, el); if (isRest) othersEl.current = el }} variants={staggerChild(reduce)} className={`lp-pill${tone ? ` ${tone.split(' ').map((t) => `is-${t}`).join(' ')}` : ''}`}
        onMouseEnter={isRest ? () => setHover(true) : undefined} onMouseLeave={isRest ? () => setHover(false) : undefined}>
        {isRest ? (
          <button type="button" className="lp-pill-h" aria-haspopup="true" aria-expanded={othersOpen} onClick={() => setPinned(!pinned)} aria-label={`Others: ${v} requests from ${rest.length} more channels. Show the split`}>{inner}</button>
        ) : linked ? (
          <button type="button" className="lp-pill-h" onClick={() => open(k)} title={hint} aria-label={`${name}: ${v} work items. Show them`}>{inner}</button>
        ) : (
          <div className="lp-pill-h is-static">{inner}</div>
        )}
        <span className="lp-pill-sub">{sub}{deltaOf(id, v)}</span>
        {tail}
        {isRest && othersOpen ? (
          <div className="lp-pop" role="dialog" aria-label="Other channels">
            <div className="lp-pop-h">Other channels</div>
            {rest.map((c) => (
              <div className="lp-pop-r" key={c.c}>
                <span>{c.c}</span>
                <span className="lp-pop-bar"><i style={{ width: `${Math.round((c.n / Math.max(1, v)) * 100)}%` }} /></span>
                <b className="num">{c.n}</b><span className="lp-pop-p">{pct(c.n)}</span>
              </div>
            ))}
          </div>
        ) : null}
      </motion.div>
    )
  }
  // One definition where it is needed: what the three outcomes mean.
  // The unit sits in the column subtext where the column is pure (Channel: requests; Handled by: tickets). Intake and Path are mixed, so their cards say it themselves.
  const heads: [string, string, string?][] = [['Channel', 'Requests that came in'], ['Intake', 'Who received it first'], ['Handled by', unit === 'conv' ? 'Who worked on it' : 'Who worked on the tickets'], ['Path', 'How it ended', DEF.outcomes]]
  const col = (kids: ReactNode) => (
    <motion.div className="lp-fcol" variants={staggerParent(reduce, 0.04)} initial="initial" animate="animate">{kids}</motion.div>
  )
  /** What moved out of the box: the share and what the path means, on hover. */
  const hint = (total: number, what: string) => `${pct(total)} of ${things} · ${what}. Click to show them.`
  const B = ({ v }: { v: number }) => <b className="num">{v}</b>

  return (
    <div className="lp-flow-scroll">
      <div className="lp-flow" ref={box}>
        <svg className="lp-flow-lines" aria-hidden="true">
          {edges.map((e, i) => {
            const p = pts[e.a], q = pts[e.b]
            if (!e.v || !p || !q) return null
            const m = (p.r + q.l) / 2
            // A Worker passing work to the Human card sits in the same column: loop out to the right and back in.
            const d = Math.abs(p.l - q.l) < 4 ? `M${p.r} ${p.y} C${p.r + 44} ${p.y} ${q.r + 44} ${q.y} ${q.r} ${q.y}` : `M${p.r} ${p.y} C${m} ${p.y} ${m} ${q.y} ${q.l} ${q.y}`
            return (
              <motion.path key={`${e.a}-${e.b}-${e.v}`} d={d} fill="none" stroke={e.c} strokeWidth={width(e.v)} strokeLinecap="round"
                initial={{ opacity: 0 }} animate={{ opacity: 0.42 }} transition={reduce ? { duration: 0 } : { duration: 0.5, delay: 0.15 + i * 0.03, ease: EASE_OUT }}>
                <title>{e.lab}</title>
              </motion.path>
            )
          })}
        </svg>
        {heads.map(([t, d, tip]) => <div key={t} className="lp-fcol-h lp-fcols-h"><span className="lp-fcol-t">{t}{tip ? <InfoTip label={t}>{tip}</InfoTip> : null}</span><span className="lp-fcol-d">{d}</span></div>)}
        {col(<>
          {chRows.map((c) => pill(c.id, c.k, c.name, c.n,
            <span title={c.names || undefined}>{c.id === 'ch-rest' ? `${rest.length} more channels · ${pct(c.n)}` : `${pct(c.n)} of ${things}`}</span>))}
        </>)}
        {col(<>
          {wc ? pill('wc', 'in:wc', 'Employee Concierge', f.viaWc,
            // The Concierge resolves nothing: it works out the intent and routes the conversation, so the card says that and no outcome.
            <span className="lp-dtx"><Dot on={running.wc} /><span>Understands the request and routes it</span></span>, 'front', null, <span className="lp-pill-foot"><Tag kind="cv" /></span>) : null}
          {unit === 'conv' ? null : pill('fs', 'h:fs', 'Service desk', f.direct, <>Ticket created · goes to a Human</>, '', null, null, undefined, <Tag kind="tk" />)}
        </>)}
        {col(<>
          {ws.map((w) => {
            if (unit === 'conv') return null
            // The Worker's tickets by status. Unresolved (amber) covers Open, In progress and Pending; Resolved is done; tickets it passed on are counted apart.
            const m = f.per[w].moved
            const mine = openRows.filter((r) => r.who === ACTORS[w].name && (r.held === HELD[0] || r.held === HELD[1]))
            const unresolved = Math.min(mine.length, Math.max(0, held(w) - m))
            const rate = Math.round((m / Math.max(1, held(w))) * 100)
            // Against the previous period the handoff rate moves in points: up is worse, down is better.
            const was = pf ? Math.round((pf.per[w].moved / Math.max(1, pf.per[w].auto + pf.per[w].assist + pf.per[w].moved + pf.per[w].wip)) * 100) : null
            const pts = was === null ? null : rate - was
            const rateDelta = pts === null ? null : (
              <span className={`lp-delta is-${pts > 0 ? 'up' : pts < 0 ? 'dn' : 'same'}${pts > 0 ? ' is-bad' : pts < 0 ? ' is-good' : ''}`} title={`${was}% in ${prevLab}`}>{pts === 0 ? 'no change' : <>{pts > 0 ? '▲' : '▼'} {Math.abs(pts)} pts</>}</span>
            )
            // Two quiet lines. First: what the Worker still holds (approvals are their own count; Ticket Resolver has no approval step).
            // Second: what went to a person, then the share of this Worker's tickets that is (the handoff rate, up is worse).
            const apprAll = mine.filter((r) => r.held === HELD[1])
            const approvals = Math.min(unresolved, apprAll.length), approvalRows = apprAll.slice(0, approvals)
            const open0 = unresolved - approvals
            const waiting = openRows.filter((r) => r.held === HELD[4] && r.from === ACTORS[w].name).slice(0, m)
            const sep = <span style={{ color: 'var(--text-muted)' }}> · </span>
            const tickets = (
              <span className="lp-dtx" title={w === 'tr' ? 'Ticket Resolver acts without asking anyone to approve first.' : undefined}><Dot on={running[w]} />{open0 || approvals || m ? (
                <span className="lp-wlist">
                  <span className="lp-wr">
                    {open0 ? <button type="button" className="lp-pill-open is-calm" title="Open, in progress, or waiting on a requester. Show them." onClick={() => showRows?.(`${ACTORS[w].name} · unresolved tickets`, 'Tickets this Worker holds that are not resolved yet: open, in progress, or waiting on a requester.', mine.filter((r) => r.held !== HELD[1]).slice(0, open0))} aria-label={`${open0} unresolved ${ACTORS[w].name} tickets. Show them`}><B v={open0} /> unresolved</button> : null}
                    {approvals ? <>{open0 ? sep : null}<button type="button" className="lp-pill-open is-calm" title="Held by this Worker until someone approves the next step. Show them." onClick={() => showRows?.(`${ACTORS[w].name} · waiting for approval`, 'Tickets this Worker is holding until an approver says yes.', approvalRows)} aria-label={`${approvals} ${ACTORS[w].name} tickets waiting for approval. Show them`}><B v={approvals} /> waiting for approval</button></> : null}
                    {!open0 && !approvals ? <span>nothing unresolved</span> : null}
                  </span>
                  {m ? (
                    <span className="lp-wr" title={`${m} of this Worker's ${held(w)} tickets were handed to a Human in this period${rateDelta ? ` (${rate}%, compared with the previous period)` : ` (${rate}%)`}.`}>
                      {waiting.length ? <button type="button" className="lp-pill-open" onClick={() => showRows?.(`${ACTORS[w].name} · handed over, still open`, 'Tickets this Worker could not resolve and handed to a Human. They are still open.', waiting)} aria-label={`${waiting.length} ${ACTORS[w].name} tickets handed over to a Human and still open. Show them`}><B v={waiting.length} /> handed over, still open</button> : <span><B v={0} /> handed over, still open</span>}
                    </span>
                  ) : null}
                </span>
              ) : <span>no tickets yet</span>}</span>
            )
            return pill(w, `w:${w}`, ACTORS[w].name, held(w), tickets)
          })}
          {unit === 'conv' ? null : pill('hu', 'e:human', 'Human', f.human,
            // The card leads with what needs doing. Where the work came from moves to a panel on hover or focus.
            <span className="lp-hacts">
              {pastSla.length ? <button type="button" className="lp-unas is-bad" title="Past the resolution SLA due time." onClick={() => showRows?.('Human · past resolution SLA', 'Open work items with a Human that are past their resolution SLA due time.', pastSla)} aria-label={`${pastSla.length} work items past resolution SLA. Show them`}><b className="num">{pastSla.length}</b> past SLA</button> : null}
              {dueSoon.length ? <button type="button" className="lp-unas" title="Resolution SLA due within the next hour." onClick={() => showRows?.('Human · resolution due within 1 hour', 'Open work items with a Human whose resolution SLA is due within the next hour.', dueSoon)} aria-label={`${dueSoon.length} work items with resolution due within 1 hour. Show them`}><b className="num">{dueSoon.length}</b> due in 1 hour</button> : null}
              {unRows.length ? <button type="button" className="lp-unas is-quiet" title={frLate.length ? `${frLate.length} of these have waited over ${FIRST_RESPONSE_MIN} minutes for a first response. Those are listed first.` : 'Nobody has picked these up yet.'} onClick={() => showRows?.('Human · unassigned', `Unresolved work items waiting for a Human that no one has picked up. Those waiting over ${FIRST_RESPONSE_MIN} minutes for a first response are first.`, unRows)} aria-label={`${unRows.length} unassigned work items${frLate.length ? `, ${frLate.length} with first response overdue` : ''}. Show them`}><b className="num">{unRows.length}</b> unassigned</button> : null}
              {!frLate.length && !pastSla.length && !dueSoon.length && !unRows.length ? <span>Nothing overdue or unassigned</span> : null}
            </span>,
            'hu', null,
            <div className="lp-pop lp-hpop" role="group" aria-label="Where the Human work came from">
              <div className="lp-pop-h">Open work by SLA</div>
              <div className="lp-sd">
                <span className="lp-sd-t">First response</span>
                <span className="lp-sbar" role="img" aria-label={`First response: ${frSplit.late} overdue, ${frSplit.ok} on track`}><i className="is-bad" style={{ flex: frSplit.late }} /><i className="is-ok" style={{ flex: frSplit.ok }} /></span>
                <span className="lp-sd-l">{frSplit.late ? <button type="button" className="lp-sd-b is-bad" onClick={() => showRows?.('Human · first response overdue', `Open work items that have waited over ${FIRST_RESPONSE_MIN} minutes for a first response.`, frLate)}><b className="num">{frSplit.late}</b> overdue</button> : <span><b className="num">0</b> overdue</span>}<span><b className="num">{frSplit.ok}</b> on track</span></span>
              </div>
              <div className="lp-sd">
                <span className="lp-sd-t">Resolution</span>
                <span className="lp-sbar" role="img" aria-label={`Resolution: ${resSplit.breach.length} breached, ${resSplit.risk.length} at risk, ${resSplit.ok} on track`}><i className="is-bad" style={{ flex: resSplit.breach.length }} /><i className="is-warn" style={{ flex: resSplit.risk.length }} /><i className="is-ok" style={{ flex: resSplit.ok }} /></span>
                <span className="lp-sd-l">
                  {resSplit.breach.length ? <button type="button" className="lp-sd-b is-bad" onClick={() => showRows?.('Human · past resolution SLA', 'Open work items with a Human that are past their resolution SLA due time.', resSplit.breach)}><b className="num">{resSplit.breach.length}</b> breached</button> : <span><b className="num">0</b> breached</span>}
                  {resSplit.risk.length ? <button type="button" className="lp-sd-b is-warn" onClick={() => showRows?.('Human · resolution due within 1 hour', 'Open work items with a Human whose resolution SLA is due within the next hour.', resSplit.risk)}><b className="num">{resSplit.risk.length}</b> due in 1 hour</button> : <span><b className="num">0</b> due in 1 hour</span>}
                  <span><b className="num">{resSplit.ok}</b> on track</span>
                </span>
              </div>
              <div className="lp-pop-h lp-pop-h2">Where it came from</div>
              {HUMAN_SRC.map((h) => (
                <button type="button" className="lp-pop-r lp-pop-btn" key={h.k} onClick={() => open(`h:${h.k}`)} title={h.long} aria-label={`${h.long}: ${f.src[h.k]} work items. Show them`}>
                  <span>{h.k === 'dw' ? 'Handed over by Workers' : h.lab}</span>
                  <span className="lp-pop-bar"><i style={{ width: `${Math.round((f.src[h.k] / Math.max(1, f.human)) * 100)}%`, background: h.c }} /></span>
                  <b className="num">{f.src[h.k]}</b><span className="lp-pop-p">{Math.round((f.src[h.k] / Math.max(1, f.human)) * 100)}%</span>
                </button>
              ))}
            </div>)}
        </>)}
        {col(<>
          {pill('auto', 'e:auto', 'Autonomous', f.auto, `${pct(f.auto)} of ${things}`, 'auto go', null, null, hint(f.auto, 'no Human involved'), Chev)}
          {unit === 'conv' ? null : pill('assist', 'e:assist', 'Human assisted', f.assist, `${pct(f.assist)} of ${things}`, 'assist go', null, null, hint(f.assist, 'a Digit Worker handles it and a Human approves it'), Chev)}
          {unit === 'conv' ? null : pill('human', 'e:human', 'Human only', f.humanDone, `${pct(f.humanDone)} of ${things}`, 'human go', null, null, hint(f.humanDone, 'a Human handles it'), Chev)}
        </>)}
      </div>
    </div>
  )
}

