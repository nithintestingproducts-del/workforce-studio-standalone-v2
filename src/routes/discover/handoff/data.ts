export type Method = 'live' | 'ticket' | 'redirect';
export type DestKind = 'group' | 'person' | 'role' | 'skill' | 'oncall' | 'channel' | 'external';
export type AfterMode = 'oncall' | 'queue' | 'selfserve' | 'same';
export type SensKey = 'early' | 'bal' | 'late';
export type TimeMode = 'biz' | 'after' | 'none';
export type ConfMode = 'summary' | 'named' | 'full';
export type OptKey = 'sensitive' | 'cant' | 'handback' | 'curate';
export type MsgKey = 'live' | 'ticket' | 'redirect' | 'hold' | 'nobody';

export type RouteRow = {
  id: string;
  cat: string;
  desc: string;
  method: Method;
  tt: DestKind;
  target: string;
  strategy: string;
  bt: DestKind;
  backup: string;
  after: AfterMode;
  def?: boolean;
  lock?: boolean;
  on?: boolean;
  conf?: boolean;
  k?: 'crit' | 'sens' | 'fail' | 'vip';
};

export type Scenario = {
  text: string;
  cat: string;
  note: string;
  handled?: boolean;
  why?: OptKey;
  crit?: boolean;
  sens?: boolean;
  fail?: boolean;
  vip?: boolean;
};

export type HandoffState = {
  sens: SensKey;
  lad: [number, number];
  afterAll: Exclude<AfterMode, 'same'>;
  opts: Record<OptKey, boolean>;
  time: TimeMode;
  sel: number;
  conf: ConfMode;
  rows: RouteRow[];
  exc: RouteRow[];
  msgs: Record<MsgKey, string>;
};

export const HOW: Record<Method, string> = {
  live: 'Join the conversation',
  ticket: 'Create a ticket',
  redirect: 'Send to another system',
};

export const HOW_DETAIL: Record<Method, string> = {
  live: 'A person steps into the chat.',
  ticket: 'The work is assigned with everything attached.',
  redirect: 'The requester is sent to the right form or system.',
};

export const DEST_GROUPS: { id: DestKind; name: string; options: string[] }[] = [
  {
    id: 'group',
    name: 'Teams',
    options: [
      'Service Desk L2',
      'Service Desk Triage',
      'HR Helpdesk',
      'Workplace Services',
      'Asset Desk',
      'Procurement',
      'Security Ops',
      'Identity Team',
      'Studio admins',
    ],
  },
  {
    id: 'person',
    name: 'People',
    options: [
      'Priya Raman (Exec desk)',
      'Daniel Okafor (Employee Relations)',
      'Marta Silva (Service Desk Lead)',
    ],
  },
  {
    id: 'role',
    name: 'Roles, found automatically',
    options: [
      "Requester's manager",
      'Service owner',
      'Asset owner',
      'CI owner',
      "HR business partner of requester's department",
    ],
  },
  {
    id: 'skill',
    name: 'Anyone with a skill',
    options: ['Identity and access', 'Networking', 'Endpoint and devices', 'HR policy (Tier 2)'],
  },
  {
    id: 'oncall',
    name: 'On call now',
    options: ['Major Incident Manager rota', 'SecOps on-call', 'Infrastructure on-call'],
  },
  {
    id: 'channel',
    name: 'Channels and lists',
    options: ['Slack #it-escalations', 'Teams: Facilities', 'Email: hr-cases@acme.example'],
  },
  {
    id: 'external',
    name: 'Other systems',
    options: ['Procurement request form (Coupa)', 'HR case in Workday', 'Vendor support portal'],
  },
];

export const STRATEGIES = ['Round robin', 'Least loaded', 'Skill match', 'Longest idle'] as const;

export const AFTER_SENTENCE: Record<Exclude<AfterMode, 'same'>, string> = {
  oncall: 'page on-call if urgent, otherwise hold until morning',
  queue: 'hold until morning',
  selfserve: 'offer self-service and a callback',
};

export const SENSITIVITY: { id: SensKey; label: string; detail: string }[] = [
  {
    id: 'early',
    label: 'Early',
    detail: 'Hands off when less than 85% sure, after 1 rephrasing, or after 2 turns on a step. Best while you build trust.',
  },
  {
    id: 'bal',
    label: 'Balanced',
    detail: 'Hands off when less than 70% sure, after 2 rephrasings, or after 3 turns on a step.',
  },
  {
    id: 'late',
    label: 'Confident',
    detail: 'Hands off when less than 55% sure, after 3 rephrasings, or after 5 turns on a step. Fewer handoffs, more risk.',
  },
];

