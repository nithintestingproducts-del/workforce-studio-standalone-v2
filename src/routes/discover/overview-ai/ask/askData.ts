/* Example data behind the Overview and its answers. Illustrative only. This file is the one source of the week's figures:
   the Overview (data.ts) and the answers (engine.ts) both read WEEK and TREND, so a number can only change in one place. */
import { specView } from '../../../../prototype/lib/economics/spec';
import type { SlaState, TicketRow } from './types';

/* Capacity (hours, FTEs, and how much the Digits did alone) is read from Value, so the Analyse Overview and Value always agree. */
const VALUE = specView('7');
const VALUE_HOURS = Math.round(VALUE.crew.hours);

/** Splits `total` over `weights`, rounding so the parts add up to `total` (largest remainder). */
function spread(weights: number[], total: number): number[] {
  const sumW = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / sumW) * total);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r).forEach(({ i }) => { if (left > 0) { out[i]! += 1; left -= 1; } });
  return out;
}

/** Value's days run Monday to Sunday; the 14 days below start on a Saturday (24 Oct). */
const SAT_FIRST = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const dayWeights = SAT_FIRST.map((d) => VALUE.capacitySeries.find((p) => p.label === d)?.total ?? 1);
/** The week before is this week less Value's change for the period. */
const PRIOR_HOURS = Math.round(VALUE_HOURS / (1 + VALUE.crew.deltaPct / 100));

/** The last 14 days, ending today (Friday 6 Nov): the 7 days before (24 to 30 Oct), then this week (31 Oct to 6 Nov).
    The Overview's sparklines and the answers' charts use this window, so a card's change can be read off its own line. */
export const DAYS = ['24 Oct', '25 Oct', '26 Oct', '27 Oct', '28 Oct', '29 Oct', '30 Oct', '31 Oct', '1 Nov', '2 Nov', '3 Nov', '4 Nov', '5 Nov', '6 Nov'];

export const TREND = {
  /** Software install moved from Auto to Suggest on 31 Oct, hence the step down. */
  solved: [56, 55, 54, 56, 55, 55, 55.4, 43, 42, 41, 42, 43, 42, 41],
  sla: [94, 93, 93, 94, 93, 92, 92.7, 92, 92, 91, 91, 90, 91, 90],
  csat: [80, 81, 82, 80, 81, 82, 81.7, 82, 83, 84, 82, 83, 84, 83],
  mttrDigits: [2.6, 2.5, 2.4, 2.6, 2.5, 2.5, 2.4, 2.3, 2.2, 2.1, 2.1, 2.0, 2.0, 2.0],
  mttrHumans: [7.9, 8.1, 7.7, 7.8, 7.6, 7.9, 7.6, 7.6, 7.5, 7.4, 7.6, 7.5, 7.4, 7.5],
  /** Requests created per day, all channels. This week adds up to 456. */
  volume: [41, 36, 70, 75, 73, 68, 71, 44, 38, 72, 80, 78, 70, 74],
  /** Hours the Digits gave back per day, from Value. This week adds up to the Summary's hours. */
  hours: [...spread(dayWeights, PRIOR_HOURS), ...spread(dayWeights, VALUE_HOURS)],
};

const sum = (s: number[]) => s.reduce((a, b) => a + b, 0);
const mean = (s: number[]) => sum(s) / s.length;
const r1 = (n: number) => Math.round(n * 10) / 10;
const now = (s: number[]) => s.slice(-7);
const before = (s: number[]) => s.slice(-14, -7);

const solvedNow = r1(mean(now(TREND.solved)));
const solvedBefore = r1(mean(before(TREND.solved)));
const digitsNow = r1(mean(now(TREND.mttrDigits)));
const digitsBefore = r1(mean(before(TREND.mttrDigits)));
const humansNow = r1(mean(now(TREND.mttrHumans)));
const humansBefore = r1(mean(before(TREND.mttrHumans)));
const requests = sum(now(TREND.volume));
const solvedCount = Math.round((requests * solvedNow) / 100);

/** MTTR across all tickets: the Digits' time and the Humans' time, weighted by how many each resolved. */
const blended = (solvedPct: number, digits: number, humans: number) => r1((solvedPct / 100) * digits + (1 - solvedPct / 100) * humans);
export const MTTR_ALL = TREND.solved.map((s, i) => blended(s, TREND.mttrDigits[i]!, TREND.mttrHumans[i]!));

