/**
 * The work items behind every Economics chart, and the counts the charts draw from them.
 * EXAMPLE DATA (Acme). One source: charts read `workerDist`, drill-downs read `workRecords`, so the
 * rows in a drill-down always add up to the number that was clicked.
 */
import { PERIODS, getCustomRange, parseDay, scaleMonthly, type PeriodKey } from '../roi/periods';

export type WorkerKey = 'concierge' | 'resolver' | 'software' | 'hardware' | 'curator';
export type Flow = 'deflected' | 'auto' | 'handover';
export type Reason = 'Inconclusive' | 'Blocked' | 'Misrouted';

export const FLOW_NAME: Record<Flow, string> = { deflected: 'Deflection', auto: 'Auto-resolved', handover: 'Handed over' };
export const WORKER_NAME: Record<WorkerKey, string> = { concierge: 'Employee Concierge', resolver: 'Ticket Resolver', software: 'Software Handler', hardware: 'Hardware Handler', curator: 'Knowledge Curator' };
export const ITEM_TYPE: Record<WorkerKey, string> = { concierge: 'Conversation', resolver: 'Incident', software: 'Request', hardware: 'Request', curator: 'Article' };

type Dist = { flow: Partial<Record<Flow, number>>; topics: Record<string, number>; channels: Record<string, number>; types?: Record<string, number>; reasons?: Record<Reason, number>; minutes: number };

/**
 * 30-day counts per front door. Topics, channels and flow each add up to its items. Concierge
 * conversations that end in deflection are credited to the Ticket Resolver in `workRecords`.
 * `types` splits a worker's items into item types (only the Ticket Resolver's tickets split, into
 * Incident and Service request); a worker without one is a single item type, from `ITEM_TYPE`.
 */
const DIST30: Record<WorkerKey, Dist> = {
  concierge: {
    flow: { deflected: 936, handover: 484 },
    topics: { 'How-to': 480, 'Password & access': 330, 'Software & licences': 240, 'Policy & HR': 186, 'Devices & hardware': 120, Other: 64 },
    channels: { Slack: 640, Teams: 470, Portal: 310 },
    minutes: 9.25,
  },
  resolver: {
    flow: { auto: 983, handover: 257 },
    types: { Incident: 806, 'Service request': 434 },
    topics: { 'Password & access': 360, 'Software & licences': 300, 'Devices & hardware': 280, Outages: 170, Network: 130 },
    channels: { Slack: 520, Teams: 390, Portal: 330 },
    reasons: { Inconclusive: 112, Blocked: 83, Misrouted: 62 },
    minutes: 9.9,
  },
  software: {
    flow: { deflected: 118, auto: 254, handover: 80 },
    topics: { 'Licence request': 150, 'Install software': 112, 'Access to an app': 96, 'Licence renewal': 54, 'Remove software': 40 },
    channels: { Slack: 210, Teams: 148, Portal: 94 },
    reasons: { Inconclusive: 34, Blocked: 29, Misrouted: 17 },
    minutes: 12.74,
  },
  hardware: {
    flow: { deflected: 52, auto: 168, handover: 66 },
    topics: { 'New laptop': 92, 'Monitor or dock': 70, 'Replace broken device': 58, Peripherals: 42, 'Mobile phone': 24 },
    channels: { Slack: 124, Teams: 98, Portal: 64 },
    reasons: { Inconclusive: 24, Blocked: 22, Misrouted: 20 },
    minutes: 15.52,
  },
  curator: {
    flow: { auto: 38 },
    topics: { 'Knowledge articles': 38 },
    channels: { Portal: 38 },
    minutes: 101,
  },
};

export const WORKER_KEYS: readonly WorkerKey[] = ['concierge', 'resolver', 'software', 'hardware', 'curator'];