export const OPTIONS: { id: OptKey; group: string; name: string; detail: string }[] = [
  { id: 'sensitive', group: 'Also hand off for', name: 'Sensitive topics', detail: 'HR cases, legal and security reports.' },
  { id: 'cant', group: '', name: "When it can't answer or finish", detail: 'Nothing in the library fits, or a connected app keeps failing.' },
  { id: 'handback', group: 'After a handoff', name: 'People can hand it back', detail: 'With a note the worker learns from.' },
  { id: 'curate', group: '', name: 'Turn human fixes into draft articles', detail: 'The Knowledge Curator drafts them for your review.' },
];

export const CONF_OPTIONS: { id: ConfMode; label: string }[] = [
  { id: 'summary', label: 'Summary only. Transcript hidden from the team.' },
  { id: 'named', label: 'Full brief, named person only' },
  { id: 'full', label: 'Same as other cases' },
];

export const MSG_FIELDS: { id: MsgKey; label: string }[] = [
  { id: 'live', label: 'When a person joins the chat' },
  { id: 'ticket', label: 'When a ticket is created' },
  { id: 'redirect', label: 'When sent to another system' },
  { id: 'hold', label: 'When the team is offline' },
  { id: 'nobody', label: 'When the backup is used' },
];

export const HISTORY: { when: string; who: string; what: string }[] = [
  { when: 'Today 09:12', who: 'Nithin', what: 'Changed how readily workers hand off to Balanced' },
  { when: 'Yesterday 16:40', who: 'Marta S.', what: 'HR backup is now the HR business partner' },
  { when: 'Mon 11:05', who: 'Nithin', what: 'Added: Confidential HR and conduct cases' },
  { when: 'Last week', who: 'Studio', what: 'Created from the default template (v1)' },
];

export const SCENARIOS: Scenario[] = [
  { text: "I'm locked out and I got a new phone.", cat: 'identity', note: 'MFA reset needs a person' },
  { text: 'My laptop screen just cracked.', cat: 'assets', note: 'No worker covers hardware repairs yet' },
  { text: 'I want to report a concern about my manager.', cat: 'hr', sens: true, why: 'sensitive', note: 'Confidential conduct report' },
  { text: 'Production database is down.', cat: 'it', crit: true, note: 'Critical priority' },
  { text: 'Can I get a Figma licence?', cat: 'it', handled: true, note: 'The worker can do this itself' },
  { text: 'Get me a person. This is the third time.', cat: 'it', note: 'Asked for a person' },
  { text: 'The vendor invoice is wrong.', cat: 'finance', note: 'Belongs in the procurement system' },
  { text: "The CEO's laptop won't boot.", cat: 'assets', vip: true, note: 'VIP requester' },
  { text: 'Licence reset failed twice (Okta timed out).', cat: 'it', fail: true, why: 'cant', note: 'App failed after retries' },
];

export const BRIEF: { label: string; text: string }[] = [
  { label: 'Asked', text: '"Locked out after getting a new phone, need MFA reset."' },
  { label: 'Tried', text: 'Verified identity by email code. Account unlocked.' },
  { label: 'Stopped because', text: 'MFA reset needs a person to approve.' },
  { label: 'Next step', text: 'Approve the reset, then ask the requester to re-enrol.' },
];

export const TIME_OPTIONS: { id: TimeMode; label: string }[] = [
  { id: 'biz', label: 'Now' },
  { id: 'after', label: 'After hours' },
  { id: 'none', label: 'No answer' },
];

const MESSAGES: Record<MsgKey, string> = {
  live: "I'm bringing in {who} now. They can see everything we've covered, so you won't need to repeat yourself. Usually about {eta}.",
  ticket: "This needs a person. I've passed it to {who} with all the details. You'll hear back {eta}, and you can reply here any time.",
  redirect: "This one is handled in another system. I've opened {who} and filled in what I could.",
  hold: "Our team is offline right now. I've saved everything for {who}, and they'll pick it up {eta}. If this is urgent, say so and I'll try on-call.",
  nobody: "I couldn't reach anyone right away, so I've sent it to {who} instead. You'll hear back {eta}.",
};

function row(
  partial: Pick<RouteRow, 'id' | 'cat' | 'desc' | 'method' | 'tt' | 'target' | 'strategy' | 'bt' | 'backup' | 'after'> &
    Partial<RouteRow>,
): RouteRow {
  return { ...partial };
}

