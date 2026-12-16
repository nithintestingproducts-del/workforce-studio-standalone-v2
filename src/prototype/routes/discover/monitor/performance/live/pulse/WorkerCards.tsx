import type { KeyboardEvent } from 'react'
import { Card } from '../../../../../../components/ui'
import WorkerAvatar, { type WorkerAvatarId } from '../../../../../../components/WorkerAvatar'
import { WORKER_META } from '../../../../../../lib/economics/data'
import { duration } from '../../../../../../lib/economics/engine'
import { ACTORS, type WorkerId } from '../../overview/data'
import { InfoTip } from './bits'
import type { OpenRow } from './deskData'
import { DEF, type WorkItem } from './workItems'
import '../../../../value/value.css'
import '../../../../economics/economics.css'

// Digit Workers as a table in the style of Economics' Worker leaderboard: resolved work first, then what is
// still unresolved, what was passed to a Human, and MTTR. A row opens its work items.

const ORDER: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc']
/** Sprite icons, the same as the Crews sidebar and the home page. */
const AVATAR: Record<WorkerId, WorkerAvatarId> = { wc: 'conc', tr: 'tr', sh: 'software', hh: 'hardware', kc: 'kc' }
/** Worker MTTR against the Human MTTR, in minutes: from Economics where it has the Worker, else mock. */
const MTTR: Partial<Record<WorkerId, { worker: number; human: number }>> = {
  wc: WORKER_META.conc.resolutionMin ?? undefined, tr: WORKER_META.tr.resolutionMin ?? undefined,
  sh: { worker: 204, human: 520 }, hh: { worker: 408, human: 760 },
}
const fint = (n: number) => n.toLocaleString('en-US')
const DW_IDS: WorkerId[] = ['tr', 'sh', 'hh']
/** A Worker resolved it, with or without a Human approval. */
const resolvedBy = (x: WorkItem, w: WorkerId) => x.route === 'dw' && x.w === w && x.end !== 'human'

/**
 * Leads with finished work: what each Worker resolved in the range. The Ticket Resolver shows the conversations it
 * closed without a ticket being created (Deflected) and the tickets it resolved; the Handlers show the service
 * requests they resolved. What is still unresolved sits beside it, quieter.
 */
export function WorkerTable({ items, all = items, unresolved, scope, running, open }: { items: WorkItem[]; all?: WorkItem[]; unresolved: OpenRow[]; scope: WorkerId[]; running: Record<string, boolean>; open: (k: string) => void }) {
  const rows = ORDER.filter((w) => scope.includes(w)).map((w) => {
    const dwk = DW_IDS.includes(w)
    const deflected = w === 'tr' ? items.filter((x) => x.route === 'chat' && x.by === 'tr').length : 0
    const resolved = w === 'wc' ? items.filter((x) => x.route === 'chat' && x.by !== 'tr').length
      : w === 'kc' ? items.filter((x) => x.w === 'kc').length
      : items.filter((x) => resolvedBy(x, w)).length
    const pending = dwk ? unresolved.filter((r) => r.who === ACTORS[w].name).length : null
    return { w, deflected, resolved, pending, moved: dwk ? all.filter((x) => x.w === w && x.route === 'dw' && x.end === 'human').length : null, mttr: MTTR[w] }
  })
  const done = rows.filter((r) => r.w !== 'kc').reduce((t, r) => t + r.resolved + r.deflected, 0)
  const key = (w: WorkerId) => (e: KeyboardEvent<HTMLTableRowElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(`w:${w}`) } }
  const what = (r: (typeof rows)[number]) => {
    if (r.w === 'wc') return <>{fint(r.resolved)} <span className="val-muted">conversations resolved in chat</span></>
    if (r.w === 'kc') return <>{fint(r.resolved)} <span className="val-muted">articles drafted</span></>
    if (r.w === 'tr') return (
      <span className="lp-wt-res">
        <span><b>{fint(r.deflected)}</b> <span className="val-muted">deflected</span><InfoTip label="Deflected">{DEF.deflected}</InfoTip></span>
        <span><b>{fint(r.resolved)}</b> <span className="val-muted">tickets resolved</span></span>
      </span>
    )
    return <><b>{fint(r.resolved)}</b> <span className="val-muted">service requests resolved</span></>
  }
  return (
    <Card tone="outline" pad="none" className="val-table-card">
      <div className="val-scroll">
        <table className="val-table eco-table lp-wtable">
          <caption className="sr-only">Digit Workers</caption>
          <thead>
            <tr>
              <th scope="col" className="lp-wt-w">Worker</th>
              <th scope="col" className="n"><span className="lp-th">Resolved<InfoTip label="Resolved">Work this Worker finished in the range, with or without a Human approval.</InfoTip></span></th>
              <th scope="col" className="n"><span className="lp-th">Unresolved<InfoTip label="Unresolved">{`Work items this Digit Worker holds now, including those waiting for approval. ${DEF.unresolved}`}</InfoTip></span></th>
              <th scope="col" className="n"><span className="lp-th">Passed to a Human<InfoTip label="Passed to a Human">Work items this Digit Worker could not resolve, so a Human resolved them. They count as Human only.</InfoTip></span></th>
              <th scope="col" className="n"><span className="lp-th">MTTR<InfoTip label="MTTR">Mean time to resolve for this Worker, against the same work resolved by a Human.</InfoTip></span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.w} className="val-link-row" tabIndex={0} aria-label={`${ACTORS[r.w].name}: ${r.resolved + r.deflected} resolved. Show them`} onClick={() => open(`w:${r.w}`)} onKeyDown={key(r.w)}>
                <td>
                  <span className="lp-wt-name">
                    <WorkerAvatar worker={AVATAR[r.w]} size="sm" className="val-avatar" />
                    <span className="lp-fn-t"><b>{ACTORS[r.w].name}</b><span className={`lp-st${running[r.w] ? ' is-on' : ''}`}><i aria-hidden="true" />{running[r.w] ? 'Running' : 'Idle'}</span></span>
                  </span>
                </td>
                <td className="n">{what(r)}</td>
                <td className="n val-muted">{r.pending === null ? '–' : fint(r.pending)}</td>
                <td className="n">{r.moved === null ? '–' : fint(r.moved)}</td>
                <td className="n">{r.mttr ? <>{duration(r.mttr.worker)} <span className="val-muted">vs {duration(r.mttr.human)}</span></> : '–'}</td>
              </tr>
            ))}
            <tr className="val-total">
              <th scope="row">Crew</th>
              <td className="n"><b>{fint(done)}</b> <span className="val-muted">resolved</span></td>
              <td className="n val-muted">{fint(rows.reduce((t, r) => t + (r.pending ?? 0), 0))}</td>
              <td className="n"><b>{fint(rows.reduce((t, r) => t + (r.moved ?? 0), 0))}</b></td>
              <td className="n" />
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  )
}
