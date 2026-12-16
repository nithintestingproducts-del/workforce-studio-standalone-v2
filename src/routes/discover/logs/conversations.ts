import type { WorkerId } from '../../../lib/studio';

/*
  Conversation logs, as the employee lived them. A log is a back-and-forth with three kinds of entry and no others:

    employee  what the employee sent
    worker    what a digital worker sent back (requester-facing); the reply itself says what it covered
    internal  the work in between, which the employee never sees: one or more steps

  Every step has the same four parts: the worker, the job it was doing, the tools it used (internal to Freshservice, or an
  external connector), and what each tool returned or was given (its metadata). Skills, confidence, judgement, root cause and
  trace summaries are not part of a log.

  A handoff to a person is a step too (it says who and why), followed by a worker message telling the employee a person will
  answer. The conversation ends there.
*/

export type LogStatus = 'resolved' | 'escalated';

export type LogTool = {
  app: string;
  /** What it did there, in words. */
  action: string;
  /** What it was given or what came back, as label and value. */
  meta: [string, string][];
};

export type LogStep = {
  worker: WorkerId;
  job: string;
  /** One line: what this step did. */
  title: string;
  tools: LogTool[];
  /** A handoff to a person: who now has it, and why. */
  handoff?: { to: string };
};

export type LogEntry =
  | { type: 'employee'; at: string; text: string }
  | { type: 'worker'; at: string; worker: WorkerId; text: string }
  | { type: 'internal'; at: string; steps: LogStep[] };

export type ConversationLog = {
  /** The conversation ID, without the #. */
  id: string;
  title: string;
  requester: string;
  channel: 'Slack' | 'Teams' | 'Portal' | 'Email';
  date: string;
  /** When it started, as the list shows it. */
  time: string;
  status: LogStatus;
  /** How it ended, said once at the foot of the conversation. */
  ended: string;
  entries: LogEntry[];
};

export const STATUS_LABEL: Record<LogStatus, string> = { resolved: 'Resolved', escalated: 'Escalated' };

const KB = 'Freshservice knowledge base';
const AI = 'Freshservice AI';
const FS = 'Freshservice';
const WF = 'Freshservice workflows';

/** The Concierge's first step on every conversation: what was asked, and who should do it. */
const understood = (intent: string, to: string): LogStep => ({
  worker: 'wc', job: 'Intent Understanding', title: `Understood the request and chose ${to}`,
  tools: [{ app: AI, action: 'Identify intent and goal', meta: [['Intent', intent], ['Goes to', to]] }],
});
const handedTo = (name: string, ticket: string): LogStep => ({
  worker: 'wc', job: 'Worker Orchestration', title: `Handed the request to ${name}`,
  tools: [{ app: FS, action: 'Create the ticket with full context', meta: [['Ticket', ticket], ['Context passed', 'The conversation so far and the employee profile']] }],
});