/** This week against the 7 days before. Every figure the Overview and the answers quote comes from here. */
export const WEEK = {
  requests,
  solved: { now: solvedNow, before: solvedBefore, count: solvedCount, handedOff: requests - solvedCount, target: 35 },
  sla: { now: r1(mean(now(TREND.sla))), before: r1(mean(before(TREND.sla))), target: 95 },
  csat: { now: r1(mean(now(TREND.csat))), before: r1(mean(before(TREND.csat))), responses: 24 },
  mttr: {
    now: blended(solvedNow, digitsNow, humansNow), before: blended(solvedBefore, digitsBefore, humansBefore),
    digits: digitsNow, digitsBefore, humans: humansNow,
  },
  /** Hours given back: from requests the Digits solved alone, plus time saved helping Humans with the rest. */
  hours: { total: sum(now(TREND.hours)), solo: Math.round(VALUE.digitsAlone.hours), assist: sum(now(TREND.hours)) - Math.round(VALUE.digitsAlone.hours), fte: r1(VALUE.fte) },
};

/** The difference between two figures, to one decimal place. */
export const diff = (a: number, b: number) => r1(Math.abs(a - b));

/** Where the 264 requests the Digits did not solve this week went instead (456 in, 192 solved). */
export const HANDOFFS = [
  { label: 'Software install', value: 84, note: 'moved to Suggest on 31 Oct' },
  { label: 'VPN access', value: 66, note: 'no SOP matched' },
  { label: 'Hardware request', value: 54, note: 'needs a Human by policy' },
  { label: 'Password reset', value: 36, note: 'MFA device missing' },
  { label: 'Other', value: 24 },
];

/** The 10 tickets past SLA, by the group that holds them. */
export const BREACH_BY_GROUP = [
  { label: 'Network', value: 4, note: '2 with no owner' },
  { label: 'Identity and access', value: 3, note: '1 with no owner' },
  { label: 'Hardware', value: 2, note: '1 with no owner' },
  { label: 'End user support', value: 1 },
];

export const CSAT_BY_WORKER = [
  { label: 'Employee Concierge', value: 88, note: '11 responses' },
  { label: 'Ticket Resolver', value: 84, note: '6 responses' },
  { label: 'Humans', value: 74, note: '7 responses' },
];

export const MTTR_BY_CATEGORY = {
  x: ['Password reset', 'Access request', 'Software install', 'Hardware'],
  digits: [0.2, 1.1, 1.4, 4.8],
  humans: [3.1, 8.4, 6.2, 11.9],
};

export const CATEGORIES = [
  { label: 'Software install', value: 118, note: '24% of requests' },
  { label: 'Access request', value: 96 },
  { label: 'Password reset', value: 81 },
  { label: 'Hardware request', value: 64 },
  { label: 'VPN and network', value: 58 },
  { label: 'Other', value: 39 },
];

/* ---------- Open, Urgent tickets: 398 across all workspaces ---------- */

const SUBJECTS: { subject: string; type: TicketRow['type']; group: string }[] = [
  { subject: 'Twilio Maintenance - Multiple Destination SMS and MMS Carrier Partner Maintenance', type: 'Incident', group: 'Messaging' },
  { subject: 'VPN drops every 10 minutes for the Bangalore office', type: 'Incident', group: 'Network' },
  { subject: 'Cannot sign in to Okta after the MFA reset', type: 'Incident', group: 'Identity and access' },
  { subject: 'Payroll portal returns 502 for all of Finance', type: 'Incident', group: 'Business apps' },
  { subject: 'CFO laptop will not boot after the BIOS update', type: 'Incident', group: 'Hardware' },
  { subject: 'Access to the Salesforce production org for the new AE hires', type: 'Service request', group: 'Identity and access' },
  { subject: 'Zoom Rooms in floor 4 show no video input', type: 'Incident', group: 'End user support' },
  { subject: 'Shared mailbox for Support stopped receiving email', type: 'Incident', group: 'Messaging' },
];
const PEOPLE = ['Priya Nair', 'Marcus Lee', 'Sofia Alvarez', 'Daniel Okafor', 'Hannah Kim', 'Arjun Mehta', 'Elena Rossi', 'Tom Becker'];
const AGENTS = ['Rahul Iyer', 'Grace Chen', 'Ticket Resolver'];

function slaFor(i: number): { sla: SlaState; slaText: string } {
  if (i % 9 === 4) return { sla: 'breached', slaText: 'Overdue 3h' };
  if (i % 9 === 7) return { sla: 'breached', slaText: 'Overdue 40m' };
  if (i % 4 === 1) return { sla: 'due', slaText: `Due in ${1 + (i % 3)}h` };
  return { sla: 'ok', slaText: `Due in ${4 + (i % 5)}h` };
}

