/* Example data behind the AI Assistant search. Illustrative only, and deterministic, so every review sees the same results.
   60 days of tickets ending today (Friday 6 Nov 2026, 2:14 PM): the 30 days before (8 Sep to 7 Oct), then this window (8 Oct to 6 Nov).
   Every figure the AI Overview quotes is computed from TICKETS in searchEngine.ts; nothing is typed in by hand. */

export type TicketStatus = 'Open' | 'In progress' | 'Pending' | 'Resolved' | 'Closed';
export type Priority = 'Urgent' | 'High' | 'Medium' | 'Low';

export type SearchTicket = {
  /** Shown as #FS-424. Numbered in the order the tickets were raised. */
  id: string;
  /** Day index, 0 is 8 Sep and 59 is today. */
  day: number;
  /** Hours between when it was raised and now. */
  hoursAgo: number;
  topic: Topic;
  subject: string;
  type: 'Incident' | 'Service request';
  agent: string;
  requester: string;
  status: TicketStatus;
  priority: Priority;
  escalated: boolean;
};

export const TOPICS = [
  'Billing & Payments',
  'Login & Authentication',
  'Network & VPN',
  'Hardware & Devices',
  'Software & Licenses',
  'Access Requests',
  'Email & Calendar',
] as const;
export type Topic = (typeof TOPICS)[number];

export const AGENTS = ['Omar Diallo', 'Marcus Webb', 'Priya Nair', 'Sofia Alvarez', 'Daniel Okafor', 'Grace Chen'];
const REQUESTERS = ['Hannah Kim', 'Arjun Mehta', 'Elena Rossi', 'Tom Becker', 'Lena Park', 'Ravi Kumar', 'Chloe Martin', 'Ben Adams', 'Aisha Khan', 'Jonas Weber'];

const SUBJECTS: Record<Topic, string[]> = {
  'Billing & Payments': ['Card was charged twice for the annual plan', 'Invoice shows the wrong billing address', 'Refund not received after cancelling', 'Payment failed on renewal'],
  'Login & Authentication': ['Locked out after the MFA reset', 'SSO login loops back to the sign-in page', 'Password reset email never arrives', 'Cannot sign in on the mobile app'],
  'Network & VPN': ['VPN drops every 10 minutes', 'Wi-Fi in the London office keeps asking for the password', 'Site to site tunnel is flapping'],
  'Hardware & Devices': ['Laptop will not boot after the BIOS update', 'Replacement charger for a MacBook Pro', 'Monitor flickers on the docking station'],
  'Software & Licenses': ['Need a Figma licence for a new hire', 'Office install fails with error 30015', 'Adobe licence expired early'],
  'Access Requests': ['Access to the Salesforce production org', 'Shared drive permissions for Legal', 'Admin rights for the build server'],
  'Email & Calendar': ['Shared mailbox stopped receiving email', 'Calendar invites arrive an hour late', 'Outlook keeps asking for the password'],
};
const TYPE: Record<Topic, SearchTicket['type']> = {
  'Billing & Payments': 'Incident', 'Login & Authentication': 'Incident', 'Network & VPN': 'Incident', 'Hardware & Devices': 'Incident',
  'Software & Licenses': 'Service request', 'Access Requests': 'Service request', 'Email & Calendar': 'Incident',
};

