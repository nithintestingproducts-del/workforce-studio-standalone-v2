/** Finance export. Sections: summary, by worker (plus total), by kind of work, assumptions, change log. */
import { HUMAN_MIN, WORKER_IDS, type Assumptions, type LogEntry } from './config';
import { fte as fteText, paybackDay } from './format';
import { workerById } from './mock';
import { PERIODS, type PeriodKey } from './periods';
import { crewValue, itemsView } from './value';

type Cell = string | number | null | undefined;

/** Quote a cell when it holds a comma, a quote or a line break; double any quotes inside. */
export function csvCell(cell: Cell): string {
  if (cell === null || cell === undefined) return '';
  const text = typeof cell === 'number' ? String(Math.round(cell * 100) / 100) : cell;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function csvRow(cells: Cell[]): string {
  return cells.map(csvCell).join(',');
}

export type FinanceCsvInput = {
  period: PeriodKey;
  assumptions: Assumptions;
  log: LogEntry[];
  now?: Date;
};

export const BASIS_NOTE =
  'measured = counted from real requests; assumption = set by you in How we calculate this; placeholder = depends on the plan cost, which is a placeholder until pricing is set';

export function buildFinanceCsv({ period, assumptions: a, log, now = new Date() }: FinanceCsvInput): string {
  const meta = PERIODS[period];
  const crew = crewValue(period, a);
  const day = paybackDay(crew, crew.days);
  const rows: Cell[][] = [
    ['Value report', meta.label],
    ['Generated', now.toISOString()],
    ['Basis', BASIS_NOTE],
    [],
    ['Summary'],
    ['Measure', 'Value', 'Basis'],
    ['Human hours saved', crew.hours, 'measured'],
    ['Full-time people', fteText(crew.fte), 'assumption'],
    ['Saved (USD)', crew.saved, 'assumption'],
    ['Spend (USD)', crew.cost, 'placeholder'],
    ['Net saved (USD)', crew.net, 'placeholder'],
    ['Return on investment (%)', crew.roiPct, 'placeholder'],
    ['Paid for itself (days)', day ?? 'Not paid back yet', 'placeholder'],
    [],
    ['By worker'],
    ['Worker', 'Hours', 'Saved (USD)', 'Spend (USD)', 'Net (USD)', 'ROI (%)', 'Cost per item (USD)', 'Item', 'Basis'],
    ...crew.workers.map((w): Cell[] => [w.name, w.hours, w.saved, w.cost, w.net, w.roiPct, w.costPerItem, w.unit, 'placeholder']),
    ['Crew', crew.hours, crew.saved, crew.cost, crew.net, crew.roiPct, crew.costPerRequest, 'request', 'placeholder'],
    [],
    ['By kind of work'],
    ['Worker', 'Kind of work', 'How many', 'Minutes saved each', 'Hours', 'Saved (USD)', 'Basis'],
    ...WORKER_IDS.flatMap((id) =>
      itemsView(id, period, a).map((i): Cell[] => [workerById(id).name, i.name, i.count, i.minutes, i.hours, i.saved, 'assumption']),
    ),
    [],
    ['Assumptions'],
    ['Assumption', 'Value', 'Basis'],
    ['Hourly cost of your team (USD)', a.rate, 'assumption'],
    ['Hours in a working month', a.hoursPerMonth, 'assumption'],
    ['Minutes your team spends per request', HUMAN_MIN, 'assumption'],
    ...WORKER_IDS.map((id): Cell[] => [`${workerById(id).name} monthly cost (USD)`, a.costs[id], 'placeholder']),
    [],
    ['Change log'],
    ['When', 'Who', 'Change', 'Old value', 'New value'],
    ...log.map((e): Cell[] => [e.at, e.who, e.text, e.from, e.to]),
  ];
  return rows.map(csvRow).join('\r\n');
}
