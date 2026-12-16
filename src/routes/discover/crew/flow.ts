import type { HomeSnapshot, WorkerStatus } from '../home/studio';
import { workerStatus } from '../home/studio';

export type EdgeKind = 'pass' | 'help' | 'learn';
export type CrewFilter = 'all' | EdgeKind;
export type CrewState = WorkerStatus | 'ent';

export type CrewWorker = {
  id: string;
  name: string;
  ab: string;
  tier: 'hear' | 'work' | 'help' | 'learn' | 'biz';
  line: string;
  hrs: number;
  jobsOnPlan: number;
  jobs: number;
  enterprise: boolean;
  from: string[];
  to: string[];
  ready: number;
  pos: [number, number];
  href?: string;
};

export const MAP_COLUMN: Record<string, number> = {
  conc: 1,
  tr: 1,
  sh: 1,
  kc: 1,
  hh: 2,
  pf: 2,
  al: 2,
  sm: 3,
  cc: 3,
  ro: 3,
  ir: 4,
  io: 4,
  ae: 4,
  po: 4,
  so: 5,
  ia: 6,
  cp: 6,
};

export const LANES: { title: string; line: string; ids: string[] }[] = [
  { title: 'Hears', line: 'Every request starts here', ids: ['conc'] },
  { title: 'Does the work', line: 'Takes the ticket', ids: ['tr', 'ir'] },
  { title: 'Hands over · Helps', line: 'Gives what you have, or adds facts', ids: ['sh', 'hh', 'sm', 'io', 'so', 'ia'] },
  { title: 'Learns', line: 'Gets better after tickets close', ids: ['kc', 'pf', 'cc', 'ae'] },
  { title: 'Behind the scenes', line: 'Doesn’t start with a request', ids: ['cp', 'al', 'ro', 'po'] },
];

export const TIERS: { id: CrewWorker['tier']; title: string; line: string }[] = [
  { id: 'hear', title: 'Hears', line: 'Every request starts here.' },
  { id: 'work', title: 'Does the work', line: 'Takes the ticket, or hands over what you have.' },
  { id: 'help', title: 'Helps', line: 'Adds facts to a ticket. Never owns it.' },
  { id: 'learn', title: 'Learns', line: 'Gets better after tickets close.' },
  { id: 'biz', title: 'Behind the scenes', line: 'Work that doesn’t start with a request.' },
];

export const ETYPE: Record<EdgeKind, [string, string]> = {
  pass: ['Passes work', 'The ticket moves to this worker'],
  help: ['Asks for help', 'It asks for facts, but keeps the ticket'],
  learn: ['Learns from it', 'It learns after the ticket closes'],
};

export const EDGES: [string, string, EdgeKind][] = [
  ['conc', 'tr', 'pass'],
  ['tr', 'sh', 'pass'],
  ['tr', 'hh', 'pass'],
  ['tr', 'ir', 'pass'],
  ['ir', 'io', 'help'],
  ['so', 'ir', 'help'],
  ['tr', 'sm', 'help'],
  ['ia', 'cp', 'help'],
  ['tr', 'kc', 'learn'],
  ['conc', 'kc', 'learn'],
  ['tr', 'pf', 'learn'],
];

const HOME_IDS = new Set(['conc', 'tr', 'kc', 'sh', 'hh']);

