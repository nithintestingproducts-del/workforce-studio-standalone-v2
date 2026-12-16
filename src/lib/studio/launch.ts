import type { WorkerId } from './types';

/** The go-live flow: what the overview, the worker sheet and the round-trip map say. Numbers in examples are example data. */

export const LAUNCH_WORKERS: readonly WorkerId[] = ['wc', 'tr', 'sh', 'hh'];

/** App and knowledge keys used in the flow, and the name Studio's own marks know them by. */
export const LAUNCH_APP = {
  slack: 'Slack', teams: 'Microsoft Teams', portal: 'Employee portal', email: 'Email',
  fs: 'Freshservice', fskb: 'Freshservice knowledge base', fsitam: 'Freshservice ITAM', fscat: 'FS Service Catalog', fsflow: 'Freshservice workflows', freddy: 'Freshservice AI',
  sharepoint: 'SharePoint', gdrive: 'Google Drive', confluence: 'Confluence', entra: 'Entra ID', intune: 'Intune',
} as const;
export type LaunchAppKey = keyof typeof LAUNCH_APP;

export type LaunchWorker = {
  id: WorkerId;
  short: string;
  line: string;
  flowLine: string;
  mission: string;
  jobs: string[];
  wont: string[];
  know: [LaunchAppKey, string][];
  tools: [LaunchAppKey, string][];
  when: string[];
  /** The heading over `when`. Workers that hand a request on say "Hands over to X when"; one that only recommends says what it waits for. */
  whenTitle?: string;
  ask: string;
  answer: string;
};

