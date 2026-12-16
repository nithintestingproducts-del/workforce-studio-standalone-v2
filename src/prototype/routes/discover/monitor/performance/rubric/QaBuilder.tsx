import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Banner, Icon, Modal, Select, TextButton } from '@freshworks/dew-components'
import { useSearchParams } from 'react-router-dom'
import { useToast } from '../state/app'
import { whoToAsk } from '../lib/permissions'
import { Portal } from '../ui/kit'
import {
  AREAS, BALANCE, MIN_TICKETS, MSG_BALANCE_LOW, CAPS, FIELDS, HANDLING, PCTS, PERIODS, PERIOD_SAY, PLAN_LIMITS, clampScope, SAMPLES, USED_BEFORE, areaWeight, balance, catWeight, clampWeight, conflicts,
  estimate, freqGap, PERIOD_RULE, type ScopeLog, fmtRange, fmtRunDate, FLAG_CAP, fmtScore, newId, rubricCount, scoreSample, type Area, type FieldId, type Sample, type HandlingId, type PeriodId, type QCategory, type Result, type RunState,
} from './qa'
import { useQa, type Part, type QaApi } from './useQa'
import { usePlan } from './plan'
import { RunNote } from '../overview/runs'
import { RunRing } from './RunStatus'
import { failPreview, markPreviewSeen, previewBadge, startPreview, usePreviewRun } from './previewRun'
import './qa.css'

/* ---------- small pieces ---------- */
const Ic = {
  chev: <svg className="qa-ic qa-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg>,
  edit: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 3.5l2 2L6 12H4v-2z" /></svg>,
  x: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>,
  plus: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>,
  play: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M7 5.8v4.4L10.2 8z" fill="currentColor" stroke="none" /></svg>,
  reset: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.5-3.5M3 3v2.5h2.5" /></svg>,
  eye: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" /><circle cx="8" cy="8" r="2" /></svg>,
  info: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 7.2V11M8 5v.01" /></svg>,
  ticket: <svg className="qa-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5h12v2a1 1 0 0 0 0 2v2H2V9a1 1 0 0 0 0-2z" /></svg>,
}
const CAT_C = ['1', '2', '3', '4', '0', 'rest'].map((n) => `var(--ch-${n})`)
const catColor = (cs: QCategory[], c: QCategory) => CAT_C[Math.max(0, cs.indexOf(c)) % CAT_C.length]
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

/** A choice that reads as part of a sentence. */
/** The values of one filter row. Pick one or several: "priority is High, Medium" matches a ticket with either. */
function MultiValue({ field, values, disabled, onChange }: { field: FieldId; values: string[]; disabled?: boolean; onChange: (v: string[]) => void }) {
  const opts = FIELDS[field].v.map((v) => ({ value: v, label: v }))
  return (
    <div className="qa-fval">
      <Select multiple closeOnSelect={false} options={opts} placeholder="Pick one or more" aria-label="Values" disabled={disabled}
        value={values.map((v) => ({ value: v, label: v }))} onValueChange={(vs: { value: string }[]) => onChange(vs.map((x) => x.value))} />
      {!values.length ? <p className="qa-err">Pick at least one value.</p> : null}
    </div>
  )
}
function Tok<T extends string | number>({ label, value, opts, onChange, disabled, sm }: { label: string; value: T; opts: [T, string][]; onChange: (v: T) => void; disabled?: boolean; sm?: boolean }) {
  return (
    <span className={`qa-tok${sm ? ' is-sm' : ''}`}>
      <select aria-label={label} value={String(value)} disabled={disabled} onChange={(e) => onChange(opts.find(([v]) => String(v) === e.target.value)![0])}>
        {opts.map(([v, n]) => <option key={String(v)} value={String(v)}>{n}</option>)}
      </select>
    </span>
  )
}

