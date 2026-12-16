import { useMemo, useState } from 'react'
import { PEOPLE, workerName } from '../data/registry'
import { DEFAULT_ALERTS, DEFAULT_DIGEST } from '../data/seed'
import type { AlertRule, Digest, PersonaId } from '../data/types'
import { overview } from '../lib/metrics'
import { liveOf } from '../lib/metrics'
import { can } from '../lib/permissions'
import { DEFAULT_FILTERS, useStored, usePersona, useToast } from '../state/app'
import { Banner, Chip, PageHeader, StatusChip, Toggle, ScoreBadge, fmt } from '../ui/kit'
import { Delta } from '../../../../../components/ui/Delta'
import { CriterionNameLookup } from './helpers'

const AS: Record<string, PersonaId> = { 'p-maya': 'manager', 'p-sam': 'director', 'p-dana': 'director', 'p-omar': 'supervisor', 'p-lena': 'supervisor', 'p-ravi': 'director' }

export function DigestCard({ as, channel }: { as: PersonaId; channel: 'slack' | 'teams' }) {
  const o = useMemo(() => overview(as, DEFAULT_FILTERS), [as])
  return (
    <div className="rounded-lg border border-slate-300 bg-white p-3 text-sm shadow-sm" aria-label={`${channel} message preview`}>
      <div className="mb-2 flex items-center gap-2"><span className={`flex h-8 w-8 items-center justify-center rounded text-white ${channel === 'slack' ? 'bg-purple-700' : 'bg-indigo-600'}`} aria-hidden>P</span><div><p className="font-semibold">Performance <span className="rounded bg-slate-200 px-1 text-[10px] font-medium">APP</span></p><p className="text-xs text-slate-500">{channel === 'slack' ? 'Slack' : 'Teams'} · Monday 9:00</p></div></div>
      <p className="font-semibold">Weekly performance digest</p>
      {as !== 'supervisor' && <p className="mt-1 flex items-center gap-2">Portfolio <ScoreBadge score={o.score} size="sm" /><Delta change={o.change} period="the prior period" compact /></p>}
      <p className="mt-1 text-slate-700">{o.sentence}</p>
      <ul className="mt-2 space-y-1">{o.workers.map((w) => <li key={w.id} className="flex items-center justify-between border-t border-slate-100 pt-1"><span>{w.name}</span><span className="flex items-center gap-2"><b>{fmt(w.score)}</b><Delta change={w.change} period="the prior period" compact /><StatusChip state={w.state} /></span></li>)}</ul>
      {o.attention.length > 0 && <div className="mt-2"><p className="text-xs font-semibold uppercase text-slate-500">Needs attention</p><ul className="ml-4 list-disc">{o.attention.map((a, i) => <li key={i}>{a.title}</li>)}</ul></div>}
      <div className="mt-2 flex gap-2"><span className="rounded border border-slate-300 px-2 py-0.5 text-xs">View full report</span></div>
      <p className="mt-2 text-[11px] text-slate-500">Each person only sees Workers they can view.</p>
    </div>
  )
}