export const LAUNCH: Record<'wc' | 'tr' | 'sh' | 'hh' | 'kc' | 'aa' | 'mc' | 'if', LaunchWorker> = {
  wc: {
    id: 'wc', short: 'Employee Concierge', line: 'Talks to employees, routes the work', flowLine: 'Every request', mission: 'The one place employees ask for help.',
    jobs: ['Understands what someone needs', 'Looks up who’s asking', 'Sends it to the right worker', 'Keeps the person updated'],
    wont: ['Change your systems itself', 'Close a request without telling the person'],
    know: [['fskb', 'All IT articles']], tools: [['fs', 'Tickets and updates'], ['fsflow', 'Runs your workflows']],
    when: ['It can’t answer', 'Someone asks for a person', 'A request is urgent'],
    ask: 'My VPN keeps dropping', answer: 'On it. Ticket Resolver fixes VPN issues. I’ll update you here.',
  },
  tr: {
    id: 'tr', short: 'Ticket Resolver', line: 'Fixes VPN, password, MFA and access', flowLine: 'VPN, password, MFA', mission: 'Fixes common incidents before anyone has to.',
    jobs: ['Answers from known fixes', 'Sorts and summarises tickets', 'Finds the likely cause', 'Applies the fix within policy'],
    wont: ['Act outside your approval rules', 'Keep trying after a fix fails'],
    know: [['fskb', 'Known fixes, Runbooks']], tools: [['fs', 'Tickets and changes'], ['fsflow', 'Runs your workflows'], ['freddy', 'Summaries and suggestions']],
    when: ['A fix fails', 'The ticket isn’t one it handles', 'An approval is declined'],
    ask: 'I’m locked out of my account', answer: 'You’re unlocked. Sign in again, and set up MFA when asked.',
  },
  sh: {
    id: 'sh', short: 'Software Handler', line: 'Fulfils software requests', flowLine: 'Software requests', mission: 'Gets people the software they need, within policy.',
    jobs: ['Checks the request and licence', 'Picks your workflow', 'Runs approval and install', 'Confirms it works'],
    wont: ['Install without your approval workflow', 'Buy new licences'],
    know: [['fskb', 'Software policy and catalog']], tools: [['fscat', 'Requests and approvals'], ['fsitam', 'Software records'], ['fsflow', 'Runs your workflows']],
    when: ['An install fails', 'There’s no install path', 'An approval is declined'],
    ask: 'Can I get Figma?', answer: 'Your manager approved it. Figma will be on your laptop within the hour.',
  },
  hh: {
    id: 'hh', short: 'Hardware Handler', line: 'Fulfils device and hardware requests', flowLine: 'Devices and hardware', mission: 'Gets the right device to the right person.',
    jobs: ['Checks the request and eligibility', 'Picks your workflow', 'Reserves the device', 'Confirms delivery'],
    wont: ['Order outside your catalog', 'Skip your approval workflow'],
    know: [['fskb', 'Hardware standards and catalog']], tools: [['fscat', 'Requests and approvals'], ['fsitam', 'Assets and stock'], ['fsflow', 'Runs your workflows']],
    when: ['A device is out of stock', 'An approval is declined', 'Someone asks for a person'],
    ask: 'My laptop battery dies in an hour', answer: 'A replacement is reserved. Pick it up at the IT desk tomorrow.',
  },
  kc: {
    id: 'kc', short: 'Knowledge Curator', line: 'Keeps your knowledge base accurate', flowLine: 'Stale articles', mission: 'Keeps your articles correct, and never publishes without you.',
    jobs: ['Spots gaps from resolved tickets', 'Drafts the new or updated article', 'Checks it against your sources', 'Keeps the catalog current'],
    wont: ['Publish anything without your approval', 'Change an article it cannot source'],
    know: [['fskb', 'Every IT article']], tools: [['fs', 'Articles and tickets'], ['freddy', 'Drafts and summaries']],
    when: ['A draft needs a decision', 'It cannot source a change'],
    ask: 'This article is out of date', answer: 'Draft ready for your review, with 2 edits.',
  },
  aa: {
    id: 'aa', short: 'Automation Architect', line: 'Finds work that should be automated', flowLine: 'Recurring work', mission: 'Finds the work your agents repeat, drafts how to automate it, and never changes anything without you.',
    jobs: ['Finds recurring work that still reaches your agents', 'Sizes it from your last 90 days of tickets', 'Drafts the process as an SOP in plain language', 'Generates the Freshservice workflow once you approve the SOP'],
    wont: ['Change a ticket, workflow or article without your approval', 'Copy an unsafe step agents took, such as sharing credentials', 'Build the workflow itself: it opens in Workflow Automator'],
    know: [['fs', 'Tickets, conversations, resolution notes and lifecycle'], ['fskb', 'Existing SOPs in your articles']], tools: [['fsflow', 'Drafts Freshservice workflows']],
    when: ['A recommendation is ready to review', 'You edit the SOP before generating the workflow', 'A fix needs a connector that is not set up'],
    whenTitle: 'Waits for you when',
    ask: 'MFA resets reach agents every week', answer: 'Found the same MFA reset 53 times in 90 days. Drafted an SOP with manager approval. Review it, then generate the workflow.',
  },
  mc: {
    id: 'mc', short: 'Freshworker', line: 'Helps your agents inside their tickets', flowLine: 'Inside agents’ tickets', mission: 'Helps your agents inside the tickets they already work in, and never replies for them.',
    jobs: ['Summarises the ticket so far', 'Suggests a reply from your articles and similar tickets', 'Finds similar tickets and past fixes', 'Drafts the resolution note'],
    wont: ['Send a reply without the agent', 'Change a ticket field without the agent accepting it', 'Run in a ticket where you have not switched it on'],
    know: [['fskb', 'Your articles'], ['fs', 'Tickets, conversations and resolution notes']], tools: [['freddy', 'Summaries, replies and notes']],
    when: ['An agent opens a ticket where it is switched on', 'An agent asks for a reply, a summary or a note'],
    whenTitle: 'Helps when',
    ask: 'Customer says the VPN drops every hour', answer: 'Suggested a reply from 3 similar tickets and an article. The agent edits it and sends.',
  },
  if: {
    id: 'if', short: 'Insights Finder', line: 'Finds what is changing in your service data', flowLine: 'Service data', mission: 'Finds what is changing in your service data, and tells the person who owns it.',
    jobs: ['Watches resolution time, satisfaction, ticket volume and SLA', 'Spots a spike, a drop or a target at risk', 'Works out what is behind it', 'Sends it to the team that owns it'],
    wont: ['Change a ticket, setting or workflow', 'Send an insight to someone you have not chosen'],
    know: [['fs', 'Tickets, satisfaction and SLA, last 90 days']], tools: [['freddy', 'Finds the cause of a change']],
    when: ['An insight is ready for its owner', 'It cannot tell what is behind a change'],
    whenTitle: 'Tells a person when',
    ask: 'Resolution time went up this week', answer: 'Up 18% since Monday, mostly VPN tickets after the Okta change. Sent to the Network team.',
  },
};

/** Connected the day you start: everything Freshservice ships. Nothing else is assumed. */
export const LAUNCH_INCLUDED: { title: string; keys: LaunchAppKey[]; state: string; goLabel: string; goTo: string }[] = [
  { title: 'Knowledge, connected', keys: ['fskb'], state: 'Synced today', goLabel: 'Add knowledge', goTo: '/discover/knowledge' },
  { title: 'Connectors, connected', keys: ['fs', 'fsitam', 'fscat', 'fsflow', 'freddy'], state: 'Included with Freshservice', goLabel: 'Add connectors', goTo: '/discover/tools' },
];

