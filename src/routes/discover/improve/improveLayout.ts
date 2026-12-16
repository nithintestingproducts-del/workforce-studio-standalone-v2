import { useSyncExternalStore } from 'react';

/**
 * Two ways to show Improve, switched from the demo card.
 * V1 `v1`: the designer's page, one large card per insight.
 * V2 `v2`: one compact row per insight, so ten or more fit on a screen; each row can be starred as To do or dismissed
 * without opening it, and Knowledge Curator's recommendations sit in the same list as Automation Architect's.
 */
export type ImproveLayout = 'v1' | 'v2';
const KEY = 'studio-improve-layout';
const listeners = new Set<() => void>();

const read = (): ImproveLayout => {
  try { return window.localStorage.getItem(KEY) === 'v2' ? 'v2' : 'v1'; } catch { return 'v1'; }
};
let current: ImproveLayout = typeof window === 'undefined' ? 'v1' : read();

export const setImproveLayout = (next: ImproveLayout) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** V1 unless the demo card says otherwise. */
export function useImproveLayout(): [ImproveLayout, (next: ImproveLayout) => void] {
  const layout = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [layout, setImproveLayout];
}

/* ---- V2's own state: the insights marked To do, and the Knowledge Curator ones dismissed from the list ---- */

/** Who an insight was sent to: the ticket raised for it, and the agent it is with. */
export type Assignment = { ticket: number; agent: string; workspace: string; subject: string };
type Marks = { todo: string[]; dismissed: string[]; assigned: Record<string, Assignment> };
const MARKS_KEY = 'studio-improve-v2-marks';
const markListeners = new Set<() => void>();
const readMarks = (): Marks => {
  try {
    const raw = JSON.parse(window.localStorage.getItem(MARKS_KEY) ?? '{}') as Partial<Marks>;
    return { todo: Array.isArray(raw.todo) ? raw.todo : [], dismissed: Array.isArray(raw.dismissed) ? raw.dismissed : [], assigned: raw.assigned && typeof raw.assigned === 'object' ? raw.assigned : {} };
  } catch { return { todo: [], dismissed: [], assigned: {} }; }
};
let marks: Marks = typeof window === 'undefined' ? { todo: [], dismissed: [], assigned: {} } : readMarks();
const setMarks = (next: Marks) => {
  marks = next;
  try { window.localStorage.setItem(MARKS_KEY, JSON.stringify(next)); } catch { /* not remembered */ }
  markListeners.forEach((listener) => listener());
};

export const toggleTodo = (key: string) => setMarks({ ...marks, todo: marks.todo.includes(key) ? marks.todo.filter((k) => k !== key) : [...marks.todo, key] });
export const dismissMark = (key: string) => setMarks({ ...marks, dismissed: [...new Set([...marks.dismissed, key])], todo: marks.todo.filter((k) => k !== key) });
export const restoreMark = (key: string) => setMarks({ ...marks, dismissed: marks.dismissed.filter((k) => k !== key) });
export const assignMark = (key: string, assignment: Assignment) => setMarks({ ...marks, assigned: { ...marks.assigned, [key]: assignment } });
export const resetMarks = () => setMarks({ todo: [], dismissed: [], assigned: {} });

export function useImproveMarks(): Marks {
  return useSyncExternalStore((onChange) => { markListeners.add(onChange); return () => { markListeners.delete(onChange); }; }, () => marks, () => marks);
}
