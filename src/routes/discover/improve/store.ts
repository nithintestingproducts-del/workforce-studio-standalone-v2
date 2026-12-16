import { useSyncExternalStore } from 'react';
import { PUBLISHER, defaultRecord, type FixEdit, type FixRecord, type Insight, type TestResult } from './logic';

/*
  What people did to each fix lives here, outside React, so the list, the detail page and the dialogs agree.
  It is kept in localStorage (the same way the build does), and starts from the example records when empty.
*/
const RECORDS_KEY = 'improve.prd.v1';
const SEEN_KEY = 'improve.prd.seen.v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or blocked storage: the page keeps working for this visit */
  }
}

type Snapshot = { records: Record<string, FixRecord>; seen: string[] };
let records = read<Record<string, FixRecord>>(RECORDS_KEY, {});
let seen = read<string[]>(SEEN_KEY, []);
let snapshot: Snapshot = { records, seen };
const listeners = new Set<() => void>();

function commit() {
  snapshot = { records, seen };
  write(RECORDS_KEY, records);
  write(SEEN_KEY, seen);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const get = () => snapshot;
const server: Snapshot = { records: {}, seen: [] };

const recordOf = (snap: Snapshot, id: string): FixRecord => snap.records[id] ?? defaultRecord(id);

function patch(id: string, change: Partial<FixRecord>) {
  records = { ...records, [id]: { ...recordOf(snapshot, id), ...change } };
  commit();
}

/** Actions on a fix. Each one is recorded with a name and a time. */
export const actions = {
  markSeen(id: string) {
    if (seen.includes(id)) return;
    seen = [...seen, id];
    commit();
  },
  dismiss: (id: string, reason?: string) => patch(id, { status: 'dismissed', by: PUBLISHER, at: Date.now(), reason: reason?.trim() || undefined }),
  restore: (id: string) => patch(id, { status: 'new', by: undefined, at: undefined, reason: undefined }),
  startShadow: (id: string, edit?: FixEdit, test?: TestResult) =>
    patch(id, { status: 'shadow', by: PUBLISHER, at: Date.now(), shadowAt: Date.now(), reason: undefined, reverted: undefined, edit, test }),
  stopShadow: (id: string) => patch(id, { status: 'new', by: undefined, at: undefined, shadowAt: undefined }),
  publish: (id: string, edit?: FixEdit, test?: TestResult) =>
    patch(id, { status: 'approved', by: PUBLISHER, at: Date.now(), reason: undefined, reverted: undefined, edit, test }),
  turnOff: (id: string) => patch(id, { status: 'new', by: undefined, at: undefined, reverted: { by: PUBLISHER, at: Date.now() } }),
  saveLive: (id: string, edit: FixEdit, test?: TestResult) => patch(id, { edit, test }),
  /** Back to the example records. Tests use it. */
  reset() {
    records = {};
    seen = [];
    commit();
  },
};

export function useImproveStore() {
  const snap = useSyncExternalStore(subscribe, get, () => server);
  return {
    recordOf: (id: string) => recordOf(snap, id),
    /** A fix from the last two days that nobody has opened yet. */
    isFresh: (i: Insight) => i.ageDays <= 2 && !snap.seen.includes(i.id) && recordOf(snap, i.id).status === 'new',
  };
}
