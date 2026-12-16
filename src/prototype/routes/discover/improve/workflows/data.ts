/*
  Workflow insights for Improve. Automation Architect reads the tickets every 7 days and, where
  agents repeat the same steps by hand, proposes a Freshservice workflow for them.

  Four insights come from the customer-zero analysis of the 9 SKO use cases (Feb–Mar 2026,
  the "Where Workers would get stuck" page): the ones whose fix is a new workflow tool (O13, O14,
  O15, O8). Their volumes, handling times, SOP steps, notes evidence and ticket IDs are taken
  from it as is. Agent hours are tickets a month × an assumed handling time per ticket:
  Freshservice has no time tracking on these tickets. Volumes come from keyword rules, so they
  are indicative only. The Figma insight is the one kept from the earlier Improve page.
  Run dates, statuses and execution counts are illustrative.
*/

export type Evidence = { label: string; count: number };

type WorkerName = 'Hardware Handler' | 'Software Handler' | 'Ticket Resolver' | 'Freshworker';

export type WorkflowInsight = {
  id: string;
  /** The heading: the job the workflow takes over. */
  title: string;
  /** The Digit Worker that will call the workflow. */
  worker: WorkerName;
  /** Which digital worker found it. Absent means Automation Architect. */
  by?: 'aa' | 'kc';
  /** What it proposes. Absent means a workflow. */
  kind?: 'workflow' | 'article';
  useCase: string;
  /** The problem as a headline: what hurts today. */
  problem: string;
  /** The insight in one or two sentences. */
  insight: string;
  /** The same, in a line: what hurts today. */
  short: string;
  /** Tickets a month that follow this pattern. */
  perMonth: number;
  /** Assumed agent handling time per ticket, in minutes. */
  mins: [number, number];
  /** Median hours a request waits today. */
  waitHours: number;
  /** Share of these tickets that need an approval. */
  approvalShare: number;
  /** What agents repeat today, as a natural-language SOP. */
  sop: string[];
  /** Tickets the SOP was identified from. */
  tickets: string[];
  /** What the agents' notes say, when there are enough notes to count. */
  evidence?: { noted: number; items: Evidence[] };
  /** Anything the admin should know before drafting it. */
  note?: string;
  /** The workflow Workflow Automator drafts from the SOP. */
  workflow: { name: string; trigger: string; condition: string; steps: string[] };
  /** Days ago the weekly run that found it happened. */
  foundDaysAgo: number;
};

export const RUN_EVERY_DAYS = 7;
/** Days since the latest weekly run. Runs are every 7 days before that. */
export const LATEST_RUN_DAYS_AGO = 2;
/** How many weekly runs History goes back. */
export const HISTORY_RUNS = 5;
/** How long drafting a workflow takes in the prototype. */
export const DRAFT_MS = 9_000;

/**
 * Where "Open in Workflow Automator" goes. The Workflow Automator page is built separately;
 * point this at it once it exists.
 */
/** Where a created workflow opens: its own view inside Workflow Automator, in the same tab. */
/**
 * Where a source ticket opens. Point this at the ticket page in Freshservice.
 */
export const ticketUrl = (id: string) => `/a/tickets/${encodeURIComponent(id)}`;

/** V1: where you build it yourself. Workflow Automator's own list, where you start a new workflow. */
export const WORKFLOW_AUTOMATOR_URL = '/workflow-automator';
/** V1: where you write an article yourself. A placeholder for the Knowledge base. */
export const KNOWLEDGE_BASE_URL = '/a/solutions';

export const automatorUrl = (id: string) => `/workflow-automator/${encodeURIComponent(id)}`;

