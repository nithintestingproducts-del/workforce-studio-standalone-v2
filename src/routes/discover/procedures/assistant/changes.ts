import { useSyncExternalStore } from 'react';

/*
  What the assistant has changed, kept as a list: what it did, what it was before and after, and how to put it back. Every change it makes
  is recorded here, so "undo that" always has something to undo and the person can see the diff before and after the fact.
*/

export type Diff = { label: string; before: string; after: string };
export type Change = { id: number; tool: string; area: string; summary: string; diff: Diff[]; at: number; status: 'applied' | 'undone'; undo: () => void };

let list: Change[] = [];
let next = 1;
const listeners = new Set<() => void>();
const emit = () => { list = [...list]; listeners.forEach((l) => l()); };

export function recordChange(change: Omit<Change, 'id' | 'at' | 'status'>): Change {
  const made: Change = { ...change, id: next++, at: Date.now(), status: 'applied' };
  list = [made, ...list];
  listeners.forEach((l) => l());
  return made;
}

export const changes = (): Change[] => list;
export const lastApplied = (area?: string): Change | undefined => list.find((c) => c.status === 'applied' && (!area || c.area === area));

/** Put one change back. Returns it, or null when it was already undone or does not exist. */
export function undoChange(id: number): Change | null {
  const found = list.find((c) => c.id === id);
  if (!found || found.status !== 'applied') return null;
  found.undo();
  found.status = 'undone';
  emit();
  return found;
}

export const useChanges = (): Change[] => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => list, () => list);

/** For tests. */
export function resetChanges() { list = []; next = 1; emit(); }
