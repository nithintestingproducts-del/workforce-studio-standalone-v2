/* Example data for the Live Overview. Illustrative figures for our crew; nothing here comes from a workspace.
   Written for a service desk manager or a CIO: is it safe (SLA), is it working (Digits solving, time to resolve),
   are people happy (CSAT), and what needs a decision now.
   Every figure is read from ask/askData.ts (WEEK, TREND, BREACHED), the same source the Ask answers use. */
import { BREACHED, MTTR_ALL, TREND, WEEK, diff } from './ask/askData';

/** When the figures were last refreshed. The answers quote the same time. */
export const UPDATED = '2:14 PM';

/** The status line under the greeting. Each fact opens the answer that lists the tickets behind it. */
export const STATUS = {
  pastSla: BREACHED.length,
  noOwner: BREACHED.filter((t) => t.assignee === 'Unassigned').length,
};

/** The Summary card: what the Digits gave back this week. The same 7 days as This week below it. */
export const SUMMARY = {
  /** Opens the headline, so the range reads as part of the sentence. */
  lead: 'In the last 7 days,',
  hours: WEEK.hours.total,
  fte: WEEK.hours.fte,
  soloHours: WEEK.hours.solo,
  assistHours: WEEK.hours.assist,
  solved: WEEK.solved.count,
  handedOff: WEEK.solved.handedOff,
};

/** "View all" under Improve opens Improve on the Automation Architect tab. */
export const ARCHITECT_HREF = '/discover/improve?agent=aa';

/** An item either opens a page (`to`) or asks Concierge for the list behind it (`ask`). */
export type Attention = {
  id: string; title: string; detail: string; badge: string; tone: 'danger' | 'info';
  icon: 'clock' | 'bolt' | 'doc' | 'user'; to?: string; ask?: string; hours?: number;
};

/** Act now: the one risk to today's service. It opens the tickets behind it. The 4 with no owner are among the 10. */
export const ACT_NOW: Attention[] = [
  { id: 'sla', title: `${STATUS.pastSla} tickets past SLA`, detail: `${STATUS.noOwner} unassigned · Network holds 4`, badge: '1 day over', tone: 'danger', icon: 'clock', ask: 'Show tickets past SLA' },
];

/** Improve: the two decisions Automation Architect is waiting on. Each badge is the capacity acting on it would create. */
export const IMPROVE: Attention[] = [
  { id: 'auto', title: '3 intents ready for Auto approval', detail: 'Leave request, Service outage, Software install', badge: '+5 hrs a week', hours: 5, tone: 'info', icon: 'bolt', to: ARCHITECT_HREF },
  { id: 'flow', title: '2 workflow fixes to review', detail: 'Password reset, Access request', badge: '+2 hrs a week', hours: 2, tone: 'info', icon: 'bolt', to: ARCHITECT_HREF },
];

/** The payoff of acting on every Improve item, shown on the right of its heading. */
export const IMPROVE_HOURS = IMPROVE.reduce((total, item) => total + (item.hours ?? 0), 0);

/** `good` says whether the change is good news: true is green, false is amber, null is neutral. The sparkline is always grey
    and covers the same two weeks the change compares, so the line and the change always agree. */
/** `delta` and `points` are left out when there is no earlier figure to compare with. */
export type Metric = { id: string; label: string; value: string; delta?: string; up?: boolean; good?: boolean | null; foot: string; /** Shown small after the value, for figures that are not a percentage (hrs, tickets, / 5). */ unit?: string; points?: number[] };

const { solved, sla, csat, mttr } = WEEK;

export const METRICS: Metric[] = [
  {
    id: 'solved', label: 'Solved by Digits', value: `${Math.round(solved.now)}%`, delta: `${diff(solved.now, solved.before)} pts`,
    up: solved.now > solved.before, good: solved.now >= solved.before,
    foot: solved.now >= solved.target ? `Still above ${solved.target}% target` : `Under ${solved.target}% target`, points: TREND.solved,
  },
  {
    id: 'sla', label: 'SLA met', value: `${Math.round(sla.now)}%`, delta: `${diff(sla.now, sla.before)} pts`,
    up: sla.now > sla.before, good: sla.now >= sla.before,
    foot: sla.now >= sla.target ? `Above ${sla.target}% target` : `${Math.round(sla.target - sla.now)} pts under ${sla.target}% target`, points: TREND.sla,
  },
  {
    id: 'csat', label: 'CSAT', value: `${Math.round(csat.now)}%`, delta: `${diff(csat.now, csat.before)} pts`,
    up: csat.now > csat.before, good: csat.now >= csat.before, foot: `${csat.responses} responses`, points: TREND.csat,
  },
  {
    id: 'mttr', label: 'MTTR', value: `${mttr.now} hrs`, delta: `${diff(mttr.now, mttr.before)} hrs`,
    up: mttr.now > mttr.before, good: mttr.now <= mttr.before, foot: `Digits ${mttr.digits} · Humans ${mttr.humans} hrs`, points: MTTR_ALL,
  },
];

