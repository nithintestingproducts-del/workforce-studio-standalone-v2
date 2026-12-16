/** One external store for the assumptions and their change log. Every screen reads it, so one edit recalculates all. */
import { useSyncExternalStore } from 'react';
import {
  DEFAULT_ASSUMPTIONS, WORKER_IDS,
  type Assumptions, type LogEntry,
} from './config';
import { money } from './format';
import { MOCK_USER } from './access';
import { SEED_LOG, workerById } from './mock';

type State = { assumptions: Assumptions; log: LogEntry[] };

function initial(): State {
  return { assumptions: { ...DEFAULT_ASSUMPTIONS, costs: { ...DEFAULT_ASSUMPTIONS.costs } }, log: [...SEED_LOG] };
}

let state: State = initial();
const listeners = new Set<() => void>();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getAssumptions = () => state.assumptions;
export const getLog = () => state.log;

export const useAssumptions = (): Assumptions => useSyncExternalStore(subscribe, getAssumptions, getAssumptions);
export const useAssumptionLog = (): LogEntry[] => useSyncExternalStore(subscribe, getLog, getLog);

/** One log entry per changed field, with the old and the new value. */
export function diffAssumptions(prev: Assumptions, next: Assumptions, who: string, at: Date = new Date()): LogEntry[] {
  const iso = at.toISOString();
  const entries: LogEntry[] = [];
  if (prev.rate !== next.rate) {
    entries.push({ id: `${iso}:rate`, at: iso, who, field: 'rate', from: prev.rate, to: next.rate, text: `Set hourly cost to ${money(next.rate)} (was ${money(prev.rate)})` });
  }
  if (prev.hoursPerMonth !== next.hoursPerMonth) {
    entries.push({ id: `${iso}:hoursPerMonth`, at: iso, who, field: 'hoursPerMonth', from: prev.hoursPerMonth, to: next.hoursPerMonth, text: `Set hours in a working month to ${next.hoursPerMonth} (was ${prev.hoursPerMonth})` });
  }
  for (const id of WORKER_IDS) {
    if (prev.costs[id] === next.costs[id]) continue;
    entries.push({
      id: `${iso}:cost.${id}`, at: iso, who, field: `cost.${id}`, from: prev.costs[id], to: next.costs[id],
      text: `Set ${workerById(id).name} monthly cost to ${money(next.costs[id])} (was ${money(prev.costs[id])})`,
    });
  }
  return entries;
}

const positive = (v: number, fallback: number) => (Number.isFinite(v) && v > 0 ? v : fallback);
const nonNegative = (v: number, fallback: number) => (Number.isFinite(v) && v >= 0 ? v : fallback);

/** Invalid values (blank, negative, zero rate or hours) keep their previous value. */
function clean(prev: Assumptions, next: Assumptions): Assumptions {
  return {
    rate: positive(next.rate, prev.rate),
    hoursPerMonth: positive(next.hoursPerMonth, prev.hoursPerMonth),
    costs: {
      conc: nonNegative(next.costs.conc, prev.costs.conc),
      tr: nonNegative(next.costs.tr, prev.costs.tr),
      sh: nonNegative(next.costs.sh, prev.costs.sh),
      hh: nonNegative(next.costs.hh, prev.costs.hh),
      kc: nonNegative(next.costs.kc, prev.costs.kc),
    },
  };
}

/** Saves the assumptions, logs each change, and notifies every screen. Returns the new log entries. */
export function saveAssumptions(next: Assumptions, who: string = MOCK_USER.name, at: Date = new Date()): LogEntry[] {
  const assumptions = clean(state.assumptions, next);
  const entries = diffAssumptions(state.assumptions, assumptions, who, at);
  if (entries.length === 0) return [];
  state = { assumptions, log: [...entries, ...state.log] };
  listeners.forEach((l) => l());
  return entries;
}

/** Back to the defaults and the seed log (tests and demos). */
export function resetStore() {
  state = initial();
  listeners.forEach((l) => l());
}