/**
 * Apps a person may connect on top of Freshservice. Optional: the workers run without them.
 * `unlocks` is what starts running on its own once the app is connected; without it, that step goes to the handover group.
 */
export const LAUNCH_CONNECTABLE: { key: LaunchAppKey; what: string; unlocks: string; workers: WorkerId[]; suggested?: boolean }[] = [
  { key: 'entra', what: 'Accounts, MFA and access', unlocks: 'Unlock accounts, reset MFA and check who is asking', workers: ['wc', 'tr'], suggested: true },
  { key: 'intune', what: 'Device checks and fixes', unlocks: 'Check a device and push the fix to it', workers: ['tr', 'hh'], suggested: true },
  { key: 'sharepoint', what: 'Policies and standards', unlocks: 'More articles to answer from', workers: ['wc', 'sh'] },
  { key: 'confluence', what: 'Guides and runbooks', unlocks: 'More runbooks to follow', workers: ['tr'] },
];

/** Freshservice agent groups the handover can go to. Example data: a real account lists its own. */
export const LAUNCH_GROUPS: { name: string; meta: string; suggested?: boolean }[] = [
  { name: 'Service Desk', meta: '12 people. Gets most tickets today.', suggested: true },
  { name: 'Desktop Support', meta: '6 people. Devices and hardware.' },
  { name: 'Access and Identity', meta: '4 people. Accounts and access.' },
  { name: 'Network Operations', meta: '5 people. VPN, Wi-Fi and network.' },
  { name: 'Application Support', meta: '8 people. Business apps.' },
  { name: 'Software Licensing', meta: '3 people. Licences and renewals.' },
  { name: 'Hardware Procurement', meta: '3 people. Orders and stock.' },
  { name: 'IT Security', meta: '6 people. Incidents and access reviews.' },
  { name: 'Major Incident Team', meta: '4 people. Outages and urgent issues.' },
  { name: 'Change Advisory Board', meta: '7 people. Approves changes.' },
  { name: 'Database Admins', meta: '3 people. Databases and data access.' },
  { name: 'Cloud Infrastructure', meta: '5 people. Servers and cloud accounts.' },
  { name: 'Collaboration Tools', meta: '4 people. Email, Teams and Slack.' },
  { name: 'Onboarding and Offboarding', meta: '3 people. Joiners and leavers.' },
  { name: 'Service Desk, EMEA', meta: '9 people. London and Berlin hours.' },
  { name: 'Service Desk, APAC', meta: '7 people. Singapore and Sydney hours.' },
  { name: 'Field Services', meta: '10 people. On-site visits.' },
  { name: 'Executive Support', meta: '2 people. Leadership requests.' },
  { name: 'Facilities', meta: '6 people. Rooms, badges and desks.' },
  { name: 'HR Operations', meta: '5 people. People and payroll questions.' },
];

/** Employees who can be picked for a first, smaller rollout. Example data. */
export const LAUNCH_PEOPLE: { id: string; name: string; dept: string }[] = [
  ['Priya Raman', 'IT'], ['Daniel Okafor', 'IT'], ['Mei Lin', 'IT'], ['Lucas Moreau', 'Engineering'], ['Sara Lindqvist', 'Engineering'],
  ['Arjun Mehta', 'Engineering'], ['Hannah Weiss', 'Engineering'], ['Tomás García', 'Engineering'], ['Aisha Bello', 'Finance'], ['Oliver Hughes', 'Finance'],
  ['Yuki Tanaka', 'Finance'], ['Grace Kim', 'Marketing'], ['Mateo Rossi', 'Marketing'], ['Noor Haddad', 'Marketing'], ['Liam Murphy', 'Sales'],
  ['Chloé Dubois', 'Sales'], ['Ethan Brooks', 'Sales'], ['Fatima Zahra', 'Sales'], ['Ravi Kumar', 'Support'], ['Emma Schultz', 'Support'],
  ['Jonas Berg', 'Support'], ['Ana Costa', 'People'], ['Kwame Mensah', 'People'], ['Isabel Ortiz', 'Legal'], ['Noah Fischer', 'Legal'],
  ['Zara Ahmed', 'Operations'], ['Ben Carter', 'Operations'], ['Lena Novak', 'Design'], ['Samir Patel', 'Design'], ['Julia Santos', 'Product'],
].map(([name, dept]) => ({ id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, dept }));

/** The people in the Freshservice account, for choosing who is told about something. Example data: a real account lists its own. */
export const FS_ACCOUNT_USERS: { id: string; name: string; email: string; dept: string }[] = LAUNCH_PEOPLE.map((person) => ({
  ...person,
  email: `${person.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\s+/g, '.')}@acme.com`,
}));

