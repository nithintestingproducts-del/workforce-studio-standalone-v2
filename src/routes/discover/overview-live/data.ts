/* Example data for the Live Overview, ported from the build. Illustrative figures; nothing here comes from a workspace. */

export type Scenario = 'live' | 'issue';

export const SUMMARY = { health: 72, healthLabel: 'Watch', needYou: 2, waitingOnHumans: 10, solvedPct: 42 };
export const ISSUE_SUMMARY = { health: 54, healthLabel: 'At risk', needYou: 4, waitingOnHumans: 31, solvedPct: 31 };

/** "Good morning", "Good afternoon" or "Good evening". */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export type Tile = { id: string; label: string; value: string; change: string; dir: 'up' | 'down'; basis: string; ask: string; series: number[] };

export const TILES: Tile[] = [
  { id: 'conv', label: 'Conversations', value: '76', change: '74%', dir: 'down', basis: 'last 7 days', ask: 'How many conversations did we get this week?', series: [8, 9, 10, 9, 6, 5, 9, 7, 5, 3, 3, 3, 3, 3] },
  { id: 'solved', label: 'Solved by digital workers', value: '42%', change: '13.2 pts', dir: 'down', basis: 'target 35%', ask: 'Why did the solved rate drop?', series: [10, 9.4, 9.8, 9.8, 9.2, 8.8, 8, 7.8, 6, 2] },
  { id: 'csat', label: 'CSAT', value: '83%', change: '1.9 pts', dir: 'up', basis: '24 responses', ask: 'How is CSAT trending?', series: [2, 5, 6, 6.5, 6, 5, 6, 6.2, 6.2, 10] },
  { id: 'human', label: 'Handed to a Human', value: '46%', change: '1.4 pts', dir: 'up', basis: '10 open now', ask: 'Which tickets are past SLA?', series: [2, 6, 4, 3.8, 3.5, 6, 7.4, 6.5, 6.2, 9.5] },
];

export const DELTA_PATH = { up: 'M3 9l6-6M4 3h5v5', down: 'M3 3l6 6M9 4v5H4' } as const;

export const PERIODS = [
  { id: 'hour', label: '1 hour' },
  { id: 'day', label: '1 day' },
] as const;
export type CrewPeriod = (typeof PERIODS)[number]['id'];

/** Crop of the shared worker sprite, as percentages of the 34 x 36 avatar box. */
export type Crop = { imgW: string; imgH: string; left: string; top: string };
const SPRITE_H = '446.72%';
export const CROPS: Record<'concierge' | 'resolver' | 'curator' | 'hardware' | 'software', Crop> = {
  concierge: { imgW: '766.92%', imgH: SPRITE_H, left: '-121.92%', top: '-68.82%' },
  resolver: { imgW: '705.84%', imgH: SPRITE_H, left: '-10%', top: '-68.82%' },
  curator: { imgW: '759.62%', imgH: SPRITE_H, left: '-224.76%', top: '-68.82%' },
  hardware: { imgW: '766.92%', imgH: SPRITE_H, left: '-331.44%', top: '-68.82%' },
  software: { imgW: '766.92%', imgH: SPRITE_H, left: '-331.44%', top: '-187.59%' },
};

export type CrewMember = { id: string; name: string; crop: Crop; status: 'running' | 'idle' | 'slipping'; handled: Record<CrewPeriod, number>; href: string };

export const CREW: CrewMember[] = [
  { id: 'conc', name: 'Employee Concierge', crop: CROPS.concierge, status: 'running', handled: { hour: 1, day: 3 }, href: '/discover/agents/concierge/overview' },
  { id: 'tr', name: 'Ticket Resolver', crop: CROPS.resolver, status: 'running', handled: { hour: 1, day: 3 }, href: '/discover/agents/resolver/overview' },
  { id: 'sh', name: 'Software Handler', crop: CROPS.software, status: 'running', handled: { hour: 1, day: 2 }, href: '/discover/roster' },
  { id: 'kc', name: 'Knowledge Curator', crop: CROPS.curator, status: 'idle', handled: { hour: 0, day: 0 }, href: '/discover/agents/curator/overview' },
];

export const OUTCOMES = [
  { id: 'solved', label: 'Solved by a worker', pct: 42, slot: 1 },
  { id: 'passed', label: 'Passed to another worker', pct: 8, slot: 2 },
  { id: 'human', label: 'Handed to a Human', pct: 46, slot: 3 },
  { id: 'none', label: 'No answer', pct: 4, slot: 4 },
];

