/** Pure views over the dataset. Every Value screen, and every legacy adapter, reads these. */
import {
  BUDGET, COST_UNIT, HUMAN_MIN, SPEND_LINES, WORKER_IDS,
  type Assumptions, type CostUnit, type WorkerId,
} from './config';
import { roi, type RoiResult } from './engine';
import { money, paybackDay } from './format';
import {
  ACTUAL_SHARE, FORECAST, ITEM_UNITS, WORKERS, exampleRequests, workerById,
  type ExampleRequest, type Forecast, type MockItem, type MockWorker,
} from './mock';
import { PERIODS, scaleMonthly, type PeriodKey } from './periods';

const daysOf = (period: PeriodKey) => PERIODS[period].days;

function monthlyCost(id: WorkerId, a: Assumptions): number {
  const usage = SPEND_LINES.usage.filter((u) => u.workerId === id).reduce((s, u) => s + u.monthly, 0);
  return a.costs[id] + usage;
}

function itemHours(item: MockItem, days: number): number {
  return (scaleMonthly(item.count30, days) * item.minutes) / 60;
}

function workerHours(w: MockWorker, days: number): number {
  return w.items.reduce((s, item) => s + itemHours(item, days), 0);
}

function solve(hours: number, cost: number, a: Assumptions, days: number): RoiResult {
  return roi({ hours, rate: a.rate, cost, hoursPerMonth: a.hoursPerMonth, days, humanMin: HUMAN_MIN });
}

/* ---------- crew and worker ---------- */
export type WorkerValue = RoiResult & {
  id: WorkerId;
  routeId: MockWorker['routeId'];
  name: string;
  initials: string;
  days: number;
  unit: CostUnit;
  /** Conversations, tickets or articles in the period. */
  itemCount: number;
  costPerItem: number;
};

export function workerValue(id: WorkerId, period: PeriodKey, a: Assumptions): WorkerValue {
  const w = workerById(id);
  const days = daysOf(period);
  const result = solve(workerHours(w, days), scaleMonthly(monthlyCost(id, a), days), a, days);
  const itemCount = scaleMonthly(w.base30, days);
  return {
    ...result, id, routeId: w.routeId, name: w.name, initials: w.initials, days, unit: COST_UNIT[id],
    itemCount, costPerItem: itemCount ? result.cost / itemCount : 0,
  };
}

export type CrewValue = RoiResult & {
  period: PeriodKey;
  days: number;
  workers: WorkerValue[];
  /** Requests handled by the workers that handle requests (not articles). */
  requestsHandled: number;
  costPerRequest: number;
};

export function crewValue(period: PeriodKey, a: Assumptions): CrewValue {
  const days = daysOf(period);
  const workers = WORKER_IDS.map((id) => workerValue(id, period, a));
  const hours = workers.reduce((s, w) => s + w.hours, 0);
  const cost = workers.reduce((s, w) => s + w.cost, 0);
  const requestsHandled = workers.filter((w) => w.unit !== 'article').reduce((s, w) => s + w.itemCount, 0);
  return { ...solve(hours, cost, a, days), period, days, workers, requestsHandled, costPerRequest: requestsHandled ? cost / requestsHandled : 0 };
}

/* ---------- kinds of work ---------- */
export type ItemRow = {
  id: string;
  name: string;
  count: number;
  /** "handled", "sorted", "drafted" ... */
  unit: string;
  minutes: number;
  hours: number;
  saved: number;
};

function toRow(item: MockItem, days: number, rate: number): ItemRow {
  const hours = itemHours(item, days);
  return { id: item.id, name: item.name, count: scaleMonthly(item.count30, days), unit: ITEM_UNITS[item.id] ?? '', minutes: item.minutes, hours, saved: hours * rate };
}

export function itemsView(id: WorkerId, period: PeriodKey, a: Assumptions): ItemRow[] {
  const days = daysOf(period);
  return workerById(id).items.map((item) => toRow(item, days, a.rate));
}

export type ItemDetail = { worker: WorkerValue; item: ItemRow; examples: ExampleRequest[] };

export function itemView(id: WorkerId, itemId: string, period: PeriodKey, a: Assumptions): ItemDetail | null {
  const mock = workerById(id).items.find((i) => i.id === itemId);
  if (!mock) return null;
  const item = toRow(mock, daysOf(period), a.rate);
  return { worker: workerValue(id, period, a), item, examples: exampleRequests(id, itemId, item.minutes, a.rate) };
}

export type SourceRow = ItemRow & { workerId: WorkerId; workerName: string; /** 0 to 100, against the biggest row. */ widthPct: number };

/** Where the value came from: the biggest kinds of work across the crew. */
export function sourcesView(period: PeriodKey, a: Assumptions, limit = 8): SourceRow[] {
  const days = daysOf(period);
  const all = WORKERS.flatMap((w) => w.items.map((item) => ({ ...toRow(item, days, a.rate), workerId: w.id, workerName: w.name })));
  const top = all.sort((x, y) => y.hours - x.hours).slice(0, limit);
  const max = top[0]?.hours ?? 0;
  return top.map((row) => ({ ...row, widthPct: max ? (row.hours / max) * 100 : 0 }));
}

