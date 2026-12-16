import { MON } from '../lib/paths'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { bandOf } from '../lib/metrics'
import { whoToAsk } from '../lib/permissions'

/** Overlays render on document.body so the page's entrance animation can't trap them. */
export function Portal({ children }: { children: ReactNode }) {
  return createPortal(<div className="proto"><div className="pf">{children}</div></div>, document.body)
}
export const fmt = (n: number | null | undefined) => (n === null || n === undefined || isNaN(n) ? '–' : n.toFixed(1))

// Score = number + band label + icon; never colour alone
export function ScoreBadge({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' | 'lg' }) {
  if (isNaN(score)) return <span className="text-slate-400">–</span>
  const band = bandOf(score)
  const style = band === 'Strong' ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : band === 'On track' ? 'bg-sky-50 text-sky-800 border-sky-300' : 'bg-amber-50 text-amber-900 border-amber-400 border-dashed'
  const icon = band === 'Strong' ? '★' : band === 'On track' ? '●' : '▲'
  const sz = size === 'lg' ? 'text-3xl px-3 py-1' : size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2 py-0.5'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border font-semibold ${style} ${sz}`}>
      <span aria-hidden>{icon}</span>{score.toFixed(1)}<span className={`font-medium ${size === 'lg' ? 'text-sm' : 'text-xs'}`}>{band}</span>
    </span>
  )
}
// `Trend` used to live here, with its own arrow set and raw emerald/red Tailwind classes that never
// followed the theme. Every change on Monitor now renders through `overview/Delta`.
const CHIP: Record<string, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200', ok: 'bg-emerald-50 text-emerald-800 border-emerald-200', warn: 'bg-amber-50 text-amber-900 border-amber-300',
  bad: 'bg-red-50 text-red-800 border-red-300', info: 'bg-sky-50 text-sky-800 border-sky-200', brand: 'bg-brand-50 text-brand-700 border-brand-100',
}
export function Chip({ children, tone = 'neutral', title }: { children: ReactNode; tone?: keyof typeof CHIP; title?: string }) {
  return <span title={title} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${CHIP[tone]}`}>{children}</span>
}
export const StatusChip = ({ state }: { state: string }) =>
  state === 'Gate breached' ? <Chip tone="bad"><span aria-hidden>⛔</span>Gate breached</Chip> : state === 'Needs attention' ? <Chip tone="warn"><span aria-hidden>▲</span>Needs attention</Chip> : <Chip tone="ok"><span aria-hidden>✓</span>On track</Chip>
export const TypeChip = ({ type }: { type: string }) => <Chip tone={type === 'gate' ? 'bad' : type === 'judgment' ? 'brand' : 'info'}>{type === 'gate' ? '⛔ Gate' : type === 'judgment' ? '◐ Judgment' : '∑ Computed'}</Chip>

export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="pf-ph mb-4 flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-xl font-semibold text-slate-900">{title}</h2>{sub && <p className="mt-0.5 text-sm text-slate-600">{sub}</p>}</div>
      {right}
    </div>
  )
}
export function Banner({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'bad' | 'ok' }) {
  const s = { info: 'bg-sky-50 border-sky-200 text-sky-900', warn: 'bg-amber-50 border-amber-300 text-amber-900', bad: 'bg-red-50 border-red-300 text-red-900', ok: 'bg-emerald-50 border-emerald-200 text-emerald-900' }[tone]
  return <div role={tone === 'bad' ? 'alert' : 'note'} className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm ${s}`}>{children}</div>
}

// ---- the five states every screen needs ----
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" className="space-y-3 py-2">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-200/70" />)}
    </div>
  )
}
export const Empty = ({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) => (
  <div className="card py-10 text-center"><p className="font-medium text-slate-800">{title}</p>{hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}{action && <div className="mt-3">{action}</div>}</div>
)
export const ErrorState = ({ message, retry }: { message?: string; retry: () => void }) => (
  <div role="alert" className="card border-red-300 bg-red-50 py-8 text-center"><p className="font-medium text-red-900">We couldn’t load this</p><p className="mt-1 text-sm text-red-800">{message}</p><button className="btn mt-3" onClick={retry}>Try again</button></div>
)
export const LowData = ({ n }: { n: number }) => <Banner tone="warn"><span>Low data: only {n} items in this selection, so scores can swing. Try a wider date range.</span></Banner>
export const NoAccess = ({ resource = 'this' }: { resource?: string }) => (
  <div className="card mx-auto mt-10 max-w-lg py-10 text-center" role="alert">
    <p className="text-2xl" aria-hidden>🔒</p><h2 className="mt-2 text-lg font-semibold">You don’t have access</h2>
    <p className="mt-1 text-sm text-slate-600">{whoToAsk(resource)}</p>
    <Link className="btn mt-4" to={MON}>Go to your home screen</Link>
  </div>
)

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus() }
  }, [onClose])
  return (
    <Portal><div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`max-h-[90vh] w-full overflow-auto rounded-lg bg-white p-5 shadow-xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="mb-3 flex items-start justify-between"><h2 className="text-lg font-semibold">{title}</h2><button className="btn" aria-label="Close" onClick={onClose}>✕</button></div>
        {children}
      </div>
    </div></Portal>
  )
}
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <Portal><div className="fixed inset-0 z-[55] bg-slate-900/30" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-label={title} className="absolute right-0 top-0 h-full w-full max-w-md overflow-auto bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-start justify-between"><h2 className="text-lg font-semibold">{title}</h2><button className="btn" aria-label="Close" onClick={onClose}>✕</button></div>
        {children}
      </aside>
    </div></Portal>
  )
}
/** A full-screen sheet for focused editing, so the page never navigates away. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <Portal>
      <div role="dialog" aria-modal="true" aria-label={title} className="pf-sheet">
        <div className="pf-sheet-in">
          <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{title}</h2><button className="btn" onClick={onClose} aria-label="Close editor">Close ✕</button></div>
          {children}
        </div>
      </div>
    </Portal>
  )
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" role="switch" className="h-4 w-4 accent-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />{label}
    </label>
  )
}
export function Progress({ value, tone = 'brand', label }: { value: number; tone?: 'brand' | 'warn' | 'bad'; label: string }) {
  const c = tone === 'bad' ? 'bg-red-600' : tone === 'warn' ? 'bg-amber-500' : 'bg-brand-600'
  return <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"><div className={`h-full ${c}`} style={{ width: `${Math.min(100, value)}%` }} /></div>
}
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${value === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>{t.label}</button>
      ))}
    </div>
  )
}
export const dateFmt = (iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
