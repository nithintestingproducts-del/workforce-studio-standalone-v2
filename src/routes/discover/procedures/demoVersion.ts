import { useSyncExternalStore } from 'react';

/**
 * Which Studio the demo shows. `development` is the Studio as it is today. `postweb` is the future state (after February) and adds what is new:
 * Procedures beside Jobs, the full-page SOP editor and the procedure assistant. The two are kept apart so what is
 * still in development is never changed by what comes after it.
 */
export type DemoVersion = 'development' | 'postweb';
export const DEMO_VERSION_LABEL: Record<DemoVersion, string> = { development: 'Development', postweb: 'Future state' };
const listeners = new Set<() => void>();

/** This branch is the future state only: the demo card has no Version choice, and the studio always has Procedures beside Jobs, the full-page SOP editor and the procedure assistant. */
let current: DemoVersion = 'postweb';

export const setDemoVersion = (next: DemoVersion) => {
  current = next;
  listeners.forEach((listener) => listener());
};

/** For code that is not a component. */
export const isPostWeb = () => current === 'postweb';

export function useDemoVersion(): [DemoVersion, (next: DemoVersion) => void] {
  const version = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [version, setDemoVersion];
}
