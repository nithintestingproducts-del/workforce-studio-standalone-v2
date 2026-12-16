/*
  Example data for Acme (1,240 employees, Pro plan), ported from
  studio_home_overview.html. Everything here sits behind useHomeOverview(), so an
  API can replace it without touching a component.
*/
import type {
  AppDef,
  AppId,
  CrewResultDef,
  HelpArticle,
  IssueDef,
  NudgeDef,
  NudgeId,
  OverviewState,
  PresetId,
  SetupStepDef,
  StepId,
} from './types';

export const USER = { name: 'Tinoop', org: 'Acme', plan: 'Pro' } as const;

export const STEPS: SetupStepDef[] = [
  { id: 'apps', title: 'Connect your apps', why: 'Shared by every worker', kind: 'page', target: 'Apps' },
  { id: 'lib', title: 'Build your library', why: 'Sources, collections, and who can see them', kind: 'page', target: 'Library' },
  { id: 'hand', title: 'Check your handoff rules', why: 'Who takes over when a worker can’t finish', kind: 'page', target: 'Handoff' },
  { id: 'kc', title: 'Set up Knowledge Curator', why: 'Start here. Employees never see it', kind: 'worker', target: 'Knowledge Curator' },
  { id: 'tr', title: 'Set up Ticket Resolver', why: 'Only your agents see its work', kind: 'worker', target: 'Ticket Resolver' },
  { id: 'conc', title: 'Set up the Concierge', why: 'Start last. It’s the one employees talk to', kind: 'worker', target: 'Employee Concierge' },
];

function ids(app: AppId, count: number) {
  return Array.from({ length: count }, (_, i) => `${app}-wf-${i + 1}`);
}

export const APPS: AppDef[] = [
  { id: 'fs', name: 'Freshservice', purpose: 'Tickets and the knowledge base', unlocks: '', core: true, workflows: [], logo: 'fs' },
  { id: 'id', name: 'Microsoft Entra ID', purpose: 'Sign-in, so workers know who’s asking', unlocks: '', core: true, workflows: [], logo: 'id' },
  { id: 'wd', name: 'Workday', purpose: 'Managers and leave', unlocks: 'Unlocks 6 workflows · about 31 hrs a month', core: false, hours: 31, workflows: ids('wd', 6), logo: 'wd' },
  { id: 'm365', name: 'Microsoft 365 admin', purpose: 'Mailboxes, licences and groups', unlocks: 'Unlocks 5 workflows · about 24 hrs a month', core: false, hours: 24, workflows: ids('m365', 5), logo: 'm365' },
  { id: 'intune', name: 'Microsoft Intune', purpose: 'Laptops and phones', unlocks: 'Unlocks 4 workflows · about 18 hrs a month', core: false, hours: 18, workflows: ids('intune', 4), logo: 'intune' },
  { id: 'sp', name: 'SharePoint', purpose: 'Your HR site', unlocks: 'Adds 2 collections · HR answers', core: false, workflows: [] },
  { id: 'cf', name: 'Confluence', purpose: 'IT runbooks', unlocks: 'Adds 2 collections · better fixes for agents', core: false, workflows: [] },
];

export const HELP: HelpArticle[] = [
  { id: 0, title: 'What is a digit worker?', kind: 'book', length: '2 min', blurb: 'Who they are and what each one does' },
  { id: 1, title: 'How your crew works together', kind: 'vid', length: '2 min video', blurb: 'One request, start to finish' },
  { id: 2, title: 'Knowledge: how answers are chosen', kind: 'book', length: '4 min', blurb: 'The Library, collections and who can see what' },
  { id: 3, title: 'Workflows (SOPs): add and set up', kind: 'book', length: '5 min', blurb: 'Preview, add, and what happens if an app is missing' },
  { id: 4, title: 'Handoffs: who takes over, and when', kind: 'book', length: '3 min', blurb: 'One page for every worker' },
  { id: 5, title: 'Apps: connect once, use everywhere', kind: 'book', length: '3 min', blurb: 'What each app unlocks' },
  { id: 6, title: 'What workers may do alone', kind: 'book', length: '3 min', blurb: 'Ask first, on its own, always a person' },
  { id: 7, title: 'Simulate last month', kind: 'book', length: '2 min', blurb: 'Test before anyone sees it' },
  { id: 8, title: 'Reading your numbers', kind: 'book', length: '4 min', blurb: 'Hours, full-time people, dollars and ROI' },
  { id: 9, title: 'Add another team (HR, Facilities)', kind: 'book', length: '4 min', blurb: 'One set-up per team' },
];

