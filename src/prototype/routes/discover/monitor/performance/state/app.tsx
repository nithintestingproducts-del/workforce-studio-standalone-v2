import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { Filters, PersonaId } from '../data/types'
import { DEFAULT_LANDING } from '../lib/permissions'
import { load, save } from '../lib/store'
import { Portal } from '../ui/kit'

// ---------- persona ----------
interface PersonaCtx { persona: PersonaId; setPersona: (p: PersonaId) => void }
const Persona = createContext<PersonaCtx>(null!)
export const usePersona = () => useContext(Persona)

// ---------- toasts ----------
interface ToastCtx { toast: (msg: string) => void }
const Toasts = createContext<ToastCtx>(null!)
export const useToast = () => useContext(Toasts).toast

// ---------- ticket list for previous/next ----------
interface NavCtx { ids: string[]; setIds: (ids: string[]) => void }
const TicketNav = createContext<NavCtx>(null!)
export const useTicketNav = () => useContext(TicketNav)

export function AppProviders({ children, landing }: { children: ReactNode; landing?: string }) {
  const [persona, setP] = useState<PersonaId>(() => load<PersonaId>('persona', 'manager'))
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([])
  const [ids, setIds] = useState<string[]>([])
  const nav = useNavigate()
  const n = useRef(0)
  const setPersona = useCallback((p: PersonaId) => {
    setP(p); save('persona', p)
    nav(landing ?? DEFAULT_LANDING[p]) // landing screen changes instantly, no reload
  }, [nav, landing])
  const toast = useCallback((msg: string) => {
    const id = ++n.current
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])
  const pv = useMemo(() => ({ persona, setPersona }), [persona, setPersona])
  return (
    <Persona.Provider value={pv}>
      <Toasts.Provider value={{ toast }}>
        <TicketNav.Provider value={{ ids, setIds }}>
          {children}
          <Portal><div className="pointer-events-none fixed bottom-20 left-1/2 z-[70] flex -translate-x-1/2 flex-col gap-2" role="status" aria-live="polite">
            {toasts.map((t) => <div key={t.id} className="pointer-events-auto rounded-md bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">{t.msg}</div>)}
          </div></Portal>
        </TicketNav.Provider>
      </Toasts.Provider>
    </Persona.Provider>
  )
}

// ---------- filters in the URL (hash router query) ----------
export const DEFAULT_FILTERS: Filters = { ws: 'all', range: '30d', type: 'all' }
export function useFilters() {
  const [sp, setSp] = useSearchParams()
  // The period comes from the Performance period picker (?period=1|7|30|90|180, days); ?range= is the older form.
  const per = sp.get('period')
  const f: Filters = {
    ws: sp.get('ws') ?? 'all', range: per ? (per === 'custom' ? 'custom' : `${per}d`) : sp.get('range') ?? '30d', from: sp.get('from') ?? undefined, to: sp.get('to') ?? undefined,
    type: (sp.get('type') as Filters['type']) ?? 'all', topic: sp.get('topic') ?? undefined,
  }
  const set = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(sp)
    Object.entries(patch).forEach(([k, v]) => (v === undefined || v === '' || (k in DEFAULT_FILTERS && v === (DEFAULT_FILTERS as any)[k]) ? next.delete(k) : next.set(k, v)))
    setSp(next, { replace: true })
  }
  const clear = () => {
    const next = new URLSearchParams(sp)
    ;['ws', 'range', 'from', 'to', 'type', 'topic'].forEach((k) => next.delete(k))
    setSp(next, { replace: true })
  }
  const active = [f.ws !== 'all', f.range !== '30d', f.type !== 'all', !!f.topic].filter(Boolean).length
  return { f, set, clear, active, sp }
}
export const qs = (sp: URLSearchParams, extra: Record<string, string | undefined> = {}) => {
  const n = new URLSearchParams(sp)
  Object.entries(extra).forEach(([k, v]) => (v === undefined ? n.delete(k) : n.set(k, v)))
  const s = n.toString()
  return s ? '?' + s : ''
}

// ---------- async with loading/error ----------
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let live = true
    setState((s) => ({ data: s.data, loading: true }))
    fn().then((data) => live && setState({ data, loading: false })).catch((e) => live && setState({ error: String(e.message ?? e), loading: false }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { ...state, retry: () => setTick((x) => x + 1) }
}

// small persisted state hook
const STORED = 'perf:stored'
export function useStored<T>(key: string, init: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(() => load(key, init))
  const set = useCallback((x: T | ((p: T) => T)) => setV((p) => {
    const nv = typeof x === 'function' ? (x as (p: T) => T)(p) : x
    save(key, nv)
    // other hooks on the same key (another section of the page) pick up the change
    queueMicrotask(() => window.dispatchEvent(new CustomEvent(STORED, { detail: key })))
    return nv
  }), [key])
  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent<string>).detail === key) setV(load(key, init)) }
    window.addEventListener(STORED, on)
    return () => window.removeEventListener(STORED, on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return [v, set]
}
