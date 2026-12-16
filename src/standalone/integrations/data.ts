/**
 * Integrations for the standalone Studio, after "Integrations: UI content for standalone Workforce Studio".
 * Every number, account name, time and Digit-to-skill line here is example data. Tool counts for Okta (55),
 * Microsoft Entra ID (18) and Jamf Pro (57) come from the Workforce Studio build.
 */

export type GroupId = 'helpdesk' | 'knowledge' | 'channels' | 'actions' | 'custom';
export type ActionsSub = 'people' | 'devices' | 'other';
export type DigitKey = 'wc' | 'tr' | 'sh' | 'hh' | 'kc';
export type Flow = 'oauth' | 'apikey' | 'request' | 'auto' | 'custom';

export const DIGIT_NAME: Record<DigitKey, string> = {
  wc: 'Employee Concierge',
  tr: 'Ticket Resolver',
  sh: 'Software Handler',
  hh: 'Hardware Handler',
  kc: 'Knowledge Curator',
};

export interface Tool { name: string; about: string; write?: boolean }

export interface Integration {
  id: string;
  name: string;
  group: GroupId;
  sub?: ActionsSub;
  about: string;
  /** Which Digit uses which skills, once connected. */
  skills: Partial<Record<DigitKey, string[]>>;
  flow: Flow;
  /** Total tools, when the build knows it. Otherwise the sample list's length. */
  toolCount?: number;
  tools?: Tool[];
  /** Knowledge sources count in their own unit. */
  unit?: 'articles' | 'pages' | 'files' | 'documents';
  count?: number;
  /** What it manages, for the panel's About line. */
  aboutLong?: string;
  /** Sign-in host shown once connected. */
  host?: string;
  recommended?: { title: string; why: string; outcome: string; tickets: number; button: string };
  /** Custom servers. */
  custom?: { host: string; addedBy: string; tools: number };
}

export const GROUPS: { id: GroupId; label: string; line: string }[] = [
  { id: 'helpdesk', label: 'Helpdesk', line: 'Where tickets come from. Digits join it like new teammates, pick up work, and hand it back.' },
  { id: 'knowledge', label: 'Knowledge', line: "What Digits answer from. Your helpdesk's Help Center comes in automatically." },
  { id: 'channels', label: 'Channels', line: 'Where people ask Digits. Nothing reaches employees until you go live.' },
  { id: 'actions', label: 'Actions', line: 'Systems Digits can act in. They only read until you choose what they may change.' },
  { id: 'custom', label: 'Custom', line: 'Your own MCP servers. Your IT security team reviews each one before Digits can use it.' },
];

export const SHORT_LINE: Record<GroupId, string> = {
  helpdesk: 'Where tickets come from',
  knowledge: 'What Digits answer from',
  channels: 'Where people ask Digits',
  actions: 'Systems Digits can act in',
  custom: 'Your own MCP servers',
};

export const ACTION_SUBS: { id: ActionsSub; label: string; line: string }[] = [
  { id: 'people', label: 'People and identity', line: 'Confirms who is asking, and who their manager is. Digits only read until you choose what they may change.' },
  { id: 'devices', label: 'Devices', line: 'Checks a device, or whether an install worked.' },
  { id: 'other', label: 'Other apps', line: 'Apps your Digits can reach out of the box.' },
];

const KNOW = { tr: ['Search knowledge sources'], wc: ['Search knowledge sources'] };
const CHAT = { wc: ['Answer questions', 'Hand over to a person'] };

