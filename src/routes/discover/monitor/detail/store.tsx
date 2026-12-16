import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import {
  BASE, DEFAULT_BANDS, jobsFor, LIVE_WORKERS, PERSONA, rangeScale, setBandsSnapshot, WORKERS,
  type Bands, type Flow, type Job, type Scenario,
} from './model';
import { useScenario } from '../../demo/scenario';
import { clone, newStore, PLAN_TICKETS, planUsedBase, problemsOf, readStore, type RubricSet, type RubricStore } from './rubricModel';

// ---------------------------------------------------------------------------------------------------
// localStorage with the build's "perf:" keys, so values written by the dashboard are read here
// ---------------------------------------------------------------------------------------------------
const EVENT = 'perf:stored';
export function readPerf<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem('perf:' + key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function writePerf(key: string, value: unknown): void {
  try {
    localStorage.setItem('perf:' + key, JSON.stringify(value));
  } catch {
    /* storage can be blocked, the page still works */
  }
  try {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
  } catch {
    /* ignore */
  }
}

/** A value kept in localStorage that follows changes made elsewhere on the page. */
export function usePerfValue<T>(key: string, fallback: T): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(() => readPerf(key, fallback));
  const ref = useRef(val);
  ref.current = val;
  const set = useCallback((next: T | ((p: T) => T)) => {
    const v = typeof next === 'function' ? (next as (p: T) => T)(ref.current) : next;
    ref.current = v;
    setVal(v);
    writePerf(key, v);
  }, [key]);
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent).detail === key) setVal(readPerf(key, fallback));
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [val, set];
}

// Score bands (kept in sync with whatever wrote them)
function bandsFromStorage(): Bands {
  return { ...DEFAULT_BANDS, ...readPerf<Partial<Bands>>('bands', {}) } as Bands;
}
let bandCache: Bands = bandsFromStorage();
setBandsSnapshot(bandCache);
const bandListeners = new Set<() => void>();
const refreshBands = (): void => {
  bandCache = bandsFromStorage();
  setBandsSnapshot(bandCache);
  bandListeners.forEach((l) => l());
};
if (typeof window !== 'undefined') {
  window.addEventListener(EVENT, (e) => {
    if ((e as CustomEvent).detail === 'bands') refreshBands();
  });
  window.addEventListener('storage', (e) => {
    if (e.key === 'perf:bands') refreshBands();
  });
}
/** Subscribes the caller to score band changes so colours and labels follow them. */
export function useBands(): Bands {
  return useSyncExternalStore(
    (cb) => {
      bandListeners.add(cb);
      return () => bandListeners.delete(cb);
    },
    () => bandCache,
    () => bandCache,
  );
}

// ---------------------------------------------------------------------------------------------------
// Rubric store (rubric.qa.v1)
// ---------------------------------------------------------------------------------------------------
const FALLBACK_STORE: RubricStore = newStore();
export function useRubricStore(scenario: Scenario = 'live') {
  const [raw, setRaw] = usePerfValue<unknown>('rubric.qa.v1', null);
  const { toast } = useMonitorUi();
  const st = useMemo(() => readStore(raw) ?? FALLBACK_STORE, [raw]);
  const mutate = useCallback((fn: (s: RubricStore) => void) => {
    setRaw((prev: unknown) => {
      const w = clone(readStore(prev) ?? FALLBACK_STORE);
      fn(w);
      return w;
    });
  }, [setRaw]);
  const edit = useCallback((fn: (d: RubricSet) => void) => mutate((s) => fn(s.draft)), [mutate]);
  const dirty = useMemo(() => JSON.stringify(st.draft) !== JSON.stringify(st.saved), [st]);
  const problems = useMemo(() => problemsOf(st.draft), [st.draft]);
  const left = PLAN_TICKETS - planUsedBase(scenario) - st.used;
  const save = (): boolean => {
    if (problems.length) {
      toast(problems[0].msg);
      return false;
    }
    mutate((g) => {
      g.saved = clone(g.draft);
      g.savedAt = new Date().toISOString();
    });
    toast('Saved. New tickets are scored with it from now on.');
    return true;
  };
  const discard = () => mutate((g) => {
    g.draft = clone(g.saved);
  });
  const spendRun = (n = 1): boolean => {
    if (left < n) return false;
    mutate((g) => {
      g.used += n;
    });
    return true;
  };
  const hideMap = () => mutate((g) => {
    g.mapHidden = true;
  });
  return { scenario, st, draft: st.draft, edit, dirty, problems, save, discard, left, spendRun, hideMap };
}
export type RubricApi = ReturnType<typeof useRubricStore>;

