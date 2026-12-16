import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { ACTORS } from '../../overview/data'
import { can } from '../../lib/permissions'
import { MON } from '../../lib/paths'
import { usePersona, useStored } from '../../state/app'
import { NoAccess, Portal } from '../../ui/kit'
import { Item, Stagger } from '../../../../../onboarding/shell/Reveal'
import { REFRESH_MS, hhmm, useLive } from '../state'
import { useSim } from './useSim'
import { openShown } from './Views'
import { Flow, type FlowKey } from './Flow'
import { openOnPaths } from './deskData'
import { ItemsSheet, type SheetSpec } from './ItemsSheet'
import { HEAD, agentOfItem, flowRowsSpec, idCell, priorityOf, statusOf } from './itemInfo'
import { FlowState, Head, InfoTip } from './bits'
import { DEF, HUMAN_SRC, LIVE_MS, MAP_RANGES, PATH_FILTERS, WORK_ITEMS, ageH, arrivals, createdWindow, flowOf, humanSrc, inLive, inPath, visible, type MapRange, type PathFilter, type WorkItem } from './workItems'
import './pulse.css'

// Dashboard, Monitor's landing page (route `/live`). One range (a dropdown: Live (5 min delay), 30 minutes, 1 hour,
// 1 day, 7 days), one path (All, Autonomous, Human assisted, Human only) sit in a bar that stays in
// view, and drive every section and chart: Where work goes.
// The range is a window on the created date. Live (5 min delay) is the last 15 minutes and
// ticks: the map every `LIVE_MS`, Open work items every `OPEN_TICK_MS`; it runs 5 minutes behind, as the pipeline
// does. The other ranges are snapshots that move with each 5 minute update (`REFRESH_MS` in `state.tsx`).
// Every number opens the work items behind it in a side sheet.

/** How often Open work items moves in Live: slower than the map's arrivals (`LIVE_MS`). */
const OPEN_TICK_MS = 8000
/** Share of the open work items that came in over each range: the recent ones are the ones still open. */
const OPEN_SHARE: Record<MapRange, number> = { live: 0.3, '30m': 0.4, '1h': 0.55, '1d': 0.8, '7d': 1 }

const TITLE: Record<string, string> = {
  'd:tr': 'Closed in chat by the Ticket Resolver', 't:tr': 'Ticket Resolver · tickets',
  all: 'All work items', 'w:tr': 'Ticket Resolver', 'in:wc': 'Came in through the Concierge', 'r:chat': 'Answered in chat', 'e:auto': 'Autonomous', 'e:assist': 'Human assisted', 'e:human': 'Human only',
  ...Object.fromEntries(HUMAN_SRC.map((h) => [`h:${h.k}`, `Human only · ${h.lab}`])),
}
const DESC: Record<string, string> = {
  'd:tr': DEF.deflected, 't:tr': 'Tickets the Employee Concierge passed to the Ticket Resolver.',
  all: 'Every work item in the period, through the Employee Concierge or raised straight in the Service desk.', 'in:wc': 'Work items that came in through the Employee Concierge.',
  'r:chat': DEF.chat, 'e:auto': DEF.auto, 'e:assist': DEF.assist, 'e:human': DEF.human,
  ...Object.fromEntries(HUMAN_SRC.map((h) => [`h:${h.k}`, `${h.long}. A Human handles it from start to finish.`])),
}
/** A stable value in [0, 1) for a work item, so the same ones stay unresolved between renders. */
const stable = (id: string) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 10007; return h / 10007 }

