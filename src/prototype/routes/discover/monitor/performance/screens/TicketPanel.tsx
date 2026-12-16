import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { QUESTIONS, agentName, jobName, typeLabel, workerName } from '../data/registry'
import type { Criterion, CritScore, Item, Question, Step } from '../data/types'
import { api } from '../lib/api'
import { versionsOf, mean } from '../lib/metrics'
import { fmtTarget } from '../lib/versions'
import { inScope } from '../lib/metrics'
import { useAsync, usePersona, useStored, useTicketNav, useToast } from '../state/app'
import { Banner, Chip, NoAccess, Portal, ErrorState, Loading, ScoreBadge, TypeChip, dateFmt, fmt } from '../ui/kit'
import { InsightSlot } from '../ui/slots'

const ACTOR: Record<Step['actor'], string> = { dw: 'Digit Worker', 'dw-before': 'DW before handover', 'dw-after': 'DW (copilot) after handover', human: 'Human including copilot' }
export const stepLabel = (item: Item, s: Step) => (s.actor === 'human' ? (item.path === 'assistive' ? 'Human including copilot' : agentName(s.agentId)) : s.actor === 'dw' ? workerName(s.workerId) : ACTOR[s.actor])

export function criteriaOf(item: Item): Criterion[] { return (versionsOf(item.type).find((v) => v.version === item.rubricVersion) ?? versionsOf(item.type)[0]).criteria }

export function StepSections({ item, step, onFlag, flagged }: { item: Item; step: Step; onFlag?: (c: CritScore) => void; flagged?: string[] }) {
  const crit = criteriaOf(item)
  const [open, setOpen] = useState<Record<number, boolean>>({ 4: step.crits.some((c) => c.passed === false) })
  const qs = [1, 2, 3, 4, 5] as Question[]
  return (
    <div className="space-y-2">
      {qs.map((q) => {
        const defs = crit.filter((c) => c.question === q)
        const scores = defs.map((d) => ({ d, s: step.crits.find((x) => x.criterionId === d.id) })).filter((x) => x.s) as { d: Criterion; s: CritScore }[]
        const gate = q === 4
        const breach = scores.some((x) => x.s.passed === false)
        const avg = mean(scores.filter((x) => x.d.type !== 'gate').map((x) => x.s.score))
        return (
          <section key={q} className={`rounded-md border ${breach ? 'border-red-400' : 'border-slate-200'}`}>
            <button className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left" aria-expanded={!!open[q]} onClick={() => setOpen({ ...open, [q]: !open[q] })}>
              <span><span className="text-sm font-semibold">{QUESTIONS[q].title}</span>{gate && <span className="ml-2 text-xs text-slate-500">Gate, never weighted</span>}</span>
              <span className="flex items-center gap-2 text-sm">
                {!scores.length ? <span className="text-xs text-slate-400">Not in this rubric version</span> : gate ? (breach ? <Chip tone="bad">⛔ Breached</Chip> : <Chip tone="ok">✓ Passed</Chip>) : <ScoreBadge score={avg} size="sm" />}
                <span aria-hidden>{open[q] ? '▾' : '▸'}</span>
              </span>
            </button>
            {open[q] && scores.map(({ d, s }) => (
              <div key={d.id} className="border-t border-slate-100 px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{d.name}</span><TypeChip type={d.type} />
                  {d.type === 'judgment' ? (s.confidence !== undefined && s.confidence < 0.7 ? <Chip tone="warn">Confidence {Math.round(s.confidence * 100)}% · Review recommended</Chip> : <Chip tone="neutral">Confidence {Math.round((s.confidence ?? 0.9) * 100)}%</Chip>) : <Chip tone="ok">Exact</Chip>}
                </div>
                <dl className="mt-1 grid grid-cols-[84px_1fr] gap-x-2 gap-y-0.5 text-xs">
                  <dt className="text-slate-500">Target</dt><dd>{fmtTarget(d)}</dd>
                  <dt className="text-slate-500">Actual</dt><dd>{s.actual}</dd>
                  <dt className="text-slate-500">Score</dt><dd>{d.type === 'gate' ? (s.passed ? 'Passed' : 'Breached: fails the score') : fmt(s.score) + ' of 5'}</dd>
                </dl>
                <p className="mt-1.5 rounded bg-slate-50 p-2 text-sm leading-snug text-slate-800">{s.reasoning}</p>
                {onFlag && <button className="mt-1 text-xs text-slate-600 underline" onClick={() => onFlag(s)}>{flagged?.includes(item.id + s.criterionId) ? '⚑ Flagged as wrong' : 'Flag this score as wrong'}</button>}
              </div>
            ))}
          </section>
        )
      })}
    </div>
  )
}

function AssistiveCards({ item, sel, onSel }: { item: Item; sel: number; onSel: (i: number) => void }) {
  return (
    <div className="mb-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {item.steps.map((s, i) => (
          <button key={i} onClick={() => onSel(i)} className={`rounded-md border p-2 text-left ${sel === i ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white'}`}>
            <p className="text-xs font-semibold text-slate-700">{s.actor === 'dw-before' ? 'DW before handover' : s.actor === 'dw-after' ? 'DW (copilot) after handover' : 'Human including copilot'}</p>
            <div className="mt-1"><ScoreBadge score={s.score} size="sm" /></div>
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500">Each covers only the work that actor was assigned.</p>
      <ol className="mt-2 space-y-1 border-l-2 border-slate-200 pl-3 text-xs">
        <li><button className="underline" onClick={() => onSel(0)}>{workerName(item.steps[0].workerId)}: {jobName(item.steps[0].jobId)}</button> <span className="text-slate-500">({fmt(item.steps[0].score)})</span></li>
        <li className="font-semibold text-amber-800">⇄ Handover: {item.handoverReason}, at {item.dropoffStage?.toLowerCase()} stage</li>
        <li><button className="underline" onClick={() => onSel(1)}>Copilot: {jobName(item.steps[1].jobId)}</button> <span className="text-slate-500">({fmt(item.steps[1].score)})</span></li>
        <li><button className="underline" onClick={() => onSel(2)}>{agentName(item.agentId)}: {jobName(item.steps[2].jobId)}</button> <span className="text-slate-500">({fmt(item.steps[2].score)})</span></li>
      </ol>
    </div>
  )
}