export type PilotPerson = { id: string; name: string; email: string; /** The department, or "Not in your directory" for an address we don't know. */ dept: string; known: boolean };
const EMAIL = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
/** Every email address in a pasted block: a list, a spreadsheet column, "Name <name@acme.com>" lines. Lower-cased, once each, in order. */
export function parseEmails(text: string): string[] {
  return [...new Set((text.match(EMAIL) ?? []).map((email) => email.toLowerCase().replace(/[.'-]+$/, '')))];
}
/** A person chosen for a pilot, by id. A directory person is found by id; any other id is an email address, named from its first part. */
export function resolvePerson(id: string): PilotPerson {
  const known = FS_ACCOUNT_USERS.find((user) => user.id === id);
  if (known) return { ...known, known: true };
  const name = id.split('@')[0]!.split(/[._-]+/).filter(Boolean).map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ') || id;
  return { id, name, email: id, dept: 'Not in your directory', known: false };
}
/** The id a pilot list keeps for an address: the directory person's id when we know the address, otherwise the address itself. */
export const personIdForEmail = (email: string): string => FS_ACCOUNT_USERS.find((user) => user.email === email.toLowerCase())?.id ?? email.toLowerCase();

/** Where each channel can be deployed: Slack workspaces, Teams teams, Freshservice portals. Example data. */
export const LAUNCH_WHERE: Record<'slack' | 'teams' | 'portal', { label: string; options: string[] }> = {
  slack: { label: 'Slack workspace', options: ['Acme Corp', 'Acme EU', 'Acme Labs'] },
  teams: { label: 'Microsoft Teams team', options: ['Acme IT', 'Acme Everyone', 'Acme Engineering'] },
  /** One portal: the primary one, already chosen. It cannot be changed. */
  portal: { label: 'Freshservice portal', options: ['Employee portal'] },
};

/** Who can approve a knowledge draft before it publishes. */
export const LAUNCH_APPROVERS = ['Knowledge managers', 'Service desk leads', 'IT leadership'] as const;

/** When the team answers handovers. Outside these hours the after-hours group gets them. */
export const LAUNCH_HOURS: { id: string; label: string }[] = [
  { id: 'always', label: 'Always on (24/7)' },
  { id: 'work', label: 'Working hours, Mon to Fri, 9:00 to 18:00' },
  { id: 'custom', label: 'Custom hours' },
];

/** The examples the round-trip map plays. `ok: false` is the one that goes to a person. */
export const LAUNCH_SCENARIOS: { key: string; label: string; quote: string; worker: 'tr' | 'sh' | 'hh'; ok: boolean; caption: string }[] = [
  { key: 'vpn', label: 'VPN issue', quote: 'My VPN keeps dropping', worker: 'tr', ok: true, caption: 'Ticket Resolver fixes it. The reply lands in Slack.' },
  { key: 'sw', label: 'Software request', quote: 'Can I get Figma?', worker: 'sh', ok: true, caption: 'Software Handler runs your approval, then installs it.' },
  { key: 'hw', label: 'New device', quote: 'My laptop battery dies in an hour', worker: 'hh', ok: true, caption: 'Hardware Handler reserves a replacement.' },
  { key: 'ho', label: 'Can’t finish', quote: 'I can’t open the finance share', worker: 'tr', ok: false, caption: 'Your team gets it, with a summary of what was tried.' },
];

/** How long each phase of the map lasts, in ms. */
export const MAP_PHASES = [1000, 1000, 1500, 1000, 1000, 2600] as const;

export const LAUNCH_TRUST: { glyph: string; text: string }[] = [
  { glyph: 'M12 3l7.5 3v5.5c0 4.6-3.1 8.1-7.5 9.5c-4.4-1.4-7.5-4.9-7.5-9.5V6z', text: 'Nothing changes until you go live' },
  { glyph: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z', text: 'Works within your Freshservice roles and approvals' },
  { glyph: 'M4 6h16M4 12h16M4 18h10', text: 'Every step is logged and visible' },
  { glyph: 'M9 5v14M15 5v14', text: 'Pause one worker, or all, any time' },
  { glyph: 'M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0', text: 'A person gets anything it can’t finish' },
];

export const LAUNCH_ARTICLES = ['What is a digital worker?', 'How workers pass work to each other', 'Handovers: staying in control', 'Which apps workers use, and why'];

/** The human group every worker hands over to, once the person has chosen it. `null` until then. */
export function launchHand(state: { stepsDone: Partial<Record<WorkerId, Partial<Record<string, boolean>>>>; settings: Record<WorkerId, unknown> }): string | null {
  return state.stepsDone.wc?.handover ? ((state.settings.wc as { handover?: { group?: string } }).handover?.group ?? null) : null;
}
