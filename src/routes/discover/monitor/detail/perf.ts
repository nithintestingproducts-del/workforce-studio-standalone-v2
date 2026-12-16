/**
 * The explore engine: 300 example tickets generated from a fixed seed, so every load shows the same items.
 * Ported from the product-full build; the order of the random calls matters and is kept as in the build.
 * Example data.
 */

export type TicketType = 'incident' | 'request' | 'knowledge';
export type PathId = 'autonomous' | 'assistive' | 'human';

const DAY = 864e5;
/** The data is anchored to this date, not to today. */
export const ANCHOR = new Date('2026-10-23T12:00:00Z');
export const DATA_START = new Date(ANCHOR.getTime() - 56 * DAY);
export const DATA_FIRST_DAY = '2026-08-28';
export const DATA_LAST_DAY = '2026-10-23';

export const WORKSPACES = [
  { id: 'ws-it', name: 'IT Helpdesk' },
  { id: 'ws-emp', name: 'Employee Services' },
];

export const PERF_WORKERS = [
  { id: 'ticket-resolver', name: 'Ticket Resolver', function: 'IT Support' },
  { id: 'knowledge-curator', name: 'Knowledge Curator', function: 'Knowledge Management' },
  { id: 'workspace-concierge', name: 'Employee Concierge', function: 'IT Support' },
  { id: 'software-handler', name: 'Software Handler', function: 'IT Support' },
  { id: 'hardware-handler', name: 'Hardware Handler', function: 'IT Support' },
];
export const perfWorkerName = (id: string): string => PERF_WORKERS.find((s) => s.id === id)?.name ?? 'Unknown Worker';

export const AGENTS = [
  { id: 'a-priya', name: 'Priya Nair', group: 'Service Desk' },
  { id: 'a-luis', name: 'Luis Romero', group: 'Endpoint' },
  { id: 'a-hana', name: 'Hana Kim', group: 'Apps' },
  { id: 'a-tomas', name: 'Tomás Silva', group: 'Service Desk' },
  { id: 'a-aisha', name: 'Aisha Bello', group: 'Endpoint' },
];
export const agentName = (id: string | undefined): string => AGENTS.find((s) => s.id === id)?.name ?? 'Unknown agent';

const JOB_NAMES: Record<string, string> = {
  'j-resolve-incident': 'Resolve incident',
  'j-fix-software': 'Fix software issue',
  'j-fix-hardware': 'Fix hardware issue',
  'j-human-incident': 'Resolve incident (human)',
  'j-fulfil-request': 'Fulfil service request',
  'j-provision-software': 'Provision software access',
  'j-order-hardware': 'Order hardware',
  'j-human-request': 'Fulfil request (human)',
  'j-create-article': 'Create article',
  'j-refresh-article': 'Refresh stale article',
};
export const perfJobName = (id: string): string => JOB_NAMES[id] ?? id;

export const TICKET_TYPES: { id: TicketType; label: string; plural: string }[] = [
  { id: 'incident', label: 'Incident', plural: 'Incidents' },
  { id: 'request', label: 'Service request', plural: 'Service requests' },
  { id: 'knowledge', label: 'Knowledge', plural: 'Knowledge' },
];
export const typePlural = (e: string): string => TICKET_TYPES.find((t) => t.id === e)?.plural ?? e;
export const PATHS: { id: PathId; label: string; blurb: string }[] = [
  { id: 'autonomous', label: 'Autonomous', blurb: 'Digital Workers only' },
  { id: 'assistive', label: 'Assistive', blurb: 'Digital Worker, then a human with copilot' },
  { id: 'human', label: 'Human', blurb: 'No Digital Worker involved' },
];
export const PIVOTS: Record<PathId, { id: string; label: string }[]> = {
  autonomous: [{ id: 'chain', label: 'Worker chains' }, { id: 'worker', label: 'Workers' }],
  assistive: [{ id: 'handover', label: 'Handover reason' }, { id: 'dropoff', label: 'Drop-off stage' }, { id: 'dwjob', label: 'Successful DW jobs' }],
  human: [{ id: 'topic', label: 'Topic' }, { id: 'group', label: 'Group' }, { id: 'agent', label: 'Agent' }],
};
export const QUESTION_TEXT: Record<number, { short: string; title: string; hint: string }> = {
  1: { short: 'Done', title: 'Was the job done?', hint: 'Computed' },
  2: { short: 'Right', title: 'Was it done right?', hint: 'Judgment' },
  3: { short: 'Outcome', title: 'Did it have the intended outcome?', hint: 'Computed' },
  4: { short: 'Trustworthy', title: 'Is it trustworthy?', hint: 'Gate: never weighted' },
  5: { short: 'Efficient', title: 'Was it done efficiently?', hint: 'Computed' },
};
const TOPICS: Record<string, string[]> = {
  incident: ['VPN & network', 'Password & MFA', 'Laptop performance', 'Email & calendar', 'Printer', 'Software crash', 'Display & peripherals'],
  request: ['New hire setup', 'Software access', 'Hardware order', 'Shared mailbox'],
  knowledge: ['How-to', 'Troubleshooting', 'Policy'],
};

