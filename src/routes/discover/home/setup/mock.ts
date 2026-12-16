/*
  Mock data and copy for the Setup (before go-live) Overview. Every number and
  every word the page shows lives here, copied from the reference design
  (overview_prelive_v2.html). Nothing else holds a number. All of it is example
  data for Acme Corp on Freshservice: see DATA_LABELS and PROVENANCE.
*/
import type {
  ConfigItem,
  DataLabelKey,
  DemoCopy,
  Fact,
  HeroCopy,
  MoreCard,
  ProblemData,
  ProblemRow,
  RelayStep,
  ReplaySummary,
  ReplayTicket,
  SetupCopy,
  SetupToasts,
  Worker,
  WorkerKey,
} from './types';

/* ---- Provenance ------------------------------------------------------------ */

/** The three kinds of number on this page. Show the matching label next to each. */
export const DATA_LABELS: Record<DataLabelKey, string> = {
  example: 'Example data',
  estimate: 'estimate',
  replay: 'Replay, nothing was sent',
};

/** The exact wording the UI shows. */
export const LABEL_TEXT: Record<DataLabelKey, string> = {
  example: 'Example data · Acme Corp, Freshservice',
  estimate: 'estimate',
  replay: 'replay, nothing was sent',
};

/** Which kind each block of data is. */
export const PROVENANCE = {
  problem: 'example',
  tickets: 'example',
  more: 'example',
  summary: 'replay',
  replayTimeline: 'replay',
  config: 'estimate',
  ask: 'estimate',
  endCta: 'estimate',
} as const satisfies Record<string, DataLabelKey>;

/* ---- Workers --------------------------------------------------------------- */

export const WORKERS: Record<WorkerKey, Worker> = {
  tr: { id: 'tr', name: 'Ticket Resolver', initials: 'TR', color: '#0f7b7b', tagline: 'Fixes what’s broken' },
  sh: { id: 'sh', name: 'Software Handler', initials: 'SH', color: '#6d4fc2', tagline: 'Gets people the software they need' },
  hh: { id: 'hh', name: 'Hardware Handler', initials: 'HH', color: '#b45f06', tagline: 'Gets people the devices they need' },
  kc: { id: 'kc', name: 'Knowledge Curator', initials: 'KC', color: '#2f7d3b', tagline: 'Keeps your articles current' },
  conc: { id: 'conc', name: 'Employee Concierge', initials: 'C', color: '#c13a33', tagline: 'The front door in Slack, Teams or your portal' },
};

/** The five workers in crew order: Concierge first, then the four that do the work. */
export const WORKER_ORDER: WorkerKey[] = ['conc', 'tr', 'sh', 'hh', 'kc'];

/** The avatar for the shared Handoff step. */
export const HANDOFF_AVATAR = { name: 'Handoff', glyph: '↪' } as const;

/* ---- 1 · The replay (inside chapter 1) ---------------------------------------- */

export const REPLAY_TICKETS: ReplayTicket[] = [
  {
    id: 'INC-48213',
    title: 'VPN keeps dropping on hotel Wi-Fi',
    who: 'Priya, Sales · last Tuesday',
    worker: 'tr',
    teamTime: '2 h 14 min',
    workerTime: '3 min',
    teamSteps: [
      { label: 'Ticket logged from Slack', at: '9:02' },
      { label: 'Waited in the queue', at: '9:02 to 10:41' },
      { label: 'Agent asked for the VPN client version', at: '10:44' },
      { label: 'Agent sent the known fix', at: '11:05' },
      { label: 'Resolved', at: '11:16' },
    ],
    workerSteps: [
      { label: 'Concierge sees a VPN problem and brings in Ticket Resolver', at: '0 min' },
      { label: 'Checks Priya’s device and VPN client version', at: '1 min' },
      { label: 'Sends the known fix from your article “Fix VPN drops”', at: '2 min' },
      { label: 'Priya confirms it works. Resolved', at: '3 min' },
    ],
    result: 'resolved',
    used: ['Knowledge base · “Fix VPN drops”', 'Microsoft Entra ID · who is asking', 'Freedom · ask me first: not needed, read-only'],
  },
  {
    id: 'INC-48155',
    title: 'Locked out after a password change',
    who: 'Sam, Support · Monday',
    worker: 'tr',
    teamTime: '1 h 38 min',
    workerTime: '2 min',
    teamSteps: [
      { label: 'Ticket logged from the portal', at: '14:05' },
      { label: 'Waited in the queue', at: '14:05 to 15:21' },
      { label: 'Agent verified identity by phone', at: '15:30' },
      { label: 'Agent reset the password', at: '15:41' },
      { label: 'Resolved', at: '15:43' },
    ],
    workerSteps: [
      { label: 'Concierge sees a lockout and brings in Ticket Resolver', at: '0 min' },
      { label: 'Checks who is asking with Entra ID', at: '1 min' },
      { label: 'Resets the password and sends a secure link', at: '2 min' },
      { label: 'Sam confirms. Resolved', at: '2 min' },
    ],
    result: 'resolved',
    used: ['Microsoft Entra ID · identity check', 'Microsoft Entra ID · password reset', 'Freedom · ask me first: you approve the reset'],
  },
  {
    id: 'INC-48390',
    title: 'Laptop won’t boot after an update',
    who: 'Dana, Finance · yesterday',
    worker: 'tr',
    teamTime: '5 h 30 min',
    workerTime: '4 min to a person',
    teamSteps: [
      { label: 'Ticket logged by phone', at: '8:15' },
      { label: 'Agent tried a remote session', at: '10:02' },
      { label: 'Escalated to the desktop team', at: '11:30' },
      { label: 'Device swapped', at: '13:45' },
    ],
    workerSteps: [
      { label: 'Concierge brings in Ticket Resolver', at: '0 min' },
      { label: 'Checks for a known fix: none matches this error', at: '2 min' },
      { label: 'Not sure, so it hands over to your desktop team', at: '3 min' },
      { label: 'Hands over with a summary: device, error, steps already tried', at: '4 min' },
    ],
    result: 'handover',
    used: ['Knowledge base · no matching fix', 'Handoff · desktop team', 'Summary written for the agent'],
  },
];