export const WORKFLOW_INSIGHTS: WorkflowInsight[] = [
  {
    id: 'O13',
    problem: 'Accessory requests take 22 h and are handled by hand',
    title: 'Fulfil accessory and peripheral requests',
    worker: 'Hardware Handler',
    useCase: 'SR1 · Request new laptop / peripherals',
    short: 'Headsets, monitors and mice, checked and handed over by hand.',
    insight:
      'Agents fulfil about 200 accessory requests a month by hand (headsets, monitors, mice, chargers), replying about 3 times each. Only 6% need an approval.',
    perMonth: 201.5,
    mins: [10, 15],
    waitHours: 22.3,
    approvalShare: 0.06,
    sop: [
      'Check the item is allowed for the employee',
      'Check stock at their office',
      'Pick the item and record the asset',
      'Arrange collection at the IT bay',
      'Reply and resolve',
    ],
    tickets: ['SR-4001836', 'SR-4007025', 'SR-4088752', 'SR-4006345', 'SR-4051553'],
    note: 'Everything happens inside Freshservice (approval, assets, tasks), so it works for every customer.',
    workflow: {
      name: 'Reserve asset and create handover task',
      trigger: 'An accessory request is submitted',
      condition: 'Within entitlement, under the cost cap and in stock? Otherwise ask the manager',
      steps: [
        'Set the asset to Reserved and assign it to the employee',
        'Create a handover task for the office IT bay',
        'Notify the employee where to collect it',
      ],
    },
    foundDaysAgo: 2,
  },
  {
    id: 'O14',
    problem: 'Laptop and mobile requests wait 160 h',
    title: 'Fulfil laptop and mobile requests',
    worker: 'Hardware Handler',
    useCase: 'SR1 · Request new laptop / peripherals',
    short: 'Laptops, phones and SIMs wait a median of 160 h.',
    insight:
      'About 110 laptop, phone and SIM requests a month take a median of 160 hours, with the same allocate, prepare and hand-over steps each time.',
    perMonth: 108.5,
    mins: [30, 45],
    waitHours: 160.4,
    approvalShare: 0.13,
    sop: [
      'Check refresh cycle or role entitlement',
      'Get manager approval (most phone and SIM requests)',
      'Allocate a laptop from stock',
      'Image and enrol the device',
      'Hand over or ship, then resolve',
    ],
    tickets: ['SR-4086198', 'SR-4091402', 'SR-4102207', 'SR-3999882', 'SR-4065683'],
    note: 'Pre-assigning the laptop in Jamf or Intune can come later; the workflow works without it.',
    workflow: {
      name: 'Reserve, prepare and hand over a device',
      trigger: 'A laptop, phone or SIM request is submitted',
      condition: 'Refresh cycle met and role entitled? Phones and SIMs always go for approval',
      steps: ['Reserve the laptop', 'Create a prep task (image and enrol)', 'Create a handover or shipping task'],
    },
    foundDaysAgo: 2,
  },
  {
    id: 'O15',
    problem: 'Faulty devices wait 49 h for a swap',
    title: 'Replace a faulty or damaged device',
    worker: 'Hardware Handler',
    useCase: 'SR2 · Replace or return hardware',
    short: 'Faulty devices are swapped by hand at the IT bay.',
    insight:
      'About 95 faulty or damaged devices a month are swapped by hand, after asking the employee to come to the IT bay.',
    perMonth: 95.5,
    mins: [25, 40],
    waitHours: 49.2,
    approvalShare: 0.02,
    sop: [
      'Ask the employee to bring the device to the IT bay',
      'Check the fault and warranty',
      'Pick a like-for-like device',
      'Swap and update both asset records',
      'Resolve',
    ],
    tickets: ['INC-4118677', 'INC-4060109', 'INC-3995968', 'INC-4177022', 'INC-4157176'],
    evidence: {
      noted: 176,
      items: [
        { label: 'Device replaced', count: 154 },
        { label: 'Asked to visit the IT bay', count: 53 },
        { label: 'Warranty or repair', count: 19 },
        { label: 'Shipped', count: 3 },
      ],
    },
    note: 'Choosing repair or replace is judgement, so an agent still confirms the fault before the swap runs.',
    workflow: {
      name: 'Swap a device',
      trigger: 'An agent confirms a device fault',
      condition: 'Under warranty? Out of warranty with damage asks for approval',
      steps: ['Reserve a like-for-like device', 'Create a swap task for the IT bay', 'Update both asset records'],
    },
    foundDaysAgo: 9,
  },
  {
    id: 'O8',
    problem: 'Admin rights are handed out by hand and never taken back',
    title: 'Temporary admin rights to install software',
    worker: 'Software Handler',
    useCase: 'SR3 · Request software installation',
    short: 'Admin password shared over Slack, never rotated.',
    insight:
      'About 43 tickets a month ask for admin rights to install software. In 3 of 4, agents share a common admin password, often over Slack.',
    perMonth: 42.5,
    mins: [12, 18],
    waitHours: 3.9,
    approvalShare: 0.01,
    sop: [
      'Read which app the employee wants',
      'Send the shared admin password over Slack',
      'Employee installs the app',
      'Password is not rotated afterwards',
      'Resolve',
    ],
    tickets: ['INC-4086159', 'INC-4033352', 'INC-4127867', 'INC-4165177', 'INC-4093954'],
    evidence: {
      noted: 79,
      items: [
        { label: 'Shared admin password', count: 61 },
        { label: 'Shared over Slack', count: 33 },
        { label: 'Agent installed it', count: 10 },
        { label: 'Added to a Jamf policy group', count: 3 },
      ],
    },
    note: 'The Jamf Pro app has no action to add a device to a group yet. The draft keeps a placeholder step for it until the action ships.',
    workflow: {
      name: 'Grant temporary admin rights',
      trigger: 'An admin-rights request is submitted',
      condition: 'App on the allowed list? Unknown apps go for approval; blocked apps are declined',
      steps: [
        'Add the device to the temporary admin group',
        'Wait 60 minutes',
        'Remove the device from the group',
        'Add a note',
      ],
    },
    foundDaysAgo: 2,
  },
  {
    id: 'figma',
    problem: 'Figma access waits for a manager to approve',
    title: 'Grant Figma access once a manager approves',
    worker: 'Software Handler',
    useCase: 'SR3 · Software access',
    short: 'Seat added by hand after the manager approves.',
    insight:
      'About 930 Figma requests a month wait in the queue after the manager approves, then an agent adds the seat by hand. The approval stays; the queue and the manual work go.',
    perMonth: 934,
    mins: [22, 26],
    waitHours: 5.7,
    approvalShare: 1,
    sop: [
      'Read which Figma seat the employee wants',
      'Send the request to the manager for approval',
      'Wait for approval, then pick the ticket up from the queue',
      'Add the employee in Figma admin with the approved seat',
      'Reply and resolve',
    ],
    tickets: ['SR-4198369'],
    note: 'Nothing is granted without the manager’s approval. 52 of 54 replayed requests matched what the agent did.',
    workflow: {
      name: 'Figma access request',
      trigger: 'A Figma access request is approved',
      condition: 'Seat type is the one the manager approved',
      steps: ['Add the user in Figma with the approved seat', 'Reply to the employee', 'Resolve the ticket'],
    },
    foundDaysAgo: 23,
  },
  {
    id: 'O16',
    problem: 'New joiners wait 30 h for their accounts',
    title: 'Set up accounts for a new joiner',
    worker: 'Ticket Resolver',
    useCase: 'Sample insight',
    short: 'Accounts for email, chat and the HR system are created one by one.',
    insight: 'Accounts for email, chat and the HR system are created one by one.',
    perMonth: 120,
    mins: [15, 20],
    waitHours: 30,
    approvalShare: 0.3,
    sop: [
      'Read the start date and the role from the ticket',
      'Create the email and chat accounts',
      'Ask the manager to approve the access bundle',
      'Add the joiner to the role groups',
      'Reply to the manager and resolve',
    ],
    tickets: ['SR-4120011', 'SR-4120432'],
    workflow: { name: 'Set up accounts for a new joiner', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Read the start date and the role from the ticket', 'Reply to the manager and resolve'] },
    foundDaysAgo: 9,
  },
  {
    id: 'O17',
    problem: 'Laptops and phones from leavers take 96 h to recover',
    title: 'Offboard a leaver and recover their assets',
    worker: 'Hardware Handler',
    useCase: 'Sample insight',
    short: 'Laptops and phones are chased by email after the last day.',
    insight: 'Laptops and phones are chased by email after the last day.',
    perMonth: 64,
    mins: [30, 40],
    waitHours: 96,
    approvalShare: 0.3,
    sop: [
      'Check the leaving date and the assets on record',
      'Disable the accounts on the last day',
      'Send a return request to the leaver',
      'Record the returned assets',
      'Reply to HR and resolve',
    ],
    tickets: ['SR-4130101', 'SR-4130777'],
    workflow: { name: 'Offboard a leaver and recover their assets', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Check the leaving date and the assets on record', 'Reply to HR and resolve'] },
    foundDaysAgo: 9,
  },
  {
    id: 'O18',
    problem: 'Locked accounts are unlocked by hand',
    title: 'Unlock a locked account',
    worker: 'Ticket Resolver',
    useCase: 'Sample insight',
    short: 'Agents verify the person and unlock the account by hand.',
    insight: 'Agents verify the person and unlock the account by hand.',
    perMonth: 310,
    mins: [6, 8],
    waitHours: 3,
    approvalShare: 0.3,
    sop: [
      'Read the account name from the ticket',
      'Check the requester is the account owner',
      'Unlock the account',
      'Reply to the requester and resolve',
    ],
    tickets: ['SR-4140090', 'SR-4140301', 'SR-4140556'],
    workflow: { name: 'Unlock a locked account', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Read the account name from the ticket', 'Reply to the requester and resolve'] },
    foundDaysAgo: 16,
  },
  {
    id: 'K1',
    problem: 'Agents answer the same MFA reset question every time',
    title: 'Add an article on resetting MFA',
    worker: 'Freshworker',
    by: 'kc',
    kind: 'article',
    useCase: 'Sample insight',
    short: 'No article covers MFA resets, so agents answer the same question each time.',
    insight: 'No article covers MFA resets, so agents answer the same question each time.',
    perMonth: 76,
    mins: [8, 12],
    waitHours: 5,
    approvalShare: 0.3,
    sop: [
      'Why MFA resets are needed',
      'Check who is allowed to request one',
      'Steps to reset in the admin console',
      'What to do if the phone is lost',
    ],
    tickets: ['SR-4150020', 'SR-4150144'],
    workflow: { name: 'Add an article on resetting MFA', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Why MFA resets are needed', 'What to do if the phone is lost'] },
    foundDaysAgo: 2,
  },
  {
    id: 'K2',
    problem: 'Contractors cannot find how to connect to the VPN',
    title: 'Document VPN setup for contractors',
    worker: 'Freshworker',
    by: 'kc',
    kind: 'article',
    useCase: 'Sample insight',
    short: 'Contractors ask how to connect and the answer lives in a chat thread.',
    insight: 'Contractors ask how to connect and the answer lives in a chat thread.',
    perMonth: 58,
    mins: [10, 15],
    waitHours: 9,
    approvalShare: 0.3,
    sop: [
      'Who can use the contractor VPN',
      'Install the client',
      'Sign in and connect',
      'Common errors and fixes',
    ],
    tickets: ['SR-4151002', 'SR-4151350'],
    workflow: { name: 'Document VPN setup for contractors', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Who can use the contractor VPN', 'Common errors and fixes'] },
    foundDaysAgo: 2,
  },
  {
    id: 'K3',
    problem: 'The laptop return article is out of date and agents correct it',
    title: 'Update the laptop return policy article',
    worker: 'Freshworker',
    by: 'kc',
    kind: 'article',
    useCase: 'Sample insight',
    short: 'The article is out of date and agents correct it in each reply.',
    insight: 'The article is out of date and agents correct it in each reply.',
    perMonth: 41,
    mins: [6, 10],
    waitHours: 4,
    approvalShare: 0.3,
    sop: [
      'What can be returned and when',
      'How to pack and book a courier',
      'What happens to the data on the device',
    ],
    tickets: ['SR-4152210'],
    workflow: { name: 'Update the laptop return policy article', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['What can be returned and when', 'What happens to the data on the device'] },
    foundDaysAgo: 9,
  },
  {
    id: 'L1',
    problem: 'Password resets wait for a manual identity check',
    title: 'Reset a password after an identity check',
    worker: 'Ticket Resolver',
    useCase: 'Sample insight',
    short: 'Agents verify the person and reset the password by hand.',
    insight: 'Agents verify the person and reset the password by hand.',
    perMonth: 700,
    mins: [8, 10],
    waitHours: 4,
    approvalShare: 0.3,
    sop: [
      'Read the account name from the ticket',
      'Check the requester against the directory',
      'Reset the password and force a change',
      'Reply to the requester and resolve',
    ],
    tickets: ['SR-3990101', 'SR-3990456'],
    workflow: { name: 'Reset a password after an identity check', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Read the account name from the ticket', 'Reply to the requester and resolve'] },
    foundDaysAgo: 30,
  },
  {
    id: 'L2',
    problem: 'Agents paste the leave policy into every reply',
    title: 'Answer leave policy questions',
    worker: 'Freshworker',
    by: 'kc',
    kind: 'article',
    useCase: 'Sample insight',
    short: 'Staff ask the same leave questions and agents paste the policy each time.',
    insight: 'Staff ask the same leave questions and agents paste the policy each time.',
    perMonth: 600,
    mins: [6, 8],
    waitHours: 3,
    approvalShare: 0.3,
    sop: [
      'What leave types exist',
      'How much leave each type gives',
      'How to request leave and who approves it',
    ],
    tickets: ['SR-3995001', 'SR-3995120'],
    workflow: { name: 'Answer leave policy questions', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['What leave types exist', 'How to request leave and who approves it'] },
    foundDaysAgo: 16,
  },
  {
    id: 'L3',
    problem: 'Loaner laptops are tracked in a spreadsheet',
    title: 'Issue a loaner laptop',
    worker: 'Hardware Handler',
    useCase: 'Sample insight',
    short: 'Loaner laptops are checked out from a spreadsheet and chased by email.',
    insight: 'Loaner laptops are checked out from a spreadsheet and chased by email.',
    perMonth: 260,
    mins: [20, 30],
    waitHours: 12,
    approvalShare: 0.3,
    sop: [
      'Check a loaner is free at their office',
      'Ask the manager to approve the loan',
      'Record the asset and the return date',
      'Reply to the requester and resolve',
    ],
    tickets: ['SR-3998001', 'SR-3998344'],
    workflow: { name: 'Issue a loaner laptop', trigger: 'A matching request is submitted', condition: 'Within policy', steps: ['Check a loaner is free at their office', 'Reply to the requester and resolve'] },
    foundDaysAgo: 30,
  },
];

export const insightOf = (id: string) => WORKFLOW_INSIGHTS.find((insight) => insight.id === id);

/** Agent hours a month, from tickets × handling time. */
export const hoursOf = (insight: WorkflowInsight): [number, number] => [
  Math.round((insight.perMonth * insight.mins[0]) / 60),
  Math.round((insight.perMonth * insight.mins[1]) / 60),
];

export const range = ([low, high]: [number, number], digits = 0) =>
  low.toFixed(digits) === high.toFixed(digits) ? low.toFixed(digits) : `${low.toFixed(digits)}–${high.toFixed(digits)}`;

export const midMins = (insight: WorkflowInsight) => (insight.mins[0] + insight.mins[1]) / 2;

export const waitLabel = (hours: number) => `${hours < 10 ? hours.toFixed(1) : Math.round(hours)} h`;

/** Agent hours a week, the middle of the monthly range over 4.3 weeks. */
export const weeklyHours = (insight: WorkflowInsight) => {
  const [low, high] = hoursOf(insight);
  return (low + high) / 2 / 4.3;
};

/** Agent hours saved a week, as a range: the monthly range over 4.3 weeks. Every hours figure on the page uses this one unit. */
export const weekRange = (insight: WorkflowInsight): [number, number] => {
  const [low, high] = hoursOf(insight);
  return [Math.max(1, Math.round(low / 4.3)), Math.max(1, Math.round(high / 4.3))];
};
/** Tickets a week that follow the pattern, in the same unit as the hours. */
export const perWeek = (insight: WorkflowInsight) => Math.max(1, Math.round(insight.perMonth / 4.3));

/**
 * How sure the estimate is. A stand-in until Automation Architect reports a real score: more tickets following the pattern means a firmer range.
 * 3 is 75 or more tickets a month, 2 is 40 to 74, 1 is fewer.
 */
export const confidenceOf = (insight: WorkflowInsight): 1 | 2 | 3 => (insight.perMonth >= 75 ? 3 : insight.perMonth >= 40 ? 2 : 1);
export const CONFIDENCE_LABEL = { 1: 'Low', 2: 'Medium', 3: 'High' } as const;
export const confidenceNote = (insight: WorkflowInsight) => {
  const level = confidenceOf(insight);
  const notes = insight.evidence ? ` and ${insight.evidence.noted} agent notes` : '';
  const tail = level === 3 ? 'That is enough tickets to be sure of the range.' : level === 2 ? 'A fair number of tickets, so the range is wider.' : 'Few tickets, so treat the range as a rough guide.';
  return `Based on ${perWeek(insight)} tickets a week that follow this pattern${notes}, at the usual handling time for each. ${tail}`;
};

/**
 * Every recommendation lands in one of three groups, from the two numbers on its card. High value means saving 7 h a week or more;
 * high confidence is the chip's High. Top picks: high value, high confidence. Quick wins: smaller savings you can be sure of.
 * Review first: anything with lower confidence, whatever its size, so the evidence gets a look before it is created.
 */
export type Bucket = 'top' | 'review' | 'quick';
export const bucketOf = (insight: WorkflowInsight): Bucket => {
  if (confidenceOf(insight) !== 3) return 'review';
  const [low, high] = weekRange(insight);
  return (low + high) / 2 >= 7 ? 'top' : 'quick';
};

export const isArticle = (insight: WorkflowInsight) => insight.kind === 'article';
export const finderOf = (insight: WorkflowInsight): 'aa' | 'kc' => insight.by ?? 'aa';
export const FINDER_NAME = { aa: 'Automation Architect', kc: 'Knowledge Curator' } as const;
export const FINDER_VERB = { aa: 'a new workflow', kc: 'a new article' } as const;
/** The avatar slug each worker wears in the left menu, so the logo matches everywhere. */
export const WORKER_SHORT: Record<WorkerName, string> = {
  'Hardware Handler': 'hardware',
  'Software Handler': 'software',
  'Ticket Resolver': 'resolver',
  'Freshworker': 'my-concierge',
};
export const FINDER_AVATAR = { aa: 'architect', kc: 'curator' } as const;
