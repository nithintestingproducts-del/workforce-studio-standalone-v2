import { useSyncExternalStore } from 'react';
import { actionMode } from '../../../lib/studio';

/**
 * What a job may do in each app, set on the job itself. Each action is allowed or not, and an action that changes something can wait for a
 * person first. Reading is allowed and never asks; changing is allowed but asks first until someone says otherwise. Kept in this browser.
 */
type Entry = { allowed: boolean; approval: boolean };
const KEY = 'studio-job-access';
const listeners = new Set<() => void>();
const read = (): Record<string, Entry> => { try { return JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Record<string, Entry>; } catch { return {}; } };
let state: Record<string, Entry> = typeof window === 'undefined' ? {} : read();

export const accessKey = (worker: string, job: number, app: string, action: string) => `${worker}:${job}:${app}:${action}`;
export const accessOf = (key: string, action: string): Entry => state[key] ?? { allowed: true, approval: actionMode(action) === 'Changes' };

export function setAccess(key: string, action: string, patch: Partial<Entry>) {
  state = { ...state, [key]: { ...accessOf(key, action), ...patch } };
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* it just is not remembered */ }
  listeners.forEach((listener) => listener());
}

export const useJobAccess = () => useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => state, () => state);

/** Jobs named by what the customer gets, not by the stage they are in. Used where the outcome names are shown. */
export const OUTCOME_NAME: Record<string, string> = {
  'Incident Deflection': 'Answer common questions',
  'Context Enrichment': 'Sort and summarise tickets',
  'Incident Diagnosis': 'Find the likely cause',
  'Incident Resolution': 'Fix it through your connectors',
};
export const outcomeName = (name: string) => OUTCOME_NAME[name] ?? name;

/**
 * The apps a job shows beyond (or without) the ones its steps use: added by a person, or taken off the list. Kept in this browser.
 */
type Apps = { added: string[]; removed: string[] };
const APPS_KEY = 'studio-job-apps';
const appListeners = new Set<() => void>();
const readApps = (): Record<string, Apps> => { try { return JSON.parse(window.localStorage.getItem(APPS_KEY) ?? '{}') as Record<string, Apps>; } catch { return {}; } };
let appState: Record<string, Apps> = typeof window === 'undefined' ? {} : readApps();
const appsKey = (worker: string, job: number) => `${worker}:${job}`;
export const appsOf = (worker: string, job: number): Apps => appState[appsKey(worker, job)] ?? { added: [], removed: [] };
const commitApps = (worker: string, job: number, next: Apps) => {
  appState = { ...appState, [appsKey(worker, job)]: next };
  try { window.localStorage.setItem(APPS_KEY, JSON.stringify(appState)); } catch { /* it just is not remembered */ }
  appListeners.forEach((listener) => listener());
};
export const addJobApp = (worker: string, job: number, app: string) => { const cur = appsOf(worker, job); commitApps(worker, job, { added: cur.added.includes(app) ? cur.added : [...cur.added, app], removed: cur.removed.filter((item) => item !== app) }); };
export const removeJobApp = (worker: string, job: number, app: string) => { const cur = appsOf(worker, job); commitApps(worker, job, { added: cur.added.filter((item) => item !== app), removed: cur.removed.includes(app) ? cur.removed : [...cur.removed, app] }); };
export const useJobApps = () => useSyncExternalStore((onChange) => { appListeners.add(onChange); return () => { appListeners.delete(onChange); }; }, () => appState, () => appState);

