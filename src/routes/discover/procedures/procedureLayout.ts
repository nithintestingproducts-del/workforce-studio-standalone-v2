import { useSyncExternalStore } from 'react';

/**
 * How the Procedures page lists them, to compare from the demo card.
 * `grouped`: a card per job, with its default and custom procedures inside it.
 * `flat`: one list, the job shown as a label.
 */
export type ProcedureLayout = 'grouped' | 'flat';
export const PROCEDURE_LAYOUT_LABEL: Record<ProcedureLayout, string> = { grouped: 'Grouped by job', flat: 'Flat list' };
const KEY = 'studio-procedure-layout';
const listeners = new Set<() => void>();

const read = (): ProcedureLayout => {
  try { return window.localStorage.getItem(KEY) === 'flat' ? 'flat' : 'grouped'; } catch { return 'grouped'; }
};
let current: ProcedureLayout = typeof window === 'undefined' ? 'grouped' : read();

export const setProcedureLayout = (next: ProcedureLayout) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

export function useProcedureLayout(): [ProcedureLayout, (next: ProcedureLayout) => void] {
  const layout = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [layout, setProcedureLayout];
}
