/** Feed structure for the tour, minus the first-time welcome. Content is the existing tour. */

export const FEED = [
  {
    id: 'crew',
    eyebrow: 'Your crew',
    title: 'Work flows down.',
    lead: 'The Concierge hears every request at the top. Below it, workers do the work, help each other, and learn. None are live yet.',
  },
  {
    id: 'watch',
    eyebrow: 'How they work together',
    title: 'Follow one request.',
    lead: 'See who takes it, who they ask, and when a person steps in.',
  },
  {
    id: 'tools',
    eyebrow: 'Your connectors',
    title: 'Your connectors, everywhere.',
    lead: 'Our SOPs never name a brand. They say “chat”, not “Slack”. Choose your app here once, and every SOP and every worker uses it.',
  },
  {
    id: 'library',
    eyebrow: 'Your library',
    title: 'You choose what they know.',
    lead: 'Your knowledge can live in many places. Share what helps. Keep the rest private. Nothing is shared until you switch it on.',
  },
  {
    id: 'sim',
    eyebrow: 'Simulate Digits',
    title: 'Simulate Digits on your past tickets.',
    lead: '',
  },
] as const;

export type FeedId = (typeof FEED)[number]['id'];

export const PLANS = ['Growth', 'Pro', 'Enterprise'] as const;

export const TIERS = [
  { id: 'hear', name: 'Hears', detail: 'Every request starts here.' },
  { id: 'work', name: 'Does the work', detail: 'Takes the ticket, or hands over what you have.' },
  { id: 'help', name: 'Helps', detail: 'Adds facts to a ticket. Never owns it.' },
  { id: 'learn', name: 'Learns', detail: 'Gets better after tickets close.' },
] as const;

export type TourWorker = {
  id: string;
  name: string;
  tier: 'hear' | 'work' | 'help' | 'learn' | 'biz';
  group?: 'Fixes' | 'Hands over';
  line: string;
  jobs: string[];
  plan: [number, number, number];
};

export const WORKERS: TourWorker[] = [
  { id: 'conc', name: 'Employee Concierge', tier: 'hear', line: 'Your front door. Answers, or assigns the right worker.', jobs: ['Understand what people need', 'Solve simple requests in chat', 'Keep people updated', 'Know who is asking', 'Assign work and hand off', 'Guide people before things break'], plan: [4, 5, 6] },
  { id: 'tr', name: 'Ticket Resolver', tier: 'work', group: 'Fixes', line: 'Works a ticket from start to finish.', jobs: ['Sort and route tickets', 'Spot tickets tied to an outage', 'Find the cause', 'Fix it, with approval', 'Check it stayed fixed'], plan: [0, 3, 5] },
  { id: 'ir', name: 'Incident Resolver', tier: 'work', group: 'Fixes', line: 'Finds and fixes the cause of outages.', jobs: ['Find the root cause', 'Run known fixes', 'Draft the timeline', 'Track follow-ups'], plan: [0, 2, 4] },
  { id: 'hh', name: 'Hardware Handler', tier: 'work', group: 'Hands over', line: 'Laptops and devices, in and out.', jobs: ['Find and match devices', 'Keep device records right', 'Give and take back devices', 'Spot setup drift'], plan: [2, 3, 4] },
  { id: 'sh', name: 'Software Handler', tier: 'work', group: 'Hands over', line: 'Apps and licences, given and taken back.', jobs: ['Find the software in use', 'Match licences to use', 'Give and remove software', 'Check access is still right', 'Reclaim unused licences'], plan: [0, 3, 5] },
  { id: 'io', name: 'Incident Orchestrator', tier: 'help', line: 'Keeps people and updates moving.', jobs: ['Bring in the right people', 'Keep everyone updated', 'Watch reliability targets'], plan: [0, 1, 3] },
  { id: 'so', name: 'Signal Orchestrator', tier: 'help', line: 'Turns alert floods into a few incidents.', jobs: ['Group related alerts', 'Decide when it’s an incident'], plan: [0, 2, 2] },
  { id: 'ia', name: 'Infrastructure Advisor', tier: 'help', line: 'Spots risk in your infrastructure.', jobs: ['Risk before changes', 'Patch priorities', 'Capacity advice', 'Config drift'], plan: [0, 1, 4] },
  { id: 'sm', name: 'Service Mapper', tier: 'help', line: 'Shows which services are affected.', jobs: ['Find the service behind a ticket', 'Link services to work', 'Assess business impact', 'Spot missing service data'], plan: [0, 0, 4] },
  { id: 'kc', name: 'Knowledge Curator', tier: 'learn', line: 'Writes what’s missing. Retires what’s stale.', jobs: ['Write articles from fixed tickets', 'Keep articles current', 'Retire duplicates', 'Find gaps', 'Translate articles'], plan: [0, 5, 5] },
  { id: 'cc', name: 'Catalog Curator', tier: 'learn', line: 'Keeps request forms clear.', jobs: ['Create offerings', 'Simplify forms', 'Retire stale items', 'Speed up fulfilment'], plan: [4, 4, 4] },
  { id: 'ae', name: 'Agent Enabler', tier: 'learn', line: 'Helps admins set up Freshservice.', jobs: ['Build setup from intent', 'Fix broken setup', 'Check change impact', 'Simplify setup'], plan: [0, 4, 4] },
  { id: 'pf', name: 'Problem Finder', tier: 'learn', line: 'Finds the cause of repeat tickets.', jobs: ['Spot repeat problems', 'Find the root cause', 'Recommend a lasting fix', 'Check it stopped'], plan: [0, 0, 4] },
  { id: 'cp', name: 'Change Planner', tier: 'biz', line: 'Plans changes and checks risk.', jobs: ['Build the plan', 'Assess risk', 'Pick the window', 'Coordinate approvals', 'Check the result'], plan: [0, 5, 5] },
  { id: 'al', name: 'Asset Lifecycle Orchestrator', tier: 'biz', line: 'Warranties, audits and refreshes.', jobs: ['Warranty and maintenance', 'Audit evidence', 'Refresh planning', 'Asset sign-off'], plan: [0, 2, 4] },
  { id: 'ro', name: 'Release Orchestrator', tier: 'biz', line: 'Bundles changes into releases.', jobs: ['Assemble releases', 'Check readiness', 'Run the release', 'Check the outcome'], plan: [0, 0, 4] },
  { id: 'po', name: 'Portfolio Optimizer', tier: 'biz', line: 'Plans projects around capacity.', jobs: ['Prioritise demand', 'Capacity plans', 'Delivery risk', 'Rebalance', 'Summaries for leaders'], plan: [0, 0, 5] },
];

