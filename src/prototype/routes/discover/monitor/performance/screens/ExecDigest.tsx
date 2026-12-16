import { useMemo, useState } from 'react'
import { overview } from '../lib/metrics'
import { DEFAULT_FILTERS, useStored, useToast } from '../state/app'
import { Chip, PageHeader, ScoreBadge, StatusChip, Tabs, fmt } from '../ui/kit'
import { Sparkline } from '../ui/charts'
import { Delta } from '../../../../../components/ui/Delta'
import { DigestCard } from './Delivery'
import { SNAPSHOT } from '../data/seed'
import { dateFmt } from '../ui/kit'

export function ExecDigest() {
  const [tab, setTab] = useState<'digest' | 'snapshot'>('digest')
  const [channel] = useStored<'slack' | 'teams'>('execChannel', 'slack')
  const toast = useToast()
  const o = useMemo(() => overview('director', DEFAULT_FILTERS), [])
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Forwarded digest" sub="Dana Whitfield, Executive sponsor. You get this by message; there is no Performance tab for your role." />
      <Tabs tabs={[{ id: 'digest', label: 'Digest' }, { id: 'snapshot', label: 'Snapshot' }]} value={tab} onChange={setTab} />
      {tab === 'digest' ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">Forwarded by Sam Ortiz · Monday 9:00</p>
          <DigestCard as="director" channel={channel} />
          <button className="btn btn-primary" onClick={() => toast('“View full report” would open a read-only report (simulated)')}>View full report</button>
        </div>
      ) : (
        <div className="card space-y-3" aria-label="Snapshot">
          <div className="flex items-center justify-between"><p className="font-semibold">Snapshot · {SNAPSHOT.scope}</p><Chip>Read-only · {dateFmt(SNAPSHOT.createdAt)}</Chip></div>
          <div className="flex items-center gap-3"><ScoreBadge score={o.score} size="lg" /><Delta change={o.change} period="the prior period" /><Sparkline data={o.spark} w={140} h={40} /></div>
          <p>{o.sentence}</p>
          <ul className="divide-y divide-slate-100">{o.workers.map((w) => <li key={w.id} className="flex items-center justify-between py-1.5 text-sm"><span>{w.name}</span><span className="flex items-center gap-2"><b>{fmt(w.score)}</b><Delta change={w.change} period="the prior period" compact /><StatusChip state={w.state} /></span></li>)}</ul>
        </div>
      )}
    </div>
  )
}
