import type { WorkerId } from './types';

/**
 * Example data, from the reference prototype: how many things are waiting on a person for each worker once the Studio is live.
 * Shown as the live badge in the Studio sidebar. Acme example numbers.
 */
export const LIVE_WAITING: Record<WorkerId, number> = { wc: 2, tr: 3, sh: 2, hh: 2, kc: 16, mc: 0, aa: 6, if: 3 };

/** The reference's own formula, so the same job shows the same example numbers: a share "on its own" and a count waiting for review. */
export function jobPerf(worker: WorkerId, jobName: string): { onItsOwn: number; waiting: number } {
  const key = worker + jobName;
  let h = 7;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973;
  return { onItsOwn: 78 + (h % 19), waiting: h % 7 };
}