export function LivePulse() {
  const { persona } = usePersona()
  const live = useLive()
  // TV view (?tv=1): only Where work goes, large type, for a screen the IT team glances at. It shows the same range as the landing page (`?range=` carries it to a TV with its own browser) and refreshes on the same schedule.
  const [qs, setQs] = useSearchParams()
  const tv = qs.get('tv') === '1'
  const setTv = (on: boolean) => {
    setQs((q) => { const n = new URLSearchParams(q); if (on) { n.set('tv', '1'); n.set('range', rng) } else { n.delete('tv'); n.delete('range') } return n }, { replace: true })
    if (on) document.documentElement.requestFullscreen?.().catch(() => {})
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  }
  useEffect(() => {
    if (!tv) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setTv(false) }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const [rngRaw, setRng] = useStored<MapRange>('mon.dash.range.v3', '30m')
  const [rngOpen, setRngOpen] = useState(false)
  // Comparison with the previous period is on demand: nothing is compared until the user asks.
  const [compare, setCompare] = useState(false)
  const rngBox = useRef<HTMLSpanElement>(null)
  // Close the range menu on an outside click or Escape.
  useEffect(() => {
    if (!rngOpen) return
    const away = (e: MouseEvent) => { if (!rngBox.current?.contains(e.target as Node)) setRngOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setRngOpen(false); rngBox.current?.querySelector<HTMLElement>('.lp-rangebtn')?.focus() } }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc) }
  }, [rngOpen])
  // The page refreshes on a schedule and has no Live range; only the TV view ticks live.
  const rangePick = (tv ? qs.get('range') : null) ?? rngRaw
  const rng: MapRange = MAP_RANGES.some((m) => m.k === rangePick && m.k !== 'live') ? (rangePick as MapRange) : '30m', liveOn = rng === 'live'
  // Open work items tick too in Live, but slower than the map: one simulation step every `OPEN_TICK_MS`.
  const [beat, setBeat] = useState(0)
  useEffect(() => {
    if (!liveOn) return
    const t = window.setInterval(() => { if (!document.hidden) setBeat((b) => b + 1) }, OPEN_TICK_MS)
    return () => window.clearInterval(t)
  }, [liveOn])
  const { s } = useSim(live.scope, live.workers, live.rev, 60, beat)
  // The page always shows every path: Where work goes already splits work by path, so there is no path filter.
  const path: PathFilter = 'all'
  // The map loads in: a ghost of it shows first, then the real one, on first open and whenever the range changes.
  // The numbers are already here, so this is a short, deliberate pause that keeps the change from looking like a jump.
  const [mapLoading, setMapLoading] = useState(true)
  useEffect(() => {
    setMapLoading(true)
    const t = window.setTimeout(() => setMapLoading(false), window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 250 : 900)
    return () => window.clearTimeout(t)
  }, [rng])
  const [sheet, setSheet] = useState<SheetSpec | null>(null)
  // Each update (every 5 minutes, or Refresh) brings the work that arrived since the last one, at most 5 minutes
  // of it, and moves the window to the update time. Between updates everything holds still.
  const [now, setNow] = useState(() => Date.now())
  const [fresh, setFresh] = useState<WorkItem[]>([])
  const lastAt = useRef(now)
  useEffect(() => {
    if (!live.rev) return
    const n = Date.now(), add: WorkItem[] = []
    for (let t = Math.max(lastAt.current, n - REFRESH_MS) + LIVE_MS; t <= n; t += LIVE_MS) add.push(...arrivals(t))
    lastAt.current = n; setNow(n); setFresh((f) => [...f, ...add])
  }, [live.rev])
  // Live: new work also arrives every few seconds in between, and the window moves with the clock. Paused while the tab is hidden.
  useEffect(() => {
    if (!liveOn) return
    const t = window.setInterval(() => { if (document.hidden) return; const n = Date.now(); lastAt.current = n; setNow(n); setFresh((f) => [...f, ...arrivals(n)]) }, LIVE_MS)
    return () => window.clearInterval(t)
  }, [liveOn])
  const scopeKey = live.scope.join()
  const scoped = useMemo(() => visible([...WORK_ITEMS, ...fresh], live.scope), [scopeKey, fresh]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!can(persona, 'tab', 'live')) return <Navigate to={MON} replace />
  if (!live.workers.length) return <NoAccess resource="live" />
  // One set of work items for the whole page, by created date: the range, then the work type, then the path.
  const rangeH = MAP_RANGES.find((m) => m.k === rng)!.h
  // 'the previous 7 days', 'the previous hour': what the comparison is against.
  const prevLab = `the previous ${({ live: '15 minutes', '30m': '30 minutes', '1h': 'hour', '1d': '24 hours', '7d': '7 days' } as Record<MapRange, string>)[rng]}`
  const prior = scoped.filter((x) => { const a = ageH(x, now); return a >= rangeH && a < 2 * rangeH && x.route !== 'kc' })
  // Requests only: Knowledge Curator article drafts are not conversations or tickets, so they stay out of the map and its total.
  const shown = scoped.filter((x) => inLive(x, now, rng) && inPath(x, path) && x.route !== 'kc')
  // The same length of time before the range, for How we did's comparisons.
  const rangeLab = MAP_RANGES.find((m) => m.k === rng)!.long
  const windowLab = createdWindow(now, rng)
  // Running means working on at least one item right now; a paused or down Worker is Idle.
  const up = (id: string) => live.workers.find((w) => w.id === id)?.st === 'running'
  const running: Record<string, boolean> = {
    wc: up('wc') && s.conv.length > 0, kc: up('kc') && s.cur.length > 0,
    ...Object.fromEntries((['tr', 'sh', 'hh'] as const).map((w) => [w, up(w) && s.working.some((i) => i.w === w)])),
  }

  // The open work items for the page (the grid below shows the same ones); the map counts them on each path.
  const openNow = openShown(s, OPEN_SHARE[rng], path)
  // Which of the range's work items are still unresolved: on each path, as many as Unresolved work items holds there
  // (the same count the map shows), favouring recent ones but not only the newest, so no day of the trend empties out.
  // Everything else is resolved, and that is what How we did and the Digit Workers' Resolved column count, so the
  // map, the table and the tiles agree.
  const fl = flowOf(shown, liveOn ? now : Infinity)
  const op = openOnPaths(openNow, { auto: fl.auto - fl.chat, assist: fl.assist, human: fl.humanDone })
  const unres = new Set<string>()
  for (const k of ['auto', 'assist', 'human'] as const) {
    shown.filter((x) => x.end === k && x.route !== 'chat').map((x) => ({ x, w: stable(x.id) * (0.6 + ageH(x, now) / rangeH) })).sort((a, b) => a.w - b.w).slice(0, op[k].length).forEach(({ x }) => unres.add(x.id))
  }
  const openItems = (k: FlowKey) => {
    const [kind, v] = k.split(':')
    const rows = shown.filter((x) => k === 'all' || (kind === 'r' && x.route === v) || (kind === 'e' && x.end === v) || (kind === 'd' && x.route === 'chat' && x.by === 'tr') || (kind === 't' && x.w === v && x.route !== 'chat') || (kind === 'w' && (v === 'wc' ? x.w === 'wc' && x.by !== 'tr' : x.w === v || x.by === v)) || (kind === 'ch' && x.ch === v) || (kind === 'cho' && v.split('|').includes(x.ch)) || (kind === 'h' && humanSrc(x) === v) || (k === 'in:wc' && x.route !== 'direct')).sort((a, b) => b.at - a.at)
    const title = kind === 'w' ? ACTORS[v as 'tr'].name : kind === 'ch' ? `From ${v}` : kind === 'cho' ? 'From other channels' : TITLE[k]
    const desc = `${kind === 'cho' ? `Work items from ${v.split('|').join(', ')}, ${rangeLab.toLowerCase()}.` : kind === 'w' || kind === 'ch' ? `Work items from ${rangeLab.toLowerCase()}.` : DESC[k]}`
    setSheet({
      title, desc,
      chips: [['work items', rows.length], ['autonomous', rows.filter((x) => x.end === 'auto').length], ...(k === 'w:tr' ? [['deflected', rows.filter((x) => x.by === 'tr').length] as [string, number]] : [])],
      // Others mixes channels, so its list says which one each work item came from.
      head: HEAD,
      rows: rows.map((x) => [idCell(x.id), x.subj, statusOf(x, unres), priorityOf(x.id), x.ch, agentOfItem(x, unres)]),
    })
  }

  if (tv) {
    return (
      <Portal><div className="lp-tv" role="region" aria-label="Where work goes">
        <header className="lp-tv-h">
          <div className="lp-tv-t"><h1>Where work goes</h1><p>Conversations and tickets that came in · {rangeLab}</p></div>
          <span className="lp-refnote">Refreshed every 30 minutes · last at <b className="num">{hhmm(live.updatedAt)}</b></span>
          <time className="lp-tv-clock num">{hhmm(new Date(now))}</time>
          <button type="button" className="lp-tv-x" onClick={() => setTv(false)} aria-label="Exit TV view">Exit</button>
        </header>
        <div className="lp-tv-body">
          {shown.length
            ? <Flow key="tv" unres={unres} now={now} items={shown} scope={live.scope} running={running} open={() => {}} openRows={openNow} />
            : <FlowState kind={live.updatedAt ? 'empty' : 'loading'} rangeLab={rangeLab} />}
        </div>
      </div></Portal>
    )
  }

  return (
    <div className="po-page lp-page">
      <Stagger className="lp-dash" delay={0.07}>
        <Item>
          <section className="lp-sec2" aria-labelledby="lp-flow-h">
            <Head id="lp-flow-h" title="Where work goes" note={<span className="lp-cnt num">{shown.length.toLocaleString()} requests{compare && prior.length ? <span className={`lp-delta is-${shown.length > prior.length ? 'up' : shown.length < prior.length ? 'dn' : 'same'}`} title={`${prior.length} in ${prevLab}`}>{shown.length === prior.length ? 'no change' : <>{shown.length > prior.length ? '▲' : '▼'} {Math.abs(Math.round(((shown.length - prior.length) / prior.length) * 100))}%</>}</span> : null}</span>}>
              <span className="lp-flowctl">
                <span className="lp-refgroup">
                <span className="lp-rangew" ref={rngBox}>
                  <button type="button" className="lp-rangebtn" aria-haspopup="menu" aria-expanded={rngOpen} onClick={() => setRngOpen(!rngOpen)} aria-label={`${rangeLab}${compare ? ', compared with a past similar time period' : ''}. Change the range for the whole page`}>{rangeLab}{compare ? <span className="lp-vs">vs previous</span> : null}
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 3.5 3 3 3-3" /></svg></button>
                  {rngOpen ? (
                    <div className="lp-rangemenu" role="menu" aria-label="Range for the whole page">
                      {MAP_RANGES.filter((m) => m.k !== 'live').map((m) => (
                        <button key={m.k} type="button" role="menuitemradio" aria-checked={rng === m.k} onClick={() => { setRng(m.k); setRngOpen(false) }}>
                          <span>{m.long}</span>{rng === m.k ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 7.5 2.5 2.5L11 4" /></svg> : null}
                        </button>
                      ))}
                      <button type="button" role="menuitemcheckbox" aria-checked={compare} className="lp-menu-cmp" onClick={() => setCompare(!compare)}>
                        <span className="lp-check" aria-hidden="true">{compare ? <svg width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m3 7.5 2.5 2.5L11 4" /></svg> : null}</span>Compare with past similar time period
                      </button>
                      <div className="lp-menu-note">Conversations and tickets that came in <InfoTip label="work items">{`Work items are conversations started in the Employee Concierge and tickets created in the Service desk. This counts the ones that came in during the range, by when they came in. Work that came in earlier is not included, even if it is still unresolved. A conversation passed on to a Worker or a Human becomes a ticket.${shown.length ? ` Of the ${shown.length} that came in, ${shown.filter((x) => x.route === 'chat').length} were conversations settled in the chat and ${shown.filter((x) => x.route !== 'chat').length} became tickets.` : ''}`}</InfoTip></div>
                    </div>
                  ) : null}
                </span>
                <span className="lp-refnote">Refreshed every 30 minutes · last at <b className="num">{hhmm(live.updatedAt)}</b>
                  <button type="button" className="lp-refresh" onClick={() => live.refresh()} title={`Refresh now. Last refreshed ${hhmm(live.updatedAt)}.`} aria-label="Refresh now">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" /></svg>
                  </button>
                </span>
                </span>
                <button type="button" className="lp-tvbtn" onClick={() => setTv(true)} title="Full screen, Where work goes only, for a TV">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="9" rx="1.5" /><path d="M5.5 14h5M8 11.5V14" /></svg>TV view
                </button>
              </span>
            </Head>
            <div className="lp-card lp-flow-card">
              {mapLoading
                ? <FlowState kind="loading" rangeLab={rangeLab} />
                : shown.length
                ? <Flow key={`${rng}-${path}`} before={compare ? prior : undefined} prevLab={prevLab} unres={unres} live={liveOn} now={now} items={shown} scope={live.scope} running={running} open={(k) => openItems(k)} openRows={openNow} showRows={(t, d, r) => setSheet(flowRowsSpec(t, d, r))} />
                : <FlowState kind={live.updatedAt ? 'empty' : 'loading'} rangeLab={rangeLab} live={liveOn} />}
            </div>
          </section>
        </Item>
      </Stagger>
      <ItemsSheet spec={sheet} asOf={hhmm(new Date(now))} window={windowLab} path={PATH_FILTERS.find((p) => p.k === path)!.lab} onClose={() => setSheet(null)} />
    </div>
  )
}
