/** Assumptions, units, spend lines, budget and calculator settings. Replace values here, not in screens. */

export type WorkerId = 'conc' | 'tr' | 'sh' | 'hh' | 'kc';
export const WORKER_IDS: readonly WorkerId[] = ['conc', 'tr', 'sh', 'hh', 'kc'];

export type Assumptions = {
  /** Dollars per hour of your team's time, fully loaded. */
  rate: number;
  hoursPerMonth: number;
  /** Monthly plan cost per worker. Placeholders until pricing is set. */
  costs: Record<WorkerId, number>;
};

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  rate: 46,
  hoursPerMonth: 160,
  costs: { conc: 2400, tr: 1800, sh: 1200, hh: 1200, kc: 900 },
};

/** Minutes a person spends on an average request. */
export const HUMAN_MIN = 12;

export type CostUnit = 'conversation' | 'ticket' | 'article';

/** What "cost per item" counts for each worker. */
export const COST_UNIT: Record<WorkerId, CostUnit> = {
  conc: 'conversation',
  tr: 'ticket',
  sh: 'ticket',
  hh: 'ticket',
  kc: 'article',
};

export type SpendLine = { id: string; workerId: WorkerId; label: string };
/** A usage line carries a fixed monthly amount that is added to the worker's cost. */
export type UsageLine = SpendLine & { monthly: number };

/** The plan fee per worker. Usage lines stay empty until the pricing model is decided. */
export const SPEND_LINES: { plan: SpendLine[]; usage: UsageLine[] } = {
  plan: WORKER_IDS.map((workerId) => ({ id: `${workerId}-plan`, workerId, label: 'Plan fee' })),
  usage: [],
};

export const BUDGET = { monthly: 6000, warnAt: 0.8 };

export const CALC = {
  /** Placeholder crew cost until the plan is set. */
  placeholderCost: 1500,
  slider: { min: 10, max: 90 },
  /** Conservative and optimistic scenarios sit this many points either side. */
  spread: 15,
  floor: 5,
  cap: 95,
  defaults: { employees: 1240, requestsPerEmployee: 1, team: 25, minutes: 12, share: 49 },
};

export type BenchmarkTier = { id: 'pilot' | 'scale' | 'mature'; label: string; from: number; to: number; below: number };

/** Third-party ranges. Replace with our own customer data as it arrives. */
export const BENCHMARKS = {
  source: 'third-party' as const,
  tiers: [
    { id: 'pilot', label: 'Pilot', from: 30, to: 50, below: 50 },
    { id: 'scale', label: 'Scale', from: 55, to: 70, below: 70 },
    { id: 'mature', label: 'Mature', from: 70, to: 85, below: Number.POSITIVE_INFINITY },
  ] as BenchmarkTier[],
};

export type LogField = 'rate' | 'hoursPerMonth' | `cost.${WorkerId}`;

/** One change to one assumption. `at` is an ISO timestamp; show it with `logWhen`. */
export type LogEntry = {
  id: string;
  at: string;
  who: string;
  field: LogField;
  from: number | null;
  to: number;
  text: string;
};
