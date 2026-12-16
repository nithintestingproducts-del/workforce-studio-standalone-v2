/** Pure helpers for the calculator: seed rows, the expected run, per-request costs. No React here. */
import { CALC } from '../../lib/roi/config';
import { REQUEST_TYPES, type CrewState, type RequestType } from '../../lib/roi/mock';
import { dataBaseShare, dataRun, estimateRun, type DataRow, type ScenarioRun } from '../../lib/roi/scenarios';

export type CalcMode = 'estimate' | 'data';

/** The crew onboarding picks by default: Concierge, Ticket Resolver and Software Handler. */
export const DEFAULT_CREW: CrewState = { conc: true, tr: true, sh: true, ir: false, kc: false };

export type CalcRow = { id: string; name: string; requests: number; handled: number; defaultMinutes: number };

/** Last month's requests for a crew, one row per kind of request. */
export function toRows(types: RequestType[] = REQUEST_TYPES, crew: CrewState = DEFAULT_CREW): CalcRow[] {
  return types.map((t) => ({ id: t.id, name: t.name, requests: t.requests, handled: t.handled(crew), defaultMinutes: t.minutes }));
}

export const totalRequests = (rows: CalcRow[]): number => rows.reduce((s, r) => s + r.requests, 0);

/** The rows as the scenario engine reads them, each at its default minutes. */
export const toDataRows = (rows: CalcRow[]): DataRow[] => rows.map((r) => ({ handled: r.handled, minutes: r.defaultMinutes }));

export type CalcInput = {
  mode: CalcMode;
  rows: CalcRow[];
  rate: number;
  hoursPerMonth: number;
};

/**
 * The expected case, with fixed defaults. Estimate mode runs the typical company in `CALC.defaults`.
 * Data mode runs last month's rows at the UNROUNDED base share, so it equals the onboarding number.
 * The crew cost is the placeholder in both.
 */
export function expectedRun(i: CalcInput): ScenarioRun {
  const a = { rate: i.rate, hoursPerMonth: i.hoursPerMonth };
  if (i.mode === 'estimate') {
    const { employees, requestsPerEmployee, minutes, share } = CALC.defaults;
    return estimateRun({ employees, requestsPerEmployee, minutes, cost: CALC.placeholderCost }, share, a);
  }
  const data = toDataRows(i.rows);
  const total = totalRequests(i.rows);
  return dataRun(data, dataBaseShare(data, total), CALC.placeholderCost, a, total);
}

/** Cost per request: what your team spends, what the crew costs, and the difference. */
export function perRequest(run: ScenarioRun) {
  const team = run.humanCostPerRequest;
  const crew = run.cost / Math.max(1, run.handled);
  return { team, crew, save: team - crew };
}
