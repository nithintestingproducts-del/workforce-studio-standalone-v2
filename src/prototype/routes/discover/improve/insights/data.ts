/*
  Improve shows insights from three workers, each one a real request that took too long
  and the fix that removes the wait. Knowledge Curator finds gaps in the library, Insights
  Finder finds where work waits or repeats, Automation Architect designs the workflow
  change. The three access stories and their figures come from IT access requests
  (Feb–Apr 2026). Everything else (the other insights, attention items, workflow steps,
  replay results and rollback) is illustrative.
*/

/** Who or what holds the request at each moment. */
export type StepKind = 'person' | 'auto' | 'decision' | 'wait' | 'agent' | 'worker' | 'system';

export type Step = { when: string; what: string; kind: StepKind; who: string };

/** A slice of the time the request took. */
export type Slice = { label: string; minutes: number; kind: 'decision' | 'wait' | 'work' };

export type FlowNode = { title: string; tool?: string; change?: 'new' | 'removed' | 'kept' };

export type Check = { title: string; result: string };

export type WorkerId = 'kc' | 'if' | 'aa';
export const WORKERS: Record<WorkerId, { name: string; mark: string; does: string }> = {
  kc: { name: 'Knowledge Curator', mark: 'KC', does: 'Keeps the library right' },
  if: { name: 'Insights Finder', mark: 'IF', does: 'Finds where work waits or repeats' },
  aa: { name: 'Automation Architect', mark: 'AA', does: 'Designs the fix as a workflow' },
};
export const WORKER_IDS = Object.keys(WORKERS) as WorkerId[];

export type Insight = {
  id: string;
  /** The worker that found it. */
  worker: WorkerId;
  /** The kind of request, in the words of the story. */
  pattern: string;
  service: string;
  /** A short name for charts. */
  short: string;
  /** The recommended fix. It is the card's title. */
  fix: string;
  /** One line: where the time went. */
  line: string;
  ticket: string;
  date: string;
  total: string;
  steps?: Step[];
  slices: Slice[];
  /** When the fix shortens a step instead of removing it, the request with the fix, on the same scale. */
  afterSlices?: Slice[];
  /** What the second bar says when nothing is left of the request. Defaults to seconds. */
  afterLabel?: string;
  /** The same request once the fix is on. */
  after?: Step[];
  /** `measure` says what the time is for; it defaults to getting access. */
  value: { requests: number; fte: [number, number]; before: string; after: string; measure?: string };
  /** Average wait in hours, today and with the fix, for the summary. */
  wait: [number, number];
  workflow: { name: string; before: FlowNode[]; after: FlowNode[] };
  checks: Check[];
};