/** Split `total` across weights, rounding so the parts always add up to `total` (largest remainder). */
export function apportion(weights: Record<string, number>, total: number): Record<string, number> {
  const keys = Object.keys(weights);
  const sum = keys.reduce((s, k) => s + weights[k], 0);
  const raw = keys.map((k) => (sum ? (weights[k] / sum) * total : 0));
  const out = raw.map(Math.floor);
  let left = total - out.reduce((s, v) => s + v, 0);
  raw.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r).forEach(({ i }) => { if (left > 0) { out[i] += 1; left -= 1; } });
  return Object.fromEntries(keys.map((k, i) => [k, out[i]]));
}

export type WorkerDist = { total: number; flow: Partial<Record<Flow, number>>; topics: Record<string, number>; channels: Record<string, number>; types: Record<string, number>; reasons?: Record<string, number>; minutes: number };

/** Counts for one worker and period. Every breakdown adds up to `total`. */
export function workerDist(w: WorkerKey, period: PeriodKey): WorkerDist {
  const d = DIST30[w];
  const days = PERIODS[period].days;
  const flow = Object.fromEntries(Object.entries(d.flow).map(([k, v]) => [k, Math.round(scaleMonthly(v ?? 0, days))])) as Partial<Record<Flow, number>>;
  const total = Object.values(flow).reduce((s, v) => s + (v ?? 0), 0);
  return {
    total, flow,
    topics: apportion(d.topics, total),
    channels: apportion(d.channels, total),
    types: apportion(d.types ?? { [ITEM_TYPE[w]]: total }, total),
    reasons: d.reasons ? apportion(d.reasons, flow.handover ?? 0) : undefined,
    minutes: d.minutes,
  };
}

export type WorkRecord = {
  id: string; title: string; worker: WorkerKey; type: string; flow: Flow; topic: string; channel: string;
  reason?: Reason; date: string; week: number; minutes: number;
};

const TITLES: Record<string, string[]> = {
  'How-to': ['How do I connect to the VPN?', 'Share my calendar with a team', 'Set up Outlook on my phone', 'Where is the expense policy?', 'Connect to the office printer'],
  'Password & access': ['Reset my password', 'Locked out after too many tries', 'Need access to the finance drive', 'MFA prompt not arriving', 'New password rejected'],
  'Software & licences': ['Request a Figma licence', 'Install Visual Studio Code', 'Adobe Acrobat keeps crashing', 'Licence expired for Tableau', 'Need Miro for a workshop'],
  'Policy & HR': ['How much leave do I have left?', 'Parental leave policy', 'Where is my payslip?', 'Change my home address', 'Public holidays next year'],
  'Devices & hardware': ['Laptop won’t turn on', 'Second monitor flickers', 'Keyboard missing keys', 'Docking station not detected', 'Phone screen cracked'],
  Outages: ['Email isn’t working', 'Can’t reach the intranet', 'Sign-in page timing out', 'Shared drive unavailable', 'Wi-Fi down in building B'],
  Network: ['VPN drops after sleep', 'Slow connection on floor 3', 'Cannot reach the build server', 'Proxy blocks a supplier site', 'DNS errors on guest Wi-Fi'],
  Other: ['Badge stopped working', 'Book a meeting room', 'Lost item at reception', 'Parking permit request', 'Desk move request'],
  'Licence request': ['Request a Figma licence', 'Need Miro for a workshop', 'Licence for Tableau', 'Adobe Acrobat Pro licence', 'Zoom Pro licence'],
  'Install software': ['Install Visual Studio Code', 'Install Docker Desktop', 'Install Slack on my laptop', 'Install Postman', 'Install Python 3.12'],
  'Access to an app': ['Access to the Finance SharePoint', 'Access to Jira', 'Access to Salesforce', 'Access to Confluence', 'Access to Okta groups'],
  'Licence renewal': ['Renew my Adobe licence', 'Renew Tableau for the team', 'Renew JetBrains licence', 'Renew Lucidchart', 'Renew Figma seats'],
  'Remove software': ['Remove unused Zoom licence', 'Uninstall old VPN client', 'Remove Photoshop from a loaner', 'Cancel a Miro seat', 'Remove trial software'],
  'New laptop': ['MacBook Pro for a new hire', 'Replacement laptop', 'Laptop for a contractor', 'Loaner laptop for travel', 'Laptop refresh'],
  'Monitor or dock': ['Second monitor', 'Docking station', 'USB-C hub', 'Monitor arm', 'Ultrawide monitor'],
  'Replace broken device': ['Cracked laptop screen', 'Laptop battery swollen', 'Dock not detected', 'Headset not working', 'Keyboard missing keys'],
  Peripherals: ['Wireless mouse', 'Keyboard', 'Webcam', 'Headset', 'Laptop stand'],
  'Mobile phone': ['New company phone', 'Phone screen cracked', 'Replace lost phone', 'Phone upgrade', 'SIM replacement'],
  'Knowledge articles': ['Set up the new SSO sign-in', 'Fix “Outlook sync paused”', 'Request a guest Wi-Fi code', 'Use the new expense tool', 'Connect to the VPN on Mac'],
};

