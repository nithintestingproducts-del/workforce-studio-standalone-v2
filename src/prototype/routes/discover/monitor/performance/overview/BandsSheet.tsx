import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { can } from '../lib/permissions'
import type { RecordType } from '../data/types'
import { usePersona } from '../state/app'
import { Portal, fmt } from '../ui/kit'
import { BANDS, BAND_TYPES, DEFAULT_BANDS, setBands, useBands, type Bands } from './bands'

const r1 = (n: number) => Math.round(n * 10) / 10
const pc = (v: number) => ((v - 1) / 4) * 100

/** One kind of work: a 1 to 5 bar with two needles. Left of the first is needs improvement, right of the second is on target. */
function BandBar({ name, hint, v, edit, onChange }: { name: string; hint?: string; v: [number, number]; edit: boolean; onChange: (v: [number, number]) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [lo, hi] = v
  // Needles stay at least 0.1 apart and inside 1 to 5.
  const move = (i: 0 | 1, n: number) => onChange(i === 0 ? [r1(Math.max(1, Math.min(n, hi - 0.1))), hi] : [lo, r1(Math.min(5, Math.max(n, lo + 0.1)))])
  const at = (x: number) => { const b = ref.current!.getBoundingClientRect(); return r1(1 + Math.max(0, Math.min(1, (x - b.left) / b.width)) * 4) }
  const down = (e: PointerEvent<HTMLSpanElement>) => { if (!edit) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus() }
  const drag = (i: 0 | 1) => (e: PointerEvent<HTMLSpanElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(i, at(e.clientX)) }
  const key = (i: 0 | 1) => (e: KeyboardEvent) => {
    const d = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -0.5, PageUp: 0.5 }[e.key]
    if (!edit || (d === undefined && e.key !== 'Home' && e.key !== 'End')) return
    e.preventDefault()
    move(i, e.key === 'Home' ? 1 : e.key === 'End' ? 5 : v[i] + d!)
  }
  // A press on the bar moves the nearer needle there.
  const jump = (e: PointerEvent<HTMLDivElement>) => { if (!edit || e.target !== e.currentTarget) return; const n = at(e.clientX); move(Math.abs(n - lo) <= Math.abs(n - hi) ? 0 : 1, n) }
  const needle = (i: 0 | 1) => (
    <span role="slider" tabIndex={edit ? 0 : -1} className="po-needle" style={{ left: `${pc(v[i])}%` }} aria-disabled={!edit || undefined}
      aria-label={`${name}: ${i ? `${BANDS[2].n} from` : `${BANDS[0].n} below`}`} aria-valuemin={1} aria-valuemax={5} aria-valuenow={v[i]} aria-valuetext={fmt(v[i])}
      onPointerDown={down} onPointerMove={drag(i)} onKeyDown={key(i)}>
      <b className="num">{fmt(v[i])}</b>
    </span>
  )
  return (
    <section className="po-brow">
      <div className="po-row"><div className="po-sp"><b>{name}</b>{hint ? <p className="po-note">{hint}</p> : null}</div>{edit ? null : <span className="po-note">View only</span>}</div>
      <div ref={ref} className={`po-bbar${edit ? ' is-edit' : ''}`} onPointerDown={jump}>
        <i className="is-warn" style={{ width: `${pc(lo)}%` }} /><i className="is-brand" style={{ left: `${pc(lo)}%`, width: `${pc(hi) - pc(lo)}%` }} /><i className="is-ok" style={{ left: `${pc(hi)}%`, right: 0 }} />
        {needle(0)}{needle(1)}
      </div>
      <div className="po-row po-note num" style={{ justifyContent: 'space-between' }}><span>1</span><span>5</span></div>
    </section>
  )
}

/** Where each kind of work needs improvement and where it is on target. Every score on the page follows these bands. */
export function BandsSheet({ kind, onClose }: { kind: 'tickets' | 'knowledge'; onClose: () => void }) {
  const { persona } = usePersona()
  const b = useBands()
  const ref = useRef<HTMLElement>(null)
  const [draft, setDraft] = useState<Bands>(b)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const k = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Anyone who can set rubrics for some kind of work sets every band, Knowledge included; bands only change colours.
  const title = kind === 'knowledge' ? 'Knowledge' : 'Ticket'
  const any = BAND_TYPES.some((t) => can(persona, 'configure_rubric', (t.id === 'conversation' ? 'request' : t.id) as RecordType))
  return (
    <Portal>
      <div className="po-scrim" onMouseDown={onClose} />
      <aside ref={ref} tabIndex={-1} className="po-drawer" role="dialog" aria-modal="true" aria-label={`${title} score bands`}>
        <div className="po-dh"><b className="po-sp">{title} score bands</b><button className="btn" onClick={onClose} aria-label="Close">✕</button></div>
        <div className="po-db">
          <p className="po-note">Drag the two needles to set what each score means for {kind === 'knowledge' ? 'knowledge' : 'tickets'}. Scores stay the same; only their colour changes.</p>
          <ul className="po-keys is-row">{BANDS.map((x) => <li key={x.n}><i className={`is-${x.k}`} />{x.n}</li>)}</ul>
          {/* Two bands, not four: requester work is scored on one scale whatever its kind. */}
          {kind === 'tickets' ? <BandBar name="Tickets" hint="Incidents, service requests and conversations" v={draft.incident} edit={any} onChange={(v) => setDraft({ ...draft, incident: v, request: v, conversation: v })} /> : <BandBar name="Knowledge" v={draft.knowledge} edit={any} onChange={(v) => setDraft({ ...draft, knowledge: v })} />}
          {any ? (
            <div className="po-row po-wrap">
              <button className="btn btn-primary" onClick={() => { setBands(draft); onClose() }}>Save bands</button>
              <button className="btn" onClick={() => setDraft(DEFAULT_BANDS)}>Reset</button>
            </div>
          ) : <p className="po-note">Ask a functional manager or the Worker builder to change these.</p>}
        </div>
      </aside>
    </Portal>
  )
}