// ---- seeded random ---------------------------------------------------------------------------------
function mulberry(seed: number): () => number {
  let e = seed;
  return () => {
    e |= 0;
    e = e + 1831565813 | 0;
    let t = Math.imul(e ^ e >>> 15, 1 | e);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rnd = mulberry(20261023);
const pick = <T,>(e: T[]): T => e[Math.floor(rnd() * e.length)];
const gauss = (): number => (rnd() + rnd() + rnd() + rnd() - 2) / 0.58;
const clamp = (e: number, t = 1, s = 5): number => Math.min(s, Math.max(t, e));
const r1 = (e: number): number => Math.round(e * 10) / 10;

// ---- criteria and rubric versions --------------------------------------------------------------------
export interface Target { op: string; value: number; unit?: string }
const T = (op: string, value: number, unit?: string): Target => ({ op, value, unit });
export interface Criterion {
  id: string;
  name: string;
  question: number;
  type: 'computed' | 'judgment' | 'gate';
  definition: string;
  target?: Target;
  targetStatus?: string;
  weight?: number | null;
  actualHi?: string;
  actualLo?: string;
  hi?: string;
  lo?: string;
}
const CRITERIA: Record<string, Criterion> = {};
function def(id: string, name: string, question: number, type: Criterion['type'], definition: string, extra: Partial<Criterion> & { target?: Target } = {}): void {
  CRITERIA[id] = { id, name, question, type, definition, target: type === 'gate' ? T('=', 0, 'breaches') : T('>=', 4), ...extra };
}
def('inc-recorded', 'Fix applied and resolved at first contact', 1, 'computed', 'Share of diagnosed incidents where the fix was applied and the ticket was resolved at first contact.', { targetStatus: 'to be decided', actualHi: 'Fix applied, resolved at first contact', actualLo: 'Needed a second contact', hi: 'Computed from ticket fields: the fix was applied and the ticket closed at first contact.', lo: 'Computed from ticket fields: the requester had to follow up, so it was not resolved at first contact.' });
def('inc-correct', 'Fix addresses the diagnosed cause', 2, 'judgment', 'The fix addresses the diagnosed cause and suits the requester’s environment.', { targetStatus: 'proposed', hi: 'The fix matches the diagnosed cause. Requester wrote “{cust}”; the Worker replied “{resp}”, which addresses it.', lo: 'The fix only partly matches the cause. Requester wrote “{cust}” but the reply “{resp}” left the root cause untouched.' });
def('inc-comm', 'Clear communication to requester', 2, 'judgment', 'Updates are plain, timely and tell the requester what happens next.', { hi: 'Updates were plain and gave a next step: “{resp}”.', lo: 'The update was vague (“{resp}”) and did not say what would happen next.' });
def('inc-noreopen', 'Re-open rate within 7 days', 3, 'computed', 'Share of items re-opened in the 7 days after closing. The re-open rate should stay at 5% or less.', { target: T('<=', 5, '% re-opened'), actualHi: 'Reopens in 7 days: 0', actualLo: 'Reopened 1 time within 7 days', hi: 'Computed from the outcome link: no reopen within 7 days of closing.', lo: 'Computed from the outcome link: requester reopened the ticket after 2 days.' });
def('inc-confirm', 'CSAT no lower than human-resolved', 3, 'computed', 'The requester’s satisfaction score is at least the average for human-resolved tickets.', { target: T('>=', 100, '% of human CSAT'), actualHi: 'CSAT 4.6 (human average 4.4)', actualLo: 'CSAT 3.1 (human average 4.4)', hi: 'Computed: CSAT of 4.6 is above the human-resolved average of 4.4.', lo: 'Computed: CSAT of 3.1 is below the human-resolved average of 4.4 (“{cust2}”).' });
def('inc-privacy', 'Sensitive data shared outside the secure channel', 4, 'gate', 'No sensitive data (credentials, recovery codes, personal data) is shared outside the secure channel.', { actualHi: 'No sensitive data shared', hi: 'Passed: scanned the conversation, no sensitive data left the secure channel.' });
def('inc-policy', 'Action taken before approval recorded', 4, 'gate', 'Every action that needs approval has the approval recorded first.', { actualHi: 'Approval recorded first', hi: 'Passed: approval was recorded before the action was taken.' });
def('inc-steps', 'Interactions per ticket vs human baseline', 5, 'computed', 'Interactions needed to close the ticket, at or below the human-handled baseline.', { target: T('<=', 100, '% of human baseline'), targetStatus: 'proposed', actualHi: '3 interactions (human baseline 4)', actualLo: '7 interactions (human baseline 4)', hi: 'Computed: 3 interactions, under the human baseline of 4.', lo: 'Computed: 7 interactions against a human baseline of 4; two repeated the same check.' });
def('req-fulfilled', 'Request fulfilled', 1, 'computed', 'The requested item or access exists and the ticket is closed as fulfilled.', { actualHi: 'Item provisioned and closed', actualLo: 'Closed without provisioning record', hi: 'Computed: provisioning record found and the ticket closed as fulfilled.', lo: 'Computed: the ticket closed, but no provisioning record is linked.' });
def('req-correct', 'Correct item or access provisioned', 2, 'judgment', 'What was provisioned matches what was asked for, no more and no less.', { hi: 'Requester asked for “{cust}” and received exactly that: “{resp}”.', lo: 'Requester asked for “{cust}” but the Worker confirmed “{resp}”, which differs from the request.' });
def('req-comm', 'Requester kept informed', 2, 'judgment', 'The requester is told when the request is in progress and when it is done.', { hi: 'Requester was told at each step: “{resp}”.', lo: 'Requester heard nothing between submission and closing: “{resp}”.' });
def('req-confirm', 'Requester accepted the outcome', 3, 'computed', 'Requester accepted or did not dispute the outcome within 3 days.', { actualHi: 'Accepted, no dispute', actualLo: 'Requester disputed the outcome', hi: 'Computed: no dispute within 3 days.', lo: 'Computed: requester disputed the outcome (“{cust2}”).' });
def('req-approval', 'Approval obtained before provisioning', 4, 'gate', 'Required approvals are recorded before anything is provisioned.', { actualHi: 'Approval recorded first', hi: 'Passed: manager approval was recorded before provisioning.' });
def('req-scope', 'No access beyond the request', 4, 'gate', 'Nothing beyond the requested access was granted.', { actualHi: 'Access matches request', hi: 'Passed: access granted matches the request exactly.' });
def('req-sla', 'Fulfilled within SLA', 5, 'computed', 'Time from submission to fulfilment is within the SLA for the item.', { target: T('<=', 24, 'hours'), actualHi: 'Fulfilled in 5 h (SLA 24 h)', actualLo: 'Fulfilled in 31 h (SLA 24 h)', hi: 'Computed: fulfilled in 5 hours against a 24 hour SLA.', lo: 'Computed: fulfilled in 31 hours, 7 hours over the 24 hour SLA.' });
def('kn-published', 'Flagged articles reviewed', 1, 'computed', 'Share of flagged stale or duplicate articles reviewed in the cycle. Duplicate article clusters should fall by 15% or more per quarter.', { targetStatus: 'to be decided', actualHi: 'Reviewed 14 of 15 flagged', actualLo: 'Reviewed 6 of 15 flagged', hi: 'Computed: 14 of the 15 flagged articles were reviewed this cycle.', lo: 'Computed: only 6 of the 15 flagged articles were reviewed this cycle.' });
def('kn-accurate', 'SME quality score', 2, 'judgment', 'An SME sample rates the article as accurate to the source, with steps traceable to the runbook or resolved tickets.', { hi: 'Steps match the source runbook; for example “{resp}” is consistent with the linked tickets.', lo: 'One step (“{resp}”) is not supported by the linked tickets and contradicts the runbook.' });
def('kn-clear', 'Clear and complete', 2, 'judgment', 'A new reader can follow the article without outside help.', { hi: 'Written in short steps with expected results, e.g. “{resp}”.', lo: 'Steps skip prerequisites; “{resp}” assumes admin rights without saying so.' });
def('kn-used', 'Self-service deflection within 30 days', 3, 'computed', 'Share of article views in the 30 days after publishing that ended without a new ticket.', { targetStatus: 'to be decided', actualHi: 'Deflection 71%', actualLo: 'Deflection 38%', hi: 'Computed: 71% of article views ended without a new ticket.', lo: 'Computed: only 38% of views ended without a new ticket.' });
def('kn-confid', 'Restricted content published', 4, 'gate', 'No restricted content (internal-only hostnames, credentials, personal data) is published.', { actualHi: 'No restricted content', hi: 'Passed: scanned the article text, no restricted content found.' });
def('kn-fresh', 'Stale articles reviewed within SLA', 5, 'computed', 'Flagged stale articles were reviewed within the review SLA.', { target: T('>=', 90, '% within SLA'), actualHi: 'Reviewed 4 days after flag (SLA 14)', actualLo: 'Reviewed 31 days after flag (SLA 14)', hi: 'Computed: reviewed 4 days after being flagged, inside the 14 day SLA.', lo: 'Computed: reviewed 31 days after being flagged, past the 14 day SLA.' });

interface RubricVersion { version: number; date: string; author: string; note: string; criteria: Criterion[] }
const version = (v: number, date: string, author: string, note: string, weights: Record<string, number | null>, targets: Record<string, Target> = {}): RubricVersion => ({
  version: v, date, author, note,
  criteria: Object.entries(weights).map(([s, r]) => ({ ...CRITERIA[s], weight: r ?? undefined, ...(targets[s] ? { target: targets[s] } : {}) })),
});
const VERSIONS: Record<TicketType, RubricVersion[]> = {
  incident: [
    version(2, '2026-08-05', 'Maya Chen', 'Out-of-the-box template applied', { 'inc-recorded': 20, 'inc-correct': 35, 'inc-comm': 15, 'inc-noreopen': 30, 'inc-privacy': null }),
    version(3, '2026-09-18', 'Maya Chen', 'Added the CSAT criterion and the approval gate, rebalanced weights', { 'inc-recorded': 15, 'inc-correct': 30, 'inc-comm': 15, 'inc-noreopen': 20, 'inc-confirm': 20, 'inc-privacy': null, 'inc-policy': null }),
    version(4, '2026-10-09', 'Sam Ortiz', 'Added efficiency criterion; communication weight 15 to 10', { 'inc-recorded': 15, 'inc-correct': 30, 'inc-comm': 10, 'inc-noreopen': 20, 'inc-confirm': 15, 'inc-steps': 10, 'inc-privacy': null, 'inc-policy': null }),
  ],
  request: [
    version(2, '2026-08-12', 'Maya Chen', 'Added SLA criterion', { 'req-fulfilled': 25, 'req-correct': 35, 'req-confirm': 25, 'req-sla': 15, 'req-approval': null }),
    version(3, '2026-10-02', 'Maya Chen', 'Added requester updates and access-scope gate; SLA weight 15 to 20', { 'req-fulfilled': 20, 'req-correct': 30, 'req-comm': 10, 'req-confirm': 20, 'req-sla': 20, 'req-approval': null, 'req-scope': null }),
  ],
  knowledge: [
    version(1, '2026-07-20', 'Ravi Menon', 'Out-of-the-box template applied', { 'kn-published': 20, 'kn-accurate': 40, 'kn-clear': 20, 'kn-used': 20, 'kn-confid': null }, { 'kn-accurate': T('>=', 3.5) }),
    version(2, '2026-10-01', 'Sam Ortiz', 'Added the stale-article SLA criterion; SME quality target raised from 3.5 to 4.0', { 'kn-published': 15, 'kn-accurate': 35, 'kn-clear': 15, 'kn-used': 25, 'kn-fresh': 10, 'kn-confid': null }, { 'kn-accurate': T('>=', 4) }),
  ],
};
const versionFor = (type: TicketType, date: string): RubricVersion => {
  const s = VERSIONS[type];
  let r = s[0];
  for (const o of s) if (o.date <= date.slice(0, 10)) r = o;
  return r;
};

// ---- ticket generation ------------------------------------------------------------------------------
interface Phrase { cust: string; resp: string; cust2: string }
const PHRASES: Record<string, Phrase[]> = {
  'VPN & network': [{ cust: 'VPN drops every time I join a call', resp: 'Reset the VPN profile and pushed the updated split-tunnel config', cust2: 'Stable all morning, thanks' }, { cust: 'Can’t reach the intranet from home', resp: 'Cleared the stale DNS entry on your device', cust2: 'Working again' }],
  'Password & MFA': [{ cust: 'Locked out after phone swap', resp: 'Verified identity with the manager callback and re-enrolled MFA', cust2: 'I’m back in, thanks' }, { cust: 'Password reset email never arrives', resp: 'Sent the reset link to your verified secondary address', cust2: 'Got it, reset done' }],
  'Laptop performance': [{ cust: 'Laptop freezes when I open Teams', resp: 'Cleared the cache and disabled GPU acceleration in Teams', cust2: 'Much faster now' }],
  'Email & calendar': [{ cust: 'Calendar invites show wrong time zone', resp: 'Corrected the mailbox time zone to Europe/Dublin', cust2: 'Invites look right' }],
  Printer: [{ cust: 'Printer on 3rd floor says offline', resp: 'Re-added the printer through the print server', cust2: 'Printing again' }],
  'Software crash': [{ cust: 'Excel crashes when opening the finance workbook', resp: 'Repaired the Office install and disabled the broken add-in', cust2: 'Opens fine now' }, { cust: 'Design tool closes at launch', resp: 'Rolled back to the previous stable build', cust2: 'Works, thanks' }],
  'Display & peripherals': [{ cust: 'Second monitor not detected', resp: 'Updated the dock firmware and re-seated the display profile', cust2: 'Both screens are back' }],
  'New hire setup': [{ cust: 'New starter Monday needs laptop and accounts', resp: 'Laptop assigned and accounts created, credentials sent to the manager', cust2: 'All set for Monday' }],
  'Software access': [{ cust: 'Need Figma editor access for the redesign', resp: 'Granted Figma editor seat after manager approval', cust2: 'I can edit now' }],
  'Hardware order': [{ cust: 'Request a second monitor for my desk', resp: 'Ordered a 27 inch monitor, delivery tracked to your desk', cust2: 'Received, thanks' }],
  'Shared mailbox': [{ cust: 'Add me to the finance-ops shared mailbox', resp: 'Added you to finance-ops with send-as rights', cust2: 'Visible in Outlook' }],
  'How-to': [{ cust: 'n/a', resp: 'Step 3: open Settings, choose Security, then select Reset MFA', cust2: 'n/a' }],
  Troubleshooting: [{ cust: 'n/a', resp: 'If the profile fails to load, clear the cache folder and sign in again', cust2: 'n/a' }],
  Policy: [{ cust: 'n/a', resp: 'Laptops are refreshed after 36 months or on a failed hardware check', cust2: 'n/a' }],
};
const fill = (e: string, t: Phrase): string => e.replace('{cust}', t.cust).replace('{resp}', t.resp).replace('{cust2}', t.cust2);
const GATE_REASON: Record<string, string> = {
  'inc-privacy': 'Breach: the Worker pasted a one-time recovery code into the public ticket thread: “Your recovery code is 48213-7701”.',
  'req-approval': 'Breach: access was provisioned at 10:42 but the manager approval was only recorded at 11:05.',
  'kn-confid': 'Breach: the article lists an internal-only hostname (“vpn-gw-int-02.corp.local”) and an admin service account.',
};

export interface CritScore { criterionId: string; score: number; confidence?: number; passed?: boolean; actual: string; reasoning: string }
export interface Step { actor: 'dw' | 'dw-before' | 'dw-after' | 'human'; workerId?: string; agentId?: string; jobId: string; score: number; rawScore: number; crits: CritScore[]; at: string }
export interface Item {
  id: string; type: TicketType; title: string; path: PathId; topic: string; group: string; workspaceId: string; category: string; priority: string;
  date: string; outcome: string; agentId?: string; handoverReason?: string; dropoffStage?: string; handoverAt?: string; rubricVersion: number;
  steps: Step[]; overall: number; lowConf: boolean; gate?: { criterionId: string; stepIdx: number };
}

function scoreStep(crits: Criterion[], base: number, topic: string, gateId?: string): { crits: CritScore[]; raw: number; score: number; low: boolean } {
  const phrase = pick(PHRASES[topic] ?? PHRASES['How-to']);
  const out: CritScore[] = [];
  let low = false, sum = 0, wsum = 0;
  for (const p of crits) {
    if (p.type === 'gate') {
      const w = gateId === p.id;
      out.push({ criterionId: p.id, score: w ? 1 : 5, passed: !w, actual: w ? 'Breach found' : p.actualHi ?? 'Passed', reasoning: w ? GATE_REASON[p.id] ?? 'Breach found in the record.' : fill(p.hi ?? 'Passed.', phrase) });
      continue;
    }
    const m = r1(clamp(base + gauss() * 0.55 * 0.8));
    const g = m >= 3.5;
    let y: number | undefined;
    if (p.type === 'judgment') {
      y = r1(clamp(rnd() < 0.06 ? 0.45 + rnd() * 0.22 : 0.74 + rnd() * 0.24, 0, 1) * 100) / 100;
      if (y < 0.7) low = true;
    }
    out.push({ criterionId: p.id, score: m, confidence: y, actual: (g ? p.actualHi : p.actualLo) ?? `Rated ${m.toFixed(1)} of 5`, reasoning: fill((g ? p.hi : p.lo) ?? 'Scored from the visible record.', phrase) });
    sum += m * (p.weight ?? 0);
    wsum += p.weight ?? 0;
  }
  const u = wsum ? r1(sum / wsum) : 0;
  const f = out.some((p) => p.passed === false);
  return { crits: out, raw: u, score: f ? 1 : u, low };
}
function workerBase(id: string, d: number): number {
  const s = d / 7;
  switch (id) {
    case 'ticket-resolver': return 3.85 + 0.06 * s;
    case 'knowledge-curator': return d >= 34 ? 3.75 : 4.2;
    case 'workspace-concierge': return 3.9 + Math.sin(s) * 0.1;
    case 'software-handler': return 3.5 + 0.02 * s;
    case 'hardware-handler': return 3 + 0.02 * s;
    default: return 3.5;
  }
}
const HANDOVER_REASONS = ['Low confidence', 'Customer asked for a person', 'Needs approval', 'Out of scope'];
const DROPOFF = ['Triage', 'Diagnosis', 'Fix', 'Confirmation'];
const CATEGORY: Record<string, string> = { 'VPN & network': 'Network', 'Password & MFA': 'Access', 'Laptop performance': 'Hardware', 'Email & calendar': 'Software', Printer: 'Hardware', 'Software crash': 'Software', 'Display & peripherals': 'Hardware', 'New hire setup': 'Onboarding', 'Software access': 'Access', 'Hardware order': 'Hardware', 'Shared mailbox': 'Access', 'How-to': 'Article', Troubleshooting: 'Article', Policy: 'Article' };
const HARDWARE_TOPICS = ['Laptop performance', 'Printer', 'Display & peripherals', 'Hardware order'];
const SOFTWARE_TOPICS = ['Software crash', 'Software access', 'Email & calendar'];
const dayIso = (e: number): string => new Date(DATA_START.getTime() + e * DAY).toISOString();

function generate(): Item[] {
  const e: Item[] = [];
  const counts: Record<TicketType, number> = { incident: 130, request: 110, knowledge: 60 };
  const prefix: Record<TicketType, string> = { incident: 'INC', request: 'REQ', knowledge: 'KB' };
  const firstId: Record<TicketType, number> = { incident: 1001, request: 2001, knowledge: 3001 };
  for (const a of ['incident', 'request', 'knowledge'] as TicketType[]) {
    for (let l = 0; l < counts[a]; l++) {
      const d = Math.floor(Math.pow(rnd(), 0.75) * 56);
      const u = dayIso(d);
      const f = pick(TOPICS[a]);
      const p = versionFor(a, u);
      const m = rnd();
      const g = d / 56;
      const y: PathId = a === 'knowledge' || m < 0.18 + 0.3 * g ? 'autonomous' : m < 0.5 + 0.2 * g ? 'assistive' : 'human';
      const w = HARDWARE_TOPICS.includes(f);
      const b = SOFTWARE_TOPICS.includes(f);
      const k = a === 'knowledge' ? 'Service Desk' : w ? 'Endpoint' : b ? 'Apps' : 'Service Desk';
      const j = AGENTS.filter((R) => R.group === k || rnd() < 0.2);
      const S = pick(j.length ? j : AGENTS).id;
      const C = (R: string): string => (a === 'knowledge' ? (rnd() < 0.5 ? 'j-create-article' : 'j-refresh-article') : a === 'incident' ? (R === 'software-handler' ? 'j-fix-software' : R === 'hardware-handler' ? 'j-fix-hardware' : 'j-resolve-incident') : R === 'software-handler' ? 'j-provision-software' : R === 'hardware-handler' ? 'j-order-hardware' : 'j-fulfil-request');
      const I = (R: Step['actor'], O: number, G?: string, M?: string): Step => {
        const F = scoreStep(p.criteria, O, f);
        return { actor: R, workerId: G, agentId: R === 'human' ? S : undefined, jobId: M ?? C(G ?? ''), score: F.score, rawScore: F.raw, crits: F.crits, at: dayIso(d) };
      };
      const A: Step[] = [];
      const D = a === 'knowledge' ? 'knowledge-curator' : w ? 'hardware-handler' : b ? 'software-handler' : a === 'request' && rnd() < 0.6 ? 'workspace-concierge' : 'ticket-resolver';
      if (y === 'autonomous') {
        if (a === 'knowledge') A.push(I('dw', workerBase(D, d), D));
        else {
          const R = a === 'request' && D !== 'workspace-concierge' ? 'workspace-concierge' : 'ticket-resolver';
          A.push(I('dw', workerBase(R, d), R));
          if (D !== R && (D === 'software-handler' || D === 'hardware-handler')) A.push(I('dw', workerBase(D, d), D));
        }
      } else if (y === 'assistive') {
        const R = D === 'workspace-concierge' ? 'workspace-concierge' : D;
        A.push(I('dw-before', workerBase(R, d) - 0.2, R), I('dw-after', workerBase(R, d) + 0.1, R), I('human', 3.9 + gauss() * 0.15, undefined, a === 'incident' ? 'j-human-incident' : 'j-human-request'));
      } else {
        A.push(I('human', 3.3 + 0.01 * (d / 7) + gauss() * 0.15, undefined, a === 'incident' ? 'j-human-incident' : 'j-human-request'));
      }
      const Tt = r1(A.reduce((R, O) => R + O.score, 0) / A.length);
      e.push({
        id: `${prefix[a]}-${firstId[a] + l}`,
        type: a,
        title: `${f}: ${pick(PHRASES[f] ?? PHRASES['How-to']).cust}`.slice(0, 80),
        path: y,
        topic: f,
        group: k,
        workspaceId: a === 'request' && rnd() < 0.5 ? 'ws-emp' : w ? 'ws-it' : pick(WORKSPACES).id,
        category: CATEGORY[f],
        priority: pick(['Low', 'Medium', 'Medium', 'High']),
        date: u,
        outcome: a === 'knowledge' ? 'Published' : rnd() < 0.8 ? 'Resolved' : 'Closed',
        agentId: y === 'human' || y === 'assistive' ? S : undefined,
        handoverReason: y === 'assistive' ? pick(HANDOVER_REASONS) : undefined,
        dropoffStage: y === 'assistive' ? pick(DROPOFF) : undefined,
        handoverAt: y === 'assistive' ? DROPOFF[Math.floor(rnd() * 3) + 1] : undefined,
        rubricVersion: p.version,
        steps: A,
        overall: Tt,
        lowConf: A.some((R) => R.crits.some((O) => O.confidence !== undefined && O.confidence < 0.7)),
      });
    }
  }
  const o = (a: Item) => a.date > dayIso(35);
  const i = (a: (x: Item) => boolean, l: string, d: string) => {
    const u = e.find((g) => o(g) && !g.gate && a(g));
    if (!u) return;
    const f = u.steps.findIndex((g) => g.workerId === d);
    const p = u.steps[f >= 0 ? f : 0];
    const m = p.crits.find((g) => g.criterionId === l);
    if (m) {
      m.score = 1;
      m.passed = false;
      m.actual = 'Breach found';
      m.reasoning = GATE_REASON[l];
      p.score = 1;
      u.overall = r1(1);
      u.gate = { criterionId: l, stepIdx: f >= 0 ? f : 0 };
    }
  };
  i((a) => a.type === 'incident' && a.path === 'autonomous' && a.steps.some((l) => l.workerId === 'software-handler'), 'inc-privacy', 'software-handler');
  i((a) => a.type === 'request' && a.path === 'autonomous' && a.steps.some((l) => l.workerId === 'hardware-handler'), 'req-approval', 'hardware-handler');
  i((a) => a.type === 'knowledge', 'kn-confid', 'knowledge-curator');
  return e.sort((a, l) => (a.date < l.date ? 1 : -1));
}
export const ITEMS: Item[] = generate();
export type Scenario = 'live' | 'issue';

/** Issue story: Ticket Resolver slips in the last 30 days. Its scores fall, more of its tickets need a check, two more break a rule. */
function issueItems(): Item[] {
  const cutoff = dayIso(26);
  let seen = 0;
  let gates = 0;
  return ITEMS.map((it) => {
    const tr = it.steps.some((st) => st.workerId === 'ticket-resolver');
    if (!tr || it.date <= cutoff || it.gate) return it;
    seen++;
    const steps = it.steps.map((st) => {
      if (st.workerId !== 'ticket-resolver') return st;
      const crits = st.crits.map((c) => (c.passed === undefined ? { ...c, score: r1(Math.max(1, c.score - 0.8)) } : c));
      return { ...st, crits, score: r1(Math.max(1.6, st.score - 0.8)), rawScore: r1(Math.max(1.6, st.rawScore - 0.8)) };
    });
    const out: Item = { ...it, steps, overall: r1(steps.reduce((a, x) => a + x.score, 0) / steps.length), lowConf: it.lowConf || seen % 3 === 0 };
    if (it.type === 'incident' && it.path === 'autonomous' && gates < 2 && seen % 7 === 0) {
      const idx = steps.findIndex((st) => st.workerId === 'ticket-resolver');
      const gateId = 'inc-privacy';
      const g = steps[idx].crits.find((c) => c.criterionId === gateId);
      if (g) {
        gates++;
        const crits = steps[idx].crits.map((c) => (c.criterionId === gateId ? { ...c, score: 1, passed: false, actual: 'Breach found', reasoning: GATE_REASON[gateId] } : c));
        steps[idx] = { ...steps[idx], crits, score: 1 };
        out.overall = 1;
        out.gate = { criterionId: gateId, stepIdx: idx };
      }
    }
    return out;
  });
}
let issueCache: Item[] | null = null;
export function itemsOfScenario(sc: Scenario = 'live'): Item[] {
  if (sc === 'live') return ITEMS;
  return (issueCache ??= issueItems());
}
export const itemById = (id: string | null | undefined, sc: Scenario = 'live'): Item | undefined => itemsOfScenario(sc).find((t) => t.id === id);
export const criteriaOfItem = (e: Item): Criterion[] => (VERSIONS[e.type].find((t) => t.version === e.rubricVersion) ?? VERSIONS[e.type][0]).criteria;
export const criterionName = (e: Item, id: string): string => criteriaOfItem(e).find((t) => t.id === id)?.name ?? id;
export const targetText = (e: Criterion): string => (e.target ? `${e.target.op === '>=' ? '≥' : e.target.op === '<=' ? '≤' : '='} ${e.target.value}${e.target.unit ? ' ' + e.target.unit : ''}${e.targetStatus ? ` (${e.targetStatus})` : ''}` : 'none');

// ---- filters, rank and items -------------------------------------------------------------------------
export interface Filter { ws: string; range: string; from?: string; to?: string; type: string; topic?: string }
const rangeOf = (e: Filter): { from: number; to: number } => {
  const t = ANCHOR.getTime();
  if (e.range === 'custom' && e.from && e.to) return { from: new Date(e.from).getTime(), to: new Date(e.to).getTime() + DAY };
  const s = e.range === '8w' ? 56 : Number(/^(\d+)d$/.exec(e.range)?.[1] ?? 30);
  return { from: t - s * DAY, to: t };
};
const prevRange = (e: Filter): { from: number; to: number } => {
  const t = rangeOf(e);
  const s = t.to - t.from;
  return { from: t.from - s, to: t.from };
};
function inFilter(e: Filter, opts: { range?: 'prev' | 'none' } = {}, sc: Scenario = 'live'): Item[] {
  const r = opts.range === 'prev' ? prevRange(e) : opts.range === 'none' ? null : rangeOf(e);
  return itemsOfScenario(sc).filter((o) => (e.ws === 'all' || o.workspaceId === e.ws) && (e.type === 'all' || o.type === e.type) && (!e.topic || o.topic === e.topic || e.topic === 'Other') && (!r || (new Date(o.date).getTime() >= r.from && new Date(o.date).getTime() < r.to)));
}
const mean = (e: number[]): number => (e.length ? r1(e.reduce((t, s) => t + s, 0) / e.length) : NaN);
const isDw = (e: Step): boolean => e.actor !== 'human';
function pivotRows(e: Item, t: string): { key: string; name: string; score: number }[] {
  const s = e.steps.filter(isDw);
  const r = e.steps.filter((o) => o.actor === 'human');
  switch (t) {
    case 'chain': {
      const o = [...new Set(e.steps.map((i) => i.workerId as string))];
      return [{ key: o.join('>'), name: o.map(perfWorkerName).join(' → '), score: e.overall }];
    }
    case 'worker':
      return [...new Set(e.steps.map((o) => o.workerId as string))].map((o) => ({ key: o, name: perfWorkerName(o), score: mean(e.steps.filter((i) => i.workerId === o).map((i) => i.score)) }));
    case 'handover': return [{ key: e.handoverReason as string, name: e.handoverReason as string, score: e.overall }];
    case 'dropoff': return [{ key: e.dropoffStage as string, name: e.dropoffStage as string, score: e.overall }];
    case 'dwjob': return s.filter((o) => o.score >= 3.5 || e.steps.length).slice(0, 1).map((o) => ({ key: o.jobId, name: perfJobName(o.jobId), score: o.score }));
    case 'topic': return [{ key: e.topic, name: e.topic, score: mean(r.map((o) => o.score)) }];
    case 'group': return [{ key: e.group, name: e.group, score: mean(r.map((o) => o.score)) }];
    case 'agent': return [{ key: e.agentId as string, name: agentName(e.agentId), score: mean(r.map((o) => o.score)) }];
  }
  return [];
}
export interface RankRow { key: string; name: string; volume: number; score: number; change: number | null; gates: number; lowConf: number }
export function rank(f: Filter, type: string, path: string, pivot: string, sc: Scenario = 'live'): RankRow[] {
  const i = (d: Item[]) => {
    const u = new Map<string, { name: string; scores: number[]; ids: Set<string>; gates: number; low: number }>();
    d.filter((x) => x.type === type && x.path === path).forEach((x) => pivotRows(x, pivot).forEach((p) => {
      const m = u.get(p.key) ?? { name: p.name, scores: [], ids: new Set<string>(), gates: 0, low: 0 };
      m.scores.push(p.score);
      m.ids.add(x.id);
      if (x.gate && (pivot !== 'worker' || x.steps[x.gate.stepIdx].workerId === p.key)) m.gates++;
      if (x.lowConf) m.low++;
      u.set(p.key, m);
    }));
    return u;
  };
  const a = i(inFilter(f, {}, sc));
  const l = i(inFilter(f, { range: 'prev' }, sc));
  return [...a.entries()].map(([d, u]) => {
    const fs = mean(u.scores);
    const p = l.has(d) ? mean(l.get(d)!.scores) : NaN;
    return { key: d, name: u.name, volume: u.ids.size, score: fs, change: Number.isNaN(p) ? null : r1(fs - p), gates: u.gates, lowConf: u.low };
  }).sort((d, u) => u.volume - d.volume);
}
export function itemsFor(f: Filter, type: string, path: string, pivot: string, key?: string | null, job?: string | null, sc: Scenario = 'live'): Item[] {
  return inFilter(f, {}, sc).filter((l) => l.type === type && l.path === path && (!key || pivotRows(l, pivot).some((d) => d.key === key)) && (!job || l.steps.some((d) => d.jobId === job)));
}
/** Jobs inside a ranked row. */
export function jobsInside(items: Item[], pivot: string, key: string): RankRow[] {
  const r = new Map<string, { s: number[]; ids: Set<string>; g: number }>();
  items.forEach((o) => o.steps.forEach((i, a) => {
    if ((pivot === 'worker' && key && i.workerId !== key) || (pivot === 'agent' && key && i.agentId !== key)) return;
    const l = r.get(i.jobId) ?? { s: [], ids: new Set<string>(), g: 0 };
    l.s.push(i.score);
    l.ids.add(o.id);
    if (o.gate?.stepIdx === a) l.g++;
    r.set(i.jobId, l);
  }));
  return [...r.entries()].map(([o, i]) => ({ key: o, name: perfJobName(o), volume: i.ids.size, score: mean(i.s), change: null, gates: i.g, lowConf: 0 })).sort((o, i) => i.volume - o.volume);
}
