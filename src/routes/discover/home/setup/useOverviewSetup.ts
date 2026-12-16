/*
  The one source for the Setup (before go-live) Overview. The page calls this
  once and hands plain props to its components. Components never import
  mock.ts or store.ts, so an API can replace the mock without touching them.

  Failing the first load for a demo: open the page with ?setup=error. The error
  state shows; retry() then loads it.
*/
import { useCallback, useEffect, useMemo } from 'react';
import { useReducedMotion } from '../../../onboarding/motion';
import {
  PATH_ID,
  PATH_TITLE_ID,
  allSet,
  configDoneCount,
  configMinutes,
  progressLabel,
  replaySummary,
  selectedTicket,
} from './derive';
import {
  CONFIG, COPY, DATA_LABELS, DEMO, ERROR_COPY, FACTS, HERO, LABEL_TEXT, MORE, PROBLEM, PROVENANCE,
  RELAY, REPLAY_SUMMARY, REPLAY_TICKETS, TOASTS, WORKERS, WORKER_ORDER,
} from './mock';
import * as store from './store';
import type { ConfigId, OverviewSetup } from './types';

const DATA: OverviewSetup['data'] = {
  workers: WORKERS,
  workerList: WORKER_ORDER.map((key) => WORKERS[key]),
  tickets: REPLAY_TICKETS,
  summary: REPLAY_SUMMARY,
  problem: PROBLEM,
  relay: RELAY,
  config: CONFIG,
  more: MORE,
  hero: HERO,
  facts: FACTS,
  demo: DEMO,
  copy: COPY,
  errorCopy: ERROR_COPY,
  labels: { names: DATA_LABELS, text: LABEL_TEXT, provenance: PROVENANCE },
};

const failFirstLoad = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('setup') === 'error';

export function useOverviewSetup(): OverviewSetup {
  const reduced = Boolean(useReducedMotion());
  const { state, loadState, toast } = store.useSetupSnapshot();

  useEffect(() => {
    store.startLoad(reduced, failFirstLoad());
  }, [reduced]);

  const retry = useCallback(() => store.retry(reduced), [reduced]);

  const actions = useMemo<OverviewSetup['actions']>(() => {
    const scrollToPath = () => {
      const path = document.getElementById(PATH_ID);
      if (!path) return;
      // The page scrolls inside #discover-main (.dsc-center), not the window; scrollIntoView finds that
      // container. Smooth only when motion is allowed (the OS setting is read at call time as well).
      const calm = reduced || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      path.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      // Move focus to the heading without a second jump; the smooth scroll is already under way.
      document.getElementById(PATH_TITLE_ID)?.focus({ preventScroll: true });
    };
    return {
      pickTicket: store.pickTicket,
      runReplay: () => store.runReplay(reduced),
      setConfigDone: (id: ConfigId) => {
        if (store.setConfigDone(id)) {
          const item = CONFIG.find((c) => c.id === id);
          if (item) store.showToast(TOASTS.configDone(item.workerName));
        }
      },
      scrollToPath,
      startSetup: scrollToPath,
      reviewTickets: () => store.showToast(TOASTS.reviewTickets),
      addAfter: () => store.showToast(TOASTS.addAfter),
      restart: () => {
        store.restart();
        window.scrollTo(0, 0);
      },
    };
  }, [reduced]);

  const derived = useMemo<OverviewSetup['derived']>(
    () => ({
      doneCount: configDoneCount(state),
      configTotal: CONFIG.length,
      configMinutes: configMinutes(),
      allSet: allSet(state),
      progress: progressLabel(state),
      selectedTicket: selectedTicket(state),
      replaySummary: replaySummary(state),
      isConfigDone: (id: ConfigId) => state.config[id],
    }),
    [state],
  );

  const toastApi = useMemo(() => ({ message: toast, show: store.showToast }), [toast]);

  return { status: loadState, retry, data: DATA, state, derived, actions, toast: toastApi };
}
