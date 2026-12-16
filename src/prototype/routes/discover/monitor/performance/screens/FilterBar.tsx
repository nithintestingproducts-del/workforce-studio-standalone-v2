import { WORKSPACES, RECORD_TYPES } from '../data/registry'
import { useFilters } from '../state/app'

const PRESETS = [{ id: '7d', label: 'Last 7 days' }, { id: '30d', label: 'Last 30 days' }, { id: '8w', label: 'Last 8 weeks' }, { id: 'custom', label: 'Custom' }]

export function FilterBar() {
  const { f, set, clear, active } = useFilters()
  const chips: { k: string; label: string }[] = []
  if (f.ws !== 'all') chips.push({ k: 'ws', label: WORKSPACES.find((w) => w.id === f.ws)?.name ?? f.ws })
  if (f.range !== '30d') chips.push({ k: 'range', label: PRESETS.find((p) => p.id === f.range)?.label ?? f.range })
  if (f.type !== 'all') chips.push({ k: 'type', label: RECORD_TYPES.find((r) => r.id === f.type)?.plural ?? f.type })
  if (f.topic) chips.push({ k: 'topic', label: `Topic: ${f.topic}` })
  return (
    <div className="sticky top-0 z-30 mb-4 border-b border-slate-200 bg-slate-50/95 py-2 backdrop-blur" role="search" aria-label="Filters">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-semibold text-slate-500">Workspace
          <select className="input mt-0.5 w-44" value={f.ws} onChange={(e) => set({ ws: e.target.value })}><option value="all">All workspaces</option>{WORKSPACES.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-500">Date range
          <select className="input mt-0.5 w-40" value={f.range} onChange={(e) => set({ range: e.target.value, from: undefined, to: undefined })}>{PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
        {f.range === 'custom' && (<>
          <label className="text-xs font-semibold text-slate-500">From<input type="date" className="input mt-0.5" value={f.from ?? ''} min="2026-08-28" max="2026-10-23" onChange={(e) => set({ from: e.target.value })} /></label>
          <label className="text-xs font-semibold text-slate-500">To<input type="date" className="input mt-0.5" value={f.to ?? ''} min="2026-08-28" max="2026-10-23" onChange={(e) => set({ to: e.target.value })} /></label></>)}
        <label className="text-xs font-semibold text-slate-500">Ticket type
          <select className="input mt-0.5 w-44" value={f.type} onChange={(e) => set({ type: e.target.value })}><option value="all">All types</option>{RECORD_TYPES.map((r) => <option key={r.id} value={r.id}>{r.plural}</option>)}</select></label>
      </div>
      {active > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((c) => <button key={c.k} className="inline-flex items-center gap-1 rounded-full border border-brand-100 bg-brand-50 px-2 py-0.5 text-xs text-brand-700" onClick={() => set({ [c.k]: undefined })} aria-label={`Remove filter ${c.label}`}>{c.label} <span aria-hidden>✕</span></button>)}
          <button className="text-xs underline" onClick={clear}>Clear all</button>
        </div>
      )}
    </div>
  )
}