/* ---------- spend ---------- */
export type SpendRow = { id: string; workerId: WorkerId; workerName: string; label: string; amount: number; sharePct: number };

export type SpendView = {
  total: number;
  rows: SpendRow[];
  /** One segment per worker for the stacked bar. */
  stack: { workerId: WorkerId; amount: number; widthPct: number }[];
  /** Your team, per request: HUMAN_MIN at the hourly rate. */
  teamPerRequest: number;
  crewPerRequest: number;
};

export function spendView(period: PeriodKey, a: Assumptions): SpendView {
  const days = daysOf(period);
  const crew = crewValue(period, a);
  const plan = SPEND_LINES.plan.map((l) => ({ ...l, monthly: a.costs[l.workerId] }));
  const lines = [...plan, ...SPEND_LINES.usage];
  const total = lines.reduce((s, l) => s + scaleMonthly(l.monthly, days), 0);
  const rows = lines.map((l) => {
    const amount = scaleMonthly(l.monthly, days);
    return { id: l.id, workerId: l.workerId, workerName: workerById(l.workerId).name, label: l.label, amount, sharePct: total ? (amount / total) * 100 : 0 };
  });
  const stack = WORKER_IDS.map((workerId) => {
    const amount = rows.filter((r) => r.workerId === workerId).reduce((s, r) => s + r.amount, 0);
    return { workerId, amount, widthPct: total ? (amount / total) * 100 : 0 };
  });
  return { total, rows, stack, teamPerRequest: crew.humanCostPerRequest, crewPerRequest: crew.costPerRequest };
}

/** The spend rows that belong to one worker. */
export function workerSpendRows(id: WorkerId, period: PeriodKey, a: Assumptions): SpendRow[] {
  return spendView(period, a).rows.filter((r) => r.workerId === id);
}

export type UnitCosts = {
  byWorker: Record<WorkerId, { perItem: number; unit: CostUnit }>;
  team: number;
  crew: number;
};

export function unitCosts(period: PeriodKey, a: Assumptions): UnitCosts {
  const crew = crewValue(period, a);
  const byWorker = Object.fromEntries(crew.workers.map((w) => [w.id, { perItem: w.costPerItem, unit: w.unit }])) as UnitCosts['byWorker'];
  return { byWorker, team: crew.humanCostPerRequest, crew: crew.costPerRequest };
}

export type BudgetView = {
  spend: number;
  budget: number;
  /** Spend / budget. Can pass 1. */
  ratio: number;
  /** The bar fill, 0 to 100. */
  fillPct: number;
  level: 'ok' | 'warn' | 'over';
};

export function budgetView(period: PeriodKey, a: Assumptions): BudgetView {
  const days = daysOf(period);
  const spend = crewValue(period, a).cost;
  const budget = scaleMonthly(BUDGET.monthly, days);
  const ratio = budget ? spend / budget : 0;
  return { spend, budget, ratio, fillPct: Math.min(100, ratio * 100), level: ratio > 1 ? 'over' : ratio >= BUDGET.warnAt ? 'warn' : 'ok' };
}

/* ---------- forecast and chart ---------- */
export type ForecastView = {
  expectedHours: number;
  expectedShare: number;
  actualHours: number;
  actualShare: number;
  /** Signed, unrounded percent against the forecast. */
  diffPct: number;
  /** "+16% vs forecast" */
  pill: string;
  tone: 'ok' | 'warn';
};

/** Null when there is no forecast: the card is hidden. */
export function forecastView(period: PeriodKey, a: Assumptions, forecast: Forecast | null = FORECAST): ForecastView | null {
  if (!forecast) return null;
  const expectedHours = scaleMonthly(forecast.hours30, daysOf(period));
  const actualHours = crewValue(period, a).hours;
  const diffPct = expectedHours ? (actualHours / expectedHours - 1) * 100 : 0;
  const rounded = Math.round(Math.abs(diffPct));
  return {
    expectedHours, expectedShare: forecast.share, actualHours, actualShare: ACTUAL_SHARE, diffPct,
    pill: `${diffPct >= 0 ? '+' : '−'}${rounded}% vs forecast`, tone: diffPct >= 0 ? 'ok' : 'warn',
  };
}

export type ChartSeries = {
  days: number;
  /** Cumulative value, day 0 to day `days`. Linear per day. */
  points: { day: number; value: number }[];
  /** The flat cost line. */
  cost: number;
  maxY: number;
  /** Same day as the strip's payback label; null when not paid back. */
  breakEvenDay: number | null;
  /** Text alternative for the chart. */
  alt: string;
};

export function chartSeries(period: PeriodKey, a: Assumptions): ChartSeries {
  const crew = crewValue(period, a);
  const { days } = crew;
  const perDay = crew.saved / days;
  const points = Array.from({ length: days + 1 }, (_, day) => ({ day, value: perDay * day }));
  const breakEvenDay = paybackDay(crew, days);
  const when = breakEvenDay === null ? 'The crew has not paid for itself in this period.' : `Value reaches the crew cost on day ${breakEvenDay} of ${days}.`;
  return {
    days, points, cost: crew.cost, maxY: Math.max(crew.saved, crew.cost) * 1.08, breakEvenDay,
    alt: `${when} Saved ${money(crew.saved)} against spend ${money(crew.cost)}.`,
  };
}
