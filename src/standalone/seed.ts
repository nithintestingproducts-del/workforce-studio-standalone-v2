import { dispatchStudio, getStudioState, type WorkerId } from '../lib/studio';

/** The example crew: two Digits live, one set up and ready, the rest still being set up. */
export const LIVE_EXAMPLE: WorkerId[] = ['wc', 'tr'];
export const READY_EXAMPLE: WorkerId[] = ['kc'];
const STILL_SETTING_UP: WorkerId[] = ['sh', 'hh', 'mc', 'aa', 'if'];

/** Puts the example crew in place once, unless some Digit is already set up (so a real choice is never overwritten). */
export function seedExampleCrew() {
  const state = getStudioState();
  if (Object.values(state.ready).some(Boolean)) return;
  dispatchStudio({ type: 'loadLive', notLive: [...READY_EXAMPLE, ...STILL_SETTING_UP] });
  STILL_SETTING_UP.forEach((worker) => dispatchStudio({ type: 'unmarkReady', worker }));
}
