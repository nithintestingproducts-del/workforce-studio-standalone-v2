import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pagination, Search } from '@freshworks/dew-components'
import { Tabs } from '../../../../../components/ui/Tabs'
import { Portal, fmt } from '../ui/kit'
import { ACTORS, agg, flows, type WorkerId } from './data'
import { BANDS, bandIdx, useBands } from './bands'
import { MetSplit, Score, TkPages, TkRow } from './parts'
import { WORK_TABS, flowName, groupSplit, rcScope, rcTickets, rubricSeed, spread, useRubric } from './rubricScores'
import { agentSplit } from './agents'
import { GoodBad } from './GoodBad'
import { NoSummary } from './NoSummary'
import { usePerfPeriod } from './periods'
import { actorReason, actorsOf, pickActor } from './actors'
import { useTickets } from './v3'
import { useOv } from './state'

/** Rubric scores for a flow: every category in an accordion with its rubrics and its tickets, lowest first.
 *  Opened with ?rc=flow.tab.category, for example 0.incident.c-res; "a" is every Digit Worker flow; "@tr" narrows to one Worker. */
export function RubricDrawer() {
  const { sp, set, jobs: all, sc, kind, withHuman, visible } = useOv()
  const { cats } = useRubric(kind)
  useBands()
  const raw = sp.get('rc') ?? ''
  const scope = rcScope(raw, kind)
  const { fl, wt, w, types } = scope
  const jobs = w ? all.filter((j) => j.w === w) : all
  const d = useTickets()
  const per = usePerfPeriod()
  // Every path counts, Human only included, so All scored here matches the card it was opened from.
  const base = fl === null ? (w ? agg(jobs.filter((j) => types.includes(j.t)), sc) : { v: d.total, s: d.overall }) : flows(jobs, sc, withHuman, kind, wt === 'all' ? undefined : wt).find((p) => p.i === fl)
  // ?bd= narrows everything to one score band (0 needs improvement, 1 acceptable, 2 on target). A broken rule counts as needs improvement.
  const bdRaw = sp.get('bd'), bd = bdRaw === '0' || bdRaw === '1' || bdRaw === '2' ? Number(bdRaw) : null
  const bandN = bd === null ? base?.v ?? 0 : fl === null ? d.paths.reduce((n, p) => n + p.bands[bd], 0) : d.paths.find((p) => p.i === fl)?.bands[bd] ?? 0
  const view = base ? { v: Math.round(bandN), s: bd === null ? base.s : [(1 + d.lo) / 2, (d.lo + d.hi) / 2, (d.hi + 5) / 2][bd] } : null
  const seed = `${rubricSeed(fl, wt, kind, w)}${bd === null ? '' : `.b${bd}`}`
  const cs = view ? spread(cats, view.s, seed) : []
  // Categories start closed; a person opens the one they want. One named in the address opens, since that is where they were sent.
  const [open, setOpen] = useState<string[]>(scope.cat ? [scope.cat] : [])
  const [pane, setPane] = useState<'cat' | 'grp' | 'agt'>('cat')
  const lists = useMemo(() => Object.fromEntries(cs.map((c) => [c.c.id, rcTickets(scope, cats, visible, c.c.id).filter((x) => bd === null || (x.t.gate ? 0 : bandIdx(x.s, x.t.type)) === bd)])),
    [raw, cats, bd]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => set({ rc: undefined, bd: undefined })
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    // Escape closes the ticket on top first.
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !new URLSearchParams(window.location.search).get('tk') && !window.location.hash.includes('tk=')) close() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus() }
  }, [raw]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!base || !view || isNaN(base.s)) return null
  const groups = groupSplit(cats, view.s, view.v, seed), agents = agentSplit(fl, kind, cats, view.s, view.v, seed)
  const TABS: [typeof pane, string][] = [['cat', 'Category'], ['grp', 'Group'], ['agt', fl === 0 ? 'Digital Workers' : 'Agent']]
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  const tab = kind === 'knowledge' ? 'Knowledge' : WORK_TABS.find((x) => x.id === wt)!.n
  const title = `${w ? `${ACTORS[w as WorkerId].name} · ` : ''}${flowName(fl)}`
  return (
    <Portal>
      <div className="po-scrim" onMouseDown={close} />
      <aside ref={ref} tabIndex={-1} className="po-drawer is-wide" role="dialog" aria-modal="true" aria-label={`${title}: score by rubric category`}>
        <div className="po-dh">
          <span className="po-sp po-col" style={{ gap: 0 }}><b>{title}</b><span className="po-note">{Math.round(view.v).toLocaleString()} {kind === 'knowledge' ? 'articles' : 'tickets'} · average {fmt(view.s)} · {tab}{bd !== null ? ` · ${BANDS[bd].n}` : ''}</span></span>
          <button className="btn" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="po-db">
          {!per.summary ? <NoSummary /> : cs.length > 1 ? (() => {
            const lo = [...cs].sort((x, y) => x.s - y.s)[0], hi = [...cs].sort((x, y) => y.s - x.s)[0], list = actorsOf(fl, kind, cats, view.s, view.v, seed)
            const g = pickActor(list, true), b = pickActor(list, false)
            return <GoodBad label="Summary of the categories" good={[`${hi.c.name} leads`, g ? actorReason(g, cats, seed, true) : `It averages ${hi.s.toFixed(1)}, the strongest category.`]}
              bad={[`${lo.c.name} holds it back`, b ? actorReason(b, cats, seed, false) : `It averages ${lo.s.toFixed(1)}, the weakest category.`]} />
          })() : null}
          <Tabs label="Break the score down by" value={pane} onChange={(id) => setPane(id as typeof pane)} items={TABS.map(([id, label]) => ({ id, label }))} />
          <div role="tabpanel" aria-label={TABS.find((t) => t[0] === pane)?.[1]} className="po-tabpanel">
            {pane === 'cat' ? cs.map((c) => {
              const isOpen = open.includes(c.c.id), rows = lists[c.c.id] ?? []
              return (
                <section key={c.c.id} className={`po-acc${isOpen ? ' is-open' : ''}`}>
                  <button className="po-acc-h" aria-expanded={isOpen} aria-controls={`po-acc-${c.c.id}`} onClick={() => toggle(c.c.id)}>
                    <span className="po-chev-i" aria-hidden="true">›</span>
                    <b className="po-sp">{c.c.name}</b><em className="po-muted num">{c.w}%</em><Score s={c.s} />
                  </button>
                  {isOpen ? (
                    <div id={`po-acc-${c.c.id}`} className="po-acc-b">
                      <ul className="po-rlist">
                        {c.rs.map((r) => (
                          <li key={r.r.id}>
                            <b>{r.r.name}</b><em className="po-muted num">{r.r.weight}%</em>
                            <MetSplit s={r.s} />
                          </li>
                        ))}
                      </ul>
                      <h4 className="po-cap">Tickets, lowest first</h4>
                      {rows.length ? (
                        <TkPages rows={rows} rowKey={(x) => x.t.id} label={`${c.c.name} tickets`} render={({ t, s }) => <TkRow key={t.id} id={t.id} subject={t.topic} s={s} gate={t.gate} t={t.type} onOpen={() => set({ tk: t.id, tc: c.c.id })} />} />
                      ) : <p className="po-muted">No sample tickets for this selection.</p>}
                    </div>
                  ) : null}
                </section>
              )
            }) : null}
            {pane === 'grp' ? (
              <PagedTable label="Groups" rows={groups.map((g) => ({ n: g.n, v: g.v, s: g.s, extra: [...g.cats].sort((a, b) => a.s - b.s)[0]?.c.name ?? '' }))}
                cols={[['Group', (r) => <b>{r.n}</b>], ['Tickets', (r) => r.v.toLocaleString(), true], ['Score', (r) => <Score s={r.s} />], ['Weakest category', (r) => r.extra]]}
                note="Groups are the teams in this workspace." />
            ) : null}
            {pane === 'agt' ? (
              <PagedTable label={fl === 0 ? 'Digital Workers' : 'Agents'} search rows={agents.map((a) => ({ n: a.n, v: a.v, s: a.s, extra: a.weakest, group: a.group, digital: a.digital }))}
                cols={[[fl === 0 ? 'Digital Worker' : 'Agent', (r) => <b>{r.n}</b>], ...(fl === 0 ? [] : [['Group', (r: PRow) => (r.digital ? <span className="po-chip">Digital Worker</span> : r.group)] as Col]), ['Tickets', (r) => r.v.toLocaleString(), true], ['Score', (r) => <Score s={r.s} />], ['Weakest category', (r) => r.extra]]}
                note={fl === 0 ? 'Digital Workers only. Employee Concierge is left out because it works on every ticket, so its score would only repeat the overall one.' : fl === null ? 'Digital Workers and people together. Employee Concierge is left out because it works on every ticket.' : 'People who handled these tickets.'} />
            ) : null}
          </div>
        </div>
      </aside>
    </Portal>
  )
}