/** Small seeded generator so the same period always produces the same rows. */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function bag(counts: Record<string, number>, rand: () => number): string[] {
  const out = Object.entries(counts).flatMap(([k, n]) => Array.from({ length: n }, () => k));
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

const END = new Date(2026, 9, 21);
const PREFIX: Record<WorkerKey, [string, number]> = { concierge: ['CNV-', 70000], resolver: ['INC-', 48000], software: ['REQ-', 52000], hardware: ['REQ-', 53000], curator: ['KB-', 300] };
const cache = new Map<string, WorkRecord[]>();

/** Every work item in the period, across workers. Rows match the counts in `workerDist`. */
export function workRecords(period: PeriodKey): WorkRecord[] {
  const end = period === 'custom' ? parseDay(getCustomRange().to) : END;
  const key = period === 'custom' ? `custom:${getCustomRange().from}:${getCustomRange().to}` : period;
  const hit = cache.get(key);
  if (hit) return hit;
  const days = PERIODS[period].days;
  const out: WorkRecord[] = [];
  WORKER_KEYS.forEach((w, wi) => {
    const d = workerDist(w, period);
    const rand = rng(97 + wi * 31 + days);
    const flows = bag(d.flow as Record<string, number>, rand) as Flow[];
    const topics = bag(d.topics, rand);
    const channels = bag(d.channels, rand);
    const types = bag(d.types, rand);
    const reasons = d.reasons ? bag(d.reasons, rand) : [];
    let r = 0;
    flows.forEach((flow, i) => {
      const back = Math.floor(rand() * days);
      const date = new Date(end); date.setDate(end.getDate() - back);
      const topic = topics[i];
      const titles = TITLES[topic] ?? ['Request'];
      out.push({
        id: `${PREFIX[w][0]}${PREFIX[w][1] + d.total - i}`,
        title: titles[i % titles.length],
        // Deflection is the Resolver's job: the Concierge fronts the conversation but never claims it.
        worker: flow === 'deflected' ? 'resolver' : w, type: types[i], flow, topic, channel: channels[i],
        reason: flow === 'handover' && reasons.length ? (reasons[r++] as Reason) : undefined,
        date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
        week: Math.min(3, Math.floor((days - 1 - back) / Math.ceil(days / 4))),
        minutes: Math.max(1, Math.round(d.minutes * (0.6 + rand() * 0.8))),
      });
    });
  });
  out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  cache.set(key, out);
  return out;
}

export type Drill = Partial<{ worker: WorkerKey; flow: Flow; topic: string; channel: string; reason: Reason; type: string }>;

export function filterRecords(rows: WorkRecord[], f: Drill & { q?: string }): WorkRecord[] {
  const q = f.q?.trim().toLowerCase();
  return rows.filter((r) =>
    (!f.worker || r.worker === f.worker) && (!f.flow || r.flow === f.flow) && (!f.topic || r.topic === f.topic) &&
    (!f.channel || r.channel === f.channel) && (!f.reason || r.reason === f.reason) && (!f.type || r.type === f.type) &&
    (!q || r.id.toLowerCase().includes(q) || r.title.toLowerCase().includes(q)));
}
