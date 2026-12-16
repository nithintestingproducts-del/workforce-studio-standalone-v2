/* Pure logic for the Setup Overview. No React, no timers, no store. */
import { CONFIG, REPLAY_SUMMARY, REPLAY_TICKETS } from './mock';
import type { ConfigId, ReplaySummary, ReplayTicket, SetupState } from './types';

/** The element the "Start setup" buttons scroll to: chapter 2. */
export const PATH_ID = 'setup-path';
/** The path chapter's heading. Focus moves here after the scroll. */
export const PATH_TITLE_ID = 'ps-path-title';

const wholePct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

/** 2040 becomes "2,040". */
export const formatCount = (n: number) => Math.round(n).toLocaleString('en-US');

/** A part as a whole percent of a total: 521 of 2040 is 26. */
export const sharePct = (part: number, whole: number): number => wholePct(part, whole);

export const configDoneCount = (state: SetupState): number => CONFIG.filter((item) => state.config[item.id]).length;

/** True when every set-up step is done. */
export const allSet = (state: SetupState): boolean => configDoneCount(state) === CONFIG.length;

/** "2 of 3 done" */
export const progressLabel = (state: SetupState): string => `${configDoneCount(state)} of ${CONFIG.length} done`;

/** Estimated minutes for all set-up steps, or for the ones still to do. */
export const configMinutes = (state?: SetupState): number =>
  CONFIG.filter((item) => !state || !state.config[item.id]).reduce((sum, item) => sum + item.minutes, 0);

/** The month-replay results, or null until the replay is done. */
export const replaySummary = (state: SetupState): ReplaySummary | null =>
  state.replayRun === 'done' ? REPLAY_SUMMARY : null;

/** The ticket picked in the replay picker (falls back to the first one). */
export const selectedTicket = (state: SetupState): ReplayTicket => REPLAY_TICKETS[state.ticketIndex] ?? REPLAY_TICKETS[0];

export const isConfigId = (id: string): id is ConfigId => CONFIG.some((item) => item.id === id);

/* ---- Ids for the ticket tabs (aria-controls and aria-labelledby) --------- */

export const tabId = (index: number) => `ps-ticket-tab-${index}`;
export const tabPanelId = 'ps-ticket-panel';

/** Arrow-key target for a row of tabs (wraps around). Null when the key is not a tab key. */
export function tabKeyTarget(index: number, key: string, count: number): number | null {
  if (count <= 0) return null;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}