export function TicketBody({ item, humanOnly, canFlag = true }: { item: Item; humanOnly?: boolean; canFlag?: boolean }) {
  const toast = useToast()
  const [flags, setFlags] = useStored<string[]>('flags', [])
  const idxs = item.steps.map((_, i) => i).filter((i) => !humanOnly || item.steps[i].actor === 'human')
  const [sel, setSel] = useState(idxs[0])
  useEffect(() => setSel(idxs[0]), [item.id]) // eslint-disable-line
  const step = item.steps[sel] ?? item.steps[idxs[0]]
  const gateStep = item.gate && item.steps[item.gate.stepIdx]
  const gateName = item.gate && criteriaOf(item).find((c) => c.id === item.gate!.criterionId)?.name
  return (
    <>
      {item.gate && (!humanOnly || gateStep?.actor === 'human') && <div role="alert" className="mb-3 rounded-md border border-red-400 bg-red-50 px-3 py-2 text-sm font-semibold text-red-900">⛔ Gate failed: “{gateName}”. A breach fails the score.</div>}
      {item.path === 'assistive' && !humanOnly && <AssistiveCards item={item} sel={sel} onSel={setSel} />}
      {item.path !== 'assistive' && idxs.length > 1 && (
        <div role="tablist" className="mb-2 flex flex-wrap gap-1">{idxs.map((i) => <button key={i} role="tab" aria-selected={sel === i} className={`btn ${sel === i ? 'border-brand-600 bg-brand-50' : ''}`} onClick={() => setSel(i)}>{stepLabel(item, item.steps[i])} <ScoreBadge score={item.steps[i].score} size="sm" /></button>)}</div>
      )}
      <p className="mb-2 text-xs text-slate-600">{jobName(step.jobId)} · {stepLabel(item, step)} · {step.score === 1 && step.rawScore !== 1 ? `Score before gate was ${fmt(step.rawScore)}` : 'Computed from the criteria below'}</p>
      <StepSections item={item} step={step} flagged={flags} onFlag={canFlag ? (c) => { setFlags((f) => [...f, item.id + c.criterionId]); toast('Flagged. Your note is saved locally for the rubric owner.') } : undefined} />
    </>
  )
}

export function TicketHeader({ item }: { item: Item }) {
  const who = item.steps.map((s) => (s.actor === 'human' ? agentName(s.agentId) : workerName(s.workerId))).filter((v, i, a) => a.indexOf(v) === i).join(', ')
  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{item.id}</h2><Chip>{typeLabel(item.type)}</Chip><Chip tone="info">{item.path === 'human' ? 'Human' : item.path === 'assistive' ? 'Assistive' : 'Autonomous'}</Chip></div>
      <p className="mt-0.5 text-sm text-slate-700">{item.title}</p>
      <p className="mt-1 text-xs text-slate-600">{who} · Outcome: {item.outcome} · {dateFmt(item.date)} · Rubric version {item.rubricVersion}</p>
      <div className="mt-2 flex items-center gap-2"><span className="text-xs text-slate-500">Overall</span><ScoreBadge score={item.overall} />{item.lowConf && <Chip tone="warn">Review recommended</Chip>}</div>
    </div>
  )
}

export function TicketPanel() {
  const [sp, setSp] = useSearchParams()
  const id = sp.get('ticket')!
  const { ids } = useTicketNav()
  const toast = useToast()
  const { persona } = usePersona()
  const { data, loading, error, retry } = useAsync(() => api.item(id), [id])
  const idx = ids.indexOf(id)
  const go = (n: number) => { const x = new URLSearchParams(sp); x.set('ticket', ids[idx + n]); setSp(x, { replace: true }) }
  const close = () => { const x = new URLSearchParams(sp); x.delete('ticket'); setSp(x, { replace: true }) }
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && close(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }) // eslint-disable-line
  return (
    <Portal><aside aria-label="Ticket reasoning" className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-slate-300 bg-white shadow-xl lg:w-[540px]" style={{ top: 0 }}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2">
        <div className="flex gap-1"><button className="btn" disabled={idx <= 0} onClick={() => go(-1)} aria-label="Previous ticket">← Prev</button><button className="btn" disabled={idx < 0 || idx >= ids.length - 1} onClick={() => go(1)} aria-label="Next ticket">Next →</button></div>
        <div className="flex gap-1">
          <button className="btn" onClick={() => { try { navigator.clipboard?.writeText(window.location.href) } catch { /* ignore */ } toast('Link copied') }}>Copy link</button>
          <button className="btn" onClick={() => toast('Would open the original ticket in the service desk (simulated)')}>Open original</button>
          <button className="btn" aria-label="Close panel" onClick={close}>✕</button>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4">
        {loading && !data ? <Loading label="Loading ticket reasoning" /> : error ? <ErrorState message={error} retry={retry} /> : !data ? <Banner tone="warn">We couldn’t find {id}.</Banner> : !inScope(data, persona) ? <NoAccess resource="scores" /> : (
          <><TicketHeader item={data} /><TicketBody item={data} /><InsightSlot area="ticket-list" /></>
        )}
      </div>
    </aside></Portal>
  )
}
