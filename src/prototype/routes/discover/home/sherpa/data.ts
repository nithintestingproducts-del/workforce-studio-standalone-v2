/*
  Example data for the Sherpa overview (Acme). Components never read this directly:
  SherpaOverview and replies.tsx take it from here so an API can replace it later.
  Only workers that exist in the prototype appear. Concierge is counted in conversations,
  never in deflection or routing.
*/
import type { SpriteCrop } from '../../../onboarding/data';
import { workers } from '../../../onboarding/data';


export type Tile = {
  id: string;
  label: string;
  value: string;
  change: string;
  dir: 'up' | 'down';
  basis: string;
  ask: string;
  series: number[];
};

export const GREETING = {
  name: 'Tinoop',
  health: 72,
  healthLabel: 'Watch',
  needYou: 2,
  waitingOnHumans: 10,
  solvedPct: 42,
};

export const TILES: Tile[] = [
  { id: 'conv', label: 'Conversations', value: '76', change: '74%', dir: 'down', basis: 'last 7 days', ask: 'How many conversations did we get this week?', series: [8, 9, 10, 9, 6, 5, 9, 7, 5, 3, 3, 3, 3, 3] },
  { id: 'solved', label: 'Solved by digit workers', value: '42%', change: '13.2 pts', dir: 'down', basis: 'target 35%', ask: 'Why did the solved rate drop?', series: [10, 9.4, 9.8, 9.8, 9.2, 8.8, 8, 7.8, 6, 2] },
  { id: 'csat', label: 'CSAT', value: '83%', change: '1.9 pts', dir: 'up', basis: '24 responses', ask: 'How is CSAT trending?', series: [2, 5, 6, 6.5, 6, 5, 6, 6.2, 6.2, 10] },
  { id: 'human', label: 'Handed to a Human', value: '46%', change: '1.4 pts', dir: 'up', basis: '10 open now', ask: 'Which tickets are past SLA?', series: [2, 6, 4, 3.8, 3.5, 6, 7.4, 6.5, 6.2, 9.5] },
];

export type CrewWindow = 'hour' | 'day';
export const CREW_WINDOWS: { id: CrewWindow; label: string }[] = [
  { id: 'hour', label: '1 hour' },
  { id: 'day', label: '1 day' },
];

export type CrewRow = { id: string; name: string; crop: SpriteCrop; status: 'running' | 'idle'; handled: Record<CrewWindow, number>; href: string };

const cropOf = (id: string) => workers.find((w) => w.id === id)!.crop;

/** Software Handler has no icon of its own in the roster sprite yet; it borrows the shield-check cell. */
const SOFTWARE_CROP: SpriteCrop = { ...cropOf('hardware'), top: '-187.59%' };

/** Crew health: is each worker running or idle, and how much it handled in each window. Icons are the ones in the Crews sidebar. */
export const CREW: CrewRow[] = [
  { id: 'conc', name: 'Employee Concierge', crop: cropOf('concierge'), status: 'running', handled: { hour: 1, day: 3 }, href: '/discover/agents/concierge/overview' },
  { id: 'tr', name: 'Ticket Resolver', crop: cropOf('resolver'), status: 'running', handled: { hour: 1, day: 3 }, href: '/discover/agents/resolver/overview' },
  { id: 'sh', name: 'Software Handler', crop: SOFTWARE_CROP, status: 'running', handled: { hour: 1, day: 2 }, href: '/discover/roster' },
  { id: 'kc', name: 'Knowledge Curator', crop: cropOf('curator'), status: 'idle', handled: { hour: 0, day: 0 }, href: '/discover/agents/curator/overview' },
];

/** Where the 76 conversations ended. Slot is the chart step (1 darkest). */
export const SPLIT = [
  { id: 'solved', label: 'Solved by a worker', pct: 42, slot: 1 },
  { id: 'passed', label: 'Passed to another worker', pct: 8, slot: 2 },
  { id: 'human', label: 'Handed to a Human', pct: 46, slot: 3 },
  { id: 'none', label: 'No answer', pct: 4, slot: 4 },
] as const;

export const HOURS = { value: 6.4, solved: 32, minutes: 12 };

export const SOLVED_SERIES = [52, 50, 51, 51, 49, 48, 47, 46, 45, 44, 43, 42, 43, 42];
export const SOLVED_TARGET = 35;
export const SOLVED_DAYS: Record<number, string> = { 0: 'Oct 20', 7: 'Oct 27', 13: 'Nov 2' };

export const ESCALATIONS = [
  ['INC-4821', 'VPN keeps dropping for Finance', 'Dana R.', '2d 4h'],
  ['INC-4817', 'Payroll portal access denied', '', '1d 22h'],
  ['INC-4809', 'Laptop won’t boot after update', 'Marcus T.', '1d 9h'],
  ['INC-4803', 'Shared mailbox missing members', '', '1d 3h'],
  ['INC-4798', 'Printer queue stuck, floor 3', 'Priya S.', '22h'],
  ['INC-4790', 'SSO loop on mobile app', 'Dana R.', '19h'],
  ['INC-4786', 'New hire laptop setup', '', '16h'],
  ['INC-4781', 'Wi‑Fi drops in meeting room B', 'Marcus T.', '12h'],
  ['INC-4777', 'License request: design tool', 'Priya S.', '9h'],
  ['INC-4770', 'Calendar sync failing', '', '6h'],
] as const;

export const INTENTS = [
  { name: 'Leave request', handled: 48, accuracy: 98, corrected: 0 },
  { name: 'Service outage', handled: 31, accuracy: 96, corrected: 1 },
  { name: 'Software install', handled: 57, accuracy: 95, corrected: 2 },
] as const;

export const SUGGESTIONS = [
  'Which tickets are past SLA?',
  'Why did the solved rate drop?',
  'What should I improve first?',
  'How many hours did the crew give back?',
];