/*
  Chapter 1's numbers. Counts and waits are the data; the 521, the 26% and the
  "about 2 hours" in the headline are computed from them. ALL_TICKETS_LAST_MONTH
  is every ticket, of every kind (mock data). The replay below runs the same 521.
*/
export const ALL_TICKETS_LAST_MONTH = 2040;

/** 130 becomes "2 h 10 min"; 100 becomes "1 h 40 min". */
const waitText = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

const PROBLEM_SOURCE: { id: string; label: string; example: string; tickets: number; waitMinutes: number }[] = [
  { id: 'vpn', label: 'VPN won’t connect', example: '“My VPN keeps dropping”', tickets: 241, waitMinutes: 130 },
  { id: 'password', label: 'Password resets', example: '“I’m locked out of my account”', tickets: 184, waitMinutes: 100 },
  { id: 'mfa', label: 'MFA problems', example: '“My MFA codes don’t work”', tickets: 96, waitMinutes: 110 },
];

const BIGGEST_PROBLEM = Math.max(...PROBLEM_SOURCE.map((row) => row.tickets));
const PROBLEM_ROWS: ProblemRow[] = PROBLEM_SOURCE.map((row) => ({
  ...row,
  wait: waitText(row.waitMinutes),
  barPct: Math.round((row.tickets / BIGGEST_PROBLEM) * 100),
}));
const PROBLEM_TOTAL = PROBLEM_ROWS.reduce((sum, row) => sum + row.tickets, 0);
const PROBLEM_SHARE_PCT = Math.round((PROBLEM_TOTAL / ALL_TICKETS_LAST_MONTH) * 100);
/** The average wait over every ticket, in whole hours. */
const PROBLEM_WAIT_HOURS = Math.round(
  PROBLEM_ROWS.reduce((sum, row) => sum + row.tickets * row.waitMinutes, 0) / PROBLEM_TOTAL / 60,
);

export const PROBLEM: ProblemData = {
  title: `Every month, ${PROBLEM_TOTAL} VPN, password and MFA tickets reach your team. People wait about ${PROBLEM_WAIT_HOURS} hours for each.`,
  lead: `That is ${PROBLEM_SHARE_PCT}% of all your tickets, and they are the same few problems every time. This is where a digital worker helps most.`,
  rows: PROBLEM_ROWS,
  total: PROBLEM_TOTAL,
  sharePct: PROBLEM_SHARE_PCT,
  allTickets: ALL_TICKETS_LAST_MONTH,
  waitHours: PROBLEM_WAIT_HOURS,
  whoTakes: {
    eyebrow: 'Who takes it',
    worker: 'tr',
    body: 'It covers all three problems. It checks who is asking, runs your known fix, and hands over to your team when it isn’t sure.',
    action: 'Start setup',
  },
};