/** The knowledge a job shows beyond (or without) what its steps read: added by a person, or taken off the list. Kept in this browser. */
const KNOW_KEY = 'studio-job-knowledge';
const knowListeners = new Set<() => void>();
const readKnow = (): Record<string, Apps> => { try { return JSON.parse(window.localStorage.getItem(KNOW_KEY) ?? '{}') as Record<string, Apps>; } catch { return {}; } };
let knowState: Record<string, Apps> = typeof window === 'undefined' ? {} : readKnow();
export const knowOf = (worker: string, job: number): Apps => knowState[`${worker}:${job}`] ?? { added: [], removed: [] };
const commitKnow = (worker: string, job: number, next: Apps) => {
  knowState = { ...knowState, [`${worker}:${job}`]: next };
  try { window.localStorage.setItem(KNOW_KEY, JSON.stringify(knowState)); } catch { /* it just is not remembered */ }
  knowListeners.forEach((listener) => listener());
};
export const addJobKnow = (worker: string, job: number, app: string) => { const cur = knowOf(worker, job); commitKnow(worker, job, { added: cur.added.includes(app) ? cur.added : [...cur.added, app], removed: cur.removed.filter((item) => item !== app) }); };
export const removeJobKnow = (worker: string, job: number, app: string) => { const cur = knowOf(worker, job); commitKnow(worker, job, { added: cur.added.filter((item) => item !== app), removed: cur.removed.includes(app) ? cur.removed : [...cur.removed, app] }); };
export const useJobKnow = () => useSyncExternalStore((onChange) => { knowListeners.add(onChange); return () => { knowListeners.delete(onChange); }; }, () => knowState, () => knowState);

/** Whether a job is limited to some of the worker's connectors and knowledge. Off by default: a job uses everything the worker has. Kept in this browser. */
const LIMIT_KEY = 'studio-job-limit';
const limitListeners = new Set<() => void>();
const readLimit = (): Record<string, boolean> => { try { return JSON.parse(window.localStorage.getItem(LIMIT_KEY) ?? '{}') as Record<string, boolean>; } catch { return {}; } };
let limitState: Record<string, boolean> = typeof window === 'undefined' ? {} : readLimit();
export const limitedOf = (worker: string, job: number) => Boolean(limitState[`${worker}:${job}`]);
export const setLimited = (worker: string, job: number, on: boolean) => {
  limitState = { ...limitState, [`${worker}:${job}`]: on };
  try { window.localStorage.setItem(LIMIT_KEY, JSON.stringify(limitState)); } catch { /* it just is not remembered */ }
  limitListeners.forEach((listener) => listener());
};
export const useJobLimit = () => useSyncExternalStore((onChange) => { limitListeners.add(onChange); return () => { limitListeners.delete(onChange); }; }, () => limitState, () => limitState);

/**
 * Which jobs a connector or a knowledge source applies to. Everything applies to all of a worker's jobs unless someone limits it to some.
 * This is what a job's pane reads. Kept in this browser.
 */
type Scope = 'all' | string[];
const SCOPE_KEY = 'studio-job-scope';
const scopeListeners = new Set<() => void>();
const readScope = (): Record<string, Scope> => { try { return JSON.parse(window.localStorage.getItem(SCOPE_KEY) ?? '{}') as Record<string, Scope>; } catch { return {}; } };
let scopeState: Record<string, Scope> = typeof window === 'undefined' ? {} : readScope();
const scopeKey = (worker: string, kind: 'connector' | 'knowledge' | 'tool', app: string) => `${worker}:${kind}:${app}`;
export const scopeOf = (worker: string, kind: 'connector' | 'knowledge' | 'tool', app: string): Scope => scopeState[scopeKey(worker, kind, app)] ?? 'all';
export const inScope = (worker: string, kind: 'connector' | 'knowledge' | 'tool', app: string, jobName: string) => { const s = scopeOf(worker, kind, app); return s === 'all' || s.includes(jobName); };
export const setScope = (worker: string, kind: 'connector' | 'knowledge' | 'tool', app: string, next: Scope) => {
  scopeState = { ...scopeState, [scopeKey(worker, kind, app)]: next };
  try { window.localStorage.setItem(SCOPE_KEY, JSON.stringify(scopeState)); } catch { /* it just is not remembered */ }
  scopeListeners.forEach((listener) => listener());
};
export const useJobScope = () => useSyncExternalStore((onChange) => { scopeListeners.add(onChange); return () => { scopeListeners.delete(onChange); }; }, () => scopeState, () => scopeState);
