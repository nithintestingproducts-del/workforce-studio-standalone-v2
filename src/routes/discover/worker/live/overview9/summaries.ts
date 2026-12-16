import { summaryLead, type SummaryPart } from './data9';

/**
 * The summary sentence for the pages that are not a worker's Overview (Monitor, Performance, Improve): the same framework,
 * [when], [who] [what happened], with only the numbers emphasised. Each is built from the numbers its own page shows.
 */
const n = (x: number) => x.toLocaleString('en-US');
const day = (d: Date) => d.toLocaleDateString('en', { month: 'short', day: 'numeric' });

/** Monitor: how much came in during the range, and how much of it needed no person. */
export function monitorSummary(rangeLabel: string, requests: number, autonomous: number): SummaryPart[] {
  const lead = /^last /i.test(rangeLabel) ? summaryLead(rangeLabel) : `In ${rangeLabel.toLowerCase()}`;
  if (requests <= 0) return [`${lead}, no requests have come in to your Digits.`];
  const pct = Math.round((autonomous / requests) * 100);
  return [`${lead}, `, { v: `${n(requests)} ${requests === 1 ? 'request' : 'requests'}` }, ' came in to your Digits and ', { v: `${pct}%` }, ' were handled without a person.'];
}

/** The line under Monitor's sentence: the two ways work was handled. */
export function monitorDetail(autonomous: number, assisted: number, human: number): SummaryPart[] {
  return [{ v: n(autonomous) }, ' handled autonomously · ', { v: n(assisted) }, ' handled with a person\'s help · ', { v: n(human) }, ' by a person alone'];
}

/** Performance: the score the scored items earned across the range. */
export function performanceSummary(from: Date, to: Date, score: number, items: number, needWork: number): SummaryPart[] {
  const parts: SummaryPart[] = [`Between ${day(from)} and ${day(to)}, your Digits scored `, { v: `${score.toFixed(1)} out of 5` }, ' across ', { v: `${n(items)} items` }];
  if (needWork > 0) parts.push(', and ', { v: `${n(needWork)}` }, ` ${needWork === 1 ? 'needs' : 'need'} improvement`);
  parts.push('.');
  return parts;
}

type Fte = [number, number];
const range = ([lo, hi]: Fte) => (lo.toFixed(1) === hi.toFixed(1) ? `${lo.toFixed(1)} FTE` : `${lo.toFixed(1)} to ${hi.toFixed(1)} FTE`);
/** Improve: the fixes still open and what they could give back, and what the live ones already do. */
export function improveSummary(open: number, openFte: Fte, live: number, liveFte: Fte): SummaryPart[] {
  if (open <= 0) return live > 0 ? ['Every fix your Digits found is live, saving ', { v: range(liveFte) }, '.'] : ['Your Digits have no fixes to suggest yet.'];
  const parts: SummaryPart[] = ['Your Digits found ', { v: `${open} ${open === 1 ? 'fix' : 'fixes'}` }, ' that could save ', { v: range(openFte) }];
  if (live > 0) parts.push(`; ${live === 1 ? 'the live one is' : `the ${live} live ones are`} already saving `, { v: range(liveFte) });
  parts.push('.');
  return parts;
}