/** One month of VPN, password and MFA tickets, replayed. A replay: nothing was sent. */
const REPLAY_SOLVED = 386;
const REPLAY_TO_TEAM = 109;
const REPLAY_NEED_INFO = 26;
export const REPLAY_SUMMARY: ReplaySummary = {
  total: PROBLEM_TOTAL,
  solved: REPLAY_SOLVED,
  solvedPct: Math.round((REPLAY_SOLVED / PROBLEM_TOTAL) * 100),
  toTeam: REPLAY_TO_TEAM,
  needInfo: REPLAY_NEED_INFO,
};

/* ---- 2 · Set up Ticket Resolver ------------------------------------------------ */

export const RELAY: RelayStep[] = [
  { actor: 'conc', n: 1, title: 'The Concierge is already here', body: 'It’s included. It’s the front door in Slack, Teams or your portal.' },
  { actor: 'you', n: 2, title: 'A request comes in', body: '“My VPN keeps dropping.” The Concierge understands it and checks who is asking.' },
  { actor: 'tr', n: 3, title: 'It goes to Ticket Resolver', body: 'Ticket Resolver runs your known fix. If it isn’t sure, your team gets it with a summary.' },
  { actor: 'kc', n: 4, title: 'Knowledge Curator learns from it', body: 'Every fix becomes an article or an update, so next time more is solved without a person.' },
];

export const CONFIG: ConfigItem[] = [
  { id: 'conc', worker: 'conc', workerName: 'Employee Concierge', title: 'Where employees ask', body: 'Choose where it listens: Slack, Teams or your portal.', tags: ['Slack', 'Teams', 'Portal'], minutes: 2 },
  { id: 'tr', worker: 'tr', workerName: 'Ticket Resolver', title: 'What it can use', body: 'Connect your knowledge base and Microsoft Entra ID. Keep it on “Ask me first”.', tags: ['Knowledge base', 'Entra ID', 'Ask me first'], minutes: 7 },
  { id: 'hand', worker: 'handoff', workerName: 'Handoff', title: 'Who takes over', body: 'Pick the team that gets requests Ticket Resolver can’t finish. They arrive with a summary.', tags: ['Service desk team'], minutes: 2 },
];

/** The three set-up steps, in minutes. */
export const CONFIG_MINUTES = CONFIG.reduce((sum, item) => sum + item.minutes, 0);

/* ---- 3 · Then add more ------------------------------------------------------------ */

/** Access and install requests a month (Software Handler's share of the queue). */
const SOFTWARE_REQUESTS = 424;
/** Laptop and accessory requests a month. */
const HARDWARE_REQUESTS = 142;
/** Fixes last quarter with no article behind them. */
const MISSING_ARTICLES = 195;

const ADD_AFTER = 'Add after Ticket Resolver';

export const MORE: MoreCard[] = [
  {
    workerKey: 'sh',
    name: WORKERS.sh.name,
    headline: `${SOFTWARE_REQUESTS} requests a month for software access and installs`,
    wait: 'People wait about 1 day 4 hours for access.',
    body: 'Checks policy and licences, asks the approver, and grants access, so an approved request is done in minutes.',
    action: ADD_AFTER,
  },
  {
    workerKey: 'hh',
    name: WORKERS.hh.name,
    headline: `${HARDWARE_REQUESTS} laptop and accessory requests a month`,
    wait: 'People wait about 3 days for a device.',
    body: 'Checks entitlement, reserves the device and books the handover, so your team only hands it over.',
    action: ADD_AFTER,
  },
  {
    workerKey: 'kc',
    name: WORKERS.kc.name,
    headline: `${MISSING_ARTICLES} fixes last quarter with no article behind them`,
    wait: 'The same problems get solved from scratch.',
    body: 'Drafts the missing articles for your review, so Ticket Resolver can answer more on its own.',
    action: ADD_AFTER,
  },
];

/* ---- 1 · What it is ------------------------------------------------------------ */

export const HERO: HeroCopy = {
  pill: 'Welcome to your digital workforce',
  title: 'Digital workers are AI teammates that take your repeat IT requests, from ask to done.',
  lead: 'Each one owns one kind of work: fixing problems, getting people software, getting people devices, keeping articles current. They work through your connectors, follow your rules, and hand over to your team when they’re not sure.',
};

export const DEMO: DemoCopy = {
  ariaLabel: 'Example: a request handled by a digital worker',
  ask: { label: 'An employee asks in Slack', text: '“My VPN keeps dropping.”' },
  worker: { worker: 'tr', steps: ['Checks who’s asking', 'Finds your known fix', 'Runs it and confirms'] },
  done: { label: '3 minutes later', title: 'Resolved', alt: 'Not sure? It hands over to your team with a summary.' },
};