/** Which articles each view shows. After launch follows the spec (reading results, apps, teams): 9, 6, 10. */
export const HELP_BEFORE = [0, 1, 3, 4];
export const HELP_AFTER = [8, 5, 9];

export const FIT = [
  { id: 'know', title: 'Knowledge', body: 'What workers know. One library, with a switch for each collection and worker.', helpId: 2 },
  { id: 'flow', title: 'Workflows (SOPs)', body: 'What workers do, step by step. Ready-made, and you choose which are on.', helpId: 3 },
  { id: 'hand', title: 'Handoffs', body: 'Who takes over when a worker can’t finish, and what they’re told. One page for everyone.', helpId: 4 },
] as const;

/** Copy for the worker cards. Measured hours and cost come from lib/roi (WORKERS and the saved assumptions). */
export const CREW_RESULTS: CrewResultDef[] = [
  { id: 'conc', name: 'Employee Concierge', volume: '1,420 conversations', quality: '72% solved without a person' },
  { id: 'tr', name: 'Ticket Resolver', volume: '1,240 tickets', quality: '94% routed right first time' },
  { id: 'kc', name: 'Knowledge Curator', volume: '38 drafts', quality: '78% approved unedited' },
];

export const NUDGES: NudgeDef[] = [
  { id: 'wd', title: 'Connect Workday', why: 'Unlocks 6 workflows that are waiting. Software requests and leave questions go to people today.', hours: 31, cta: 'Connect', area: 'Apps' },
  { id: 'hr', title: 'Add HR as a team', why: 'HR asked 140 questions last month. The Concierge solved 25%, because HR knowledge isn’t switched on for it.', hours: 22, cta: 'Add a team', area: 'Teams' },
  { id: 'auto', title: 'Let Ticket Resolver set category and priority on its own', why: 'Agents kept its category and priority on 96% of tickets without changing them.', hours: 9, cta: 'Allow it', area: 'Authority' },
  { id: 'kb', title: 'Approve 7 drafts waiting for you', why: 'Each answers a question asked at least 12 times.', hours: 11, cta: 'Review them', area: 'Knowledge' },
];

/** Toast shown when the admin acts on a nudge. */
export const NUDGE_TOAST: Record<NudgeId, string> = {
  wd: 'Opened Apps · Workday.',
  hr: 'Opened Add a team · HR (demo).',
  auto: 'Ticket Resolver now sets category and priority on its own.',
  kb: 'Opened the 7 drafts.',
};

export const ISSUES: Partial<Record<AppId, IssueDef>> = {
  m365: {
    app: 'm365',
    appName: 'Microsoft 365',
    ago: '3 hours',
    worker: 'tr',
    workerName: 'Ticket Resolver',
    stillWorks: 'sorts tickets',
    broken: 'can’t check mailboxes, so Outlook tickets have no cause',
  },
};

export const OUTCOMES = {
  rows: [
    { id: 'solved', label: 'Solved by a worker', pct: 72, tone: 'success' },
    { id: 'passed', label: 'Passed to a worker', pct: 15, tone: 'info' },
    { id: 'person', label: 'Handed to a person', pct: 9, tone: 'warning' },
    { id: 'none', label: 'No answer', pct: 4, tone: 'neutral' },
  ],
  note: 'The share left for your team is going down. It was 31% in your first month.',
} as const;

export const GROW = [
  { id: 'hr', title: 'Add HR as a team', body: 'Own knowledge, workflows and permissions', cta: 'Add a team', nudge: 'hr' as NudgeId },
  { id: 'fac', title: 'Add Facilities', body: 'Desks, badges and meeting rooms. Quick to start', cta: 'Add a team', toast: 'Opens Add a team · Facilities (demo)' },
  { id: 'ir', title: 'Start Incident Resolver', body: 'Finds the cause of outages. 70 requests last month', cta: 'Start', toast: 'Opens the crew picker (demo)' },
] as const;