type PRow = { n: string; v: number; s: number; extra: string; group?: string; digital?: boolean }
type Col = [string, (r: PRow) => ReactNode, boolean?]
const PER = 8
/** A list of groups or agents, eight to a page, always lowest score first so the ones that need attention are on page one. The page says so; there is nothing to choose. Search and paging are Dew's. */
function PagedTable({ rows, cols, label, note, search }: { rows: PRow[]; cols: Col[]; label: string; note?: string; search?: boolean }) {
  const [q, setQ] = useState('')
  const [pg, setPg] = useState(1)
  const needle = q.trim().toLowerCase()
  const shown = rows.filter((r) => !needle || r.n.toLowerCase().includes(needle)).sort((a, b) => a.s - b.s)
  const pages = Math.max(1, Math.ceil(shown.length / PER)), cur = Math.min(pg, pages)

  return (
    <div className="po-bt">
      <p className="po-note">{note ? `${note} ` : ''}Lowest score first.</p>
      {search && rows.length > PER ? <Search className="po-bt-q" aria-label={`Search ${label.toLowerCase()} by name`} placeholder="Search by name" value={q} onValueChange={(v) => { setQ(v); setPg(1) }} /> : null}
      <div className="po-gscroll">
        <table>
          <thead><tr>{cols.map(([h, , num]) => <th key={h} scope="col" className={num ? 'num' : undefined}>{h}</th>)}</tr></thead>
          <tbody>
            {shown.slice((cur - 1) * PER, cur * PER).map((r) => <tr key={r.n}>{cols.map(([h, cell, num]) => <td key={h} className={num ? 'num' : undefined}>{cell(r)}</td>)}</tr>)}
            {shown.length ? null : <tr><td colSpan={cols.length} className="po-muted">No one matches “{q}”.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 ? <Pagination totalPages={pages} currentPage={cur} onPageChange={setPg} showTotalCount totalItems={shown.length} totalCountLabel={label.toLowerCase()} aria-label={`${label} pages`} /> : null}
    </div>
  )
}