export const FACTS: Fact[] = [
  { icon: 'swap', title: 'They take the repeat work', body: 'Password resets, VPN, access and laptops. The same requests your team solves the same way every day.' },
  { icon: 'shield', title: 'You stay in charge', body: 'They start on “Ask me first”. You see every action, and you decide when they can act alone.' },
  { icon: 'user', title: 'Your team gets the hard work', body: 'Anything new or unclear goes to a person, already summarised, so nobody asks twice.' },
];

/* ---- Page copy ---------------------------------------------------------------- */

export const COPY: SetupCopy = {
  chapter1: {
    number: 1,
    eyebrow: 'Your biggest problem',
    title: PROBLEM.title,
    lead: PROBLEM.lead,
    cardEyebrow: 'What your team sees most · last 30 days',
    ticketsUnit: 'tickets',
    waitLabel: 'Wait',
  },
  replay: {
    title: 'Watch it handle your real tickets',
    lead: 'Pick one from last week. Left is what happened. Right is what Ticket Resolver would have done. Nothing is sent. It’s a replay.',
    pickerLabel: 'Pick a ticket to replay',
    team: { heading: 'What happened', pill: 'Your team' },
    withWorker: (name) => `With ${name}`,
    resolvedPill: 'Resolves it',
    handoverPill: 'Hands over',
    resolvedNote: 'Same outcome, no waiting.',
    handoverNote: 'It knows when to stop. Your team starts with the full picture.',
    trialTitle: 'Try it on the whole month',
    trialBody: `Replay last month’s ${REPLAY_SUMMARY.total} tickets through Ticket Resolver and see how many it would have solved.`,
    runLabel: 'Run the replay',
    runningLabel: `Replaying ${REPLAY_SUMMARY.total} tickets…`,
    reviewLabel: 'Review the tickets',
    resultSolved: (pct) => `would be solved on its own (${pct}%)`,
    resultToTeam: 'would go to your team, with a summary',
    resultNeedInfo: 'need more information, so it would ask the employee',
    trialNote: 'Replay on example tickets. Nothing was sent.',
  },
  ask: {
    title: 'Want this for your team?',
    body: `Setting up Ticket Resolver takes about ${CONFIG_MINUTES} minutes.`,
    action: 'Set up Ticket Resolver',
  },
  chapter2: {
    number: 2,
    eyebrow: 'Set up Ticket Resolver',
    title: 'Three things to set up.',
    lead: 'Ticket Resolver works with the Concierge and learns from every fix. Here is how the pieces fit, and what you set up.',
    relay: {
      letter: 'A',
      title: 'How do the pieces work together?',
      lead: 'You aren’t setting up one bot. It’s a small crew, and each member has one job.',
      loop: 'Each fix makes the next one faster. That loop is what makes the crew better every week.',
      youLabel: 'You',
    },
    config: {
      letter: 'B',
      title: 'What do I set up?',
      lead: `Three things, about ${CONFIG_MINUTES} minutes. Everything else is set by default.`,
      doneLabel: 'Done',
      setUpLabel: 'Set up',
      allSet: { strong: 'All set.', body: 'Ticket Resolver starts on “Ask me first”, so nothing happens without your yes.' },
    },
  },
  chapter3: {
    number: 3,
    eyebrow: 'Then add more',
    title: 'Once Ticket Resolver works, the rest of the crew uses the same set-up.',
    lead: 'Your apps and knowledge are already connected, so each new worker takes minutes to add.',
  },
  endCta: {
    title: 'Ready to start with Ticket Resolver?',
    body: `About ${CONFIG_MINUTES} minutes. It starts on “Ask me first”, so nothing happens without your yes.`,
    action: 'Start the set-up',
  },
  loadingLabel: 'Loading your set-up',
};

export const ERROR_COPY = {
  title: 'We couldn’t load your set-up',
  body: 'Check your connection and try again. Nothing has changed.',
  action: 'Try again',
};

export const TOASTS: SetupToasts = {
  configDone: (name) => `${name} is set up (demo).`,
  reviewTickets: 'Opens every replayed ticket with what the worker would have done (demo)',
  addAfter: 'Available after Ticket Resolver is live (demo)',
};

/* ---- Timing (ms). Reduced motion shortens all of them to 0. ------------------- */

/** How long the month replay "runs" before its results show. */
export const REPLAY_MS = 1400;
/** How long the first load shows skeletons. */
export const SETUP_LOAD_MS = 450;
/** How long a toast stays. */
export const TOAST_MS = 2600;