/** Deterministic, so every review sees the same rows. Twilio notices make up most of the list, as they do in the real queue. */
function makeTicket(i: number): TicketRow {
  const pick = i % 5 < 3 ? SUBJECTS[0]! : SUBJECTS[1 + (i % (SUBJECTS.length - 1))]!;
  const twilio = pick === SUBJECTS[0];
  const date = 10 - (i % 10);
  return {
    id: 5153930 - i * 3 - (i % 2),
    subject: twilio ? `${pick.subject} - ${date} November 2026` : pick.subject,
    type: pick.type,
    group: pick.group,
    requester: twilio ? 'Twilio Status' : PEOPLE[i % PEOPLE.length]!,
    assignee: i % 5 === 3 ? AGENTS[i % AGENTS.length]! : 'Unassigned',
    age: i < 6 ? `${(i + 1) * 4}m` : i < 40 ? `${Math.floor(i / 6)}h` : `${Math.floor(i / 30)}d`,
    ...slaFor(i),
  };
}

export const URGENT_TOTAL = 398;
export const URGENT: TicketRow[] = Array.from({ length: URGENT_TOTAL }, (_, i) => makeTicket(i));

export const URGENT_FACTS = {
  unassigned: URGENT.filter((t) => t.assignee === 'Unassigned').length,
  breached: URGENT.filter((t) => t.sla === 'breached').length,
  twilio: URGENT.filter((t) => t.requester === 'Twilio Status').length,
};

export const URGENT_BY_GROUP = Object.entries(
  URGENT.reduce<Record<string, number>>((acc, t) => ({ ...acc, [t.group]: (acc[t.group] ?? 0) + 1 }), {}),
)
  .map(([label, value]) => ({ label, value }))
  .sort((a, b) => b.value - a.value);

/** The 10 tickets handed to a Human that are past SLA (the Overview's status line). 4 have no owner. */
export const BREACHED: TicketRow[] = [
  { id: 5152210, subject: 'VPN drops every 10 minutes for the Bangalore office', type: 'Incident', group: 'Network', requester: 'Arjun Mehta', assignee: 'Unassigned', age: '2d', sla: 'breached', slaText: 'Overdue 1d' },
  { id: 5152388, subject: 'Wi-Fi in the London office keeps asking for the password', type: 'Incident', group: 'Network', requester: 'Elena Rossi', assignee: 'Unassigned', age: '1d', sla: 'breached', slaText: 'Overdue 9h' },
  { id: 5152471, subject: 'Cannot sign in to Okta after the MFA reset', type: 'Incident', group: 'Identity and access', requester: 'Hannah Kim', assignee: 'Unassigned', age: '1d', sla: 'breached', slaText: 'Overdue 7h' },
  { id: 5152502, subject: 'Replacement charger for a MacBook Pro 16', type: 'Service request', group: 'Hardware', requester: 'Tom Becker', assignee: 'Unassigned', age: '1d', sla: 'breached', slaText: 'Overdue 6h' },
  { id: 5152517, subject: 'Firewall rule for the new analytics vendor', type: 'Service request', group: 'Network', requester: 'Daniel Okafor', assignee: 'Rahul Iyer', age: '20h', sla: 'breached', slaText: 'Overdue 5h' },
  { id: 5152560, subject: 'Access to the Salesforce production org for the new AE hires', type: 'Service request', group: 'Identity and access', requester: 'Sofia Alvarez', assignee: 'Grace Chen', age: '18h', sla: 'breached', slaText: 'Overdue 4h' },
  { id: 5152613, subject: 'Office printer on floor 3 jams on every job', type: 'Incident', group: 'Hardware', requester: 'Marcus Lee', assignee: 'Rahul Iyer', age: '16h', sla: 'breached', slaText: 'Overdue 3h' },
  { id: 5152640, subject: 'Site to site tunnel to the Austin DC is flapping', type: 'Incident', group: 'Network', requester: 'Priya Nair', assignee: 'Rahul Iyer', age: '12h', sla: 'breached', slaText: 'Overdue 2h' },
  { id: 5152702, subject: 'Shared drive permissions for the Legal team', type: 'Service request', group: 'Identity and access', requester: 'Elena Rossi', assignee: 'Grace Chen', age: '10h', sla: 'breached', slaText: 'Overdue 1h' },
  { id: 5152745, subject: 'Zoom Rooms in floor 4 show no video input', type: 'Incident', group: 'End user support', requester: 'Hannah Kim', assignee: 'Grace Chen', age: '8h', sla: 'breached', slaText: 'Overdue 25m' },
];
