import { useMemo } from 'react';
import { KC_ESTIMATE_LABEL, KC_EXAMPLE_LABEL, KC_LIVE } from './mocks/knowledgeCuratorLive';
import { buildKcLive } from './kcView';
import type { KcLive, KcPeriod } from './kcTypes';

/**
 * Everything the Knowledge Curator Live pages show, for one period. Example data, labelled.
 * Hours saved and ROI are not here: they come from the shared ROI engine (`useValueWorker('curator', period)`).
 */
export function useKnowledgeCuratorLive(period: KcPeriod): KcLive {
  return useMemo(() => buildKcLive(KC_LIVE, period, { example: KC_EXAMPLE_LABEL, estimate: KC_ESTIMATE_LABEL }), [period]);
}
