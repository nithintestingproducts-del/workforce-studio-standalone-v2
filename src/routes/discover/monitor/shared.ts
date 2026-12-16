import { useCallback, useEffect, useState } from 'react';

/**
 * Shared by the Monitor main pages (Dashboard, Performance) and the Monitor inner pages.
 * Nothing in here renders anything. Names follow the product-full build (`Ht`, `Ft`, `ep`, `VN`, `Fr`).
 */

/** The build's `Ht`. */
export const MONITOR_BASE = '/discover/monitor';

/** Every Monitor URL the build links to, rewritten to this app's scheme. Query strings are passed as a plain string, e.g. `?pivot=worker&key=ticket-resolver`. */
export const monitorUrl = {
  dashboard: `${MONITOR_BASE}/live`,
  performance: MONITOR_BASE,
  rubrics: (query = '') => `${MONITOR_BASE}/rubrics${query}`,
  rubricsScope: `${MONITOR_BASE}/rubrics?tab=scope`,
  explore: (type: string, path: string, query = '') => `${MONITOR_BASE}/explore/${type}/${path}${query}`,
  worker: (id: string) => `${MONITOR_BASE}/worker/${id}`,
  liveWorker: (id: string) => `${MONITOR_BASE}/live/worker/${id}`,
  job: (id: string) => `${MONITOR_BASE}/job/${id}`,
  path: (id: string) => `${MONITOR_BASE}/path/${id}`,
  intake: `${MONITOR_BASE}/intake`,
  jobs: `${MONITOR_BASE}/jobs`,
  questions: `${MONITOR_BASE}/questions`,
} as const;

/** The build's `Ft`: the worker keys the live Dashboard and the Performance overview use. `hu` is "Human". */
export type WorkerKey = 'wc' | 'tr' | 'sh' | 'hh' | 'kc' | 'hu';

export const WORKER_META: Record<WorkerKey, { name: string; short: string; color: string }> = {
  wc: { name: 'Employee Concierge', short: 'WC', color: 'var(--ch-0)' },
  tr: { name: 'Ticket Resolver', short: 'TR', color: 'var(--ch-1)' },
  sh: { name: 'Software Handler', short: 'SH', color: 'var(--ch-2)' },
  hh: { name: 'Hardware Handler', short: 'HH', color: 'var(--ch-3)' },
  kc: { name: 'Knowledge Curator', short: 'KC', color: 'var(--ch-4)' },
  hu: { name: 'Human', short: 'H', color: 'var(--ch-rest)' },
};

/** The build's `lv`: the workers a manager sees (the only role this app has). */
export const MANAGER_SCOPE: WorkerKey[] = ['tr', 'wc', 'sh', 'hh', 'kc'];

/** Build worker id (`iv[].id`) for each key, used in explore and worker URLs. */
export const WORKER_ID: Record<Exclude<WorkerKey, 'hu'>, string> = {
  wc: 'workspace-concierge',
  tr: 'ticket-resolver',
  sh: 'software-handler',
  hh: 'hardware-handler',
  kc: 'knowledge-curator',
};

/* ---- Small persisted state, same keys and format as the build (`perf:<key>` in localStorage) -------------------- */

const STORED_EVENT = 'perf:stored';

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`perf:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`perf:${key}`, JSON.stringify(value));
  } catch {
    /* private mode: the page still works, it just forgets */
  }
}

/** The build's `Fr`: state that lives in localStorage and stays in step across components. */
export function useStored<T>(key: string, fallback: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readStored(key, fallback));
  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        writeStored(key, resolved);
        queueMicrotask(() => window.dispatchEvent(new CustomEvent(STORED_EVENT, { detail: key })));
        return resolved;
      }),
    [key],
  );
  useEffect(() => {
    const onStored = (event: Event) => {
      if ((event as CustomEvent).detail === key) setValue(readStored(key, fallback));
    };
    window.addEventListener(STORED_EVENT, onStored);
    return () => window.removeEventListener(STORED_EVENT, onStored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [value, set];
}

/** Window event the "First run: Preview" switcher fires to replay the welcome screen on the Performance tab. */
export const FIRST_RUN_REPLAY_EVENT = 'perf:first-run-replay';

/** Clock text the build uses everywhere ("09:48"). */
export const clockText = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