/** Side sheet with Escape, focus on open and focus back on close. */
function Side({ title, onClose, children, foot, head }: { title: ReactNode; onClose: () => void; children: ReactNode; foot?: ReactNode; head?: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  // the latest onClose, so a new function each render does not move focus back to the first field
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ;(ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current?.querySelector<HTMLElement>('input,textarea,select,button'))?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.qa-modal-open')) close.current() }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus() }
  }, [])
  return (
    <Portal>
      <div className="qa-scrim" onMouseDown={onClose} />
      <aside ref={ref} className="qa-sheet" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Editor'}>
        <div className="qa-sh"><h2>{title}</h2>{head}<button className="qa-iconbtn" onClick={onClose} aria-label="Close">{Ic.x}</button></div>
        <div className="qa-sb">{children}</div>
        {foot ? <div className="qa-sf">{foot}</div> : null}
      </aside>
    </Portal>
  )
}
/* ---------- page ---------- */
/** canEdit is per area: a functional manager edits Tickets rubrics, but Knowledge belongs to a Director. */
export function QaBuilder({ canEdit }: { canEdit: (a: Area) => boolean }) {
  const api = useQa()
  const toast = useToast()
  const { draft, edit, st } = api
  const [sp, setSp] = useSearchParams()
  const area: Area = sp.get('area') === 'knowledge' ? 'knowledge' : 'tickets'
  // Data scope is for tickets only
  const tab = area === 'tickets' && sp.get('tab') === 'scope' ? 'scope' : 'rubrics'
  const go = (patch: Record<string, string | null>) => setSp((cur) => { const n = new URLSearchParams(cur); Object.entries(patch).forEach(([k, v]) => (v == null ? n.delete(k) : n.set(k, v))); return n }, { replace: true })
  const cats = draft.areas[area], editable = canEdit(area)
  // only the first category opens, so the page starts short; the rest open on click
  const openFirst = (cs: QCategory[]): Record<string, boolean> => (cs[0] ? { [cs[0].id]: true } : {})
  const [open, setOpen] = useState<Record<string, boolean>>(() => openFirst(cats))
  const setWeight = (id: string, w: number) => edit((d) => { d.areas[area].forEach((c) => c.rubrics.forEach((r) => { if (r.id === id) r.weight = w })) })
  const [pv, setPv] = useState(false)

  const total = areaWeight(cats)
  const [plan] = usePlan()
  const sc = clampScope(draft.scope, plan), scopeBad = !sc.handling.length || conflicts(sc)
  // The ticket count beside the scope is the saved scope's, until Calculate is pressed: editing a filter does not move it.
  const savedKey = JSON.stringify(api.st.saved.scope), draftKey = JSON.stringify(sc)
  const [calcd, setCalcd] = useState<null | { n: number; savedKey: string; draftKey: string }>(null)
  const savedN = estimate(clampScope(api.st.saved.scope, plan))
  const shownN = calcd && calcd.savedKey === savedKey ? calcd.n : savedN
  const stale = api.dirtyOf('scope') && !(calcd && calcd.savedKey === savedKey && calcd.draftKey === draftKey)
  const calc = () => { const n = estimate(sc); setCalcd({ n, savedKey, draftKey }); toast(n === 0 ? 'No tickets match, so nothing would be scored.' : n < MIN_TICKETS ? `This scope would score about ${n.toLocaleString()} ${n === 1 ? 'ticket' : 'tickets'} per run. That is less than the ${MIN_TICKETS} tickets a run needs.` : `This scope would score about ${n.toLocaleString()} tickets per run.`) }
  const part: Part = tab === 'scope' ? 'scope' : area
  const flow = useSaveFlow(api)
  // When a save is refused, the thing to fix is brought into view and flashes.
  useEffect(() => { if (flow.flash) document.querySelector('.qa .qa-hint .qa-tag.is-warn, .qa .qa-err, .qa .qa-errtxt')?.scrollIntoView({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [flow.flash])
  // Leaving Rubrics or Data scope with unsaved changes saves them first. If that cannot happen, the person stays and is told why.
  const leave = (then: () => void, to: string) => { if (editable && api.dirtyOf(part)) flow.leave(part, then, to); else then() }

  return (
    <div className="qa" data-flash={flow.flash % 2 ? 1 : flow.flash ? 2 : 0}>
      <div className="qa-hd">
        <h2 className="po-h1">Rubric builder</h2>
        {!editable ? <span className="qa-tag" title={whoToAsk('rubrics')}>View only</span> : null}
      </div>

      <div className="qa-tabs" role="tablist" aria-label="What is scored">
        {AREAS.map((a) => <button key={a.id} role="tab" aria-selected={area === a.id} onClick={() => { go({ area: a.id === 'tickets' ? null : a.id, tab: null }); setOpen(openFirst(draft.areas[a.id])) }}>{a.n}{api.dirtyOf(a.id) ? <i className="qa-dot" role="img" aria-label="Unsaved changes" /> : null}</button>)}
      </div>

      <div className="qa-subbar">
        {area === 'tickets' ? (
          <div className="qa-subtabs" role="tablist" aria-label="Section">
            {(['rubrics', 'scope'] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => { if (t !== tab) leave(() => go({ tab: t === 'scope' ? 'scope' : null }), t === 'scope' ? 'Data scope' : 'Rubrics') }}>{t === 'scope' ? 'Data scope' : 'Rubrics'}{t === 'scope' && api.dirtyOf('scope') ? <i className="qa-dot" role="img" aria-label="Unsaved changes" /> : null}</button>)}
          </div>
        ) : null}
        <span className="qa-grow" />
        {tab === 'rubrics' ? <span className="qa-hint">
          <span>Scored out of 5</span>
          {rubricCount(cats) ? (total === 100 ? <span className="qa-tag is-ok">Weights total 100%</span>
            : <span className="qa-tag is-warn">Weights total {total}%{editable ? <button className="qa-taglink" onClick={() => { edit((d) => balance(d.areas[area])); toast('Weights scaled to add up to 100%') }}>Make 100%</button> : null}</span>) : null}
        </span> : null}
        {editable ? <SaveBar api={api} part={part} onSave={() => flow.request(part)} onPreview={() => setPv(true)} canPreview={rubricCount(cats) > 0} onCalc={tab === 'scope' ? calc : undefined} calcOff={scopeBad} /> : null}
      </div>

      {flow.dialog}
      {!editable ? <p className="qa-viewonly">{AREAS.find((a) => a.id === area)!.n} rubrics are view only for you. {area === 'knowledge' ? 'Ask a Director to change them.' : whoToAsk('rubrics')}</p> : null}
      {tab === 'scope' ? <ScopeView api={api} editable={editable} per={shownN} stale={stale} /> : (
        <>
          {!st.mapHidden ? <ScoringMap onHide={api.hideMap} /> : null}
          {cats.length ? <h3 className="qa-sech">Categories <span className="qa-muted">{cats.length}</span></h3> : null}
          {cats.length ? (
            <div className="qa-cats">
              {cats.map((c) => <CategoryCard key={c.id} cats={cats} c={c} open={!!open[c.id]} editable={editable} onToggle={() => setOpen((o) => ({ ...o, [c.id]: !o[c.id] }))} onWeight={setWeight} />)}
            </div>
          ) : <div className="qa-empty card"><b>No categories</b></div>}
        </>
      )}

      {pv ? <PreviewSheet api={api} area={area} onClose={() => setPv(false)} /> : null}
    </div>
  )
}

/** Save sits with the thing it saves: this area's rubrics, or the data scope. The checks before saving (too few tickets, a shorter frequency) live in useSaveFlow. */
function SaveBar({ api, part, onSave, onPreview, canPreview, onCalc, calcOff }: { api: QaApi; part: Part; onSave: () => void; onPreview: () => void; canPreview: boolean; onCalc?: () => void; calcOff?: boolean }) {
  const dirty = api.dirtyOf(part)
  const { run, pct } = usePreviewRun(), badge = previewBadge(run)
  return (
    <div className="qa-savebar">
      {dirty ? <span className="qa-tag is-warn">Unsaved changes</span> : null}
      {onCalc ? <button className="btn" disabled={calcOff} onClick={onCalc}>Calculate</button> : null}
      <button className="btn" onClick={onPreview} disabled={!canPreview} title={canPreview ? (badge === 'running' ? 'Scoring a preview, this takes a few minutes' : badge === 'ready' ? 'Your preview is ready' : undefined) : 'No rubrics to preview'}>{badge === 'running' ? <RunRing pct={pct} /> : Ic.eye}Preview{badge === 'ready' ? <span className="rs-dot is-ready" role="img" aria-label="Preview ready" /> : null}</button>
      <button className="btn btn-primary" disabled={!dirty} onClick={onSave}>Save</button>
    </div>
  )
}

/** Everything that happens between "save" and the change being kept, for the Save button and for leaving a tab with unsaved changes.
 *  Leaving with changes asks first, by what is true: valid changes offer Save and switch or Discard; changes that cannot be saved say what is wrong, offer the fix when there is one
 *  (weights that do not add to 100% are scaled in one click) and otherwise take the person back to the thing to fix, which flashes.
 *  Data scope: the qualifying ticket count is worked out first (Calculate is optional); below the minimum the person confirms, and a shorter frequency asks about the gap. */
type Leave = { part: Part; then: () => void; to: string }
function useSaveFlow(api: QaApi) {
  const [plan] = usePlan()
  const toast = useToast()
  const [step, setStep] = useState<null | { part: Part; kind: 'low' | 'freq'; n: number; then?: () => void }>(null)
  const [leaving, setLeaving] = useState<null | Leave>(null)
  const [after, setAfter] = useState<null | Leave>(null)
  const [flash, setFlash] = useState(0)
  const issueOf = (part: Part) => api.problems.find((i) => (part === 'scope' ? i.scope : i.area === part))
  const doFlash = () => { setFlash((n) => n + 1) }
  const finish = (part: Part, then?: () => void, opt?: { later?: boolean }) => {
    if (!api.save(part, opt)) { doFlash(); return }
    then?.()
  }
  // After a one-click fix, the change is saved once the page has the fixed draft.
  useEffect(() => {
    if (!after) return
    if (!issueOf(after.part)) { const a = after; setAfter(null); begin(a.part, a.then) }
  }) // eslint-disable-line react-hooks/exhaustive-deps
  /** Past the questions: check the scope, then save. */
  const begin = (part: Part, then?: () => void) => {
    if (part === 'scope') {
      const n = estimate(clampScope(api.draft.scope, plan))
      if (n < MIN_TICKETS) { setStep({ part, kind: 'low', n, then }); return }
      if (freqGap(api.st.saved.scope.period, api.draft.scope.period)) { setStep({ part, kind: 'freq', n, then }); return }
    }
    finish(part, then)
  }
  /** The Save button. */
  const request = (part: Part) => {
    const bad = issueOf(part)
    if (bad) { toast(bad.msg); doFlash(); return }
    begin(part)
  }
  /** Leaving a tab that has unsaved changes. */
  const leave = (part: Part, then: () => void, to: string) => setLeaving({ part, then, to })
  const close = () => setStep(null)
  const askLeave = leaving ? (() => {
    const bad = issueOf(leaving.part), name = leaving.part === 'scope' ? 'Data scope' : 'Rubrics'
    const weights = !!bad && /weights add up/i.test(bad.msg)
    const stay = () => { setLeaving(null); doFlash() }
    const discard = () => { const l = leaving; setLeaving(null); api.discard(l.part); l.then() }
    return (
      <LeaveDialog title={bad ? `Fix this before you switch to ${leaving.to}` : `Save your ${name.toLowerCase()} changes?`}
        text={bad ? bad.msg : `You have unsaved changes in ${name}. Save them before you switch to ${leaving.to}, or discard them.`}
        onDiscard={discard} onCancel={() => setLeaving(null)}
        primary={bad
          ? (weights ? { label: 'Make 100% and save', run: () => { const l = leaving; setLeaving(null); api.edit((d) => balance(d.areas[l.part as Area])); setAfter(l) } } : { label: 'Go back and fix', run: stay })
          : { label: 'Save and switch', run: () => { const l = leaving; setLeaving(null); begin(l.part, l.then) } }} />
    )
  })() : null
  const dialog = step ? (
    step.kind === 'low'
      ? <LowDialog n={step.n} onCancel={close} onProceed={() => {
          const s = step; close()
          if (freqGap(api.st.saved.scope.period, api.draft.scope.period)) setStep({ ...s, kind: 'freq' }); else finish(s.part, s.then)
        }} />
      : <FreqDialog from={api.st.saved.scope.period} to={api.draft.scope.period} gap={freqGap(api.st.saved.scope.period, api.draft.scope.period)!} onCancel={close} onSave={(later) => { const s = step; close(); finish(s.part, s.then, { later }) }} />
  ) : askLeave
  return { request, leave, dialog, flash }
}

/** One look for every question the builder asks: Dew's Modal, a brand-coloured info icon beside the title, plain text with room around it, and the buttons in the footer. */
function Ask({ title, children, onCancel, foot }: { title: string; children: ReactNode; onCancel: () => void; foot: ReactNode }) {
  return (
    <Modal open onOpenChange={(o) => { if (!o) onCancel() }}>
      <Modal.Content size="md" containerClassNames="proto">
        <Modal.Header title={<span className="qa-ask-t"><Icon name="CircleInfo" size="md" color="var(--color-icon-brand, var(--color-fill-brand))" />{title}</span>} />
        <Modal.Body><div className="qa-ask-b">{children}</div></Modal.Body>
        <Modal.Footer>{foot}</Modal.Footer>
      </Modal.Content>
    </Modal>
  )
}

/** Asked when someone leaves a tab with unsaved changes: save them, discard them, or stay. */
function LeaveDialog({ title, text, primary, onDiscard, onCancel }: { title: string; text: string; primary: { label: string; run: () => void }; onDiscard: () => void; onCancel: () => void }) {
  return (
    <Ask title={title} onCancel={onCancel} foot={<>
      <TextButton variant="secondary" type="button" onClick={onDiscard}>Discard changes</TextButton>
      <TextButton variant="secondary" type="button" onClick={onCancel}>Stay here</TextButton>
      <TextButton variant="primary" type="button" onClick={primary.run}>{primary.label}</TextButton>
    </>}>
      <p>{text}</p>
    </Ask>
  )
}

/** Asked before a data scope that qualifies fewer tickets than a run needs is saved. */
function LowDialog({ n, onCancel, onProceed }: { n: number; onCancel: () => void; onProceed: () => void }) {
  return (
    <Ask title={`Fewer than ${MIN_TICKETS} tickets match this scope`} onCancel={onCancel} foot={<>
      <TextButton variant="secondary" type="button" onClick={onCancel}>Cancel</TextButton>
      <TextButton variant="primary" type="button" onClick={onProceed}>Proceed</TextButton>
    </>}>
      <p>With your selected filters, the sample we found is about <b className="num">{n.toLocaleString()}</b> {n === 1 ? 'ticket' : 'tickets'}, which is less than {MIN_TICKETS}. Eval runs may fail.</p>
      <p>Would you like to proceed and save this configuration for future runs?</p>
    </Ask>
  )
}

/** Asked before a shorter frequency is saved: say which tickets would be skipped, and offer to wait for the next cycle. */
function FreqDialog({ from, to, gap, onCancel, onSave }: { from: PeriodId; to: PeriodId; gap: NonNullable<ReturnType<typeof freqGap>>; onCancel: () => void; onSave: (later: boolean) => void }) {
  const [later, setLater] = useState(true)
  return (
    <Ask title="Some tickets won't be scored" onCancel={onCancel} foot={<>
      <TextButton variant="secondary" type="button" onClick={onCancel}>Cancel</TextButton>
      <TextButton variant="primary" type="button" onClick={() => onSave(later)}>{later ? 'Save for next cycle' : 'Change anyway'}</TextButton>
    </>}>
      <p>You are changing the frequency from <b>{PERIODS[from].n}</b> to <b>{PERIODS[to].n}</b>. The next run will only score tickets from the last {to === '1d' ? 'day' : 'week'}. Tickets from <b>{fmtRange(gap.from, gap.to)}</b> ({plural(gap.days, 'day')}) will be skipped.</p>
      <div className="qa-radios" role="radiogroup" aria-label="When to start">
        <label className="qa-radio"><input type="radio" name="qa-fq" checked={later} onChange={() => setLater(true)} />Start from the next cycle, {fmtRunDate(gap.nextCycle)} (recommended, nothing is skipped)</label>
        <label className="qa-radio"><input type="radio" name="qa-fq" checked={!later} onChange={() => setLater(false)} />Start now (skips {fmtRange(gap.from, gap.to)})</label>
      </div>
    </Ask>
  )
}

/* ---------- rubrics ---------- */
function ScoringMap({ onHide }: { onHide: () => void }) {
  return (
    <div className="qa-map" role="note">
      <Banner onClose={onHide} closeButtonAriaLabel="Hide how scoring works" message={{ variant: 'info', content: (
        <div className="qa-map-body">
          <strong>How scoring works</strong>
          <ol>
            <li>
              <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="3" y="3" width="15" height="15" rx="4" className="qa-mv-a" /><rect x="22" y="3" width="15" height="15" rx="4" className="qa-mv-a" /><rect x="3" y="22" width="15" height="15" rx="4" className="qa-mv-a" /><rect x="22" y="22" width="15" height="15" rx="4" className="qa-mv-b" /></svg>
              <span><b>Category</b>Groups related rubrics</span>
            </li>
            <li aria-hidden="true" className="qa-mv-arrow">›</li>
            <li>
              <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="5" y="4" width="30" height="32" rx="6" className="qa-mv-box" /><path d="M12 14h16M12 21h16M12 28h9" className="qa-mv-line" /></svg>
              <span><b>Rubric</b>One check on every ticket, scored 1 to 5</span>
            </li>
            <li aria-hidden="true" className="qa-mv-arrow">›</li>
            <li>
              <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="12" cy="20" r="9" className="qa-mv-ok" /><path d="m8 20 3 3 6-7" className="qa-mv-tick" /><circle cx="29" cy="20" r="9" className="qa-mv-no" /><path d="m25.5 16.5 7 7m0-7-7 7" className="qa-mv-tick" /></svg>
              <span><b>Looks good or Falls short</b>Raises the score, or caps it at {FLAG_CAP}</span>
            </li>
          </ol>
        </div>
      ) }} />
    </div>
  )
}
/** Rubrics are fixed; the only thing a person changes is how much each one counts. */
function CategoryCard({ cats, c, open, editable, onToggle, onWeight }: { cats: QCategory[]; c: QCategory; open: boolean; editable: boolean; onToggle: () => void; onWeight: (id: string, w: number) => void }) {
  const [exp, setExp] = useState<Record<string, boolean>>({})
  const w = catWeight(c)
  return (
    <section className="card qa-cat">
      <div className="qa-cathead">
        <button className="qa-catbtn" aria-expanded={open} onClick={onToggle}>{Ic.chev}
          <span className="qa-min"><b>{c.name}</b><span className="qa-cnt">{plural(c.rubrics.length, 'rubric')}</span>{c.q ? <span className="qa-catq">{c.q}</span> : null}</span></button>
        <span className="qa-wpill" title="The sum of its rubric weights"><i style={{ ['--w' as string]: `${Math.min(100, w)}%`, ['--c' as string]: catColor(cats, c) }} />{w}%</span>
      </div>
      {open ? (
        <div className="qa-catbody">
          {c.rubrics.length ? <div className="qa-rubhd"><span>Rubric</span><span>Weightage</span></div> : <p className="qa-none">No rubrics in this category.</p>}
          {c.rubrics.map((r) => (
            <div key={r.id} className="qa-rub">
              <div className="qa-rubrow">
                <button className="qa-rubbtn" aria-expanded={!!exp[r.id]} onClick={() => setExp((x) => ({ ...x, [r.id]: !x[r.id] }))}>{Ic.chev}
                  <span className="qa-min"><span className="qa-nm">{r.name}</span>{r.def ? <span className="qa-df">{r.def}</span> : null}</span></button>
                {editable
                  ? <WeightInput name={r.name} value={r.weight} onChange={(n) => onWeight(r.id, n)} />
                  : <span className={`qa-w${r.weight ? '' : ' is-zero'}`} title={r.weight ? 'Score weightage' : 'Weight 0%: shown, but not counted'}>{r.weight}%</span>}
              </div>
              {exp[r.id] ? (
                <div className="qa-crit2">
                  <div><h4>Looks good when</h4><ul>{r.meet.length ? r.meet.map((t, i) => <li key={i}><span className="qa-m">✓</span>{t}</li>) : <li className="qa-muted">None</li>}</ul></div>
                  <div><h4>Falls short when</h4><ul>{r.fail.length ? r.fail.map((t, i) => <li key={i}><span className="qa-f">✕</span>{t}</li>) : <li className="qa-muted">None</li>}</ul></div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  )
}
/** A number box that takes what is typed and settles to a whole 0 to 100 on leaving it. */
function WeightInput({ name, value, onChange }: { name: string; value: number; onChange: (n: number) => void }) {
  const [t, setT] = useState<string | null>(null)
  return (
    <label className="qa-wedit"><input className="input" type="number" inputMode="numeric" min={0} max={100} step={1} aria-label={`${name} weightage`} value={t ?? String(value)}
      onChange={(e) => { setT(e.target.value); if (e.target.value !== '') onChange(clampWeight(e.target.value)) }}
      onBlur={() => setT(null)} /><span aria-hidden="true">%</span></label>
  )
}

/** An (i) icon that shows its help text on hover or keyboard focus. */
function Info({ text }: { text: ReactNode }) {
  return <span className="qa-info" tabIndex={0} role="note" aria-label={typeof text === 'string' ? text : undefined}>{Ic.info}<span className="qa-tip">{text}</span></span>
}

/* ---------- data scope (tickets only) ---------- */
/** Read top to bottom as a story: who handled it, which tickets, how often to score them and how many. */
function ScopeView({ api, editable, per, stale }: { api: QaApi; editable: boolean; per: number; stale: boolean }) {
  const [plan] = usePlan(), lim = PLAN_LIMITS[plan]
  // What the plan lets through. Edits go to the draft as typed, so switching back to Enterprise brings them back.
  const s = clampScope(api.draft.scope, plan), left = api.left
  const fieldIds = Object.keys(FIELDS) as FieldId[]
  const setS = (fn: (x: typeof s) => void) => api.edit((d) => fn(d.scope))
  const pend = api.st.saved.scope.next, gap = freqGap(api.st.saved.scope.period, s.period)
  const state: RunState = api.st.saved.scope.run ?? 'running'
  return (
    <div className="qa-scopewrap">
    <RunControl api={api} state={state} editable={editable} />
    <div className="qa-scope">
      <section className="card qa-pad qa-stack">
        <div className="qa-step"><b className="qa-fhead">1. Handled by <Info text="Who worked the ticket. Tick several to include any of them." /></b>
          <div className="qa-hbychips" role="group" aria-label="Handled by">
            {(Object.keys(HANDLING) as HandlingId[]).map((id) => (
              <label key={id} className={`qa-hchip${s.handling.includes(id) ? ' is-on' : ''}${lim.handling.includes(id) ? '' : ' is-locked'}`}>
                <input type="checkbox" checked={s.handling.includes(id)} disabled={!editable || !lim.handling.includes(id)} onChange={() => setS((x) => { x.handling = x.handling.includes(id) ? x.handling.filter((h) => h !== id) : [...x.handling, id] })} />
                <span><b>{HANDLING[id].n}{lim.handling.includes(id) ? null : <em className="qa-plantag">Enterprise</em>}</b><span className="qa-small qa-muted">{HANDLING[id].hint}</span></span>
              </label>
            ))}
          </div>
          {!s.handling.length ? <p className="qa-err">Pick at least one.</p> : null}
        </div>

        <div className="qa-step"><div className="qa-stephd"><b className="qa-fhead">2. Which tickets</b>
          <p className="qa-note">{Ic.info}<span>Only tickets that were <b>Resolved</b> or <b>Closed</b> at least <b>24 hours</b> ago are scored.</span></p></div>
          <div className="qa-radios" role="radiogroup" aria-label="Tickets to score">
            {(['all', 'custom'] as const).map((m) => <label key={m} className="qa-radio"><input type="radio" name="qa-mode" checked={s.mode === m} disabled={!editable} onChange={() => setS((x) => { x.mode = m; if (m === 'custom' && !x.filters.length) x.filters.push({ id: newId('f'), field: 'urgency', op: 'is', value: ['High'] }) })} />{m === 'all' ? 'All tickets' : 'Custom selection'}</label>)}
          </div>
          {s.mode === 'custom' ? (
            <div className="qa-filters">
              <div className="qa-fjoin"><b className="qa-fhead">Match</b>
                <Tok sm label="Match filters" value={s.join ?? 'and'} disabled={!editable} opts={[['and', 'All'], ['or', 'Any']]} onChange={(v) => setS((x) => { x.join = v })} />
                <b className="qa-fhead">of these filters <Info text={s.join === 'or' ? 'OR: a ticket is scored if it meets at least one row below.' : 'AND: a ticket must meet every row below to be scored.'} /></b></div>
              {s.filters.map((r, i) => (
                <div key={r.id} className="qa-frow">{i
                  ? <button type="button" className="qa-fw qa-fwbtn" disabled={!editable} aria-label={`Rows joined with ${s.join === 'or' ? 'or' : 'and'}. Switch to ${s.join === 'or' ? 'and' : 'or'}`} onClick={() => setS((x) => { x.join = x.join === 'or' ? 'and' : 'or' })}>{s.join === 'or' ? 'or' : 'and'}</button>
                  : <span className="qa-fw">Where</span>}
                  <select className="input" aria-label="Field" value={r.field} disabled={!editable} onChange={(e) => setS((x) => { const t = x.filters[i]; t.field = e.target.value as FieldId; t.value = [FIELDS[t.field].v[0]] })}>{fieldIds.map((k) => <option key={k} value={k}>{FIELDS[k].n}</option>)}</select>
                  <select className="input qa-fop" aria-label="Condition" value={r.op} disabled={!editable} onChange={(e) => setS((x) => { x.filters[i].op = e.target.value as 'is' | 'is not' })}><option value="is">is</option><option value="is not">is not</option></select>
                  <MultiValue field={r.field} values={r.value} disabled={!editable} onChange={(v) => setS((x) => { x.filters[i].value = v })} />
                  {editable ? <button className="qa-iconbtn" aria-label="Remove filter" disabled={s.filters.length < 2} title={s.filters.length < 2 ? 'Custom selection needs at least one filter' : undefined} onClick={() => setS((x) => { x.filters.splice(i, 1) })}>{Ic.x}</button> : <span />}
                </div>
              ))}
              {editable ? <button className="qa-link qa-self" disabled={s.filters.length >= 6} onClick={() => setS((x) => { const used = new Set(x.filters.map((f) => f.field)); const fid = fieldIds.find((k) => !used.has(k)) ?? 'type'; x.filters.push({ id: newId('f'), field: fid, op: 'is', value: [FIELDS[fid].v[0]] }) })}>+ Add filter</button> : null}
              {conflicts(s) ? <p className="qa-err">Two filters ask for different values of the same field, so no ticket can match. Change one to “is not”, or remove it.</p> : null}
            </div>
          ) : null}
        </div>

        <div className="qa-step"><div className="qa-stephead"><b className="qa-fhead">3. How often, and how many <Info text="These apply to both All tickets and Custom selection." /></b><RunNote /></div>
          <div className="qa-sgrid">
            <div className="qa-sf"><span className="qa-cap">Frequency <Info text={`How often scoring repeats. ${PERIOD_SAY[s.period]}`} /></span>
              <Tok label="Frequency" value={s.period} disabled={!editable} opts={(Object.keys(PERIODS) as PeriodId[]).filter((k) => lim.periods.includes(k)).map((k) => [k, PERIODS[k].n] as [PeriodId, string])} onChange={(v) => setS((x) => { x.period = v })} />
              {pend ? <p className="qa-note is-warn">{Ic.info}<span>Changes to <b>{PERIODS[pend.period].n}</b> from {fmtRunDate(new Date(pend.on + 'T00:00'))}. {editable ? <button className="qa-taglink" onClick={api.cancelNext}>Cancel change</button> : null}</span></p> : null}
              {gap ? <p className="qa-note is-warn">{Ic.info}<span>Tickets from <b>{fmtRange(gap.from, gap.to)}</b> won't be scored if this starts now.</span></p> : null}
            </div>
            <div className="qa-sf"><span className="qa-cap">Sample size <Info text="Score a random share of the matching tickets. 100% scores every one." /></span>
              <Tok label="Sampling" value={s.pct} disabled={!editable} opts={PCTS.filter((p) => lim.pcts.includes(p)).map((p) => [p, p === 100 ? '100% (every ticket)' : `${p}% (random)`] as [number, string])} onChange={(v) => setS((x) => { x.pct = v })} /></div>
            <div className="qa-sf"><span className="qa-cap">Max tickets per run <Info text="A hard stop: never score more than this many tickets in one run, even if more match." /></span>
              <Tok label="Ticket limit" value={s.cap} disabled={!editable || lim.caps.length < 2} opts={CAPS.filter((c) => lim.caps.includes(c)).map((c) => [c, c.toLocaleString()] as [number, string])} onChange={(v) => setS((x) => { x.cap = v })} /></div>
          </div>
        </div>

      </section>
      <Consumption left={left} per={per} stale={stale} />
    </div>
    <VersionLog log={api.log} />
    </div>
  )
}

/* ---------- version log (read only) ---------- */
const whenOf = (iso: string) => {
  const d = new Date(iso)
  return { day: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }), time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), short: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) }
}
const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('')
/** Who changed the data scope and when, newest first. It only shows; nothing here can be changed or undone. Opens and closes with its button. */
function VersionLog({ log }: { log: ScopeLog[] }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="qa-vlog" aria-label="Version log">
      <button type="button" className="btn qa-vlogbtn" aria-expanded={open} aria-controls="qa-vlog-list" onClick={() => setOpen(!open)}>
        {open ? 'Hide version log' : 'Show version log'}<span className="qa-muted"> · {log.length} {log.length === 1 ? 'change' : 'changes'}</span>
      </button>
      {open ? (
        <div className="card qa-pad qa-vlogcard" id="qa-vlog-list">
          <p className="qa-small qa-muted qa-vlognote">Every change to the data scope, newest first. Each version shows the run period it set and how long it was in effect.</p>
          <ol className="qa-tl">
            {log.map((e, i) => {
              const w = whenOf(e.at), until = i ? whenOf(log[i - 1].at).short : null
              return (
                <li key={e.id} className={`qa-tli${i ? '' : ' is-now'}`}>
                  <span className="qa-tldot" aria-hidden="true" />
                  <div className="qa-tlbody">
                    <div className="qa-tlhead"><b>{e.title}</b>{i ? null : <span className="qa-tag is-running"><i aria-hidden="true" />Current</span>}</div>
                    <div className="qa-tlwho"><span className="qa-av" aria-hidden="true">{initials(e.by)}</span><span><b>{e.by}</b>{e.role ? <span className="qa-muted"> · {e.role}</span> : null}</span><span className="qa-muted qa-tlwhen">{w.day}, {w.time}</span></div>
                    <ul className="qa-tlch">
                      {e.changes.map((c) => <li key={c.what}><span className="qa-tlwhat">{c.what}</span><s className="qa-muted">{c.from}</s><span aria-label="changed to" className="qa-tlarr">→</span><b>{c.to}</b></li>)}
                    </ul>
                    {e.note ? <p className="qa-small qa-muted qa-tlnote">{e.note}</p> : null}
                    <p className="qa-small qa-tlrun"><b>Run period</b> {PERIODS[e.period].n.toLowerCase()}, {PERIOD_RULE[e.period]} · {until ? `used ${w.short} to ${until}` : `in use since ${w.short}`}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      ) : null}
    </section>
  )
}


/* ---------- scoring run: pause and resume ---------- */
const STATE_NAME: Record<RunState, string> = { running: 'Running', paused: 'Paused' }
const STATE_HINT: Record<RunState, string> = { running: 'Scoring runs on schedule.', paused: 'Scheduled runs are skipped until you resume.' }
/** What happens to the schedule right now. These take effect at once; they do not wait for Save. */
function RunControl({ api, state, editable }: { api: QaApi; state: RunState; editable: boolean }) {
  const toast = useToast()
  const set = (r: RunState, say: string) => { api.setRun(r); toast(say) }
  return (
    <section className="card qa-pad qa-runctl" aria-label="Scoring run">
      <div className="qa-runstate">
        <span className="qa-cap">Scoring</span>
        <span className="qa-runline"><span className={`qa-tag is-${state}`}><i aria-hidden="true" />{STATE_NAME[state]}</span><span className="qa-small qa-muted">{STATE_HINT[state]}</span></span>
      </div>
      <div className="qa-runbtns">
        {state === 'paused'
          ? <button className="btn" disabled={!editable} onClick={() => set('running', 'Resumed. Scoring runs on schedule again.')}>Resume</button>
          : <button className="btn" disabled={!editable} onClick={() => set('paused', 'Paused. Scheduled runs are skipped until you resume.')}>Pause</button>}
      </div>
    </section>
  )
}

/* ---------- ticket consumption ---------- */
/** The balance, and what one run of the scope above would take from it. It follows the scope as you edit it. */
function Consumption({ left, per, stale }: { left: number; per: number; stale: boolean }) {
  const used = BALANCE - left, pct = (n: number) => `${(Math.max(0, n) / BALANCE) * 100}%`
  const lowBalance = left < MIN_TICKETS, small = per > 0 && per < MIN_TICKETS
  return (
    <aside className="card qa-pad qa-meter" aria-label="Ticket consumption" aria-live="polite">
      <span className="qa-cap">Ticket consumption</span>
      <span><span className="qa-big">{left.toLocaleString()}</span> <span className="qa-muted">of {BALANCE.toLocaleString()} left</span></span>
      <div className="qa-mbar" aria-hidden="true"><i style={{ width: pct(used) }} /><i className="is-est" style={{ width: pct(Math.min(per, left)) }} /></div>
      <span className="qa-small">{per > 0 ? <>Each run uses about <b className="num">{per.toLocaleString()}</b> tickets.</> : <span className="qa-muted">No tickets match, so nothing would be scored.</span>}</span>
      {stale ? <span className="qa-small qa-muted">You changed the scope. Select Calculate to update this count.</span> : null}
      {small && !stale ? <span className="qa-small qa-warntxt">This is below {MIN_TICKETS} tickets, so eval runs may fail. You can still save it.</span> : null}
      <span className="qa-note qa-small">{Ic.info}<span>A run needs at least <b className="num">{MIN_TICKETS}</b> tickets for a representative sample.</span></span>
      {lowBalance ? <span className="qa-small qa-errtxt" role="alert">{MSG_BALANCE_LOW}</span> : null}
    </aside>
  )
}

/* ---------- preview a sample before saving ---------- */
/** Search past tickets by number, title, handler or text; arrows and Enter pick one. */
function SamplePicker({ item, samples, value, disabled, onChange }: { item: string; samples: Sample[]; value: string; disabled?: boolean; onChange: (id: string) => void }) {
  const cur = samples.find((x) => x.id === value)!
  const [q, setQ] = useState<string | null>(null) // null = showing the picked ticket, not searching
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const needle = (q ?? '').trim().toLowerCase()
  const hits = needle ? samples.filter((x) => `${x.id} ${x.title} ${x.by} ${x.body}`.toLowerCase().includes(needle)) : samples
  useEffect(() => {
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) { setOpen(false); setQ(null) } }
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [])
  const pick = (id: string) => { onChange(id); setOpen(false); setQ(null) }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(hits.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)) }
    else if (e.key === 'Enter' && open && hits[hi]) { e.preventDefault(); pick(hits[hi].id) }
    else if (e.key === 'Escape' && open) { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setOpen(false); setQ(null) }
  }
  return (
    <div className="qa-field qa-pick" ref={box}>
      <label htmlFor="qa-pick-in"><span>Pick a past {item}</span></label>
      <input id="qa-pick-in" className="input" role="combobox" aria-expanded={open} aria-controls="qa-pick-list" aria-autocomplete="list" aria-activedescendant={open && hits[hi] ? `qa-pick-${hits[hi].id}` : undefined}
        placeholder={`Search by number, title or keyword`} disabled={disabled} autoComplete="off"
        value={q ?? `${cur.id}: ${cur.title}`}
        onFocus={(e) => { setOpen(true); setHi(0); e.currentTarget.select() }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0) }} onKeyDown={key} />
      {item === 'ticket' ? <p className="qa-note qa-pickhint">{Ic.info}<span>Shows tickets resolved at least <b>24 hours</b> ago. Newer ones are not ready to be scored.</span></p> : null}
      {open ? (
        <ul className="qa-picklist" id="qa-pick-list" role="listbox" aria-label={`Past ${item}s`}>
          {hits.length ? hits.map((x, i) => (
            <li key={x.id} id={`qa-pick-${x.id}`} role="option" aria-selected={x.id === value} className={i === hi ? 'is-hi' : ''} onMouseEnter={() => setHi(i)} onMouseDown={(e) => { e.preventDefault(); pick(x.id) }}>
              <b>{x.id}</b><span>{x.title}</span><em>{x.by}</em>
            </li>)) : <li className="qa-pickno" role="option" aria-disabled="true" aria-selected="false">No {item} matches “{q}”.</li>}
        </ul>
      ) : null}
    </div>
  )
}

function PreviewSheet({ api, area, onClose }: { api: QaApi; area: Area; onClose: () => void }) {
  const samples = SAMPLES[area], item = AREAS.find((a) => a.id === area)!.item
  const { run, pct } = usePreviewRun()
  // A run keeps going when this sheet is closed, so opening it again picks up the sample that was run.
  const [sid, setSid] = useState(() => (run.status !== 'idle' && run.area === area && samples.some((x) => x.id === run.sid) ? run.sid : samples[0].id))
  const cats = api.draft.areas[area], sample = samples.find((x) => x.id === sid)!
  const total = areaWeight(cats)
  const sig = JSON.stringify([cats, api.draft.pass])
  const running = run.status === 'running', elsewhere = running && run.area !== area
  const mine = run.status !== 'idle' && run.area === area && run.sid === sid
  const res = mine && run.status === 'ready' ? run.result : null
  const failed = mine && run.status === 'failed'
  // The result is for the rubric as it was when Run was pressed.
  const stale = !!res && run.sig !== sig
  useEffect(() => { if (res || failed) markPreviewSeen() }, [res, failed])
  const go = () => {
    if (running) return
    let out: Result
    try { out = scoreSample(cats, sid, api.draft.pass) } catch { failPreview(area, sid, sig); return }
    if (!api.spendRun()) return
    startPreview(area, sid, sig, out)
  }
  const stage = pct < 30 ? `Reading the ${item}` : pct < 75 ? 'Checking each rubric' : 'Working out the score'
  const usage = <div className="qa-usage">{Ic.ticket}<span className="qa-mbar" aria-hidden="true"><i style={{ width: `${((USED_BEFORE + api.st.used) / BALANCE) * 100}%` }} /></span><span>Each run uses 1 ticket · <b>{api.left.toLocaleString()}</b> left</span></div>
  return (
    <Side title="Preview" head={usage} onClose={onClose}
      foot={api.dirtyOf(area) ? <button className="btn btn-primary" onClick={() => { if (api.save(area)) onClose() }}>Save changes</button> : null}>
      <div className="qa-stack">
        <SamplePicker item={item} samples={samples} value={sid} disabled={running} onChange={setSid} />
        <div className="qa-tk"><div className="qa-tkh"><b>{sample.title}</b><span className={`qa-tag${sample.by.startsWith('AI') ? ' is-brand' : ''}`}>{sample.by}</span></div>{sample.body}</div>
        <div className="qa-runrow">
          <button className="btn btn-primary" disabled={running || api.left <= 0 || !rubricCount(cats)} onClick={go}>{Ic.play}{running ? 'Scoring…' : res || failed ? 'Run again' : 'Run'}</button>
        </div>
        {api.left <= 0 ? <p className="qa-errtxt qa-small">No tickets left in your balance, so previews are paused.</p> : null}
        {rubricCount(cats) && total !== 100 ? <p className="qa-help">Weights add up to {total}%, so the preview scales them to 100.</p> : null}
        {elsewhere ? <p className="qa-help">A preview for {run.area === 'knowledge' ? 'Knowledge' : 'Tickets'} is scoring. You can start another when it finishes.</p> : null}
        {running && !elsewhere ? (
          <div className="qa-prog" aria-live="polite">
            <div className="qa-progtop"><span>{stage}…</span><span>A few minutes</span></div>
            <div className="qa-progbar" role="progressbar" aria-label="Scoring progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>
            <p className="qa-help">This takes a few minutes. You can close this and keep working. We will show a mark on Preview and Service Quality when it is ready.</p>
          </div>
        ) : failed ? <p className="qa-errtxt qa-small">The preview could not be scored. Your ticket balance was not used. Select Run again to retry.</p>
          : res ? <>{stale ? <p className="qa-help">Scored with an earlier version of your rubric. Select Run again to score the current one.</p> : null}<Results res={res} /></>
          : <p className="qa-help qa-pvhint">{rubricCount(cats) ? `Select Run to see how your rubric scores this ${item}.` : 'Add a rubric to preview a score.'}</p>}
      </div>
    </Side>
  )
}
/** A rubric is answered Met or Failed: Met when every "Looks good" line was found and no "Falls short" line was. The score out of 5 is for the category and the total. */
const rubricMet = (r: Result['cats'][number]['rs'][number]) => r.meet.every((m) => m.ok) && !r.fail.some((f) => f.hit)
function Results({ res }: { res: Result }) {
  const [oc, setOc] = useState<Record<string, boolean>>(() => ({ [res.cats[0]?.c.id ?? '']: true }))
  const [or, setOr] = useState<Record<string, boolean>>({})
  return (
    <div className="qa-res">
      <div className="qa-tot"><div><span className="qa-cap">Total score</span><div><span className={`qa-tag ${res.pass ? 'is-ok' : 'is-bad'}`}>{res.pass ? 'Passed' : 'Failed'}</span></div></div>
        <span className="qa-big qa-bigger">{fmtScore(res.score)}<span className="qa-of">/5</span></span></div>
      {res.cats.map((c) => (
        <div key={c.c.id} className="qa-pcat">
          <button aria-expanded={!!oc[c.c.id]} onClick={() => setOc((x) => ({ ...x, [c.c.id]: !x[c.c.id] }))}>{Ic.chev}<b>{c.c.name}</b><span className="qa-sc">{c.score == null ? 'No rubrics' : `${fmtScore(c.score)}/5`}</span></button>
          {oc[c.c.id] ? <div className="qa-prubs">{c.rs.map((r) => (
            <div key={r.r.id} className="qa-prub">
              <button aria-expanded={!!or[r.r.id]} onClick={() => setOr((x) => ({ ...x, [r.r.id]: !x[r.r.id] }))}>{Ic.chev}<span>{r.r.name}{r.r.weight ? '' : <span className="qa-muted"> · not counted</span>}</span><span className={`qa-tag qa-met ${rubricMet(r) ? 'is-ok' : 'is-bad'}`}>{rubricMet(r) ? '✓ Met' : '✕ Failed'}</span></button>
              {or[r.r.id] ? <div className="qa-pcrit">
                {r.meet.length ? <h5>✓ Looks good · {r.meet.filter((m) => m.ok).length} of {r.meet.length} found</h5> : null}
                {r.meet.map((m, i) => <div key={'m' + i}><span className={m.ok ? 'qa-m' : 'qa-muted'}>{m.ok ? '✓' : '○'}</span><span><span className="qa-visually">{m.ok ? 'Found: ' : 'Not found: '}</span>{m.t}</span></div>)}
                {r.fail.length ? <h5>✕ Falls short · {r.fail.some((x) => x.hit) ? `found, capped at ${FLAG_CAP}` : 'none found'}</h5> : null}
                {r.fail.map((x, i) => <div key={'f' + i}><span className={x.hit ? 'qa-f' : 'qa-muted'}>{x.hit ? '✕' : '·'}</span><span><span className="qa-visually">{x.hit ? 'Found: ' : 'Not found: '}</span>{x.t}</span></div>)}
              </div> : null}
            </div>))}</div> : null}
        </div>
      ))}
      {res.why ? <div className="qa-why"><b>Why this score</b><br />{res.why}</div> : null}
    </div>
  )
}
