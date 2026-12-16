/**
 * Example analytics for the standalone Studio: the two live Digits in the example crew (Employee Concierge, Ticket Resolver).
 * Usage follows the "Usage V3" Figma (work units, billing period, by Digit, Digit drill-down). Every number is example data.
 */

export type LiveDigit = 'wc' | 'tr';

export const PLAN = { name: 'Pro', period: '21 Nov – 20 Dec 2026', included: 2500 };

/** Days of the current billing period so far (21 Nov to 14 Dec). */
export const DAYS = Array.from({ length: 24 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 10, 21 + i));
  return `${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })}`;
});

/** Work units used per day. Sums to 1,550 (62% of 2,500). */
export const DAILY_UNITS = [78, 83, 63, 38, 38, 68, 88, 70, 65, 80, 33, 40, 83, 63, 75, 70, 68, 43, 35, 70, 78, 63, 80, 78];
export const USED = DAILY_UNITS.reduce((a, b) => a + b, 0);

export function weekly(series: number[]): { label: string; value: number }[] {
  const out: { label: string; value: number }[] = [];
  for (let i = 0; i < series.length; i += 7) out.push({ label: `Week of ${DAYS[i]}`, value: series.slice(i, i + 7).reduce((a, b) => a + b, 0) });
  return out;
}

export interface DigitUsage {
  id: LiveDigit;
  name: string;
  line: string;
  runs: number;
  units: number;
  /** Change against the last period, in percent. */
  delta: number;
  jobs: { name: string; tickets: number; units: number }[];
  skills: { name: string; uses: number; units: number }[];
}

export const DIGIT_USAGE: DigitUsage[] = [
  {
    id: 'wc', name: 'Employee Concierge', line: 'Answers employees in chat before a ticket is raised', runs: 1620, units: 880, delta: 12,
    jobs: [
      { name: 'Answer questions', tickets: 720, units: 396 },
      { name: 'Route requests', tickets: 480, units: 264 },
      { name: 'Hand over to a person', tickets: 260, units: 132 },
      { name: 'Approvals', tickets: 160, units: 88 },
    ],
    skills: [
      { name: 'Search knowledge sources', uses: 1180, units: 352 },
      { name: 'Look up who is asking', uses: 1620, units: 220 },
      { name: 'Raise a ticket', uses: 420, units: 176 },
      { name: 'Ask for approval', uses: 160, units: 132 },
    ],
  },
  {
    id: 'tr', name: 'Ticket Resolver', line: 'Works your ticket queue end to end, following your SOPs', runs: 1040, units: 670, delta: 8,
    jobs: [
      { name: 'Triage', tickets: 420, units: 228 },
      { name: 'Reset password', tickets: 260, units: 188 },
      { name: 'Unlock account', tickets: 210, units: 141 },
      { name: 'Close resolved tickets', tickets: 150, units: 113 },
    ],
    skills: [
      { name: 'Triage tickets', uses: 1040, units: 248 },
      { name: 'Reset password', uses: 260, units: 188 },
      { name: 'Unlock account', uses: 210, units: 134 },
      { name: 'Reply to requesters', uses: 690, units: 100 },
    ],
  },
];

export const usageBand = (pct: number) => (pct >= 100 ? 'limit' : pct >= 80 ? 'high' : 'ok');
