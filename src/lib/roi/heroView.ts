/** Pure builders for the value hero: plain strings in, plain strings out. No React. */
import type { Assumptions, CostUnit } from './config';
import { fte as fmtFte, money, num, paybackLabel, pct } from './format';
import { PERIODS } from './periods';
import type { ScenarioRun } from './scenarios';
import type { CrewValue, SpendRow, SpendView, WorkerValue } from './value';

export type HeroFact = { figure: string; animateTo?: number; caption: string; accent: 'gradient' | 'ink' | 'money' };

export type LedgerRow = { label: string; caption: string; value: string; rank: 'row' | 'sum' };

export type HeroMeta = { roi: string; payback: string };

export type HeroView = {
  label: string;
  /** The headline numbers, left to right: hours, then the human translation (people, FTE). */
  facts: HeroFact[];
  ledger: LedgerRow[];
  /** The slim line under the card. Absent on Home and on estimates. */
  meta?: HeroMeta;
  estimate?: boolean;
};

/** "conversation" to "conversations". Every unit in COST_UNIT is a regular noun. */
export function pluralUnit(unit: CostUnit): string {
  return `${unit}s`;
}

/** The unit as it reads next to a count: a count that rounds to 1 is singular, anything else plural. */
export function countedUnit(count: number, unit: CostUnit): string {
  return Math.round(count) === 1 ? unit : pluralUnit(unit);
}

/**
 * Says what the spend is made of, from the rows themselves.
 * One row: its bare label. Several: one clause per label, "<label>s for N workers".
 */
function costCaption(rows: SpendRow[]): string {
  if (rows.length === 1) return rows[0].label;
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.label, (counts.get(r.label) ?? 0) + 1);
  return [...counts]
    .map(([label, n]) => `${label}${n > 1 ? 's' : ''} for ${n} ${n === 1 ? 'worker' : 'workers'}`)
    .join(', ');
}

const hoursFact = (hours: number, caption: string): HeroFact => ({
  figure: `${num(hours)} hrs`, animateTo: hours, caption, accent: 'gradient',
});

const fteFact = (fte: number, span: string): HeroFact => ({
  figure: `${fmtFte(fte)} FTE`,
  caption: `about the same as ${fmtFte(fte)} full-time people working for ${span}`,
  accent: 'ink',
});

const timeSavedRow = (hours: number, saved: number, a: Pick<Assumptions, 'rate'>): LedgerRow => ({
  label: "Your team's time saved", caption: `${num(hours)} hours at ${money(a.rate)} an hour`, value: money(saved), rank: 'row',
});

/** The span words for a period length in days (a WorkerValue carries days, not the period key). */
const spanOfDays = (days: number): string =>
  (Object.values(PERIODS).find((p) => p.days === days) ?? PERIODS['30']).span;

const metaOf = (r: { roiPct: number; paybackDays: number; saved: number; cost: number }, days: number): HeroMeta => ({
  roi: `${pct(r.roiPct)} return on investment`,
  payback: paybackLabel(r, days),
});

export function crewHero(crew: CrewValue, a: Assumptions, spend: SpendView): HeroView {
  return {
    label: 'What your crew saved',
    facts: [
      hoursFact(crew.hours, 'your team got back to spend on other work'),
      fteFact(crew.fte, PERIODS[crew.period].span),
    ],
    ledger: [
      timeSavedRow(crew.hours, crew.saved, a),
      { label: 'What the crew costed', caption: costCaption(spend.rows), value: money(crew.cost), rank: 'row' },
      { label: 'Saved', caption: 'after paying for the crew', value: money(crew.net), rank: 'sum' },
    ],
    meta: metaOf(crew, crew.days),
  };
}

export function workerHero(worker: WorkerValue, a: Assumptions, rows: SpendRow[]): HeroView {
  return {
    label: `What ${worker.name} saved`,
    facts: [
      hoursFact(worker.hours, 'this worker got back for your team'),
      fteFact(worker.fte, spanOfDays(worker.days)),
    ],
    ledger: [
      timeSavedRow(worker.hours, worker.saved, a),
      { label: 'What it costed', caption: costCaption(rows), value: money(worker.cost), rank: 'row' },
      { label: 'Saved', caption: 'after paying for this worker', value: money(worker.net), rank: 'sum' },
    ],
    meta: metaOf(worker, worker.days),
  };
}

/** What the ROI calculator hands the hero: one run of the scenario engine, plus the hourly rate. */
export type CalcHeroInput = {
  run: Pick<ScenarioRun, 'hours' | 'fte' | 'saved' | 'cost' | 'net' | 'roiPct' | 'paybackDays'>;
  rate: number;
};

/** Payback is read over a year here: the calculator asks "how soon", not "inside this month". */
const CALC_PAYBACK_DAYS = 365;

export function calcHero({ run, rate }: CalcHeroInput): HeroView {
  return {
    label: 'What your crew could save',
    estimate: true,
    facts: [
      hoursFact(run.hours, 'your team would get back every month'),
      fteFact(run.fte, PERIODS['30'].span),
    ],
    ledger: [
      timeSavedRow(run.hours, run.saved, { rate }),
      { label: 'What the crew costs', caption: 'A placeholder until your plan is set', value: money(run.cost), rank: 'row' },
      { label: 'Saved', caption: 'after paying for the crew', value: money(run.net), rank: 'sum' },
    ],
    meta: metaOf(run, CALC_PAYBACK_DAYS),
  };
}