export const INTEGRATIONS: Integration[] = [
  // Helpdesk
  { id: 'zendesk', name: 'Zendesk', group: 'helpdesk', about: 'Tickets, Help Center and macros.', flow: 'oauth', host: 'acme.zendesk.com', skills: { tr: ['Triage tickets', 'Reply to requesters', 'Close tickets'] }, toolCount: 24,
    tools: [{ name: 'Read ticket', about: 'Read a ticket and its comments.' }, { name: 'Search tickets', about: 'Find tickets by requester, status or text.' }, { name: 'Add public reply', about: 'Reply to the requester on a ticket.', write: true }, { name: 'Set ticket status', about: 'Move a ticket to Pending, Solved or Closed.', write: true }],
    aboutLong: 'Zendesk is where your tickets live. Connected, Digits read tickets, reply to requesters and close what they resolve.' },
  { id: 'freshservice', name: 'Freshservice', group: 'helpdesk', about: 'Tickets, requests, assets and solution articles.', flow: 'apikey', host: 'acme.freshservice.com', skills: { tr: ['Triage tickets', 'Close tickets'], sh: ['Place catalogue requests'] }, toolCount: 31,
    tools: [{ name: 'Read ticket', about: 'Read a ticket and its conversation.' }, { name: 'Read asset', about: 'Look up an asset and who it belongs to.' }, { name: 'Add reply', about: 'Reply to the requester.', write: true }, { name: 'Place service request', about: 'Raise a catalogue request for someone.', write: true }],
    aboutLong: 'Freshservice is where your tickets, requests and assets live. Connected, Digits read and resolve tickets and place catalogue requests.' },
  { id: 'servicenow', name: 'ServiceNow', group: 'helpdesk', about: 'Incidents, requests and knowledge.', flow: 'request', skills: {} },

  // Knowledge
  { id: 'helpcenter', name: 'Help Center', group: 'knowledge', about: 'Articles from your helpdesk. Imported automatically.', flow: 'auto', skills: KNOW, unit: 'articles', count: 100,
    tools: [{ name: 'Search articles', about: 'Find the article that answers a question.' }, { name: 'Read article', about: 'Read an article in full.' }],
    aboutLong: "Your helpdesk's own articles. Digits answer from them, and Knowledge Curator keeps them current." },
  { id: 'confluence', name: 'Confluence', group: 'knowledge', about: 'Spaces and pages your teams write and keep.', flow: 'oauth', host: 'acme.atlassian.net', skills: KNOW, unit: 'pages', count: 120,
    tools: [{ name: 'Search pages', about: 'Find pages across the spaces you choose.' }, { name: 'Read page', about: 'Read a page and its attachments.' }],
    recommended: { title: 'Let Digits answer from your runbooks', why: '12 tickets had no matching article, mostly VPN setup. Your runbooks may already cover them.', outcome: 'Answers come from what your team already keeps.', tickets: 12, button: 'Connect Confluence' } },
  { id: 'sharepoint', name: 'SharePoint', group: 'knowledge', about: 'Sites and document libraries across your company.', flow: 'oauth', host: 'acme.sharepoint.com', skills: KNOW, unit: 'files', count: 65 },
  { id: 'gdrive', name: 'Google Drive', group: 'knowledge', about: 'Docs, Sheets and PDFs in shared drives.', flow: 'oauth', host: 'acme.com', skills: KNOW, unit: 'documents', count: 31 },
  { id: 'box', name: 'Box', group: 'knowledge', about: 'Files and folders in shared Box spaces.', flow: 'oauth', host: 'acme.box.com', skills: KNOW, unit: 'files', count: 48 },
  { id: 'website', name: 'Public website', group: 'knowledge', about: 'Help pages on your own site.', flow: 'oauth', host: 'help.acme.com', skills: KNOW, unit: 'pages', count: 22 },

  // Channels
  { id: 'slack', name: 'Slack', group: 'channels', about: 'Employees ask Digits in Slack.', flow: 'oauth', host: 'acme.slack.com', skills: CHAT,
    tools: [{ name: 'Read messages', about: 'Read messages sent to Employee Concierge.' }, { name: 'Send message', about: 'Reply in the same thread.', write: true }] },
  { id: 'teams', name: 'Microsoft Teams', group: 'channels', about: 'Employees ask Digits in Teams.', flow: 'oauth', host: 'acme.onmicrosoft.com', skills: CHAT,
    tools: [{ name: 'Read messages', about: 'Read messages sent to Employee Concierge.' }, { name: 'Send message', about: 'Reply in the same chat.', write: true }] },
  { id: 'email', name: 'Email', group: 'channels', about: 'A support address Digits read and reply from.', flow: 'oauth', host: 'help@acme.com', skills: CHAT },
  { id: 'portal', name: 'Help portal', group: 'channels', about: "Digits in your helpdesk's employee portal.", flow: 'auto', skills: CHAT },

  // Actions
  { id: 'okta', name: 'Okta', group: 'actions', sub: 'people', about: 'Users, groups, sign-in and devices.', flow: 'oauth', host: 'acme.okta.com', toolCount: 55, skills: { tr: ['Reset password', 'Unlock account'], sh: ['Add user to group'] },
    aboutLong: 'Okta manages who your people are and how they sign in. Connected, Digits can reset passwords, unlock accounts and add people to groups.',
    tools: [{ name: 'Read user', about: 'Look up a person, their status and groups.' }, { name: 'List groups', about: 'See the groups a person is in.' }, { name: 'Activate user', about: 'Move a user back to an active state.', write: true }, { name: 'Add user to group', about: 'Add a user to an Okta group.', write: true }, { name: 'Reset password', about: 'Send a password reset to the person.', write: true }, { name: 'Unlock account', about: 'Unlock an account locked by failed sign-ins.', write: true }],
    recommended: { title: 'Let Ticket Resolver reset passwords', why: "8 password-reset tickets couldn't be resolved in your last test run. Identity is checked before every reset.", outcome: 'Resets in seconds. MFA still goes to a person.', tickets: 8, button: 'Connect Okta' } },
  { id: 'entra', name: 'Microsoft Entra ID', group: 'actions', sub: 'people', about: 'Directory, groups, licences and account unlock. Formerly Azure AD.', flow: 'oauth', host: 'acme.onmicrosoft.com', toolCount: 18, skills: { tr: ['Unlock account'], sh: ['Add licence'] },
    tools: [{ name: 'Read user', about: 'Look up a person in the directory.' }, { name: 'Read licences', about: 'See which licences a person has.' }, { name: 'Unlock account', about: 'Unlock an account locked by failed sign-ins.', write: true }, { name: 'Assign licence', about: 'Give a person a licence.', write: true }] },
  { id: 'gworkspace', name: 'Google Workspace', group: 'actions', sub: 'people', about: 'Users, groups and shared drives.', flow: 'oauth', host: 'acme.com', skills: { tr: ["Find a person's manager"] } },
  { id: 'workday', name: 'Workday', group: 'actions', sub: 'people', about: 'Who people are, and who their manager is.', flow: 'oauth', host: 'acme.workday.com', skills: { tr: ['Find the manager for approvals'] } },
  { id: 'intune', name: 'Microsoft Intune', group: 'actions', sub: 'devices', about: 'Devices and installs for Windows and mixed fleets.', flow: 'oauth', host: 'acme.onmicrosoft.com', skills: { hh: ['Check a device', 'Restart a device'] },
    tools: [{ name: 'Read device', about: 'See a device, its health and owner.' }, { name: 'List installs', about: 'Check whether an install worked.' }, { name: 'Restart device', about: 'Restart a managed device.', write: true }, { name: 'Sync device', about: 'Ask a device to check in now.', write: true }],
    recommended: { title: 'Let Ticket Resolver act in Intune', why: "5 device tickets went to people in your last test run. Without Intune it can't check or restart a device.", outcome: 'Device fixes without a person.', tickets: 5, button: 'Connect Intune' } },
  { id: 'jamf', name: 'Jamf Pro', group: 'actions', sub: 'devices', about: 'Devices and installs for Mac fleets.', flow: 'oauth', host: 'acme.jamfcloud.com', toolCount: 57, skills: { hh: ['Check a device', 'Push a profile', 'Lock a device'] },
    tools: [{ name: 'Read computer', about: 'See a Mac, its health and owner.' }, { name: 'Push profile', about: 'Send a configuration profile to a Mac.', write: true }, { name: 'Wipe a device', about: 'Erase a managed device.', write: true }] },
  { id: 'kandji', name: 'Kandji', group: 'actions', sub: 'devices', about: 'Devices and installs for Apple fleets.', flow: 'oauth', host: 'acme.kandji.io', skills: { hh: ['Check a device', 'Push a profile'] } },
  { id: 'jira', name: 'Jira', group: 'actions', sub: 'other', about: 'Issues and project context.', flow: 'oauth', host: 'acme.atlassian.net', skills: { tr: ['Create an incident', 'Update an issue'] } },
  { id: 'exchange', name: 'Exchange Online', group: 'actions', sub: 'other', about: 'Mailboxes, rules and email activity.', flow: 'oauth', host: 'acme.onmicrosoft.com', skills: { tr: ['Check a mailbox', 'List mail rules'] } },
  { id: 'datadog', name: 'Datadog', group: 'actions', sub: 'other', about: 'Monitors, metrics and incidents.', flow: 'oauth', host: 'acme.datadoghq.com', skills: { tr: ['Read an incident', 'Query metrics'] } },

  // Custom (example servers)
  { id: 'acme-ops', name: 'Acme Ops MCP', group: 'custom', about: 'Runbooks and on-call tools for the ops team.', flow: 'custom', skills: { tr: ['Run a runbook', 'Page on-call'] }, custom: { host: 'ops.acme.com', addedBy: 'Priya Raman', tools: 12 } },
  { id: 'software-catalog', name: 'Software catalog MCP', group: 'custom', about: 'Approved software and licence counts.', flow: 'custom', skills: { sh: ['Check a licence', 'Reserve a seat'] }, custom: { host: 'catalog.acme.com', addedBy: 'Marcus Lee', tools: 8 } },
  { id: 'procurement', name: 'Procurement MCP', group: 'custom', about: 'Purchase orders and vendors.', flow: 'custom', skills: {}, custom: { host: 'buy.acme.com', addedBy: 'Nithin', tools: 6 } },
];

export const byId = (id: string) => INTEGRATIONS.find((i) => i.id === id);

/** The tools shown in the panel: the app's own list, or ones made from its skills. */
export function toolsOf(app: Integration): Tool[] {
  if (app.tools?.length) return app.tools;
  const skills = Object.values(app.skills).flat();
  const reads = [{ name: `Read ${app.name} data`, about: `Look things up in ${app.name}.` }];
  return [...reads, ...skills.map((s) => ({ name: s, about: `${s} in ${app.name}.`, write: !/^(Find|Read|Check|List|Query|Search)/.test(s) }))];
}

export const toolTotal = (app: Integration) => app.custom?.tools ?? app.toolCount ?? toolsOf(app).length;

export function skillCount(app: Integration) {
  const entries = Object.entries(app.skills) as [DigitKey, string[]][];
  return { skills: entries.reduce((n, [, s]) => n + s.length, 0), digits: entries.length };
}