export const CONVERSATIONS: ConversationLog[] = [
  {
    id: '4821', title: 'Parental leave policy for primary caregivers', requester: 'Priya Ramesh', channel: 'Slack', date: 'Apr 16', time: '14:14',
    status: 'escalated', ended: 'Escalated to HR Operations',
    entries: [
      { type: 'employee', at: '2:14 PM', text: 'What is the parental leave policy for primary caregivers?' },
      { type: 'internal', at: '2:14 PM', steps: [understood('Policy question · parental leave', 'Ticket Resolver'), handedTo('Ticket Resolver', '#4821')] },
      { type: 'worker', at: '2:14 PM', worker: 'wc', text: 'Thanks, Priya. I’m checking the current policy for you now.' },
      { type: 'internal', at: '2:14 PM', steps: [
        { worker: 'tr', job: 'Incident Deflection', title: 'Searched the knowledge base for the policy', tools: [
          { app: KB, action: 'Match known resolution', meta: [['Searched for', 'parental leave, primary caregiver, 2025'], ['Articles read', '3, in HR policies'], ['Closest article', 'Parental Leave (2023)']] },
        ] },
        { worker: 'tr', job: 'Incident Deflection', title: 'Found the article is out of date for this question', tools: [
          { app: AI, action: 'Compare the question with the article', meta: [['Article covers', 'Leave up to 2024'], ['Asked about', 'The 2025 update']] },
        ] },
        { worker: 'tr', job: 'Human Assistance', title: 'Handed the question to HR Operations', handoff: { to: 'HR Operations' }, tools: [
          { app: FS, action: 'Assign to group', meta: [['Group', 'HR Operations'], ['Ticket', '#4821']] },
        ] },
      ] },
      { type: 'worker', at: '2:15 PM', worker: 'wc', text: 'Priya, the policy I can see is from 2023 and doesn’t cover the 2025 update, so I’ve passed your question to HR Operations. A person will reply to you here in this thread.' },
    ],
  },
  {
    id: '4818', title: 'Reset my password', requester: 'Daniel Okafor', channel: 'Portal', date: 'Today', time: '09:14',
    status: 'resolved', ended: 'Resolved by Ticket Resolver',
    entries: [
      { type: 'employee', at: '9:14 AM', text: 'I forgot my password and can’t sign in to my laptop.' },
      { type: 'internal', at: '9:14 AM', steps: [
        { worker: 'tr', job: 'Context Enrichment', title: 'Checked who is asking', tools: [{ app: 'Microsoft Entra ID', action: 'Look up the account', meta: [['Account', 'daniel.okafor@acme.com'], ['State', 'Active, not locked']] }] },
        { worker: 'tr', job: 'Incident Resolution', title: 'Reset the password through a workflow', tools: [
          { app: WF, action: 'Execute resolution path', meta: [['Workflow', 'Reset password'], ['Result', 'Temporary password sent by SMS']] },
          { app: 'Microsoft Entra ID', action: 'Reset password', meta: [['Account', 'daniel.okafor@acme.com'], ['Change at next sign-in', 'Yes']] },
        ] },
      ] },
      { type: 'worker', at: '9:14 AM', worker: 'tr', text: 'Done. I’ve sent a temporary password to the phone on your account. Sign in with it and you’ll be asked to choose a new one.' },
      { type: 'employee', at: '9:15 AM', text: 'Got it, I’m in. Thanks!' },
      { type: 'internal', at: '9:15 AM', steps: [{ worker: 'tr', job: 'Incident Resolution', title: 'Wrote the resolution note and closed the ticket', tools: [{ app: AI, action: 'Update resolution notes', meta: [['Ticket', '#4818'], ['Note', 'Password reset, sign-in confirmed by the employee']] }] }] },
    ],
  },
  {
    id: '4817', title: 'My payslip shows the wrong bank account', requester: 'Ana Silva', channel: 'Portal', date: 'Today', time: '09:11',
    status: 'escalated', ended: 'Escalated to the Payroll team',
    entries: [
      { type: 'employee', at: '9:11 AM', text: 'My payslip shows my old bank account. I changed it last month.' },
      { type: 'internal', at: '9:11 AM', steps: [
        { worker: 'tr', job: 'Incident Deflection', title: 'Searched the knowledge base', tools: [{ app: KB, action: 'Match known resolution', meta: [['Searched for', 'payslip bank account change'], ['Closest article', 'Update your bank details (self-service)']] }] },
        { worker: 'tr', job: 'Human Assistance', title: 'Handed it to Payroll', handoff: { to: 'Payroll team' }, tools: [{ app: FS, action: 'Assign to group', meta: [['Group', 'Payroll'], ['Ticket', '#4817']] }] },
      ] },
      { type: 'worker', at: '9:12 AM', worker: 'tr', text: 'Bank details can only be changed by Payroll, so I’ve passed this to them with what you told me. A person from Payroll will reply on this ticket.' },
    ],
  },
  {
    id: '4816', title: 'Access to Confluence', requester: 'Lucas Moreau', channel: 'Portal', date: 'Today', time: '09:04',
    status: 'resolved', ended: 'Resolved by Ticket Resolver',
    entries: [
      { type: 'employee', at: '9:04 AM', text: 'Can I get access to Confluence? I joined the platform team this week.' },
      { type: 'internal', at: '9:04 AM', steps: [
        { worker: 'tr', job: 'Incident Resolution', title: 'Found a spare seat and added Lucas', tools: [
          { app: WF, action: 'Select resolution path', meta: [['Workflow', 'Grant app access'], ['Approval', 'Not needed for this app']] },
          { app: 'Atlassian', action: 'Add user to product', meta: [['Product', 'Confluence'], ['Seat', '1 of 3 spare seats used']] },
        ] },
      ] },
      { type: 'worker', at: '9:05 AM', worker: 'tr', text: 'You now have Confluence. Sign in with your work account; it can take up to five minutes to show up.' },
    ],
  },
  {
    id: '4815', title: 'How many sick days do I have?', requester: 'Sara Lindqvist', channel: 'Slack', date: 'Today', time: '08:58',
    status: 'resolved', ended: 'Resolved by Ticket Resolver',
    entries: [
      { type: 'employee', at: '8:58 AM', text: 'How many sick days do I get this year?' },
      { type: 'internal', at: '8:58 AM', steps: [understood('Policy question · sick leave', 'Ticket Resolver'), handedTo('Ticket Resolver', '#4815'), { worker: 'tr', job: 'Incident Deflection', title: 'Answered from the leave policy', tools: [{ app: KB, action: 'Match known resolution', meta: [['Article', 'Sick leave (2025)'], ['Section', 'Allowance by country']] }] }] },
      { type: 'worker', at: '8:59 AM', worker: 'wc', text: 'In Sweden you get 14 paid sick days a year, and more with a doctor’s note. You’ve used 2 so far.' },
    ],
  },
  {
    id: '4812', title: 'The printer on floor 3 isn’t printing', requester: 'Marcus Lee', channel: 'Teams', date: 'Today', time: '08:52',
    status: 'resolved', ended: 'Resolved by Ticket Resolver',
    entries: [
      { type: 'employee', at: '8:52 AM', text: 'The printer on floor 3 isn’t printing anything.' },
      { type: 'internal', at: '8:52 AM', steps: [understood('Incident · printer', 'Ticket Resolver'), handedTo('Ticket Resolver', '#4812'), { worker: 'tr', job: 'Incident Diagnosis', title: 'Looked for the same problem in recent tickets', tools: [{ app: AI, action: 'Retrieve similar tickets', meta: [['Similar tickets', '2 this week, same printer'], ['Fix that worked', 'Clear the print queue']] }] }, { worker: 'tr', job: 'Incident Resolution', title: 'Cleared the print queue', tools: [{ app: WF, action: 'Execute resolution path', meta: [['Workflow', 'Clear print queue'], ['Printer', 'FL3-PRN-01'], ['Jobs cleared', '6']] }] }] },
      { type: 'worker', at: '8:53 AM', worker: 'wc', text: 'A stuck job was blocking the queue on that printer. I’ve cleared it, so please try printing again.' },
      { type: 'employee', at: '8:54 AM', text: 'It works now.' },
    ],
  },
  {
    id: '4808', title: 'VPN keeps disconnecting', requester: 'Priya Shah', channel: 'Slack', date: 'Today', time: '08:22',
    status: 'resolved', ended: 'Resolved by Ticket Resolver',
    entries: [
      { type: 'employee', at: '8:22 AM', text: 'My VPN keeps disconnecting every few minutes.' },
      { type: 'internal', at: '8:22 AM', steps: [understood('Incident · VPN', 'Ticket Resolver'), handedTo('Ticket Resolver', '#4808'), { worker: 'tr', job: 'Incident Deflection', title: 'Found the known fix', tools: [{ app: KB, action: 'Match known resolution', meta: [['Article', 'VPN drops on Wi-Fi'], ['Steps', '5']] }] }] },
      { type: 'worker', at: '8:23 AM', worker: 'wc', text: 'Let’s try the usual fix. First, open the VPN app and choose Settings, then switch Protocol to Automatic. Does it still drop?' },
      { type: 'employee', at: '8:27 AM', text: 'Still dropping.' },
      { type: 'internal', at: '8:27 AM', steps: [{ worker: 'tr', job: 'Incident Resolution', title: 'Re-pushed the VPN profile to the laptop', tools: [{ app: WF, action: 'Execute resolution path', meta: [['Workflow', 'Re-push VPN profile'], ['Device', 'PRIYA-MBP-14']] }, { app: 'Microsoft Intune', action: 'Push configuration profile', meta: [['Profile', 'Corp VPN v4'], ['Result', 'Installed']] }] }] },
      { type: 'worker', at: '8:28 AM', worker: 'wc', text: 'I’ve sent a fresh VPN profile to your laptop. Restart the VPN app and it should stay connected.' },
      { type: 'employee', at: '8:34 AM', text: 'That fixed it, thank you.' },
    ],
  },
  {
    id: '4804', title: 'Move a leaver’s licence to a new joiner', requester: 'Marcus Lee', channel: 'Portal', date: 'Today', time: '08:05',
    status: 'escalated', ended: 'Escalated to IT Support',
    entries: [
      { type: 'employee', at: '8:05 AM', text: 'Can you move Ravi’s Adobe licence to our new joiner, Emma? Ravi left on Friday.' },
      { type: 'internal', at: '8:05 AM', steps: [
        { worker: 'tr', job: 'Incident Resolution', title: 'Looked for a workflow that moves a licence', tools: [{ app: WF, action: 'Select resolution path', meta: [['Searched for', 'reassign licence leaver to joiner'], ['Found', 'None']] }] },
        { worker: 'tr', job: 'Human Assistance', title: 'Handed it to IT Support', handoff: { to: 'IT Support' }, tools: [{ app: FS, action: 'Assign to group', meta: [['Group', 'IT Support'], ['Ticket', '#4804']] }] },
      ] },
      { type: 'worker', at: '8:06 AM', worker: 'tr', text: 'There’s no set process for moving a licence from one person to another yet, so I’ve passed this to IT Support. A person will pick it up on this ticket.' },
    ],
  },
  {
    id: '4834', title: 'Outlook keeps asking for my password', requester: 'Nina Patel', channel: 'Teams', date: 'Today', time: '10:40',
    status: 'resolved', ended: 'Resolved by Ticket Resolver',
    entries: [
      { type: 'employee', at: '10:40 AM', text: 'Outlook keeps asking me to sign in again, every few minutes. I can’t get any email.' },
      { type: 'internal', at: '10:40 AM', steps: [understood('Incident · Outlook sign-in loop', 'Ticket Resolver'), handedTo('Ticket Resolver', '#4834')] },
      { type: 'worker', at: '10:40 AM', worker: 'wc', text: 'Sorry about that, Nina. I’m looking into it now.' },
      { type: 'internal', at: '10:40 AM', steps: [
        { worker: 'tr', job: 'Incident Deflection', title: 'Searched the knowledge base for a known fix', tools: [{ app: KB, action: 'Match known resolution', meta: [['Searched for', 'Outlook repeated sign-in prompt'], ['Closest article', 'Outlook asks for a password again and again'], ['Match', 'Partial: it needs the account’s token cleared']] }] },
        { worker: 'tr', job: 'Context Enrichment', title: 'Sorted and prioritised the ticket', tools: [{ app: AI, action: 'Classify and prioritize ticket', meta: [['Category', 'Email · Sign-in'], ['Priority', 'High, no email at all']] }] },
        { worker: 'tr', job: 'Incident Diagnosis', title: 'Looked for the cause in similar tickets and recent changes', tools: [
          { app: AI, action: 'Retrieve similar tickets', meta: [['Similar tickets', '4 this week, all after the Monday password policy change']] },
          { app: FS, action: 'Correlate evidence', meta: [['Change', 'Password policy update, Monday 07:00'], ['Likely cause', 'Saved sign-in token no longer valid']] },
        ] },
        { worker: 'tr', job: 'Incident Resolution', title: 'Cleared the saved sign-in and signed Nina in again', tools: [
          { app: WF, action: 'Select resolution path', meta: [['Workflow', 'Revoke sign-in sessions'], ['Approval', 'Not needed for this fix']] },
          { app: WF, action: 'Execute resolution path', meta: [['Workflow', 'Revoke sign-in sessions'], ['Account', 'nina.patel@acme.com'], ['Result', 'Sessions cleared']] },
        ] },
        { worker: 'tr', job: 'Incident Resolution', title: 'Wrote the resolution note', tools: [{ app: AI, action: 'Update resolution notes', meta: [['Ticket', '#4834'], ['Note', 'Cleared stale sign-in token after the Monday policy change']] }] },
      ] },
      { type: 'worker', at: '10:42 AM', worker: 'wc', text: 'Fixed. A saved sign-in from before Monday’s password change was looping. I’ve cleared it: close Outlook, open it again and sign in once, and it will stay signed in.' },
      { type: 'employee', at: '10:44 AM', text: 'That worked. Thank you!' },
    ],
  },
  // Concierge, the front door.
  {
    id: '4831', title: 'How do I connect to the VPN?', requester: 'Priya S.', channel: 'Slack', date: 'Today', time: '10:22',
    status: 'resolved', ended: 'Resolved by Employee Concierge',
    entries: [
      { type: 'employee', at: '10:22 AM', text: 'How do I connect to the VPN from home?' },
      { type: 'internal', at: '10:22 AM', steps: [{ worker: 'wc', job: 'Requester Engagement', title: 'Answered from the knowledge base', tools: [{ app: KB, action: 'Search articles', meta: [['Article', 'Connect to the VPN'], ['Collection', 'Network and VPN']] }] }] },
      { type: 'worker', at: '10:22 AM', worker: 'wc', text: 'Open the GlobalProtect app, enter vpn.acme.com as the portal, and sign in with your work account. You’ll be connected in a few seconds.' },
      { type: 'employee', at: '10:23 AM', text: 'Connected, thanks!' },
    ],
  },
  {
    id: '4829', title: 'Can I get Figma?', requester: 'Tom R.', channel: 'Teams', date: 'Today', time: '10:14',
    status: 'resolved', ended: 'Resolved by Software Handler',
    entries: [
      { type: 'employee', at: '10:14 AM', text: 'Can I get Figma? I need it for the new design review.' },
      { type: 'internal', at: '10:14 AM', steps: [understood('Software request · Figma', 'Software Handler'), handedTo('Software Handler', '#4829'), { worker: 'sh', job: 'Request Validation', title: 'Checked Tom may have Figma', tools: [{ app: 'Freshservice ITAM', action: 'Check entitlement, policy and licences', meta: [['Policy', 'Design tools: approved for Product'], ['Seats free', '4']] }] }, { worker: 'sh', job: 'Fulfillment Execution', title: 'Installed Figma', tools: [{ app: WF, action: 'Run workflow and track', meta: [['Workflow', 'Software install'], ['Result', 'Installed on TOM-WIN-22']] }] }] },
      { type: 'worker', at: '10:16 AM', worker: 'wc', text: 'Figma is installed on your laptop and your licence is active. Open it from the Start menu and sign in with your work account.' },
    ],
  },
  {
    id: '4826', title: 'I’m locked out on my new phone', requester: 'Ben K.', channel: 'Slack', date: 'Today', time: '09:26',
    status: 'escalated', ended: 'Escalated to the Identity team',
    entries: [
      { type: 'employee', at: '9:26 AM', text: 'I got a new phone and now I can’t get past the MFA prompt.' },
      { type: 'internal', at: '9:26 AM', steps: [understood('Access · MFA on a new device', 'a person'), { worker: 'wc', job: 'Requester Engagement', title: 'Handed it to the Identity team', handoff: { to: 'Identity team' }, tools: [{ app: FS, action: 'Create the ticket with full context', meta: [['Group', 'Identity'], ['Ticket', '#4826']] }] }] },
      { type: 'worker', at: '9:27 AM', worker: 'wc', text: 'For your security, MFA on a new phone is always reset by a person. I’ve passed this to the Identity team, and someone will message you here shortly.' },
    ],
  },
  {
    id: '4825', title: 'How do I share my calendar?', requester: 'Lena W.', channel: 'Portal', date: 'Today', time: '09:18',
    status: 'resolved', ended: 'Resolved by Employee Concierge',
    entries: [
      { type: 'employee', at: '9:18 AM', text: 'How do I share my calendar with my team?' },
      { type: 'internal', at: '9:18 AM', steps: [{ worker: 'wc', job: 'Requester Engagement', title: 'Answered from the knowledge base', tools: [{ app: KB, action: 'Search articles', meta: [['Article', 'Share your calendar'], ['Collection', 'Email and collaboration']] }] }] },
      { type: 'worker', at: '9:18 AM', worker: 'wc', text: 'In Outlook, right-click your calendar, choose Sharing and permissions, then add your team and pick “Can view all details”.' },
    ],
  },
  {
    id: '4823', title: 'Reset my password', requester: 'Mia T.', channel: 'Slack', date: 'Today', time: '08:40',
    status: 'escalated', ended: 'Escalated to the Service Desk',
    entries: [
      { type: 'employee', at: '8:40 AM', text: 'Reset my password. I also need access to the finance group.' },
      { type: 'internal', at: '8:40 AM', steps: [understood('Password reset, and a group change', 'Ticket Resolver'), handedTo('Ticket Resolver', '#4823'), { worker: 'tr', job: 'Incident Resolution', title: 'Reset the password', tools: [{ app: WF, action: 'Execute resolution path', meta: [['Workflow', 'Reset password'], ['Result', 'Temporary password sent']] }] }, { worker: 'tr', job: 'Human Assistance', title: 'Handed the group change to the Service Desk', handoff: { to: 'Service Desk' }, tools: [{ app: FS, action: 'Assign to group', meta: [['Group', 'Service Desk'], ['Ticket', '#4823']] }] }] },
      { type: 'worker', at: '8:41 AM', worker: 'wc', text: 'Your password is reset: check your phone for a temporary one. Access to the finance group needs a person’s approval, so I’ve passed that part to the Service Desk. They’ll reply to you here.' },
    ],
  },
];

/** Old links (the ticket-style and the conc- ids) still open the right conversation. */
const ALIAS: Record<string, string> = { 'conc-vpn': '4831', 'conc-figma': '4829', 'conc-lock': '4826', 'conc-cal': '4825', 'conc-pw': '4823' };

export function getLog(id: string): ConversationLog | undefined {
  const key = id.replace(/^#/, '');
  return CONVERSATIONS.find((log) => log.id === (ALIAS[key] ?? key));
}

/** The workers a conversation involved, in the order they first did something. */
export function workersIn(log: ConversationLog): WorkerId[] {
  const out: WorkerId[] = [];
  for (const entry of log.entries) {
    const ids = entry.type === 'worker' ? [entry.worker] : entry.type === 'internal' ? entry.steps.map((step) => step.worker) : [];
    for (const id of ids) if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** A worker's Logs: every conversation it took part in, newest first. Concierge sees the ones that came through it. */
export function logsFor(worker: WorkerId): ConversationLog[] {
  return CONVERSATIONS.filter((log) => workersIn(log).includes(worker)).sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : a.date === 'Today' ? -1 : 1));
}