export function createHandoff(): HandoffState {
  return {
    sens: 'bal',
    lad: [20, 40],
    afterAll: 'oncall',
    opts: { sensitive: true, cant: true, handback: true, curate: true },
    time: 'biz',
    sel: 0,
    conf: 'summary',
    rows: [
      row({ id: 'it', cat: 'IT support', desc: 'Software, access requests, general IT', method: 'ticket', tt: 'group', target: 'Service Desk L2', strategy: 'Least loaded', bt: 'role', backup: 'Service owner', after: 'oncall' }),
      row({ id: 'identity', cat: 'Identity and access', desc: 'MFA, lockouts, role and permission changes', method: 'live', tt: 'skill', target: 'Identity and access', strategy: 'Skill match', bt: 'group', backup: 'Security Ops', after: 'oncall' }),
      row({ id: 'hr', cat: 'HR', desc: 'Leave, payroll questions, policy', method: 'ticket', tt: 'group', target: 'HR Helpdesk', strategy: 'Round robin', bt: 'role', backup: "HR business partner of requester's department", after: 'oncall' }),
      row({ id: 'facilities', cat: 'Facilities', desc: 'Desks, badges, building issues', method: 'ticket', tt: 'group', target: 'Workplace Services', strategy: 'Round robin', bt: 'channel', backup: 'Teams: Facilities', after: 'oncall' }),
      row({ id: 'security', cat: 'Security incidents', desc: 'Phishing, lost devices, suspected breach. Always reaches on-call.', method: 'live', tt: 'oncall', target: 'SecOps on-call', strategy: '', bt: 'group', backup: 'Security Ops', after: 'same' }),
      row({ id: 'finance', cat: 'Finance and procurement', desc: 'Purchases, invoices, vendors', method: 'redirect', tt: 'external', target: 'Procurement request form (Coupa)', strategy: '', bt: 'group', backup: 'Procurement', after: 'same' }),
      row({ id: 'assets', cat: 'Assets and hardware', desc: 'Repairs, replacements, provisioning', method: 'ticket', tt: 'group', target: 'Asset Desk', strategy: 'Longest idle', bt: 'role', backup: 'Asset owner', after: 'oncall' }),
      row({ id: 'default', cat: 'Everything else', desc: 'The safety net. Required.', method: 'ticket', tt: 'group', target: 'Service Desk Triage', strategy: 'Round robin', bt: 'person', backup: 'Marta Silva (Service Desk Lead)', after: 'oncall', def: true }),
    ],
    exc: [
      row({ id: 'crit', k: 'crit', cat: 'Critical or High priority', desc: 'Always reaches a person. Cannot be turned off.', method: 'live', tt: 'oncall', target: 'Major Incident Manager rota', strategy: '', bt: 'group', backup: 'Service Desk L2', after: 'same', on: true, lock: true }),
      row({ id: 'sens', k: 'sens', cat: 'Confidential HR and conduct cases', desc: 'One named person. Transcript stays private.', method: 'ticket', tt: 'person', target: 'Daniel Okafor (Employee Relations)', strategy: '', bt: 'group', backup: 'HR Helpdesk', after: 'queue', on: true, conf: true }),
      row({ id: 'fail', k: 'fail', cat: 'A connected app keeps failing', desc: 'Goes to whoever runs Studio.', method: 'ticket', tt: 'group', target: 'Studio admins', strategy: '', bt: 'group', backup: 'Service Desk Triage', after: 'queue', on: true }),
      row({ id: 'vip', k: 'vip', cat: 'VIP requesters', desc: 'Straight to the executive desk.', method: 'live', tt: 'person', target: 'Priya Raman (Exec desk)', strategy: '', bt: 'group', backup: 'Service Desk L2', after: 'oncall', on: false }),
    ],
    msgs: { ...MESSAGES },
  };
}

export function cloneHandoff(state: HandoffState): HandoffState {
  return {
    ...state,
    lad: [state.lad[0], state.lad[1]],
    opts: { ...state.opts },
    rows: state.rows.map((item) => ({ ...item })),
    exc: state.exc.map((item) => ({ ...item })),
    msgs: { ...state.msgs },
  };
}

export function behaviorDefaults() {
  return {
    sens: 'bal' as SensKey,
    lad: [20, 40] as [number, number],
    afterAll: 'oncall' as Exclude<AfterMode, 'same'>,
    opts: { sensitive: true, cant: true, handback: true, curate: true },
  };
}
