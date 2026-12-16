import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAssumptions } from '../../../lib/roi/store';
import { workerByRoute } from '../../../lib/roi/mock';
import { getCustomRange, isValidRange, setCustomRange, type DateRange, type PeriodKey } from '../../../lib/roi/periods';
import {
  budgetView, chartSeries, crewValue, forecastView, itemView, itemsView, sourcesView, spendView,
} from '../../../lib/roi/value';
import { parsePeriod } from './paths';

/**
 * The period lives in the URL (`?period=7|30|90`, default 7) so links and Back keep it.
 * A custom range adds `&from=YYYY-MM-DD&to=YYYY-MM-DD`; an invalid range falls back to 30 days.
 */
export function usePeriod(): [PeriodKey, (next: PeriodKey) => void] {
  const [params, setParams] = useSearchParams();
  let period = parsePeriod(params.get('period'));
  if (period === 'custom') {
    const range = { from: params.get('from') ?? '', to: params.get('to') ?? '' };
    if (isValidRange(range)) setCustomRange(range);
    else period = '30';
  }
  const setPeriod = useCallback(
    (next: PeriodKey) => setParams((prev) => {
      const out = new URLSearchParams(prev);
      out.set('period', next);
      if (next !== 'custom') { out.delete('from'); out.delete('to'); }
      return out;
    }, { replace: true }),
    [setParams],
  );
  return [period, setPeriod];
}

/** Apply a custom date range: sets `period=custom` with `from` and `to` in the URL. */
export function useApplyRange(): (range: DateRange) => void {
  const [, setParams] = useSearchParams();
  return useCallback((range: DateRange) => {
    if (!isValidRange(range)) return;
    setCustomRange(range);
    setParams((prev) => { const out = new URLSearchParams(prev); out.set('period', 'custom'); out.set('from', range.from); out.set('to', range.to); return out; }, { replace: true });
  }, [setParams]);
}

/** Changes whenever the window changes, including a new custom range. Use it to re-key period-driven views. */
export function useRangeKey(): string {
  const [period] = usePeriod();
  if (period !== 'custom') return period;
  const r = getCustomRange();
  return `custom:${r.from}:${r.to}`;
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
    return worker ? { assumptions, worker, items: itemsView(mock.id, period, assumptions) } : null;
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
