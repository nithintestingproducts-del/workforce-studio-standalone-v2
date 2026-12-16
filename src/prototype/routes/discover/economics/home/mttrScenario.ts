import { useSyncExternalStore } from 'react';

/**
 * Demo scenarios for the Value page's MTTR card, picked from the switcher at the bottom right. EXAMPLE DATA.
 * faster: the Digits resolve tickets far quicker than the 2026 average, so the card shows how many times faster.
 * underTwo: the Digits are less than 2× faster than the 2026 average, so the card leaves the comparison out.
 */
export type MttrScenario = 'faster' | 'underTwo';

export const MTTR_SCENARIOS: { id: MttrScenario; label: string }[] = [
  { id: 'faster', label: '2× faster or more' },
  { id: 'underTwo', label: 'Less than 2× faster' },
];

/** What the card shows in each scenario. `resolvedMin` null means "use the model's own figure". Minutes. */
export const MTTR_SCENARIO_DATA: Record<MttrScenario, { resolvedMin: number | null; resolvedChange: number; assistedMin: number; assistedChange: number; baselineHrs: number }> = {
  faster: { resolvedMin: null, resolvedChange: -18, assistedMin: 324, assistedChange: -6, baselineHrs: 30 },
  underTwo: { resolvedMin: 18 * 60, resolvedChange: -9, assistedMin: 22 * 60, assistedChange: -4, baselineHrs: 30 },
};

/** The comparison is shown only from 2× faster. Below that (including slower) it is left out. */
export const MIN_TIMES_FASTER = 2;

/** How many times faster the Digits are than the 2026 average, or null when that is less than 2×. A ratio of 10 or more has no decimals. */
export function timesFaster(resolvedMin: number, baselineHrs: number | null): string | null {
  if (baselineHrs === null || resolvedMin <= 0) return null;
  const ratio = baselineHrs / (resolvedMin / 60);
  if (ratio < MIN_TIMES_FASTER) return null;
  return ratio >= 10 ? String(Math.round(ratio)) : ratio.toFixed(1).replace(/\.0$/, '');
}

// The switcher is for the session: every fresh load opens on the default story.
let current: MttrScenario = 'faster';
const listeners = new Set<() => void>();

export const setMttrScenario = (next: MttrScenario) => {
  current = next;
  listeners.forEach((listener) => listener());
};

export function useMttrScenario(): [MttrScenario, (next: MttrScenario) => void] {
  const value = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [value, setMttrScenario];
}