export const INSIGHTS: Insight[] = [
  {
    id: 'ssp',
    worker: 'aa',
    pattern: 'No decision needed',
    service: 'Analytics SSP access',
    short: 'Analytics SSP',
    fix: 'Grant Analytics SSP access as the request arrives',
    line: '1 h 52 min waiting for pickup, 18 min of work. All of it avoidable.',
    ticket: 'SR-3995179',
    date: 'Mon 9 Feb',
    total: '2 h 10 min',
    steps: [
      { when: '16:07', what: 'Employee asks for access', kind: 'person', who: 'Employee' },
      { when: '16:07', what: 'Routed to IT Help Desk', kind: 'auto', who: 'Already automated' },
      { when: '16:07 → 17:59', what: 'Nobody picks it up', kind: 'wait', who: 'Waiting · 1 h 52 min' },
      { when: '17:59 → 18:17', what: 'Agent grants, replies, resolves', kind: 'agent', who: 'Agent · 4 touches' },
      { when: 'Sat 14 Feb', what: 'Closed', kind: 'system', who: 'System' },
    ],
    slices: [
      { label: 'Waiting for an agent', minutes: 112, kind: 'wait' },
      { label: 'Agent work', minutes: 18, kind: 'work' },
    ],
    after: [
      { when: '16:07', what: 'Employee asks for access', kind: 'person', who: 'Employee' },
      { when: '16:07', what: 'Worker grants access and replies', kind: 'worker', who: 'Worker · seconds' },
      { when: '16:07', what: 'Closed', kind: 'system', who: 'System' },
    ],
    value: { requests: 119, fte: [0.3, 0.4], before: '8.3 h', after: 'Seconds' },
    wait: [8.3, 0],
    workflow: {
      name: 'Analytics SSP access request',
      before: [
        { title: 'Employee asks for access' },
        { title: 'Route to IT Help Desk' },
        { title: 'Wait for an agent', change: 'removed' },
        { title: 'Agent grants access', tool: 'Analytics SSP', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks for access' },
        { title: 'Route to IT Help Desk' },
        { title: 'Worker grants access', tool: 'Analytics SSP', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'No approval was ever needed', result: 'None of the 357 requests in 90 days had one' },
      { title: 'Same result on past requests', result: '117 of 119 replayed requests match' },
      { title: 'Access stays narrow', result: 'Viewer role in Analytics SSP only' },
      { title: 'Easy to undo', result: 'The current workflow is kept as a backup' },
    ],
  },
  {
    id: 'figma',
    worker: 'aa',
    pattern: 'Approval stays',
    service: 'Figma access',
    short: 'Figma',
    fix: 'Grant Figma access the moment a manager approves',
    line: 'The manager’s 5 h stays. The 35 min of queue and work after it goes.',
    ticket: 'SR-4198369',
    date: 'Mon 30 Mar',
    total: '5 h 43 min',
    steps: [
      { when: '14:19', what: 'Employee asks for Figma', kind: 'person', who: 'Employee' },
      { when: '14:19', what: 'Routed, approval sent', kind: 'auto', who: 'Already automated' },
      { when: '19:27', what: 'Manager approves', kind: 'decision', who: 'Human decision · stays' },
      { when: '19:27 → 19:52', what: 'Nobody on it', kind: 'wait', who: 'Waiting · 25 min' },
      { when: '19:52 → 20:02', what: 'Agent grants, replies, resolves', kind: 'agent', who: 'Agent · 3 touches' },
      { when: 'Sat 4 Apr', what: 'Closed', kind: 'system', who: 'System' },
    ],
    slices: [
      { label: 'Waiting for approval', minutes: 308, kind: 'decision' },
      { label: 'Queue', minutes: 25, kind: 'wait' },
      { label: 'Agent work', minutes: 10, kind: 'work' },
    ],
    after: [
      { when: '14:19', what: 'Employee asks for Figma', kind: 'person', who: 'Employee' },
      { when: '19:27', what: 'Manager approves', kind: 'decision', who: 'Human decision · stays' },
      { when: '19:27', what: 'Worker grants access and replies', kind: 'worker', who: 'Worker · seconds' },
      { when: '19:27', what: 'Closed', kind: 'system', who: 'System' },
    ],
    value: { requests: 934, fte: [2.1, 2.5], before: '17.9 h', after: '12.1 h' },
    wait: [17.9, 12.1],
    workflow: {
      name: 'Figma access request',
      before: [
        { title: 'Employee asks for Figma' },
        { title: 'Send for approval' },
        { title: 'Manager approves' },
        { title: 'Wait for an agent', change: 'removed' },
        { title: 'Agent grants access', tool: 'Figma', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks for Figma' },
        { title: 'Send for approval' },
        { title: 'Manager approves', change: 'kept' },
        { title: 'Worker grants access', tool: 'Figma', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'The manager still decides', result: 'Nothing is granted without approval' },
      { title: 'Same result on past requests', result: '52 of 54 replayed requests match' },
      { title: 'Access stays narrow', result: 'The seat type the manager approved' },
      { title: 'Easy to undo', result: 'The current workflow is kept as a backup' },
    ],
  },
  {
    id: 'powerbi',
    worker: 'aa',
    pattern: 'Employee input needed',
    service: 'Power BI access to Datalens',
    short: 'Power BI',
    fix: 'Ask for the details with the Power BI request',
    line: '6 of 10 working hours were spent waiting for the employee’s reply.',
    ticket: 'SR-4137285',
    date: 'Mon 16 Mar',
    total: '10 h 8 min',
    steps: [
      { when: 'Mon 16:00', what: 'Employee asks for Power BI', kind: 'person', who: 'Employee' },
      { when: '16:00 → 19:30', what: 'Manager approves', kind: 'decision', who: 'Human decision · stays' },
      { when: '19:30 → 19:46', what: 'Passed to a second agent', kind: 'wait', who: 'Waiting · handover' },
      { when: 'Tue 00:52', what: 'Agent asks for details', kind: 'agent', who: 'Agent' },
      { when: '→ 15:08', what: 'Employee replies, access granted', kind: 'wait', who: 'Waiting on employee' },
      { when: 'Sun 22 Mar', what: 'Closed', kind: 'system', who: 'System' },
    ],
    slices: [
      { label: 'Approval', minutes: 210, kind: 'decision' },
      { label: 'Handover', minutes: 16, kind: 'wait' },
      { label: 'Agent work', minutes: 14, kind: 'work' },
      { label: 'Waiting for the employee’s details', minutes: 368, kind: 'wait' },
    ],
    after: [
      { when: 'Mon 16:00', what: 'Employee asks, with workspace and role', kind: 'person', who: 'Employee' },
      { when: '19:30', what: 'Manager approves', kind: 'decision', who: 'Human decision · stays' },
      { when: '19:30', what: 'Worker grants access and replies', kind: 'worker', who: 'Worker · seconds' },
      { when: '19:30', what: 'Closed', kind: 'system', who: 'System' },
    ],
    value: { requests: 248, fte: [0.7, 1.0], before: '28.6 h', after: '8.7 h' },
    wait: [28.6, 8.7],
    workflow: {
      name: 'Power BI access request',
      before: [
        { title: 'Employee asks for Power BI' },
        { title: 'Manager approves' },
        { title: 'Hand to a second agent', change: 'removed' },
        { title: 'Agent asks for details', change: 'removed' },
        { title: 'Wait for the employee', change: 'removed' },
        { title: 'Agent grants access', tool: 'Power BI', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Request form asks for workspace and role', change: 'new' },
        { title: 'Manager approves', change: 'kept' },
        { title: 'Worker grants access', tool: 'Power BI', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'The manager still decides', result: 'Nothing is granted without approval' },
      { title: 'The form asks for what agents asked for', result: 'Workspace and role, from 40 past replies' },
      { title: 'Same result on past requests', result: '37 of 40 replayed requests match' },
      { title: 'Easy to undo', result: 'The current workflow and form are kept as a backup' },
    ],
  },
  {
    id: 'mfa',
    worker: 'aa',
    pattern: 'Worker can do it',
    service: 'MFA reset',
    short: 'MFA reset',
    fix: 'Let the worker reset MFA after an identity check',
    line: '1 h 36 min waiting for an agent, 14 min of work.',
    ticket: 'SR-4210557',
    date: 'Tue 7 Apr',
    total: '1 h 50 min',
    slices: [
      { label: 'Waiting for an agent', minutes: 96, kind: 'wait' },
      { label: 'Agent work', minutes: 14, kind: 'work' },
    ],
    value: { requests: 53, fte: [0.2, 0.3], before: '6.4 h', after: 'Minutes', measure: 'to get back in' },
    wait: [6.4, 0.1],
    workflow: {
      name: 'MFA reset request',
      before: [
        { title: 'Employee asks for an MFA reset' },
        { title: 'Route to IT Help Desk' },
        { title: 'Wait for an agent', change: 'removed' },
        { title: 'Agent checks identity', change: 'removed' },
        { title: 'Agent resets MFA', tool: 'Microsoft Entra ID', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks for an MFA reset' },
        { title: 'Worker checks identity', change: 'new' },
        { title: 'Worker resets MFA', tool: 'Microsoft Entra ID', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'Identity is checked every time', result: 'Same two checks your agents use' },
      { title: 'Same result on past requests', result: '48 of 50 replayed requests match' },
      { title: 'Uses the Entra ID connection', result: 'Reconnect it first. It expired 2 hours ago.' },
      { title: 'Easy to undo', result: 'The current workflow is kept as a backup' },
    ],
  },
  {
    id: 'leave',
    worker: 'aa',
    pattern: 'Answer from policy',
    service: 'Leave balance questions',
    short: 'Leave balance',
    fix: 'Answer leave balance questions from the HR policy',
    line: '2 h 40 min waiting for HR, 4 min to answer.',
    ticket: 'HR-118204',
    date: 'Wed 18 Mar',
    total: '2 h 44 min',
    slices: [
      { label: 'Waiting for HR', minutes: 160, kind: 'wait' },
      { label: 'HR work', minutes: 4, kind: 'work' },
    ],
    value: { requests: 140, fte: [0.3, 0.4], before: '9.2 h', after: 'Seconds', measure: 'to get an answer' },
    wait: [9.2, 0],
    workflow: {
      name: 'Leave balance question',
      before: [
        { title: 'Employee asks about leave' },
        { title: 'Route to the HR inbox' },
        { title: 'Wait for HR', change: 'removed' },
        { title: 'HR checks the balance', tool: 'Workday', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks about leave' },
        { title: 'Concierge reads the balance', tool: 'Workday', change: 'new' },
        { title: 'Reply with the policy link', change: 'new' },
        { title: 'Resolve if there is no follow-up' },
      ],
    },
    checks: [
      { title: 'Read only', result: 'The Concierge can see balances, not change them' },
      { title: 'Same answer on past questions', result: '132 of 140 replayed questions match' },
      { title: 'Policy is shared', result: 'Leave policy 2026, updated in January' },
      { title: 'Easy to undo', result: 'Questions go back to the HR inbox' },
    ],
  },
  {
    id: 'kb',
    worker: 'kc',
    pattern: 'Out of date',
    service: 'VPN setup guide',
    short: 'VPN guide',
    fix: 'Refresh the VPN setup article (KB-106)',
    line: '11 conversations used a guide for a retired client.',
    ticket: 'CHAT-88213',
    date: 'Tue 14 Oct',
    total: '1 h 5 min',
    slices: [
      { label: 'Follows old steps, then asks again', minutes: 38, kind: 'wait' },
      { label: 'Agent work', minutes: 27, kind: 'work' },
    ],
    value: { requests: 44, fte: [0.1, 0.2], before: '12', after: '0', measure: 'unhelpful answers a week' },
    wait: [1.1, 0],
    workflow: {
      name: 'VPN setup answer',
      before: [
        { title: 'Employee asks about VPN setup' },
        { title: 'Concierge answers from KB-106', tool: 'Knowledge', change: 'removed' },
        { title: 'Employee follows the old steps and asks again', change: 'removed' },
        { title: 'Agent answers by hand', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks about VPN setup' },
        { title: 'Concierge answers from the current guide', tool: 'Knowledge', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'The old article is kept', result: 'Archived, not deleted. You can restore it.' },
      { title: 'Same answer on past questions', result: '19 of 20 replayed questions match' },
      { title: 'The new guide is reviewed', result: 'You approve the text before it goes live' },
      { title: 'Easy to undo', result: 'The old article comes back in one click' },
    ],
  },
  {
    id: 'fac',
    worker: 'kc',
    pattern: 'Missing',
    service: 'Facilities questions',
    short: 'Facilities',
    fix: 'Write 5 Facilities articles',
    line: '23 requests last month had no answer to give.',
    ticket: 'SR-4301177',
    date: 'Thu 9 Oct',
    total: '1 h 47 min',
    slices: [
      { label: 'Waiting for an agent', minutes: 95, kind: 'wait' },
      { label: 'Agent work', minutes: 12, kind: 'work' },
    ],
    value: { requests: 23, fte: [0.1, 0.2], before: '23', after: '0', measure: 'unanswered a month' },
    wait: [1.8, 0],
    workflow: {
      name: 'Facilities question',
      before: [
        { title: 'Employee asks a Facilities question' },
        { title: 'Concierge finds no article', change: 'removed' },
        { title: 'Hand to an agent', change: 'removed' },
        { title: 'Agent answers by hand', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks a Facilities question' },
        { title: 'Concierge answers from a new article', tool: 'Knowledge', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'Drafts come from past answers', result: 'Written from the 23 answers your agents gave' },
      { title: 'You review every article', result: 'Nothing is published without your yes' },
      { title: 'Same answer on past questions', result: '21 of 23 replayed questions match' },
      { title: 'Easy to undo', result: 'Unpublish an article at any time' },
    ],
  },
  {
    id: 'prn',
    worker: 'kc',
    pattern: 'Conflict',
    service: 'London printers',
    short: 'Printers',
    fix: 'Merge 2 duplicate printer articles',
    line: 'The London printer guides disagree, so answers vary.',
    ticket: 'SR-4288930',
    date: 'Mon 6 Oct',
    total: '1 h 2 min',
    slices: [
      { label: 'Waiting for an agent', minutes: 40, kind: 'wait' },
      { label: 'Agent work', minutes: 22, kind: 'work' },
    ],
    value: { requests: 31, fte: [0, 0.1], before: '2', after: '1', measure: 'answers per question' },
    wait: [1.0, 0],
    workflow: {
      name: 'London printer question',
      before: [
        { title: 'Employee asks about a London printer' },
        { title: 'Concierge picks one of two articles', tool: 'Knowledge', change: 'removed' },
        { title: 'Answer changes from day to day', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Employee asks about a London printer' },
        { title: 'Concierge answers from one merged guide', tool: 'Knowledge', change: 'new' },
        { title: 'Reply and resolve' },
      ],
    },
    checks: [
      { title: 'Both articles are kept as backups', result: 'The second one redirects to the first' },
      { title: 'No facts are lost', result: 'Both guides’ steps appear in the merged one' },
      { title: 'Same answer on past questions', result: '30 of 31 replayed questions match' },
      { title: 'Easy to undo', result: 'Split them again in one click' },
    ],
  },
  {
    id: 'appr',
    worker: 'if',
    pattern: 'Waiting',
    service: 'Manager approvals',
    short: 'Approvals',
    fix: 'Remind approvers during working hours',
    line: 'Most approvals happen after 7 pm. Median wait is 5 h 08 min.',
    ticket: 'SR-4198369',
    date: 'Mon 30 Mar',
    total: '5 h 8 min',
    slices: [{ label: 'Waiting for approval', minutes: 308, kind: 'decision' }],
    afterSlices: [{ label: 'Waiting for approval', minutes: 120, kind: 'decision' }],
    value: { requests: 620, fte: [0.5, 0.8], before: '5.1 h', after: '2 h', measure: 'to get approval' },
    wait: [5.1, 2],
    workflow: {
      name: 'Approval request',
      before: [
        { title: 'Request sent for approval' },
        { title: 'Email sits until the evening', change: 'removed' },
        { title: 'Manager approves', change: 'kept' },
      ],
      after: [
        { title: 'Request sent for approval' },
        { title: 'Reminder at 10 am and 2 pm', change: 'new' },
        { title: 'Manager approves', change: 'kept' },
      ],
    },
    checks: [
      { title: 'The manager still decides', result: 'Reminders never approve anything' },
      { title: 'Quiet hours are respected', result: 'No reminders at night or on weekends' },
      { title: 'Same result on past requests', result: '48 of 50 replayed requests match' },
      { title: 'Easy to undo', result: 'Turn reminders off in one click' },
    ],
  },
  {
    id: 'vpn',
    worker: 'if',
    pattern: 'Repeating',
    service: 'VPN drop-outs',
    short: 'VPN drop-outs',
    fix: 'Fix the one cause behind 48 VPN drop-outs',
    line: '48 tickets last month look like one gateway time-out.',
    ticket: 'INC-4280016',
    date: 'Wed 8 Oct',
    total: '1 h 30 min',
    slices: [
      { label: 'Waiting for an agent', minutes: 55, kind: 'wait' },
      { label: 'Agent work', minutes: 35, kind: 'work' },
    ],
    afterLabel: 'No ticket',
    value: { requests: 48, fte: [0.4, 0.6], before: '48', after: '0', measure: 'VPN tickets a month' },
    wait: [1.6, 0],
    workflow: {
      name: 'VPN gateway time-out',
      before: [
        { title: 'Employee’s VPN drops' },
        { title: 'Employee raises a ticket', change: 'removed' },
        { title: 'Agent restarts the session', change: 'removed' },
        { title: 'Reply and resolve' },
      ],
      after: [
        { title: 'Gateway time-out is raised', tool: 'VPN gateway', change: 'new' },
        { title: 'Employee stays connected', change: 'new' },
      ],
    },
    checks: [
      { title: 'One cause for all 48', result: 'Same gateway, same time-out value' },
      { title: 'A person changes the setting', result: 'Your network team makes the change' },
      { title: 'The fix is measured', result: 'Tickets are watched for 14 days' },
      { title: 'Easy to undo', result: 'The old time-out value is kept' },
    ],
  },
  {
    id: 'hand',
    worker: 'if',
    pattern: 'Waiting',
    service: 'Agent handover',
    short: 'Handover',
    fix: 'Stop passing requests between two agents',
    line: 'Requests wait 16 min in a handover before anyone picks them up.',
    ticket: 'SR-4137285',
    date: 'Mon 16 Mar',
    total: '30 min',
    slices: [
      { label: 'Waiting in handover', minutes: 16, kind: 'wait' },
      { label: 'Agent work', minutes: 14, kind: 'work' },
    ],
    afterSlices: [{ label: 'Agent work', minutes: 14, kind: 'work' }],
    value: { requests: 410, fte: [0.2, 0.3], before: '16 min', after: 'None', measure: 'in handover' },
    wait: [0.5, 0.2],
    workflow: {
      name: 'Request routing',
      before: [
        { title: 'Request arrives' },
        { title: 'Route to a team', change: 'removed' },
        { title: 'Wait for a team member', change: 'removed' },
        { title: 'Re-route to a person', change: 'removed' },
        { title: 'Agent works on it' },
      ],
      after: [
        { title: 'Request arrives' },
        { title: 'Route to the right person', change: 'new' },
        { title: 'Agent works on it' },
      ],
    },
    checks: [
      { title: 'Everyone still gets requests', result: 'Load is balanced across the team' },
      { title: 'Same result on past requests', result: '381 of 410 replayed requests match' },
      { title: 'Out-of-office is respected', result: 'People who are away are skipped' },
      { title: 'Easy to undo', result: 'Routing goes back to the team queue' },
    ],
  },
];

/** Things that are broken or about to break. They come before any insight. */
/** `worker` is the worker that cannot do its job until the connection works. */
export type Attention = { id: string; worker: WorkerId; title: string; detail: string; blocks?: string; action: string; done: string };

export const ATTENTION: Attention[] = [
  {
    id: 'sync',
    worker: 'kc',
    title: 'Knowledge base sync is paused',
    detail: 'Last synced 3 days ago. New articles are not reaching the Concierge.',
    action: 'Resume sync',
    done: 'Knowledge base sync resumed',
  },
  {
    id: 'oncall',
    worker: 'if',
    title: 'On-call connection expires in 3 days',
    detail: 'If it lapses, outages can’t page anyone.',
    action: 'Renew',
    done: 'On-call connection renewed',
  },
  {
    id: 'entra',
    worker: 'aa',
    title: 'Microsoft Entra ID connection expired',
    detail: '2 hours ago. 4 password resets went to people.',
    blocks: 'MFA reset fix',
    action: 'Reconnect',
    done: 'Entra ID reconnected',
  },
  {
    id: 'workday',
    worker: 'aa',
    title: 'Workday sync failed last night',
    detail: 'New joiners may not get access on day one.',
    blocks: 'Leave balance fix',
    action: 'Retry sync',
    done: 'Workday synced',
  },
];

export type InsightStatus = 'new' | 'shadow' | 'live' | 'dismissed';

export const fte = ([low, high]: [number, number]) => `${low.toFixed(1)}–${high.toFixed(1)}`;