export function Delivery() {
  const { persona } = usePersona()
  const toast = useToast()
  const editable = can(persona, 'configure_rubric') || persona === 'admin'
  const [d, setD] = useStored<Digest>('digest', DEFAULT_DIGEST)
  const [alerts, setAlerts] = useStored<AlertRule[]>('alerts', DEFAULT_ALERTS)
  const [asId, setAsId] = useState('p-maya')
  const [sub, setSub] = useStored('subscribed', true)
  const gateName = (id: string) => CriterionNameLookup(id)
  void liveOf; void workerName

  if (persona === 'supervisor') return (
    <>
      <PageHeader title="My digest" sub="Optional. Get your groups’ scores in Slack or Teams, no login needed." />
      <div className="grid gap-4 lg:grid-cols-2"><div className="card space-y-3"><Toggle checked={sub} onChange={(v) => { setSub(v); toast(v ? 'You’ll get the weekly digest' : 'Digest turned off') }} label="Send me the weekly digest" />
        <p className="text-xs text-slate-600">Delivery cadence and channels are set by your manager. You only see Workers in your groups.</p></div>
        <DigestCard as="supervisor" channel={d.channel} /></div>
    </>
  )
  const toggleRec = (id: string) => setD({ ...d, recipients: d.recipients.includes(id) ? d.recipients.filter((x) => x !== id) : [...d.recipients, id] })
  return (
    <>
      <PageHeader title="Delivery" sub="Leaders get a digest and trust-gate alerts so they never need to log in." />
      {!editable && <Banner tone="warn">You can view delivery settings but not change them.</Banner>}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3"><h2 className="font-semibold">Digest</h2>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-slate-500">Cadence<select disabled={!editable} className="input mt-0.5" value={d.cadence} onChange={(e) => setD({ ...d, cadence: e.target.value as Digest['cadence'] })}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
            <label className="text-xs font-semibold text-slate-500">Day<select disabled={!editable} className="input mt-0.5" value={d.day} onChange={(e) => setD({ ...d, day: e.target.value })}>{(d.cadence === 'weekly' ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] : ['1st', '15th', 'Last day']).map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-500">Time<input disabled={!editable} type="time" className="input mt-0.5" value={d.time} onChange={(e) => setD({ ...d, time: e.target.value })} /></label>
            <label className="text-xs font-semibold text-slate-500">Channel<select disabled={!editable} className="input mt-0.5" value={d.channel} onChange={(e) => setD({ ...d, channel: e.target.value as Digest['channel'] })}><option value="slack">Slack</option><option value="teams">Teams</option></select></label></div>
          <fieldset><legend className="label">Recipients (mapped to users)</legend>{PEOPLE.map((p) => <label key={p.id} className="flex items-center gap-2 py-0.5 text-sm"><input type="checkbox" disabled={!editable} checked={d.recipients.includes(p.id)} onChange={() => toggleRec(p.id)} />{p.name} <span className="text-xs text-slate-500">{p.role}</span></label>)}</fieldset>
          <p className="rounded bg-slate-50 p-2 text-xs text-slate-700">Each person only sees Workers they can view.</p>
          <button className="btn" onClick={() => toast(`Test digest sent to ${d.recipients.length} recipient(s) on ${d.channel === 'slack' ? 'Slack' : 'Teams'} (simulated)`)}>Send test</button></section>
        <section><div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Live preview</h2>
          <label className="text-xs">As <select aria-label="Preview as recipient" className="input ml-1 inline-block w-40" value={asId} onChange={(e) => setAsId(e.target.value)}>{PEOPLE.filter((p) => AS[p.id]).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div>
          <DigestCard as={AS[asId]} channel={d.channel} /></section>
      </div>
      <section className="card mt-4"><h2 className="font-semibold">Trust-gate alerts</h2><p className="mb-2 text-xs text-slate-600">On by default for every gate. Sent immediately on breach.</p>
        <div className="divide-y divide-slate-100">{alerts.map((a, i) => (
          <div key={a.condition.gateId} className="flex flex-wrap items-center gap-3 py-2 text-sm">
            <div className="min-w-[200px] flex-1"><p className="font-medium">⛔ {gateName(a.condition.gateId)}</p><p className="text-xs text-slate-500">Trigger: trust gate breached</p></div>
            <Toggle checked={a.enabled} onChange={(v) => editable && setAlerts(alerts.map((x, j) => (j === i ? { ...x, enabled: v } : x)))} label={a.enabled ? 'On' : 'Off'} />
            <select disabled={!editable} aria-label="Channel" className="input w-28" value={a.channel} onChange={(e) => setAlerts(alerts.map((x, j) => (j === i ? { ...x, channel: e.target.value as 'slack' | 'teams' } : x)))}><option value="slack">Slack</option><option value="teams">Teams</option></select>
            <Chip>{a.recipients.length} recipients</Chip>
            <button className="btn" onClick={() => toast(`Test alert for “${gateName(a.condition.gateId)}” sent (simulated)`)}>Send test</button></div>))}</div></section>
    </>
  )
}
