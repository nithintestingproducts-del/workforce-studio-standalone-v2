/** The single mock dataset. EXAMPLE DATA (Acme, Pro). Every screen reads from here, through `value.ts`. */
import type { LogEntry, WorkerId } from './config';

export type MockItem = { id: string; name: string; /** Count over 30 days. */ count30: number; minutes: number };

export type MockWorker = {
  id: WorkerId;
  /** The id used in the app's routes. */
  routeId: 'concierge' | 'resolver' | 'software' | 'hardware' | 'curator';
  name: string;
  initials: string;
  /** Items (conversations, tickets, articles) over 30 days, for cost per item. */
  base30: number;
  items: MockItem[];
};

export const WORKERS: MockWorker[] = [
  {
    id: 'conc', routeId: 'concierge', name: 'Employee Concierge', initials: 'C', base30: 1420,
    items: [
      { id: 'how', name: 'How-to questions', count30: 480, minutes: 12 },
      { id: 'pw', name: 'Password resets', count30: 270, minutes: 12 },
      { id: 'hr', name: 'Leave and HR questions', count30: 186, minutes: 10 },
      { id: 'brief', name: 'Briefs and handoffs', count30: 570, minutes: 4 },
    ],
  },
  {
    id: 'tr', routeId: 'resolver', name: 'Ticket Resolver', initials: 'TR', base30: 1240,
    items: [
      { id: 'sort', name: 'Sort and route', count30: 1245, minutes: 4 },
      { id: 'cause', name: 'Find the cause', count30: 396, minutes: 10 },
      { id: 'out', name: 'Link tickets to an outage', count30: 310, minutes: 6 },
      { id: 'reply', name: 'Replies to requesters', count30: 240, minutes: 6 },
    ],
  },
  {
    id: 'sh', routeId: 'software', name: 'Software Handler', initials: 'SH', base30: 452,
    items: [
      { id: 'lic', name: 'Licence requests', count30: 150, minutes: 12 },
      { id: 'inst', name: 'Software installs', count30: 112, minutes: 15 },
      { id: 'app', name: 'App access requests', count30: 96, minutes: 10 },
      { id: 'ren', name: 'Licence renewals', count30: 54, minutes: 14 },
      { id: 'rem', name: 'Software removals', count30: 40, minutes: 14.1 },
    ],
  },
  {
    id: 'hh', routeId: 'hardware', name: 'Hardware Handler', initials: 'HH', base30: 286,
    items: [
      { id: 'lap', name: 'New laptops', count30: 92, minutes: 18 },
      { id: 'mon', name: 'Monitors and docks', count30: 70, minutes: 15 },
      { id: 'brk', name: 'Broken device replacements', count30: 58, minutes: 18 },
      { id: 'per', name: 'Peripherals', count30: 42, minutes: 10 },
      { id: 'mob', name: 'Mobile phones', count30: 24, minutes: 11.25 },
    ],
  },
  {
    id: 'kc', routeId: 'curator', name: 'Knowledge Curator', initials: 'KC', base30: 38,
    items: [
      { id: 'draft', name: 'Articles drafted', count30: 29, minutes: 60 },
      { id: 'fresh', name: 'Articles refreshed', count30: 42, minutes: 30 },
      { id: 'reo', name: 'Reopens prevented', count30: 70, minutes: 12 },
    ],
  },
];

export function workerById(id: WorkerId): MockWorker {
  const found = WORKERS.find((w) => w.id === id);
  if (!found) throw new Error(`Unknown worker: ${id}`);
  return found;
}

export function workerByRoute(routeId: string): MockWorker | undefined {
  return WORKERS.find((w) => w.routeId === routeId);
}