export function workerById(id: string) {
  const worker = WORKERS.find((item) => item.id === id);
  if (!worker) throw new Error(`Unknown worker ${id}`);
  return worker;
}

export function onPlan(worker: TourWorker, plan: number) {
  return worker.plan[plan] > 0;
}

export type ToolRole = {
  id: string;
  name: string;
  detail: string;
  starter: string;
  options: string[];
  detected: string;
  source: string;
  usedBy: string[];
};

export const ROLES: ToolRole[] = [
  { id: 'chat', name: 'Chat', detail: 'Where employees talk to the Concierge', starter: 'Slack', options: ['Slack', 'Microsoft Teams', 'Google Chat'], detected: 'Microsoft Teams', source: 'Found in your Freshservice integrations', usedBy: ['Employee Concierge', 'Ticket Resolver', 'Incident Orchestrator'] },
  { id: 'id', name: 'Sign-in and access', detail: 'Accounts, passwords and MFA', starter: 'Okta', options: ['Okta', 'Microsoft Entra ID', 'Google Workspace', 'JumpCloud'], detected: 'Microsoft Entra ID', source: '1,240 users synced from Entra ID', usedBy: ['Ticket Resolver', 'Software Handler'] },
  { id: 'dev', name: 'Device management', detail: 'Laptops and phones', starter: 'Jamf', options: ['Jamf', 'Microsoft Intune', 'Kandji'], detected: 'Microsoft Intune', source: 'Found in your asset sources', usedBy: ['Hardware Handler', 'Ticket Resolver'] },
  { id: 'hr', name: 'People data', detail: 'Who works here, and their manager', starter: 'Workday', options: ['Workday', 'BambooHR', 'HiBob'], detected: 'Workday', source: 'Matches the starter setup', usedBy: ['Employee Concierge', 'Hardware Handler', 'Software Handler'] },
  { id: 'buy', name: 'Purchasing', detail: 'Buying software and hardware', starter: 'Coupa', options: ['Coupa', 'SAP Ariba', 'None'], detected: 'None', source: 'Nothing connected yet', usedBy: ['Software Handler', 'Hardware Handler'] },
  { id: 'oncall', name: 'On-call', detail: 'Who to wake up', starter: 'PagerDuty', options: ['PagerDuty', 'Opsgenie', 'Freshservice on-call'], detected: 'Freshservice on-call', source: 'Found in your Freshservice setup', usedBy: ['Incident Resolver', 'Incident Orchestrator'] },
];

export const SOPS = [
  { id: 'sw', name: 'Software request', steps: ['Confirm the request in {chat}', 'Check the manager in {hr}', 'Buy a licence in {buy}', 'Grant access in {id}', 'Tell the employee in {chat}'] },
  { id: 'new', name: 'New starter setup', steps: ['Read the start date from {hr}', 'Create the account in {id}', 'Ship a laptop with {dev}', 'Say welcome in {chat}'] },
  { id: 'mfa', name: 'MFA device change', steps: ['Verify the employee in {chat}', 'A person approves', 'Reset MFA in {id}', 'Confirm in {chat}'] },
  { id: 'pw', name: 'Password reset', steps: ['Verify the employee in {chat}', 'Reset the password in {id}', 'Confirm in {chat}'] },
  { id: 'mi', name: 'Major incident', steps: ['Page people with {oncall}', 'Post updates in {chat}', 'Record the timeline in Freshservice'] },
];

export const KNOWLEDGE = [
  { group: 'Freshservice knowledge base', items: [{ id: 'it', name: 'IT help', articles: 186, sensitive: false }, { id: 'company', name: 'Company policies', articles: 42, sensitive: false }, { id: 'assets', name: 'Assets and hardware', articles: 38, sensitive: false }, { id: 'run', name: 'Runbooks', articles: 55, sensitive: false }] },
  { group: 'SharePoint · HR site', items: [{ id: 'hr', name: 'HR policies', articles: 64, sensitive: true }, { id: 'payroll', name: 'Payroll and benefits', articles: 19, sensitive: true }] },
  { group: 'Confluence · Security space', items: [{ id: 'sec', name: 'Security', articles: 31, sensitive: true }] },
];

export function knowledgeShared(knowledge: Record<string, boolean>) {
  return KNOWLEDGE.reduce((sum, group) => sum + group.items.filter((item) => knowledge[item.id]).length, 0);
}

export function knowledgeTotal() {
  return KNOWLEDGE.reduce((sum, group) => sum + group.items.length, 0);
}