export const HOURS = { value: 6.4, solved: 32, minutes: 12 };
export const SOLVED_SERIES = [52, 50, 51, 51, 49, 48, 47, 46, 45, 44, 43, 42, 43, 42];
export const SOLVED_TARGET = 35;
export const SOLVED_DAYS: Record<number, string> = { 0: 'Oct 20', 7: 'Oct 27', 13: 'Nov 2' };

export const BREACHED: [string, string, string, string][] = [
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
];

export const READY_INTENTS = [
  { name: 'Leave request', handled: 48, accuracy: 98, corrected: 0 },
  { name: 'Service outage', handled: 31, accuracy: 96, corrected: 1 },
  { name: 'Software install', handled: 57, accuracy: 95, corrected: 2 },
];

export const SUGGESTIONS = ['Which tickets are past SLA?', 'Why did the solved rate drop?', 'What should I improve first?', 'How many hours did the crew give back?'];

export type Nudge = { id: string; title: string; why: string; hours: number; cta: string };

/** Improve suggestions, ranked by hours (highest first). */
export const NUDGES: Nudge[] = [
  { id: 'wd', title: 'Connect Workday', why: 'Unlocks 6 workflows that are waiting. Software requests and leave questions go to people today.', hours: 31, cta: 'Connect' },
  { id: 'hr', title: 'Add HR as a team', why: 'HR asked 140 questions last month. The Concierge solved 25%, because HR knowledge isn’t switched on for it.', hours: 22, cta: 'Add a team' },
  { id: 'kb', title: 'Approve 7 drafts waiting for you', why: 'Each answers a question asked at least 12 times.', hours: 11, cta: 'Review them' },
  { id: 'auto', title: 'Let Ticket Resolver set category and priority on its own', why: 'Agents kept its category and priority on 96% of tickets without changing them.', hours: 9, cta: 'Allow it' },
];

export const NUDGE_TOAST: Record<string, string> = {
  wd: 'Opened Apps · Workday.',
  hr: 'Opened Add a team · HR (demo).',
  auto: 'Ticket Resolver now sets category and priority on its own.',
  kb: 'Opened the 7 drafts.',
};

export type ChoiceResult = { text: string; undo?: boolean; to?: { label: string; href: string } };

/** What Sherpa says after a choice is picked. */
export const RESULTS: Record<string, ChoiceResult> = {
  assign: { text: 'Assigned 4 tickets: 2 to Dana, 1 to Marcus, 1 to Priya. Each carries the worker’s brief and the owner has been told.', undo: true },
  nudge: { text: 'Reminders sent to 6 owners.' },
  rules: { text: 'Handoff rules are where after-hours owners and backups are set.', to: { label: 'Open Handoff', href: '/discover/escalation' } },
  sla: { text: 'The 10 breached tickets are in Monitor.', to: { label: 'Open Monitor', href: '/discover/monitor/live' } },
  see: { text: 'Each trace shows what was received, the intent, the handoff and the update.', to: { label: 'Open Monitor', href: '/discover/monitor' } },
  low: { text: 'The lowest-rated conversations are in Monitor.', to: { label: 'Open Monitor', href: '/discover/monitor' } },
  autoAll: { text: 'Leave request, Service outage and Software install now run on Auto. The change is logged.', undo: true },
  autoOne: { text: 'Leave request is now on Auto. The other two still ask first.', undo: true },
  no: { text: 'No change. Workers keep asking first.' },
  later: { text: 'Okay. I will tell you if it changes.' },
  ask: { text: 'Employee Concierge now asks for a rating after every conversation.', undo: true },
  chan: { text: 'Checked 3 channels. All are connected.' },
  improve: { text: 'Improve has the full ranked list.', to: { label: 'Open Improve', href: '/discover/improve' } },
  value: { text: 'Value shows the crew, then each worker.', to: { label: 'Open Value', href: '/discover/value' } },
};

/* ---------- Scenarios. Live is the steady story above; Issue is the shared Issue story (see demo/scenario.ts). ---------- */

export function summaryFor(sc: Scenario) {
  return sc === 'issue' ? ISSUE_SUMMARY : SUMMARY;
}

export type AttentionRow = { id: string; icon: 'Timer' | 'Admin/WorkflowAutomator' | 'Warning' | 'Actions/Star'; title: string; detail: string; value: string; ask: string; alert?: boolean };

