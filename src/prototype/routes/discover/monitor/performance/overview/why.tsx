import { useEffect, useRef } from 'react'
import { Portal, fmt } from '../ui/kit'
import { ACTORS, PATHS, TICKETS, agg, typeName, type Ticket, type TypeId, type WorkerId } from './data'
import { BANDS, bandIdx } from './bands'
import { FAILED, TOPICS, bandSplit, catName, catsFor, catsOf, lowTickets, ticketCat, ticketTopic, typeMix, typeScore, type Cat } from './insights'
import { Av, Score } from './parts'
import { useOv } from './state'

/** What a score is about. Written to the URL as ?why=…: all, t:incident, f:0, f:0:c:net, c:net, p:vpn, conf. */
interface Scope { title: string; s: number; v: number; t?: TypeId; drivers: Cat[]; tickets: Ticket[]; conf?: boolean }

function useScope(raw: string): Scope | null {
  const { jobs: all, sc, kind, withHuman } = useOv()
  // "…@tr" narrows any scope to one Worker: its jobs, and the tickets it worked on.
  const [key, w] = raw.split('@')
  const jobs = w ? all.filter((j) => j.w === w) : all
  const inKind = (t: Ticket) => (kind === 'knowledge' ? t.type === 'knowledge' : t.type !== 'knowledge') && (!w || t.steps.some((x) => x.a === w))
  const mine = TICKETS.filter(inKind)
  const [a, b, , d] = key.split(':')
  const weigh = (cs: { v: number; s: number }[]) => { const v = cs.reduce((x, c) => x + c.v, 0); return { v, s: v ? cs.reduce((x, c) => x + c.v * c.s, 0) / v : NaN } }
  if (a === 'conf') return { title: 'Items not scored with confidence', s: NaN, v: 0, drivers: [], tickets: lowTickets(kind), conf: true }
  if (a === 'all') { const x = agg(jobs, sc); return { title: w ? ACTORS[w as WorkerId].name : 'Overall performance', ...x, drivers: catsFor(typeMix(jobs, sc, null, withHuman, kind)), tickets: mine.filter((t) => t.chain.p !== 2) } }
  if (a === 't') { const t = b as TypeId, x = typeScore(jobs, sc, t); return { title: typeName(t), s: x.s, v: x.v, t, drivers: catsOf(t, x.v, x.s), tickets: mine.filter((k) => k.type === t && k.chain.p !== 2) } }
  if (a === 'f') {
    const fl = Number(b), cs = catsFor(typeMix(jobs, sc, fl, withHuman, kind))
    if (d) { const c = cs.find((x) => x.id === d); if (!c) return null; return { title: `${c.n} · ${PATHS[fl]}`, s: c.s, v: c.v, t: c.t, drivers: [], tickets: mine.filter((k) => k.chain.p === fl && ticketCat(k) === d) } }
    return { title: PATHS[fl], ...weigh(cs), drivers: cs, tickets: mine.filter((k) => k.chain.p === fl) }
  }
  if (a === 'c') { const c = catsFor(typeMix(jobs, sc, null, withHuman, kind)).find((x) => x.id === b); if (!c) return null; return { title: c.n, s: c.s, v: c.v, t: c.t, drivers: [], tickets: mine.filter((k) => k.chain.p !== 2 && ticketCat(k) === b) } }
  if (a === 'p') { const tp = TOPICS.find((x) => x.id === b); if (!tp) return null; return { title: tp.n, s: tp.s, v: Math.max(1, Math.round(tp.v * sc)), t: tp.t, drivers: [], tickets: mine.filter((k) => ticketTopic(k) === b) } }
  return null
}

/** The step that explains the ticket's score: a breach first, then a low-confidence step, then the weakest one. */
const keyStep = (t: Ticket) => t.steps.find((x) => x.gate) ?? t.steps.find((x) => x.low) ?? [...t.steps].sort((x, y) => x.s - y.s)[0]