export const LAUNCH_SUMMARY = {
  title: 'Start your crew',
  lead: 'Here’s what happens the moment you do.',
  rows: [
    { label: 'Workers', value: 'Knowledge Curator, Ticket Resolver, Concierge' },
    { label: 'Who sees it first', value: 'Your IT team (25 people)' },
    { label: 'They may', value: 'Ask first, on every action' },
    { label: 'To stop it', value: 'Pause any worker, any time' },
  ],
  cancel: 'Not yet',
  confirm: 'Start',
} as const;

export const TOAST = {
  started: 'Your crew has started. Results build over the first week.',
  connected: (appName: string) => `${appName} connected. Shared with every worker.`,
  reconnected: (appName: string) => `${appName} reconnected.`,
  stepOpened: (target: string) => `${target} opens here. Marked done for the demo.`,
} as const;

/*
  The spec gives no first-week copy. Everything below is placeholder wording for
  review, ahead of real counts from the API.
*/
export const FIRST_WEEK = {
  // copy: needs sign-off
  title: 'Your first week',
  // copy: needs sign-off
  lead: 'Hours and return appear after a week of data. Until then, here is what happened today.',
  today: [
    // copy: needs sign-off
    { id: 'conv', label: 'Conversations today', value: 38 },
    // copy: needs sign-off
    { id: 'solved', label: 'Solved without a person', value: 27 },
    // copy: needs sign-off
    { id: 'handed', label: 'Handed to a person', value: 7 },
  ],
  checklistTitle: 'First-week checklist', // copy: needs sign-off
  checklist: [
    // copy: needs sign-off
    { id: 'drafts', label: 'Approve the first drafts from Knowledge Curator' },
    // copy: needs sign-off
    { id: 'handoffs', label: 'Read a few handed-off conversations' },
    // copy: needs sign-off
    { id: 'apps', label: 'Connect the apps you skipped' },
  ],
} as const;

/* ---- Presets (dev stages) ------------------------------------------------------ */

const ALL_STEPS: StepId[] = STEPS.map((step) => step.id);
const CORE: AppId[] = APPS.filter((app) => app.core).map((app) => app.id);
const LIVE_APPS: AppId[] = [...CORE, 'wd', 'm365'];

function stepsDone(done: StepId[]): OverviewState['steps'] {
  const out = {} as OverviewState['steps'];
  for (const id of ALL_STEPS) out[id] = done.includes(id);
  return out;
}

function appsOn(on: AppId[]): OverviewState['apps'] {
  const out = {} as OverviewState['apps'];
  for (const app of APPS) out[app.id] = on.includes(app.id);
  return out;
}

function nudgesNone(): OverviewState['nudged'] {
  return { wd: false, hr: false, auto: false, kb: false };
}

/** Workflows of every connected non-core app run, so they count as unblocked. */
export function unblockedFor(connected: AppId[]): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const app of APPS) {
    if (app.core || !connected.includes(app.id)) continue;
    for (const wf of app.workflows) out[wf] = true;
  }
  return out;
}

export const PRESET_MODE: Record<PresetId, 'pre' | 'live'> = {
  notStarted: 'pre',
  partial: 'pre',
  firstWeek: 'live',
  live: 'live',
  issue: 'live',
};

export function presetState(preset: PresetId): OverviewState {
  const base = { busyApp: null, period: '30' as const, nudged: nudgesNone() };
  switch (preset) {
    case 'notStarted':
      return { ...base, phase: 'established', steps: stepsDone([]), apps: appsOn(CORE), issue: null, unblocked: unblockedFor(CORE) };
    case 'partial':
      return { ...base, phase: 'established', steps: stepsDone(['apps', 'lib']), apps: appsOn(CORE), issue: null, unblocked: unblockedFor(CORE) };
    case 'firstWeek':
      return { ...base, phase: 'firstWeek', steps: stepsDone(ALL_STEPS), apps: appsOn(LIVE_APPS), issue: null, unblocked: unblockedFor(LIVE_APPS) };
    case 'live':
      return { ...base, phase: 'established', steps: stepsDone(ALL_STEPS), apps: appsOn(LIVE_APPS), issue: null, unblocked: unblockedFor(LIVE_APPS) };
    case 'issue':
      return { ...base, phase: 'established', steps: stepsDone(ALL_STEPS), apps: appsOn(LIVE_APPS), issue: 'm365', unblocked: unblockedFor(LIVE_APPS) };
  }
}
