import { describe, expect, it } from 'vitest';
import { capacitySummary, overview9, summaryLead, type SummaryPart } from './data9';

const text = (parts: SummaryPart[]) => parts.map((p) => (typeof p === 'string' ? p : p.v)).join('');

describe('the overview summary', () => {
  it('reads [when], [who] [what it did], [what that equals], with only the values emphasised', () => {
    const parts = capacitySummary({ periodLabel: 'Last 7 days', who: 'Employee Concierge', hours: 51, fte: 1.3 });
    expect(text(parts)).toBe('In the last 7 days, Employee Concierge has created 51 hrs of digital capacity, the equivalent of 1.3 FTEs.');
    expect(parts.filter((p) => typeof p !== 'string').map((p) => (p as { v: string }).v)).toEqual(['51 hrs', '1.3 FTEs']);
  });

  it('handles one FTE, no capacity yet and a custom range', () => {
    expect(text(capacitySummary({ periodLabel: 'Last 30 days', who: 'your digital workers', plural: true, hours: 40, fte: 1 }))).toContain('have created 40 hrs of digital capacity, the equivalent of 1.0 FTE.');
    expect(text(capacitySummary({ periodLabel: 'Last 7 days', who: 'Ticket Resolver', hours: 0, fte: 0 }))).toBe('In the last 7 days, Ticket Resolver has not created digital capacity yet.');
    expect(summaryLead('Sep 22 – Oct 21, 2026')).toBe('Between Sep 22 and Oct 21, 2026');
  });

  it('every overview leads with one, and none carries an em-dash or a broken number', () => {
    for (const worker of ['crew', 'wc', 'tr', 'sh', 'hh', 'kc', 'mc', 'aa'] as const) {
      for (const period of ['7', '30', '90'] as const) {
        const t = text(overview9({ worker, period, scn: 'live', statusOf: () => 'new' }).summary);
        expect(t).toMatch(/^In the last \d+ days, /);
        expect(t.endsWith('.')).toBe(true);
        for (const bad of ['NaN', 'undefined', 'Infinity', '—']) expect(t).not.toContain(bad);
      }
    }
  });
});
