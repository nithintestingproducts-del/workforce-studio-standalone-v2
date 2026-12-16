import { useSyncExternalStore } from 'react';

/**
 * Where the prototype is shown. `standalone` is the app on its own; `freshservice` puts the same pages inside the Freshservice
 * frame (its product rail on the left, its top bar above), to show that Studio lives there. The frame is only drawn, it is not the real shell.
 */
export type Environment = 'standalone' | 'freshservice';
const KEY = 'studio-environment';
const listeners = new Set<() => void>();

/** Always Freshservice: the prototype opens inside the frame, and the demo card no longer offers Standalone. Outside a browser (tests) there is no frame. */
const read = (): Environment => 'freshservice';
let current: Environment = typeof window === 'undefined' ? 'standalone' : read();

export const setEnvironment = (next: Environment) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

export function useEnvironment(): [Environment, (next: Environment) => void] {
  const env = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [env, setEnvironment];
}