export function WhyDrawer() {
  const { sp, set, openTicket, kind } = useOv()
  const ref = useRef<HTMLElement>(null)
  const sc = useScope(sp.get('why') ?? '')
  const close = () => set({ why: undefined })
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !new URLSearchParams(window.location.search).get('tk') && !window.location.hash.includes('tk=')) close() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus() }
  }, [sp.get('why')]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!sc) return null
  const rows = [...sc.tickets].sort((x, y) => Number(y.gate) - Number(x.gate) || Number(y.low) - Number(x.low) || x.s - y.s)
  const gates = rows.filter((t) => t.gate).length
  const drv = sc.drivers.length > 1 ? sc.drivers.map((c) => ({ ...c, imp: (c.v / (sc.v || 1)) * (c.s - sc.s) })).sort((x, y) => Math.abs(y.imp) - Math.abs(x.imp)).slice(0, 6) : []
  const up = drv.filter((c) => c.imp > 0).sort((x, y) => y.imp - x.imp)[0], down = drv.filter((c) => c.imp < 0).sort((x, y) => x.imp - y.imp)[0]
  const mx = Math.max(0.01, ...drv.map((c) => Math.abs(c.imp)))
  const split = isNaN(sc.s) ? null : bandSplit(sc.s, sc.v, sc.t)
  const failed = sc.conf ? FAILED.filter((f) => (kind === 'knowledge' ? f.t === 'knowledge' : f.t !== 'knowledge')) : []
  return (
    <Portal>
      <div className="po-scrim" onMouseDown={close} />
      <aside ref={ref} tabIndex={-1} className="po-drawer is-wide" role="dialog" aria-modal="true" aria-label={`Why ${sc.title} scores ${fmt(sc.s)}`}>
        <div className="po-dh"><b className="po-sp">{sc.conf ? sc.title : `Why ${sc.title} scores ${fmt(sc.s)}`}</b><button className="btn" onClick={close} aria-label="Close">✕</button></div>
        <div className="po-db">
          {sc.conf ? <p className="po-why">Low-confidence tickets are scored, but a person should check them. Tickets that could not be scored are left out of the score.</p> : (
            <>
              <div className="po-why-hd">
                <span className="po-why-s num">{fmt(sc.s)}<small>/ 5</small></span>
                <div className="po-col" style={{ gap: 4 }}><span className={`po-chip is-${BANDS[bandIdx(sc.s, sc.t)].k}`}>{BANDS[bandIdx(sc.s, sc.t)].g} {BANDS[bandIdx(sc.s, sc.t)].n}</span><span className="po-note">{sc.v.toLocaleString()} items · {sc.t === 'incident' || sc.t === 'request' || sc.t === 'knowledge' ? `your ${typeName(sc.t).toLowerCase()} bands` : 'average of your incident and request bands'}</span></div>
              </div>
              <p className="po-why">
                {fmt(sc.s)} is the average of {sc.v.toLocaleString()} scored items. Each item is scored on its own against the rubric, then the scores are averaged.
                {up ? ` ${up.n} lifts it most (${fmt(up.s)}).` : ''}{down ? ` ${down.n} pulls it down most (${fmt(down.s)}).` : ''}
                {gates ? ` ${gates} ${gates === 1 ? 'item broke' : 'items broke'} a rule and scored 1.` : ''}
                {split ? ` ${split[2]} of ${split[0] + split[1] + split[2]} are ${BANDS[2].n.toLowerCase()} and ${split[0]} ${split[0] === 1 ? 'needs' : 'need'} improvement.` : ''}
              </p>
              {split ? (
                <section>
                  <h3 className="po-h3">How the items spread across your bands</h3>
                  <div className="po-bsplit" role="img" aria-label={BANDS.map((b, i) => `${b.n} ${split[i]}`).join(', ')}>{split.map((n, i) => n ? <i key={i} className={`is-${BANDS[i].k}`} style={{ flexGrow: n }}>{n}</i> : null)}</div>
                  <ul className="po-keys is-row">{BANDS.map((b, i) => <li key={b.n}><i className={`is-${b.k}`} />{b.g} {b.n} {split[i]}</li>)}</ul>
                </section>
              ) : null}
              {drv.length ? (
                <section>
                  <h3 className="po-h3">What moves the score</h3>
                  <p className="po-note">Each category's effect is its share of the items times how far it sits from {fmt(sc.s)}.</p>
                  <ul className="po-drv">{drv.map((c) => (
                    <li key={c.id + c.t}><span>{c.n}<span className="po-note"> · {typeName(c.t)} · {c.v} items</span></span>
                      <span className="po-drv-bar"><i className={c.imp >= 0 ? 'is-up' : 'is-down'} style={{ width: `${(Math.abs(c.imp) / mx) * 50}%` }} /></span>
                      <b className="num">{c.imp >= 0 ? '+' : '−'}{Math.abs(c.imp).toFixed(2)}</b><Score s={c.s} t={c.t} /></li>
                  ))}</ul>
                </section>
              ) : null}
            </>
          )}
          <section>
            <h3 className="po-h3">{sc.conf ? 'Scored with low confidence' : 'Tickets behind the score'}</h3>
            {sc.conf ? null : <p className="po-note">{`A sample of ${rows.length} items, rule breaches and lowest scores first. Open one for every step.`}</p>}
            <ul className="po-whyl">
              {rows.slice(0, 12).map((t) => { const st = keyStep(t), i = t.steps.indexOf(st); return sc.conf ? (
                // Kept to the ticket, its score and one line on why it needs a look.
                <li key={t.id}><button className="po-whyt is-min" onClick={() => openTicket(t.id, i)}>
                  <span className="po-whyt-h"><b>{t.id}</b><span className="po-tk-topic">{t.topic}</span><Score s={t.s} gate={t.gate} t={t.type} /></span>
                  <span className="po-note po-whyt-1">{st.why}</span>
                </button></li>) : (
                <li key={t.id}><button className={`po-whyt${t.gate ? ' is-bad' : ''}`} onClick={() => openTicket(t.id, i)}>
                  <span className="po-whyt-h"><b>{t.id}</b><span className="po-tk-topic">{t.topic}</span>{t.low ? <span className="po-chip is-warn">Low confidence</span> : null}<Score s={t.s} gate={t.gate} t={t.type} /></span>
                  <span className="po-note">{catName(ticketCat(t))} · {PATHS[t.chain.p]} · {t.steps.map((x) => ACTORS[x.a].short).join(' → ')}</span>
                  <span className="po-whyt-r"><Av a={st.a} /><span>{st.why}</span></span>
                </button></li>) })}
              {!rows.length && !failed.length ? <li className="po-muted">No sample tickets for this selection.</li> : null}
            </ul>
          </section>
          {failed.length ? (
            <section>
              <h3 className="po-h3">Could not be scored</h3>
              <ul className="po-whyl">{failed.map((f) => <li key={f.id}><div className="po-whyt is-fail is-min"><span className="po-whyt-h"><b>{f.id}</b><span className="po-tk-topic">{f.topic}</span></span><span className="po-note po-whyt-1">{f.why}</span></div></li>)}</ul>
            </section>
          ) : null}
        </div>
      </aside>
    </Portal>
  )
}
