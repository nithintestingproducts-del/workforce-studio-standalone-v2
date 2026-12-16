/* Test fixture: GoLivePath props built from the mock and the pure derive helpers (what the hook would hand over). */
import { allSet, configDoneCount, progressLabel } from './derive';
import type { GoLivePathProps } from './GoLivePath';
import { COPY, CONFIG, HANDOFF_AVATAR, LABEL_TEXT, RELAY, WORKERS } from './mock';
import type { ConfigId, SetupState } from './types';

export function makeState(done: ConfigId[] = []): SetupState {
  return {
    ticketIndex: 0,
    replayRun: 'idle',
    replayKey: 0,
    config: { conc: done.includes('conc'), tr: done.includes('tr'), hand: done.includes('hand') },
  };
}

export function makePathProps(done: ConfigId[] = []): GoLivePathProps {
  const state = makeState(done);
  return {
    copy: COPY.chapter2,
    workers: WORKERS,
    relay: RELAY,
    config: CONFIG,
    handoffAvatar: HANDOFF_AVATAR,
    estimateLabel: LABEL_TEXT.estimate,
    derived: {
      doneCount: configDoneCount(state),
      configTotal: CONFIG.length,
      progress: progressLabel(state),
      allSet: allSet(state),
      isConfigDone: (id) => state.config[id],
    },
    actions: { setConfigDone: () => undefined },
  };
}

/** Strips tags so a test can read the text a person sees. */
export const textOf = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
