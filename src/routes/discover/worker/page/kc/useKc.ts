import { useWorkerPage } from '../context';
import type { KcPeriod } from '../kcTypes';
import { useKnowledgeCuratorLive } from '../useKnowledgeCuratorLive';

/** One call for a Knowledge Curator tab: the live data for a period, plus the page state and dispatch. */
export function useKc(period?: KcPeriod) {
  const { profile, state, dispatch, withUndo } = useWorkerPage();
  const active: KcPeriod = period ?? '30';
  const kc = useKnowledgeCuratorLive(active);
  return { kc, state, dispatch, withUndo, profile, period: active };
}
