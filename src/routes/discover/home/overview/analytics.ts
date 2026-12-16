/* Analytics stub (spec §8). Swap the body for the real client; call sites stay. */

export type HomeEvent =
  | { name: 'home_viewed'; state: 'notStarted' | 'live' }
  | { name: 'app_connected'; app: string; from: 'home' }
  | { name: 'roi_calculation_opened' }
  | { name: 'nudge_acted'; id: string }
  | { name: 'help_opened'; article: string }
  | { name: 'period_changed'; days: number };

export function track(event: HomeEvent): void {
  if (import.meta.env.DEV) console.debug('[analytics]', event.name, event);
}
