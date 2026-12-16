import { useState } from 'react'
import { agentName } from '../data/registry'
import { AGENT_ID } from '../lib/permissions'
import { api } from '../lib/api'
import { useAsync } from '../state/app'
import { Banner, Chip, Empty, ErrorState, Loading, ScoreBadge, dateFmt } from '../ui/kit'
import { TicketBody } from './TicketPanel'

export function AgentTicket() {
  const { data, loading, error, retry } = useAsync(() => api.agentItems(AGENT_ID), [])
  const [id, setId] = useState<string>('')
  if (loading && !data) return <Loading />
  if (error) return <ErrorState message={error} retry={retry} />
  if (!data?.length) return <Empty title="No resolved tickets yet" hint="Scores appear here for tickets you resolved." />
  const item = data.find((i) => i.id === id) ?? data[0]
  const mine = item.steps.find((s) => s.actor === 'human')!
  return (
    <div className="mx-auto max-w-4xl">
      <p className="mb-2 text-sm text-slate-600">Service desk · signed in as <b>{agentName(AGENT_ID)}</b></p>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="card">
          <label className="label" htmlFor="tk">Ticket you resolved</label>
          <select id="tk" className="input mb-3" value={item.id} onChange={(e) => setId(e.target.value)}>{data.slice(0, 25).map((i) => <option key={i.id} value={i.id}>{i.id} · {i.topic}</option>)}</select>
          <h1 className="text-lg font-semibold">{item.id}: {item.title}</h1>
          <div className="mt-1 flex flex-wrap gap-1"><Chip>{item.priority} priority</Chip><Chip tone="ok">{item.outcome}</Chip><Chip>{dateFmt(item.date)}</Chip></div>
          <div className="mt-3 space-y-2 text-sm"><p className="rounded bg-slate-100 p-2"><b>Requester:</b> {item.title.split(': ')[1] ?? item.title}</p>
            <p className="rounded bg-sky-50 p-2"><b>{agentName(AGENT_ID)}:</b> {mine.crits[0]?.reasoning.match(/“([^”]+)”/g)?.[1]?.replace(/[“”]/g, '') ?? 'Looking into it now.'}</p></div>
          <p className="mt-3 text-xs text-slate-500">Mock ticket page. The real one is your service desk.</p>
        </section>
        <section className="card" aria-label="Performance">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Performance</h2><ScoreBadge score={mine.score} /></div>
          <Banner><span>Only the job you did on this ticket is scored{item.path === 'assistive' ? ' (human including copilot)' : ''}. Scores here are visible to you, not to other agents.</span></Banner>
          <TicketBody item={item} humanOnly canFlag />
        </section>
      </div>
    </div>
  )
}