const ATTENTION_LIVE: AttentionRow[] = [
  { id: 'sla', icon: 'Timer', title: '10 tickets handed to a Human are past SLA', detail: '10 open in total \u00b7 4 have no owner', value: '10 breached', ask: 'Which tickets are past SLA?', alert: true },
  { id: 'auto', icon: 'Admin/WorkflowAutomator', title: '3 intents ready to move from Suggest to Auto', detail: 'Leave request, Service outage, Software install', value: '3 intents', ask: 'Which intents can run on their own?' },
];

const ATTENTION_ISSUE: AttentionRow[] = [
  { id: 'sla', icon: 'Timer', title: '23 tickets handed to a Human are past SLA', detail: '31 open in total \u00b7 12 have no owner', value: '23 breached', ask: 'Which tickets are past SLA?', alert: true },
  { id: 'tr', icon: 'Warning', title: 'Ticket Resolver is slipping', detail: 'Its solved rate and quality are falling, and more work is landing on a Human', value: 'Slipping', ask: 'Tell me about Ticket Resolver', alert: true },
  { id: 'solved', icon: 'Admin/WorkflowAutomator', title: 'Solved by digital workers is under target', detail: '31% against a 35% target', value: '31%', ask: 'Why did the solved rate drop?' },
  { id: 'csat', icon: 'Actions/Star', title: 'CSAT fell to 71%', detail: 'From 24 responses', value: '71%', ask: 'How is CSAT trending?' },
];

export function attentionFor(sc: Scenario): AttentionRow[] {
  return sc === 'issue' ? ATTENTION_ISSUE : ATTENTION_LIVE;
}

const TILES_ISSUE: Tile[] = [
  TILES[0]!,
  { id: 'solved', label: 'Solved by digital workers', value: '31%', change: '11 pts', dir: 'down', basis: 'target 35%', ask: 'Why did the solved rate drop?', series: [10, 9.6, 9.8, 9.2, 8.4, 7.2, 5.8, 4.6, 3.4, 2] },
  { id: 'csat', label: 'CSAT', value: '71%', change: '12 pts', dir: 'down', basis: '24 responses', ask: 'How is CSAT trending?', series: [10, 9.4, 9.6, 8.6, 7.4, 6.2, 5.4, 4.2, 3, 2] },
  { id: 'human', label: 'Handed to a Human', value: '58%', change: '12 pts', dir: 'up', basis: '31 open now', ask: 'Which tickets are past SLA?', series: [2, 3, 3.6, 4.4, 5.2, 6.4, 7.4, 8.2, 9, 10] },
];

export function tilesFor(sc: Scenario): Tile[] {
  return sc === 'issue' ? TILES_ISSUE : TILES;
}

export function crewFor(sc: Scenario): CrewMember[] {
  return sc === 'issue' ? CREW.map((w) => (w.id === 'tr' ? { ...w, status: 'slipping' as const } : w)) : CREW;
}

export const STATE_LABEL = { running: 'Running', idle: 'Idle', slipping: 'Slipping' } as const;

/** The numbers Sherpa quotes in its answers. */
export const FACTS = {
  live: { health: 72, healthLabel: 'Watch', pastSla: 10, open: 10, unowned: 4, solved: 42, solvedMove: 'down 13.2 pts', csat: 83, csatMove: 'up 1.9 pts', hours: '6.4', hoursSolved: 32, outcome: { solved: 42, passed: 8, human: 46, none: 4 } },
  issue: { health: 54, healthLabel: 'At risk', pastSla: 23, open: 31, unowned: 12, solved: 31, solvedMove: 'down 11 pts', csat: 71, csatMove: 'down 12 pts', hours: '4.0', hoursSolved: 20, outcome: { solved: 31, passed: 8, human: 58, none: 3 } },
} as const;

export const SOLVED_SERIES_ISSUE = [52, 50, 51, 51, 48, 45, 42, 40, 38, 36, 34, 33, 32, 31];

export function resultsFor(sc: Scenario): Record<string, ChoiceResult> {
  if (sc === 'live') return RESULTS;
  return {
    ...RESULTS,
    assign: { text: 'Assigned 12 tickets: 5 to Dana, 4 to Marcus, 3 to Priya. Each carries the worker\u2019s brief and the owner has been told.', undo: true },
    sla: { text: 'The 23 breached tickets are in Monitor.', to: { label: 'Open Monitor', href: '/discover/monitor/live' } },
    rules: { text: 'Handoff rules are where after-hours owners and backups are set.', to: { label: 'Open Handoff', href: '/discover/escalation' } },
  };
}
