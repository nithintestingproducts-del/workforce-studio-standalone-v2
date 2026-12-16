import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAssumptions } from '../../../lib/roi/store';
import { workerByRoute } from '../../../lib/roi/mock';
import type { PeriodKey } from '../../../lib/roi/periods';
import {
  budgetView, chartSeries, crewValue, forecastView, itemView, itemsView, sourcesView, spendView, workerSpendRows,
} from '../../../lib/roi/value';
import { parsePeriod } from './paths';

/** The period lives in the URL (`?period=7|30|90`, default 30) so links and Back keep it. */
export function usePeriod(): [PeriodKey, (next: PeriodKey) => void] {
  const [params, setParams] = useSearchParams();
  const period = parsePeriod(params.get('period'));
  const setPeriod = useCallback(
    (next: PeriodKey) => setParams((prev) => { const out = new URLSearchParams(prev); out.set('period', next); return out; }, { replace: true }),
    [setParams],
  );
  return [period, setPeriod];
}

/** Everything the Value page shows, for one period, under the current assumptions. */
export function useValue(period: PeriodKey) {
  const assumptions = useAssumptions();
  return useMemo(
    () => ({
      assumptions,
      crew: crewValue(period, assumptions),
      forecast: forecastView(period, assumptions),
      chart: chartSeries(period, assumptions),
      sources: sourcesView(period, assumptions),
      spend: spendView(period, assumptions),
      budget: budgetView(period, assumptions),
    }),
    [period, assumptions],
  );
}

/** One worker, by its route id (concierge, resolver, curator). Null for an unknown id. */
export function useValueWorker(routeId: string, period: PeriodKey) {
  const assumptions = useAssumptions();
  return useMemo(() => {
    const mock = workerByRoute(routeId);
    if (!mock) return null;
    const crew = crewValue(period, assumptions);
    const worker = crew.workers.find((w) => w.id === mock.id);
    return worker
      ? { assumptions, worker, items: itemsView(mock.id, period, assumptions), spendRows: workerSpendRows(mock.id, period, assumptions) }
      : null;
  }, [routeId, period, assumptions]);
}

/** One kind of work, with its worker and example requests. Null for an unknown id. */
export function useValueItems(routeId: string, workId: string, period: PeriodKey) {
  const assumptions = useAssumptions();
  return useMemo(() => {
    const mock = workerByRoute(routeId);
    const detail = mock ? itemView(mock.id, workId, period, assumptions) : null;
    return detail ? { assumptions, ...detail } : null;
  }, [routeId, workId, period, assumptions]);
}