export const TITLES: Record<string, string[]> = {
  how: ['How do I connect to the VPN?', 'How do I share my calendar?', 'Set up Outlook on my phone', 'Where is the expense policy?', 'Connect to the office printer'],
  pw: ['Reset my password', 'Locked out after too many tries', 'Password expired on my laptop', 'New password rejected', 'Forgot my sign-in'],
  hr: ['How much leave do I have left?', 'Parental leave policy', 'Where is my payslip?', 'Change my home address', 'Public holidays next year'],
  brief: ['Can I get Figma?', 'Laptop won’t turn on', 'Need access to the finance drive', 'Badge stopped working', 'Request a second monitor'],
  sort: ['VPN drops after sleep', 'New monitor flickers', 'Can’t open the shared drive', 'Printer jam, 2nd floor', 'Software licence request'],
  cause: ['Outlook keeps asking for a password', 'Laptop is really slow', 'Printer offline on floor 3', 'VPN client error 809', 'Teams call quality is poor'],
  out: ['Email isn’t working', 'Can’t reach the intranet', 'Sign-in page timing out', 'Shared drive unavailable', 'Wi-Fi down in building B'],
  reply: ['Update on my laptop ticket', 'When will my access be ready?', 'Is the email outage fixed?', 'Status of my licence request', 'Follow-up on my VPN issue'],
  draft: ['Set up the new SSO sign-in', 'Fix “Outlook sync paused”', 'Request a guest Wi-Fi code', 'Use the new expense tool', 'Connect to the VPN on Mac'],
  fresh: ['Connect to the VPN', 'Parental leave', 'Reset your password', 'Join a meeting from the room', 'Set up MFA'],
  lic: ['Request a Figma licence', 'Need Miro for a workshop', 'Licence for Tableau', 'Adobe Acrobat Pro licence', 'Zoom Pro licence'],
  inst: ['Install Visual Studio Code', 'Install Docker Desktop', 'Install Slack on my laptop', 'Install Postman', 'Install Python 3.12'],
  app: ['Access to the Finance SharePoint', 'Access to Jira', 'Access to Salesforce', 'Access to Confluence', 'Access to Okta groups'],
  ren: ['Renew my Adobe licence', 'Renew Tableau for the team', 'Renew JetBrains licence', 'Renew Lucidchart', 'Renew Figma seats'],
  rem: ['Remove unused Zoom licence', 'Uninstall old VPN client', 'Remove Photoshop from a loaner', 'Cancel a Miro seat', 'Remove trial software'],
  lap: ['MacBook Pro for a new hire', 'Replacement laptop', 'Laptop for a contractor', 'Loaner laptop for travel', 'Laptop refresh'],
  mon: ['Second monitor', 'Docking station', 'USB-C hub', 'Monitor arm', 'Ultrawide monitor'],
  brk: ['Cracked laptop screen', 'Laptop battery swollen', 'Keyboard missing keys', 'Dock not detected', 'Headset not working'],
  per: ['Wireless mouse', 'Keyboard', 'Webcam', 'Headset', 'Laptop stand'],
  mob: ['New company phone', 'Phone screen cracked', 'Replace lost phone', 'Phone upgrade', 'SIM replacement'],
  reo: ['KB-204: new SSO sign-in', 'KB-118: VPN on Mac', 'KB-077: printer setup', 'KB-310: guest access', 'KB-092: expense policy'],
};

/** What each kind of work counts ("480 handled"). */
export const ITEM_UNITS: Record<string, string> = {
  how: 'handled', pw: 'handled', hr: 'handled', brief: 'passed on',
  sort: 'sorted', cause: 'causes found', out: 'linked', reply: 'sent',
  lic: 'fulfilled', inst: 'installed', app: 'granted', ren: 'renewed', rem: 'removed',
  lap: 'fulfilled', mon: 'fulfilled', brk: 'replaced', per: 'fulfilled', mob: 'fulfilled',
  draft: 'drafted', fresh: 'refreshed', reo: 'prevented',
};

export type Forecast = { hours30: number; share: number };

/** Saved once at go-live and never edited. Set to null to hide the forecast card. */
export const FORECAST: Forecast | null = { hours30: 420, share: 61 };

/** Share of requests the crew handled this month (measured). */
export const ACTUAL_SHARE = 72;

/**
 * Knowledge Curator answers from articles it wrote. 0 in the mock: the "Reopens prevented"
 * item already carries that value, and counting both would double count it.
 */
export const ARTICLE_ANSWERS = 0;

export const TOTAL_REQUESTS = 1240;

