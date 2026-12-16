import { describe, expect, it } from 'vitest';
import { DEFAULT_ASSUMPTIONS, type LogEntry } from './config';
import { buildFinanceCsv, csvCell, csvRow } from './exportCsv';

const now = new Date('2026-10-08T10:00:00.000Z');
const log: LogEntry[] = [
  { id: 'a', at: '2026-10-08T09:12:00.000Z', who: 'Nithin', field: 'rate', from: 42, to: 46, text: 'Set hourly cost to $46 (was $42)' },
  { id: 'b', at: '2026-09-24T10:00:00.000Z', who: 'Nithin', field: 'cost.conc', from: 2400, to: 2500, text: 'Set Employee Concierge monthly cost to $2,500 (was $2,400)' },
];

const csv = buildFinanceCsv({ period: '30', assumptions: DEFAULT_ASSUMPTIONS, log, now });
const lines = csv.split('\r\n');
const section = (title: string) => {
  const start = lines.indexOf(title);
  expect(start).toBeGreaterThanOrEqual(0);
  const end = lines.indexOf('', start);
  return lines.slice(start + 1, end === -1 ? undefined : end);
};

describe('csvCell', () => {
  it('leaves plain text alone', () => {
    expect(csvCell('Ticket Resolver')).toBe('Ticket Resolver');
  });
  it('quotes commas, line breaks and quotes, and doubles inner quotes', () => {
    expect(csvCell('a, b')).toBe('"a, b"');
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });
  it('writes numbers to 2 decimals without separators, and empty for null', () => {
    expect(csvCell(22402)).toBe('22402');
    expect(csvCell(339.2549)).toBe('339.25');
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });
  it('joins a row', () => {
    expect(csvRow(['a', 'b,c', 1, null])).toBe('a,"b,c",1,');
  });
});

describe('buildFinanceCsv', () => {
  it('opens with the report, the period, the time and what the basis words mean', () => {
    expect(lines.slice(0, 3)).toEqual([
      'Value report,Last 30 days',
      'Generated,2026-10-08T10:00:00.000Z',
      expect.stringMatching(/^Basis,"?measured = counted/),
    ]);
  });

  it('has the five sections in order', () => {
    const titles = ['Summary', 'By worker', 'By kind of work', 'Assumptions', 'Change log'].map((t) => lines.indexOf(t));
    expect(titles.every((i) => i >= 0)).toBe(true);
    expect([...titles].sort((a, b) => a - b)).toEqual(titles);
  });

  it('summary: the crew figures with a basis for each', () => {
    expect(section('Summary')).toEqual([
      'Measure,Value,Basis',
      'Human hours saved,487,measured',
      'Full-time people,3.0,assumption',
      'Saved (USD),22402,assumption',
      'Spend (USD),5100,placeholder',
      'Net saved (USD),17302,placeholder',
      'Return on investment (%),339.25,placeholder',
      'Paid for itself (days),7,placeholder',
    ]);
  });

  it('by worker: one row each plus the crew total', () => {
    const rows = section('By worker');
    expect(rows[0]).toBe('Worker,Hours,Saved (USD),Spend (USD),Net (USD),ROI (%),Cost per item (USD),Item,Basis');
    expect(rows[1]).toBe('Employee Concierge,219,10074,2400,7674,319.75,1.69,conversation,placeholder');
    expect(rows[2]).toBe('Ticket Resolver,204,9384,1800,7584,421.33,1.45,ticket,placeholder');
    expect(rows[3]).toBe('Knowledge Curator,64,2944,900,2044,227.11,23.68,article,placeholder');
    expect(rows[4]).toBe('Crew,487,22402,5100,17302,339.25,1.92,request,placeholder');
    expect(rows).toHaveLength(5);
  });

  it('by kind of work: every kind of work, 11 rows', () => {
    const rows = section('By kind of work');
    expect(rows).toHaveLength(12);
    expect(rows[1]).toBe('Employee Concierge,How-to questions,480,12,96,4416,assumption');
  });

  it('assumptions: rate, hours, minutes and each plan cost, marked as placeholders', () => {
    expect(section('Assumptions')).toEqual([
      'Assumption,Value,Basis',
      'Hourly cost of your team (USD),46,assumption',
      'Hours in a working month,160,assumption',
      'Minutes your team spends per request,12,assumption',
      'Employee Concierge monthly cost (USD),2400,placeholder',
      'Ticket Resolver monthly cost (USD),1800,placeholder',
      'Knowledge Curator monthly cost (USD),900,placeholder',
    ]);
  });

  it('change log: old and new values, with commas in the text quoted', () => {
    expect(section('Change log')).toEqual([
      'When,Who,Change,Old value,New value',
      '2026-10-08T09:12:00.000Z,Nithin,Set hourly cost to $46 (was $42),42,46',
      '2026-09-24T10:00:00.000Z,Nithin,"Set Employee Concierge monthly cost to $2,500 (was $2,400)",2400,2500',
    ]);
  });

  it('follows the period: 7 days has the 7-day spend', () => {
    const seven = buildFinanceCsv({ period: '7', assumptions: DEFAULT_ASSUMPTIONS, log: [], now });
    expect(seven).toContain('Value report,Last 7 days');
    expect(seven).toContain('Spend (USD),1190,placeholder');
    expect(seven).toContain('Paid for itself (days),2,placeholder');
  });

  it('says Not paid back yet when it did not', () => {
    const poor = buildFinanceCsv({ period: '30', assumptions: { ...DEFAULT_ASSUMPTIONS, rate: 1 }, log: [], now });
    expect(poor).toContain('Paid for itself (days),Not paid back yet,placeholder');
  });
});
