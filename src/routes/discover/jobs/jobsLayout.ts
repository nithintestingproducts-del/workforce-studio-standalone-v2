import { useSyncExternalStore } from 'react';

/**
 * The ways to show the jobs of Concierge, Ticket Resolver, Software Handler and Hardware Handler. Only V1 is shown now.
 * V1 `sequence`: today's page, a numbered rail from what starts the work to what happens when it cannot finish.
 * V2 `agentic`: the same start and end, but the jobs are not a sequence. Ticket Resolver picks the ones each ticket needs,
 * in any order, so they sit on the line with no numbers.
 * V3 `pool`: no line at all. The start sits above, the jobs sit side by side as equals, and the handover sits below.
 * V4 `stack`: V2 without the line. The same start and end, with the jobs in one column so they read top to bottom.
 */
export type JobsLayout = 'sequence' | 'agentic' | 'pool' | 'stack';
const listeners = new Set<() => void>();

// The demo card no longer offers a choice: the Jobs page is always Read-only (`sequence`) for the workers that use it. The other layouts
// stay in the code, reachable only from tests through setJobsLayout; a choice saved in the browser earlier is ignored.
let current: JobsLayout = 'sequence';

export const setJobsLayout = (next: JobsLayout) => {
  current = next;
  listeners.forEach((listener) => listener());
};

/** Read-only, always, unless a test says otherwise. */
export function useJobsLayout(): [JobsLayout, (next: JobsLayout) => void] {
  const layout = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [layout, setJobsLayout];
}

/** The workers whose Jobs page follows the layout switch (Read-only or Drill-down): the four that work on tickets. */
export const LAYOUT_WORKERS: readonly string[] = ['wc', 'tr', 'sh', 'hh'];