/* ---------- This week, split by who did the work ---------- */

const total = (s: number[]) => s.reduce((a, b) => a + b, 0);
const avg = (s: number[]) => total(s) / s.length;
const thisWeek = (s: number[]) => s.slice(-7);
const weekBefore = (s: number[]) => s.slice(-14, -7);
const one = (n: number) => Math.round(n * 10) / 10;
const arrow = (d: number) => ({ up: d > 0, good: d >= 0 });

/** Hours saved: Digit Workers on their own, and Digit Workers helping human agents. Same split as the Summary. */
const hoursCard = (id: string, label: string, hoursNow: number): Metric => {
  const share = hoursNow / SUMMARY.hours;
  const points = TREND.hours.map((h) => h * share);
  const d = hoursNow - total(weekBefore(points));
  return { id, label, value: String(hoursNow), unit: 'hrs', delta: `${Math.abs(Math.round(d))} hrs`, ...arrow(d), foot: '', points };
};

/* Tickets that met their SLA. Every miss this week sits with tickets handed to a Human, so the Digits' own tickets all met it. */
const requestsBefore = total(weekBefore(TREND.volume));
const dwTickets = { now: WEEK.solved.count, before: Math.round((requestsBefore * WEEK.solved.before) / 100) };
const misses = { now: Math.round((WEEK.requests * (100 - WEEK.sla.now)) / 100), before: Math.round((requestsBefore * (100 - WEEK.sla.before)) / 100) };
const humanTickets = { now: WEEK.requests - dwTickets.now - misses.now, before: requestsBefore - dwTickets.before - misses.before };
const dwDaily = TREND.volume.map((v, i) => (v * TREND.solved[i]!) / 100);
const humanDaily = TREND.volume.map((v, i) => v - dwDaily[i]! - (v * (100 - TREND.sla[i]!)) / 100);

const slaCard = (now: number, before: number, points: number[]): Metric => ({
  id: 'sla', label: 'SLA met', value: String(now), unit: 'tickets', delta: `${Math.abs(now - before)} tickets`, ...arrow(now - before), foot: '', points,
});

/** ESAT is the average rating out of 5. Digit Workers rate a little above the blend, Humans a little below. */
const esatCard = (offset: number): Metric => {
  const points = TREND.csat.map((c) => c / 20 + offset);
  const d = avg(thisWeek(points)) - avg(weekBefore(points));
  return { id: 'esat', label: 'ESAT', value: one(avg(thisWeek(points))).toFixed(1), unit: '/ 5', delta: one(Math.abs(d)).toFixed(1), ...arrow(d), foot: '', points };
};

const mttrCard = (now: number, before: number, points: number[]): Metric => ({
  id: 'mttr', label: 'MTTR', value: String(now), unit: 'hrs', delta: `${diff(now, before)} hrs`, up: now > before, good: now <= before, foot: '', points,
});

/** This week by Digit Workers: the same four cards as Humans, in hours and counts, not percentages. */
export const DW_METRICS: Metric[] = [
  hoursCard('solved', 'Solved by Digits', SUMMARY.soloHours),
  slaCard(dwTickets.now, dwTickets.before, dwDaily),
  esatCard(0.25),
  mttrCard(WEEK.mttr.digits, WEEK.mttr.digitsBefore, TREND.mttrDigits),
];

/** This week by Humans. */
export const HUMAN_METRICS: Metric[] = [
  hoursCard('solved', 'Solved by Humans', SUMMARY.assistHours),
  slaCard(humanTickets.now, humanTickets.before, humanDaily),
  esatCard(-0.15),
  mttrCard(WEEK.mttr.humans, one(avg(weekBefore(TREND.mttrHumans))), TREND.mttrHumans),
];

/** Who the page greets. The prototype fixes the greeting so every review sees the same page, whatever the time. */
export const VIEWER = { greeting: 'Good afternoon', name: 'Tinoop' };
