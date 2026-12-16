import { useSyncExternalStore } from 'react';

/**
 * The two ways a first deploy can be laid out, to show side by side from the demo card.
 * V1 `steps`: a two-step wizard (Digital workers, Next, Channels, Deploy).
 * V2 `page`: one page, the workers, the channels and Try it as numbered sections, with Deploy at the foot.
 * Once something is live, both open on the same live page: what is live on top, then workers and channels.
 * V4 `v4`: V2 with an opt-in gate: Concierge cannot be deployed until opt-in is switched on, and the readiness line says so.
 * V3 `v3`: a new page in two panes, the same before and after a deploy. The crew list on the left, the deployment on the right.
 */
export type DeployLayout = 'steps' | 'page' | 'v3' | 'v4';
const KEY = 'studio-deploy-layout';
const listeners = new Set<() => void>();

// The demo card no longer offers a choice: the Deploy page is always V4. Tests can still pin another layout with setDeployLayout.
const read = (): DeployLayout => 'v4';
let current: DeployLayout = typeof window === 'undefined' ? 'v4' : read();

export const setDeployLayout = (next: DeployLayout) => {
  current = next;
  try { window.localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  listeners.forEach((listener) => listener());
};

/** V4 unless the demo card says otherwise. Shared, so the demo card and the Deploy page always agree. */
export function useDeployLayout(): [DeployLayout, (next: DeployLayout) => void] {
  const layout = useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange); }; }, () => current, () => current);
  return [layout, setDeployLayout];
}
