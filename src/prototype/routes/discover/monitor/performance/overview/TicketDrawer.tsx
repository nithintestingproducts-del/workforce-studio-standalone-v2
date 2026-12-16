import { isSample, ticketLabel } from './sample'
import { useEffect, useRef, useState } from 'react'
import { Portal, fmt } from '../ui/kit'
import { PATHS, ticketById, typeName } from './data'
import { useBands } from './bands'
import { Score, Verdict, bandName } from './parts'
import { rcScope, rcTickets, ticketRubric, ticketSummary, useRubric } from './rubricScores'
import { useOv } from './state'

/** One ticket, kept short: its score (or Failed), a one-line reason, then categories you can open for rubric scores.
 *  Opened with ?tk=ID. Over a flow's rubric scores (?rc=) it gets Back and steps through that flow's tickets (?tc= is the category they were listed by). */
export function TicketDrawer() {
  const { sp, set, visible, kind } = useOv()
  const ref = useRef<HTMLElement>(null)
  const t = ticketById(sp.get('tk') ?? '')
  const { cats } = useRubric(t?.type === 'knowledge' ? 'knowledge' : 'tickets')
  useBands()
  const [open, setOpen] = useState<string[]>([])
  const rc = sp.get('rc'), tc = sp.get('tc') ?? undefined
  const back = () => set({ tk: undefined, tc: undefined })
  const close = () => set({ tk: undefined, tc: undefined, rc: undefined })
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    setOpen([])
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') (rc ? back : close)() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus() }
  }, [t?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!t || !visible(t.chain)) return null
  const r = ticketRubric(cats, t)
  const list = rc ? rcTickets(rcScope(rc, kind), cats, visible, tc).map((x) => x.t) : []
  const i = list.findIndex((x) => x.id === t.id)
  const go = (d: number) => set({ tk: list[(i + d + list.length) % list.length].id })
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  return (
    <Portal>
      {rc ? null : <div className="po-scrim" onMouseDown={close} />}
      <aside ref={ref} tabIndex={-1} className="po-drawer is-wide" role="dialog" aria-modal="true" aria-label={`Ticket ${t.id}`}>
        <div className="po-dh">
          {rc ? <button className="btn" onClick={back}>‹ Back</button> : null}
          <b className="po-sp">{ticketLabel(t.id, t.id)}</b>
          {list.length > 1 && i >= 0 ? <>
            <span className="po-note num">{i + 1} of {list.length}</span>
            <button className="btn" onClick={() => go(-1)} aria-label="Previous ticket">←</button><button className="btn" onClick={() => go(1)} aria-label="Next ticket">→</button>
          </> : null}
          <button className="btn" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="po-db">
          <div className="po-col" style={{ gap: 6 }}>
            <p className="po-gscore num">{t.gate ? <b className="is-bad">Failed</b> : <><b>{fmt(r.s)}</b><small>/ 5</small><em>{bandName(r.s, t.type)}</em></>}</p>
            <b>{isSample() ? 'Example ticket' : t.topic}</b>
            <span className="po-note">{typeName(t.type)} · {PATHS[t.chain.p]}{r.lowWhy && !t.gate ? ' · low confidence, worth a check' : ''}</span>
          </div>
          <div className="po-col" style={{ gap: 8 }}>
            <h3 className="po-cap">Reasoning</h3>
            <p className={`po-sumbox${t.gate ? ' is-bad' : ''}`}>{ticketSummary(r)}</p>
          </div>
          <div className="po-col" style={{ gap: 8 }}>
            <h3 className="po-cap">Score by category</h3>
            {r.cats.map((c) => {
              const isOpen = open.includes(c.c.id)
              return (
                <section key={c.c.id} className={`po-acc${isOpen ? ' is-open' : ''}`}>
                  <button className="po-acc-h" aria-expanded={isOpen} aria-controls={`po-tk-${c.c.id}`} onClick={() => toggle(c.c.id)}>
                    <span className="po-chev-i" aria-hidden="true">›</span><b className="po-sp">{c.c.name}</b><Score s={c.s} t={t.type} />
                  </button>
                  {isOpen ? (
                    <ul id={`po-tk-${c.c.id}`} className="po-acc-b po-rmin">
                      {c.rs.map((x) => (
                        <li key={x.r.id}>
                          <span className="po-row"><b className="po-sp">{x.r.name}</b><Verdict met={x.crits.every((c) => c.ok)} /></span>
                          <span className="po-rwhy"><b>Reasoning</b><span className="po-note">{x.why}</span></span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              )
            })}
          </div>
        </div>
      </aside>
    </Portal>
  )
}