/** The saved scope (frequency, sampling), used for the period labels. */
export function useSavedScope() {
  const [raw] = usePerfValue<unknown>('rubric.qa.v1', null);
  return (readStore(raw) ?? FALLBACK_STORE).saved.scope;
}
/** The saved rubric categories for tickets or knowledge. */
export function useSavedCategories(area: 'tickets' | 'knowledge') {
  const [raw] = usePerfValue<unknown>('rubric.qa.v1', null);
  const s = readStore(raw) ?? FALLBACK_STORE;
  return s.saved.areas[area].filter((c) => c.rubrics.length);
}

// ---------------------------------------------------------------------------------------------------
// Toasts and the ticket list for next and previous
// ---------------------------------------------------------------------------------------------------
interface UiCtx { toast: (m: string) => void; ids: string[]; setIds: (ids: string[]) => void }
const UiContext = createContext<UiCtx>({ toast: () => undefined, ids: [], setIds: () => undefined });
export const useMonitorUi = (): UiCtx => useContext(UiContext);

export function MonitorUiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [ids, setIds] = useState<string[]>([]);
  const n = useRef(0);
  const toast = useCallback((msg: string) => {
    const id = ++n.current;
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const value = useMemo(() => ({ toast, ids, setIds }), [toast, ids]);
  return (
    <UiContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' && toasts.length
        ? createPortal(
            <div className="mdt mdt-toasts" role="status" aria-live="polite">
              {toasts.map((t) => (
                <div key={t.id} className="mdt-toast">{t.msg}</div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </UiContext.Provider>
  );
}

// ---------------------------------------------------------------------------------------------------
// The page context: filters in the URL, scope of work and links that keep the URL
// ---------------------------------------------------------------------------------------------------
export const searchWith = (sp: URLSearchParams, patch: Record<string, string | undefined> = {}): string => {
  const s = new URLSearchParams(sp);
  Object.entries(patch).forEach(([k, v]) => (v === undefined ? s.delete(k) : s.set(k, v)));
  const r = s.toString();
  return r ? '?' + r : '';
};
const FILTER_DEFAULTS: Record<string, string> = { ws: 'all', range: '30d', type: 'all' };

export interface MonitorCtx {
  persona: typeof PERSONA;
  scenario: Scenario;
  kind: 'tickets' | 'knowledge';
  sc: number;
  scope: typeof LIVE_WORKERS;
  jobs: Job[];
  visible: (f: Flow) => boolean;
  withHuman: boolean;
  to: (path: string) => string;
  openTicket: (id: string, step?: number) => void;
  sp: URLSearchParams;
  set: (patch: Record<string, string | undefined>) => void;
  range: string;
  filters: { ws: string; range: string; from?: string; to?: string; type: string; topic?: string };
  clearFilters: () => void;
  activeFilters: number;
}
export function useMonitor(): MonitorCtx {
  const [sp, setSp] = useSearchParams();
  const scenario = useScenario();
  useBands();
  const period = sp.get('period');
  const filters = {
    ws: sp.get('ws') ?? 'all',
    range: period ? (period === 'custom' ? 'custom' : `${period}d`) : sp.get('range') ?? '30d',
    from: sp.get('from') ?? undefined,
    to: sp.get('to') ?? undefined,
    type: sp.get('type') ?? 'all',
    topic: sp.get('topic') ?? undefined,
  };
  const set = (patch: Record<string, string | undefined>) => {
    const d = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v === undefined || v === '' || (k in FILTER_DEFAULTS && v === FILTER_DEFAULTS[k]) ? d.delete(k) : d.set(k, v)));
    setSp(d, { replace: true });
  };
  const clearFilters = () => {
    const d = new URLSearchParams(sp);
    ['ws', 'range', 'from', 'to', 'type', 'topic'].forEach((k) => d.delete(k));
    setSp(d, { replace: true });
  };
  const activeFilters = [filters.ws !== 'all', filters.range !== '30d', filters.type !== 'all', !!filters.topic].filter(Boolean).length;
  const kind = sp.get('kind') === 'knowledge' ? 'knowledge' : 'tickets';
  const sc = rangeScale(filters.range, filters.from, filters.to);
  const jobs = jobsFor(scenario).filter((y) => LIVE_WORKERS.includes(y.w) && (kind === 'tickets' ? y.t !== 'knowledge' : y.t === 'knowledge'));
  return {
    persona: PERSONA, scenario, kind, sc, scope: LIVE_WORKERS, jobs,
    visible: (y) => y.w.every(([w]) => w === 'hu' || LIVE_WORKERS.includes(w)),
    withHuman: true,
    to: (p) => `${BASE}${p}${searchWith(sp, { tk: undefined, tks: undefined })}`,
    openTicket: (id, step) => set({ tk: id, tks: step === undefined ? undefined : String(step) }),
    sp, set, range: filters.range, filters, clearFilters, activeFilters,
  };
}

/** Name of a worker for a link or label. */
export const workerName = (id: string): string => WORKERS[id as keyof typeof WORKERS]?.name ?? id;
