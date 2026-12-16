/** Calculator maths: three scenarios around a share handled, in Estimate and From-your-data modes. */
import { BENCHMARKS, CALC, HUMAN_MIN, type Assumptions } from './config';
import { roi, type RoiResult } from './engine';
import { TOTAL_REQUESTS } from './mock';

export type ScenarioKey = 'cons' | 'exp' | 'opt';
export type Scenario = { key: ScenarioKey; label: string; share: number };
export type ScenarioRun = RoiResult & { /** Requests the crew handles in a month. */ handled: number };

type RateAssumptions = Pick<Assumptions, 'rate' | 'hoursPerMonth'>;

/** Conservative and optimistic sit 15 points either side, kept inside 5 to 95. */
export function scenarioShares(share: number): Scenario[] {
  return [
    { key: 'cons', label: 'Conservative', share: Math.max(CALC.floor, share - CALC.spread) },
    { key: 'exp', label: 'Expected', share },
    { key: 'opt', label: 'Optimistic', share: Math.min(CALC.cap, share + CALC.spread) },
  ];
}

export type EstimateInput = { employees: number; requestsPerEmployee: number; minutes: number; cost: number };

/** Estimate mode: typed inputs and a share handled (percent). */
export function estimateRun(input: EstimateInput, share: number, a: RateAssumptions): ScenarioRun {
  const handled = (input.employees * input.requestsPerEmployee * share) / 100;
  const result = roi({ handled, minutes: input.minutes, rate: a.rate, cost: input.cost, hoursPerMonth: a.hoursPerMonth, days: 30, humanMin: input.minutes });
  return { ...result, handled };
}

export type DataRow = { handled: number; minutes: number };

/** The share the crew handles in last month's data, unrounded (48.79 shows as 49%). */
export function dataBaseShare(rows: DataRow[], totalRequests: number = TOTAL_REQUESTS): number {
  const handled = rows.reduce((s, r) => s + r.handled, 0);
  return totalRequests ? (handled / totalRequests) * 100 : 0;
}

/**
 * Data mode: last month's rows, scaled by share / base share. Pass the unrounded base share for
 * the expected scenario so it equals the onboarding number exactly.
 */
export function dataRun(rows: DataRow[], share: number, cost: number, a: RateAssumptions, totalRequests: number = TOTAL_REQUESTS): ScenarioRun {
  const base = dataBaseShare(rows, totalRequests);
  const k = base ? share / base : 0;
  const hours = rows.reduce((s, r) => s + (r.handled * r.minutes) / 60, 0) * k;
  const handled = rows.reduce((s, r) => s + r.handled, 0) * k;
  const result = roi({ hours, rate: a.rate, cost, hoursPerMonth: a.hoursPerMonth, days: 30, humanMin: HUMAN_MIN });
  return { ...result, handled };
}

/** "Pilot range, 30–50%". Thresholds from the design; ranges are third-party (see BENCHMARKS). */
export function benchmarkLabel(share: number): string {
  const tier = BENCHMARKS.tiers.find((t) => share < t.below) ?? BENCHMARKS.tiers[BENCHMARKS.tiers.length - 1]!;
  return `${tier.label} range, ${tier.from}–${tier.to}%`;
}