/* ---------- last month's real requests, before launch (onboarding and Home) ---------- */
export type CrewState = { conc: boolean; tr: boolean; sh: boolean; ir: boolean; kc: boolean };
export type SavingsOwner = 'conc' | 'tr' | 'ir' | 'team';

export type RequestType = {
  id: string;
  name: string;
  requests: number;
  minutes: number;
  owner: SavingsOwner;
  label: string;
  handled: (crew: CrewState) => number;
};

export const REQUEST_TYPES: RequestType[] = [
  { id: 'how', name: 'How-to questions', requests: 380, minutes: 8, owner: 'conc', label: 'Concierge', handled: (c) => (c.conc ? (c.kc ? 345 : 323) : 0) },
  { id: 'pol', name: 'Policy and HR questions', requests: 140, minutes: 10, owner: 'conc', label: 'Concierge', handled: (c) => (c.conc ? (c.kc ? 52 : 35) : 0) },
  { id: 'sw', name: 'Software and licences', requests: 170, minutes: 20, owner: 'tr', label: 'Ticket Resolver + Software Handler', handled: (c) => (c.tr && c.sh ? 128 : c.tr ? 70 : c.sh ? 95 : 0) },
  { id: 'pw', name: 'Passwords and access', requests: 150, minutes: 12, owner: 'tr', label: 'Ticket Resolver', handled: (c) => (c.tr ? 90 : 0) },
  { id: 'dev', name: 'Devices and hardware', requests: 130, minutes: 25, owner: 'tr', label: 'Ticket Resolver + Hardware Handler', handled: (c) => (c.tr ? 29 : 0) },
  { id: 'out', name: 'Outages', requests: 70, minutes: 30, owner: 'ir', label: 'Incident Resolver', handled: (c) => (c.ir ? 42 : 0) },
  { id: 'else', name: 'Everything else', requests: 200, minutes: 0, owner: 'team', label: 'Your team', handled: () => 0 },
];

/* ---------- change log seed ---------- */
function seedLog(now: Date): LogEntry[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 12);
  const sep24 = new Date(now.getFullYear() - (now.getMonth() < 8 ? 1 : 0), 8, 24, 10, 0);
  return [
    { id: 'seed-1', at: today.toISOString(), who: 'Tinoop T.', field: 'rate', from: 42, to: 46, text: 'Set hourly cost to $46 (was $42)' },
    { id: 'seed-2', at: sep24.toISOString(), who: 'Tinoop T.', field: 'hoursPerMonth', from: null, to: 160, text: 'Set hours in a working month to 160' },
  ];
}

export const SEED_LOG: LogEntry[] = seedLog(new Date());

/* ---------- example requests behind a number (ports the design's tick()) ---------- */
export type ExampleRequest = { id: string; title: string; chain: string; minutes: number; saved: number };

export function exampleRequests(workerId: WorkerId, itemId: string, minutes: number, rate: number, count = 5): ExampleRequest[] {
  const titles = TITLES[itemId] ?? [itemId];
  const out: ExampleRequest[] = [];
  for (let i = 0; i < count; i++) {
    let chain: string;
    if (workerId === 'conc') chain = itemId === 'brief' ? `Concierge → ${i % 2 ? 'Ticket Resolver' : 'Software Handler'}` : 'Concierge';
    else if (workerId === 'tr') chain = i % 2 ? 'Concierge → Ticket Resolver' : 'Ticket Resolver';
    else if (workerId === 'sh') chain = 'Concierge → Software Handler';
    else if (workerId === 'hh') chain = 'Concierge → Hardware Handler';
    else chain = `Knowledge Curator → ${['Priya S.', 'Network team', 'HR team'][i % 3]}`;
    const base = 5102 - i * 7 - (workerId === 'tr' ? 400 : workerId === 'sh' ? 800 : workerId === 'hh' ? 1200 : workerId === 'kc' ? 4900 : 0);
    out.push({ id: `${workerId === 'kc' ? 'KB' : '#'}${base}`, title: titles[i % titles.length] ?? itemId, chain, minutes, saved: (minutes * rate) / 60 });
  }
  return out;
}
