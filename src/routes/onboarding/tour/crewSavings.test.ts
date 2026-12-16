import { describe, expect, it } from 'vitest';
import { crewEstimate, crewSavings, formatFte, formatHours, formatMoney, minuteLabel } from './crewSavings';

const expected = [
  { name: 'default', crew: { conc: true, tr: true, sh: true }, hours: '122 hrs', fte: '0.8', month: '$5,596', year: '$67,151', conc: 358, tr: 247, team: 635 },
  { name: 'curator', crew: { conc: true, tr: true, sh: true, kc: true }, hours: '127 hrs', fte: '0.8', month: '$5,861', year: '$70,334', conc: 397, tr: 247, team: 596 },
  { name: 'incident', crew: { conc: true, tr: true, sh: true, ir: true }, hours: '143 hrs', fte: '0.9', month: '$6,562', year: '$78,743', conc: 358, tr: 289, team: 593 },
  { name: 'concierge', crew: { conc: true }, hours: '49 hrs', fte: '0.3', month: '$2,249', year: '$26,993', conc: 358, tr: 0, team: 882 },
];

describe('crewSavings', () => {
  it.each(expected)('$name matches the savings table', (row) => {
    const result = crewSavings(row.crew);
    expect(formatHours(result.hours)).toBe(row.hours);
    expect(formatFte(result.fte)).toBe(row.fte);
    expect(formatMoney(result.monthly)).toBe(row.month);
    expect(formatMoney(result.yearly)).toBe(row.year);
    expect(result.buckets).toEqual({ conc: row.conc, tr: row.tr });
    expect(result.team).toBe(row.team);
  });

  it('keeps access intact in the minute label', () => {
    expect(minuteLabel('Passwords and access')).toBe('Minutes your team spends on one passwords and access');
    expect(minuteLabel('How-to questions')).toBe('Minutes your team spends on one how-to question');
  });
});

describe('crewEstimate', () => {
  it('defaults to the Concierge, Ticket Resolver and Software Handler crew', () => {
    const estimate = crewEstimate();
    expect(formatHours(estimate.hours)).toBe('122 hrs');
    expect(formatFte(estimate.fte)).toBe('0.8');
    expect(formatMoney(estimate.yearly)).toBe('$67,151');
    expect(estimate.requests).toBe(605);
  });
});