export const CREW_WORKERS: CrewWorker[] = [
  w('conc', 'Employee Concierge', 'C', 'hear', 'Your front door. Answers, or assigns the right worker.', 78, 5, 6, false, ['Employees in Slack, Teams, email or the portal'], ['Ticket Resolver', 'Hardware Handler', 'Software Handler', 'A person'], 100, [50, 7], '/discover/agents/concierge/overview'),
  w('tr', 'Ticket Resolver', 'TR', 'work', 'Works a ticket from start to finish.', 67, 3, 5, false, ['Employee Concierge', 'Email and the portal'], ['Software Handler', 'Hardware Handler', 'Incident Resolver', 'A person'], 80, [36, 27], '/discover/agents/resolver/overview'),
  w('sh', 'Software Handler', 'SH', 'work', 'Apps and licences, given and taken back.', 40, 3, 5, false, ['Ticket Resolver'], ['Ticket Resolver', 'Procurement'], 75, [12, 48]),
  w('hh', 'Hardware Handler', 'HH', 'work', 'Laptops and devices, in and out.', 18, 3, 4, false, ['Ticket Resolver', 'Joiner and leaver events'], ['Ticket Resolver', 'Asset Desk'], 75, [30, 48]),
  w('ir', 'Incident Resolver', 'IR', 'work', 'Finds and fixes the cause of outages.', 9, 2, 4, false, ['Ticket Resolver', 'Monitoring'], ['Incident Orchestrator', 'A person'], 75, [64, 27]),
  w('io', 'Incident Orchestrator', 'IO', 'help', 'Keeps people and updates moving.', 6, 1, 3, false, ['Incident Resolver'], ['People on call'], 50, [68, 48]),
  w('so', 'Signal Orchestrator', 'SO', 'help', 'Turns alert floods into a few incidents.', 5, 2, 2, false, ['Monitoring connectors'], ['Incident Resolver'], 50, [88, 48]),
  w('ia', 'Infrastructure Advisor', 'IA', 'help', 'Spots risk in your infrastructure.', 4, 1, 4, false, ['Schedules'], ['Change Planner', 'A person'], 50, [12, 91]),
  w('sm', 'Service Mapper', 'SM', 'help', 'Shows which services are affected.', 8, 0, 4, true, ['Other workers'], ['Other workers'], 50, [48, 48]),
  w('kc', 'Knowledge Curator', 'KC', 'learn', 'Writes what’s missing. Retires what’s stale.', 9, 5, 5, false, ['Closed tickets', 'Answers marked unhelpful'], ['Your Library'], 100, [16, 70], '/discover/agents/curator/overview'),
  w('cc', 'Catalog Curator', 'CC', 'learn', 'Keeps request forms clear.', 5, 4, 4, false, ['Request data'], ['Your catalog'], 50, [60, 70]),
  w('ae', 'Agent Enabler', 'AE', 'learn', 'Helps admins set up Freshservice.', 4, 4, 4, false, ['Admins'], ['Freshservice settings'], 50, [82, 70]),
  w('pf', 'Problem Finder', 'PF', 'learn', 'Finds the cause of repeat tickets.', 22, 0, 4, true, ['Ticket patterns'], ['A person'], 50, [38, 70]),
  w('cp', 'Change Planner', 'CP', 'biz', 'Plans changes and checks risk.', 7, 5, 5, false, ['Change requests'], ['Approvers'], 50, [31, 91]),
  w('al', 'Asset Lifecycle Orchestrator', 'AL', 'biz', 'Warranties, audits and refreshes.', 5, 2, 4, false, ['Schedules'], ['Asset Desk'], 50, [50, 91]),
  w('ro', 'Release Orchestrator', 'RO', 'biz', 'Bundles changes into releases.', 6, 0, 4, true, ['Approved changes'], ['Teams'], 50, [69, 91]),
  w('po', 'Portfolio Optimizer', 'PO', 'biz', 'Plans projects around capacity.', 4, 0, 5, true, ['Planning cycles'], ['Leaders'], 50, [88, 91]),
];

function w(
  id: string,
  name: string,
  ab: string,
  tier: CrewWorker['tier'],
  line: string,
  hrs: number,
  jobsOnPlan: number,
  jobs: number,
  enterprise: boolean,
  from: string[],
  to: string[],
  ready: number,
  pos: [number, number],
  href?: string,
): CrewWorker {
  return { id, name, ab, tier, line, hrs, jobsOnPlan, jobs, enterprise, from, to, ready, pos, href };
}

export function crewById(id: string) {
  return CREW_WORKERS.find((worker) => worker.id === id)!;
}

export function crewState(id: string, home: HomeSnapshot): CrewState {
  const worker = crewById(id);
  if (worker.enterprise) return 'ent';
  if (HOME_IDS.has(id)) return workerStatus(id, home);
  return 'off';
}

export const STATE_LABEL: Record<CrewState, string> = {
  live: 'Live',
  ready: 'Ready to start',
  setup: 'Setting up',
  off: 'Not set up',
  ent: 'Enterprise',
};

export function edgePath(a: [number, number], b: [number, number]) {
  const midY = (a[1] + b[1]) / 2;
  if (a[1] === b[1]) return `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
  return `M ${a[0]} ${a[1]} C ${a[0]} ${midY} ${b[0]} ${midY} ${b[0]} ${b[1]}`;
}

export function edgeTouches(kind: CrewFilter, id: string) {
  if (kind === 'all') return true;
  return EDGES.some((edge) => edge[2] === kind && (edge[0] === id || edge[1] === id));
}

export function workersRelated(a: string, b: string, kind: CrewFilter) {
  return EDGES.some(
    (edge) =>
      (kind === 'all' || edge[2] === kind) &&
      ((edge[0] === a && edge[1] === b) || (edge[1] === a && edge[0] === b)),
  );
}
