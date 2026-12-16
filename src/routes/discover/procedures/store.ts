import { useSyncExternalStore } from 'react';
import { workerById, type WorkerId } from '../../../lib/studio';
import { seedProcedures } from './examples';
import { newId, step, type Procedure } from './model';

/*
  Procedures and custom jobs. A procedure is always custom: written by a person, and either live or a draft. Jobs are the built-in part.
  They live here, are kept in this browser, and are what the editor and the assistant change.
*/

type State = { custom: Procedure[]; jobs: { id: string; worker: WorkerId; name: string }[]; /** Which set of example procedures has been added. */ seeded?: number };
const SEEDED = 6;
const KEY = 'studio-procedures-v2';
const listeners = new Set<() => void>();

const load = (): State => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as State;
      if (Array.isArray(parsed.custom) && Array.isArray(parsed.jobs)) {
        // Someone who already has procedures kept in this browser gets the examples added once, without losing their own.
        if (parsed.seeded === SEEDED) return parsed;
        // The examples are refreshed (they now sit under a real job); anything the person wrote themselves stays.
        const seeds = seedProcedures();
        const seedIds = new Set(seeds.map((p) => p.id));
        return { ...parsed, seeded: SEEDED, custom: [...parsed.custom.filter((p) => !String(p.id).startsWith('def:') && !seedIds.has(p.id)), ...seeds] };
      }
    }
  } catch { /* start from the seed */ }
  return { custom: seedProcedures(), jobs: [], seeded: SEEDED };
};
let state: State = typeof window === 'undefined' ? { custom: seedProcedures(), jobs: [], seeded: SEEDED } : load();

const commit = (next: State) => {
  state = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* it just is not remembered */ }
  listeners.forEach((listener) => listener());
};

const subscribe = (onChange: () => void) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; };
export const useProcedureState = () => useSyncExternalStore(subscribe, () => state, () => state);

export const procedureById = (id: string): Procedure | undefined => state.custom.find((p) => p.id === id);

/** A worker's procedures. There are no built-in ones: every procedure is written by a person, and is either live or a draft. */
export const proceduresFor = (worker: WorkerId): Procedure[] => state.custom.filter((p) => p.worker === worker);

/** The jobs to group under: the worker's own, then any custom job, then "Custom" for anything filed nowhere. */
export function jobGroups(worker: WorkerId): { name: string; custom: boolean; procedures: Procedure[] }[] {
  const all = proceduresFor(worker);
  const own = workerById(worker).jobs.map((j) => (j.addon ? 'Handover' : j.name));
  const extra = state.jobs.filter((j) => j.worker === worker).map((j) => j.name);
  const names = [...new Set([...own, ...extra, ...all.map((p) => p.job)])];
  return names.map((name) => ({ name, custom: !own.includes(name), procedures: all.filter((p) => p.job === name) })).filter((g) => g.procedures.length || g.custom);
}

export const jobNames = (worker: WorkerId): string[] => jobGroups(worker).map((g) => g.name);

export function createProcedure(input: Partial<Procedure> & { worker: WorkerId }): string {
  const id = newId('proc');
  const procedure: Procedure = {
    id, worker: input.worker, job: input.job ?? 'Custom', name: input.name ?? 'Untitled skill', trigger: input.trigger ?? '',
    blocks: input.blocks ?? [step('')], status: 'draft', kind: 'custom', updated: 'Just now',
  };
  commit({ ...state, custom: [procedure, ...state.custom] });
  return id;
}

export function updateProcedure(id: string, patch: Partial<Procedure>) {
  if (!state.custom.some((p) => p.id === id)) return;
  commit({ ...state, custom: state.custom.map((p) => (p.id === id ? { ...p, ...patch, updated: 'Just now' } : p)) });
}

export function duplicateProcedure(id: string): string | null {
  const source = procedureById(id);
  if (!source) return null;
  return createProcedure({ worker: source.worker, job: source.job, name: `${source.name} (copy)`, trigger: source.trigger, blocks: structuredClone(source.blocks) });
}

export function deleteProcedure(id: string) { commit({ ...state, custom: state.custom.filter((p) => p.id !== id) }); }

export function addJob(worker: WorkerId, name: string) {
  const clean = name.trim();
  if (!clean || jobNames(worker).includes(clean)) return;
  commit({ ...state, jobs: [...state.jobs, { id: newId('job'), worker, name: clean }] });
}

/** For tests. */
export function resetProcedures() { commit({ custom: seedProcedures(), jobs: [], seeded: SEEDED }); }