/** The day today is, and the time the figures are as of. */
export const DAYS = 60;
export const WINDOW = 30;
export const AS_OF = '2:14 PM';
const NOW_HOUR = 14 + 14 / 60;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The calendar date of a day index (59 is 6 Nov 2026). */
export function dateOf(day: number): Date {
  return new Date(2026, 10, 6 - (DAYS - 1 - day));
}
/** "Oct 8", the chart's axis label. */
export const axisLabel = (day: number) => { const d = dateOf(day); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
/** "8 Oct 2026", the basis line. */
export const longLabel = (day: number) => { const d = dateOf(day); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

/** Tickets raised per day. The 30 days before hold 88; this window holds 336 and climbs hard from late October. */
const BEFORE = [3, 2, 4, 3, 3, 2, 3, 4, 3, 2, 3, 3, 2, 3, 3, 4, 2, 3, 3, 2, 3, 3, 3, 2, 4, 3, 3, 2, 4, 4];
const NOW = [1, 2, 2, 2, 4, 1, 4, 2, 1, 6, 4, 3, 2, 3, 6, 5, 7, 10, 11, 14, 9, 9, 12, 24, 24, 30, 38, 28, 50, 22];
export const PER_DAY = [...BEFORE, ...NOW];

/** How many of each topic, per period, so the topic mix is exact: Billing & Payments is 70 of 336 now and 15 of 88 before. */
const QUOTA_NOW: Record<Topic, number> = {
  'Billing & Payments': 70, 'Login & Authentication': 62, 'Network & VPN': 52, 'Hardware & Devices': 44,
  'Software & Licenses': 40, 'Access Requests': 38, 'Email & Calendar': 30,
};
const QUOTA_BEFORE: Record<Topic, number> = {
  'Billing & Payments': 15, 'Login & Authentication': 16, 'Network & VPN': 14, 'Hardware & Devices': 12,
  'Software & Licenses': 12, 'Access Requests': 10, 'Email & Calendar': 9,
};

/** A small seeded random source, so the shuffle and the picks are the same on every load. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function topicDeck(quota: Record<Topic, number>, seed: number): Topic[] {
  const deck = TOPICS.flatMap((t) => Array.from({ length: quota[t] }, () => t));
  const r = rng(seed);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

function build(): SearchTicket[] {
  const before = topicDeck(QUOTA_BEFORE, 11);
  const now = topicDeck(QUOTA_NOW, 29);
  const r = rng(7);
  const out: SearchTicket[] = [];
  PER_DAY.forEach((count, day) => {
    for (let k = 0; k < count; k++) {
      const inWindow = day >= DAYS - WINDOW;
      const topic = (inWindow ? now.shift() : before.shift())!;
      const today = day === DAYS - 1;
      const hour = today ? (k * 14) / count : 7 + (k * 13) / count;
      const hoursAgo = (DAYS - 1 - day) * 24 + (NOW_HOUR - hour);
      const subjects = SUBJECTS[topic];
      const p = r();
      out.push({
        id: `FS-${out.length + 1}`,
        day,
        hoursAgo: Math.max(0.2, Math.round(hoursAgo * 10) / 10),
        topic,
        subject: subjects[Math.floor(r() * subjects.length)]!,
        type: TYPE[topic],
        agent: AGENTS[Math.floor(r() * AGENTS.length)]!,
        requester: REQUESTERS[Math.floor(r() * REQUESTERS.length)]!,
        status: 'Resolved',
        priority: p < 0.12 ? 'Urgent' : p < 0.4 ? 'High' : p < 0.8 ? 'Medium' : 'Low',
        escalated: false,
      });
    }
  });

  /* Still open: most of the newest 138, and one from 9 Oct that has waited 28 days. That makes 93 in this window. */
  const windowStart = out.findIndex((t) => t.day >= DAYS - WINDOW);
  const newestFirst = out.slice(windowStart).reverse();
  const unresolved = new Set(newestFirst.filter((_, rank) => rank < 138 && rank % 3 !== 2));
  unresolved.add(out[windowStart + 1]!);
  const s = rng(41);
  for (const t of out) {
    const roll = s();
    if (unresolved.has(t)) {
      t.status = roll < 0.5 ? 'Open' : roll < 0.85 ? 'In progress' : 'Pending';
      t.escalated = s() < 0.25;
    } else {
      t.status = roll < 0.6 ? 'Closed' : 'Resolved';
    }
  }
  return out;
}

export const TICKETS: SearchTicket[] = build();

export const isOpen = (t: SearchTicket) => t.status !== 'Resolved' && t.status !== 'Closed';

/** Automated workflows a search can find. `topic` ties each one to the tickets it handles. */
export type Workflow = { id: string; name: string; detail: string; topic: Topic };
export const WORKFLOWS: Workflow[] = [
  { id: 'wf-reset', name: 'Password reset', detail: 'Verifies the requester, resets the password and signs out other sessions', topic: 'Login & Authentication' },
  { id: 'wf-unlock', name: 'Account unlock after MFA reset', detail: 'Re-enrols the MFA device and unlocks the account', topic: 'Login & Authentication' },
  { id: 'wf-refund', name: 'Refund approval', detail: 'Routes refunds over $500 to Finance, approves the rest', topic: 'Billing & Payments' },
  { id: 'wf-invoice', name: 'Invoice correction', detail: 'Reissues an invoice with the corrected billing details', topic: 'Billing & Payments' },
  { id: 'wf-vpn', name: 'VPN access request', detail: 'Checks the manager approval and adds the person to the VPN group', topic: 'Network & VPN' },
  { id: 'wf-laptop', name: 'Laptop replacement', detail: 'Raises the order, books the courier and wipes the old device', topic: 'Hardware & Devices' },
  { id: 'wf-licence', name: 'Software licence request', detail: 'Assigns a free seat or asks the app owner for one', topic: 'Software & Licenses' },
  { id: 'wf-mailbox', name: 'Shared mailbox access', detail: 'Adds the person to the mailbox once the owner approves', topic: 'Email & Calendar' },
];

/** Words people use for a topic that its name does not contain. */
export const TOPIC_WORDS: Record<Topic, string[]> = {
  'Billing & Payments': ['billing', 'payment', 'payments', 'invoice', 'refund', 'charge', 'charged', 'card'],
  'Login & Authentication': ['login', 'log in', 'sign in', 'signin', 'auth', 'authentication', 'password', 'mfa', 'sso', 'locked'],
  'Network & VPN': ['network', 'vpn', 'wifi', 'wi-fi', 'internet', 'tunnel'],
  'Hardware & Devices': ['hardware', 'device', 'devices', 'laptop', 'monitor', 'charger', 'macbook'],
  'Software & Licenses': ['software', 'licence', 'license', 'licenses', 'install', 'figma', 'adobe', 'office'],
  'Access Requests': ['access', 'permission', 'permissions', 'admin rights', 'salesforce'],
  'Email & Calendar': ['email', 'mail', 'mailbox', 'calendar', 'outlook', 'invite'],
};
