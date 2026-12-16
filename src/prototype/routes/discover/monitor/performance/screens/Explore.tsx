import { MON, PERF } from '../lib/paths'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PATHS, PIVOTS, RECORD_TYPES, jobName, typeLabel, workerName } from '../data/registry'
import type { Item, PathId, RecordType } from '../data/types'
import { api } from '../lib/api'
import { jobRows, type Row } from '../lib/metrics'
import { scopeLabel } from '../lib/permissions'
import { qs, useAsync, useFilters, usePersona, useTicketNav } from '../state/app'
import { Chip, Empty, ErrorState, Loading, LowData, PageHeader, ScoreBadge, dateFmt } from '../ui/kit'
import { Delta } from '../../../../../components/ui/Delta'
import { InsightSlot } from '../ui/slots'
import { FilterBar } from './FilterBar'

function RankTable({ rows, selected, onPick, label, nameHeader }: { rows: Row[]; selected?: string | null; onPick: (r: Row) => void; label: string; nameHeader: string }) {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<{ k: keyof Row; dir: 1 | -1 }>({ k: 'volume', dir: -1 })
  const shown = useMemo(() => rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => {
    const x = a[sort.k] as any, y = b[sort.k] as any
    return ((typeof x === 'string' ? x.localeCompare(y) : (x ?? -9) - (y ?? -9)) || 0) * sort.dir
  }), [rows, q, sort])
  const th = (k: keyof Row, text: string) => (
    <th className="th" aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button className="uppercase" onClick={() => setSort({ k, dir: sort.k === k ? ((-sort.dir) as 1 | -1) : -1 })}>{text}{sort.k === k ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button>
    </th>
  )
  return (
    <div className="card overflow-hidden p-0">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-3"><h2 className="text-sm font-semibold">{label}</h2>
        <input className="input max-w-[200px]" placeholder="Search…" aria-label={`Search ${label}`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="overflow-x-auto"><table className="w-full">
        <thead className="bg-slate-50"><tr>{th('name', nameHeader)}{th('volume', 'Volume')}{th('score', 'Score')}{th('change', 'Change')}{th('gates', 'Gate breaches')}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {shown.map((r) => (
            <tr key={r.key} className={`cursor-pointer hover:bg-slate-50 ${selected === r.key ? 'bg-brand-50' : ''}`} onClick={() => onPick(r)}>
              <td className="td font-medium"><button className="text-left hover:underline" onClick={(e) => { e.stopPropagation(); onPick(r) }}>{r.name}</button></td>
              <td className="td">{r.volume}</td><td className="td"><ScoreBadge score={r.score} size="sm" /></td><td className="td"><Delta change={r.change} period="the prior period" compact /></td>
              <td className="td">{r.gates ? <Chip tone="bad">⛔ {r.gates}</Chip> : <span className="text-slate-400">0</span>}</td>
            </tr>
          ))}
          {!shown.length && <tr><td className="td text-slate-500" colSpan={5}>No matches</td></tr>}
        </tbody></table></div>
    </div>
  )
}

export function Explore() {
  const { type: t, path: p } = useParams()
  const type = t as RecordType
  const path = p as PathId
  const { persona } = usePersona()
  const { f, sp } = useFilters()
  const nav = useNavigate()
  const { setIds } = useTicketNav()
  const pivots = PIVOTS[path] ?? []
  const pivot = sp.get('pivot') && pivots.some((x) => x.id === sp.get('pivot')) ? sp.get('pivot')! : pivots[0]?.id
  const key = sp.get('key'), job = sp.get('job'), ticket = sp.get('ticket')
  const base = `${MON}/explore/${type}/${path}`
  const fkey = JSON.stringify(f)
  const rows = useAsync(() => api.rank(persona, f, type, path, pivot), [persona, fkey, type, path, pivot])
  const items = useAsync(() => api.items(persona, f, type, path, pivot, key, job), [persona, fkey, type, path, pivot, key, job])
  useEffect(() => { if (items.data) setIds(items.data.map((i) => i.id)) }, [items.data]) // eslint-disable-line
  const jr = useMemo(() => (items.data && key ? jobRows(items.data, pivot, key) : []), [items.data, pivot, key])
  const pivotLabel = pivots.find((x) => x.id === pivot)?.label ?? ''
  const keyName = key ? rows.data?.find((r) => r.key === key)?.name ?? (pivot === 'worker' ? workerName(key) : key) : null
  const go = (patch: Record<string, string | undefined>, to = base) => nav(to + qs(sp, patch))

  const crumbs: { label: string; to?: string }[] = [
    { label: typeLabel(type), to: `${PERF}${qs(sp, { pivot: undefined, key: undefined, job: undefined, ticket: undefined })}` },
    { label: PATHS.find((x) => x.id === path)?.label ?? path, to: key || job || ticket ? base + qs(sp, { key: undefined, job: undefined, ticket: undefined, pivot: undefined }) : undefined },
  ]
  if (key) crumbs.push({ label: `${pivotLabel}: ${keyName}`, to: job || ticket ? base + qs(sp, { job: undefined, ticket: undefined }) : undefined })
  if (job) crumbs.push({ label: jobName(job), to: ticket ? base + qs(sp, { ticket: undefined }) : undefined })
  if (ticket) crumbs.push({ label: ticket })

  const listed = items.data ?? []
  return (
    <>
      <PageHeader title={`${typeLabel(type)} · ${PATHS.find((x) => x.id === path)?.label}`} sub={<>{PATHS.find((x) => x.id === path)?.blurb}. <span className="font-medium">{scopeLabel(persona)}</span></>} />
      <FilterBar />
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1 text-sm">
        {crumbs.map((c, i) => <span key={i} className="flex items-center gap-1">{i > 0 && <span aria-hidden className="text-slate-400">›</span>}{c.to ? <Link className="text-brand-700 underline" to={c.to}>{c.label}</Link> : <span className="font-semibold">{c.label}</span>}</span>)}
      </nav>
      <div role="tablist" aria-label="Handling path" className="mb-2 flex flex-wrap gap-1 border-b border-slate-200">
        {PATHS.map((x) => <Link role="tab" aria-selected={x.id === path} key={x.id} to={`${MON}/explore/${type}/${x.id}${qs(sp, { pivot: undefined, key: undefined, job: undefined, ticket: undefined })}`} className={`border-b-2 px-3 py-2 text-sm font-medium ${x.id === path ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-600'}`}>{x.label}</Link>)}
        <span className="ml-auto flex items-center gap-1 pb-1 text-xs">{RECORD_TYPES.filter((r) => r.id !== type).map((r) => <Link key={r.id} className="btn" to={`${MON}/explore/${r.id}/${path}${qs(sp, { pivot: undefined, key: undefined, job: undefined, ticket: undefined })}`}>{r.plural}</Link>)}</span>
      </div>
      <div className="mb-3 flex flex-wrap gap-1" aria-label="Group by">
        {pivots.map((x) => <button key={x.id} className={`btn ${x.id === pivot ? 'border-brand-600 bg-brand-50 text-brand-700' : ''}`} aria-pressed={x.id === pivot} onClick={() => go({ pivot: x.id, key: undefined, job: undefined, ticket: undefined })}>{x.label}</button>)}
      </div>
      {path === 'human' && pivot !== 'agent' && <p className="mb-2 text-xs text-slate-500">Agent-level scores appear only under Human → Agent.</p>}

      {rows.loading && !rows.data ? <Loading /> : rows.error ? <ErrorState message={rows.error} retry={rows.retry} /> : !rows.data?.length ? (
        <Empty title="Nothing here for this selection" hint={type === 'knowledge' && path !== 'autonomous' ? 'Knowledge work is done by the Knowledge Curator only, so it has no assistive or human-only tickets.' : 'Try a wider date range, another handling path, or clear filters.'} />
      ) : (
        <div className="space-y-4">
          {rows.data.reduce((s, r) => s + r.volume, 0) < 10 && <LowData n={rows.data.reduce((s, r) => s + r.volume, 0)} />}
          <RankTable rows={rows.data} selected={key} nameHeader={pivotLabel.replace(/s$/, '')} label={`${pivotLabel} ranked by volume`} onPick={(r) => go({ key: r.key, job: undefined, ticket: undefined })} />
          <InsightSlot area="worker" />
          {key && jr.length > 0 && <RankTable rows={jr} selected={job} nameHeader="Job" label={`Jobs inside ${keyName}`} onPick={(r) => go({ job: job === r.key ? undefined : r.key, ticket: undefined })} />}
          <section aria-label="Tickets">
            <h2 className="mb-2 text-sm font-semibold">Tickets{keyName ? ` · ${keyName}` : ''}{job ? ` · ${jobName(job)}` : ''} <span className="font-normal text-slate-500">({listed.length})</span></h2>
            {items.loading && !items.data ? <Loading /> : items.error ? <ErrorState message={items.error} retry={items.retry} /> : !listed.length ? <Empty title="No tickets match" /> : <TicketList items={listed} onOpen={(i) => go({ ticket: i.id })} current={ticket} />}
            <InsightSlot area="ticket-list" />
          </section>
        </div>
      )}
    </>
  )
}

function TicketList({ items, onOpen, current }: { items: Item[]; onOpen: (i: Item) => void; current: string | null }) {
  const [n, setN] = useState(15)
  return (
    <div className="card overflow-hidden p-0">
      <div className="overflow-x-auto"><table className="w-full">
        <thead className="bg-slate-50"><tr><th className="th">Ticket</th><th className="th">Topic</th><th className="th">Date</th><th className="th">Score</th><th className="th">Flags</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.slice(0, n).map((i) => (
            <tr key={i.id} className={`cursor-pointer hover:bg-slate-50 ${current === i.id ? 'bg-brand-50' : ''}`} onClick={() => onOpen(i)}>
              <td className="td font-medium"><button className="underline" onClick={(e) => { e.stopPropagation(); onOpen(i) }}>{i.id}</button></td>
              <td className="td">{i.topic}</td><td className="td">{dateFmt(i.date)}</td><td className="td"><ScoreBadge score={i.overall} size="sm" /></td>
              <td className="td space-x-1">{i.gate && <Chip tone="bad">⛔ Gate failed</Chip>}{i.lowConf && <Chip tone="warn">Review recommended</Chip>}</td>
            </tr>
          ))}
        </tbody></table></div>
      {n < items.length && <div className="border-t border-slate-200 p-2 text-center"><button className="btn" onClick={() => setN(n + 15)}>Show more ({items.length - n} left)</button></div>}
    </div>
  )
}
