/*
  The Live Value pages' example detail. Hours and item counts come from `lib/roi` (so every figure agrees with the rest of
  the app); the breakdowns below (topics, jobs, channels, trends) are illustrative and are stated for 90 days, then scaled.
*/
import type { WorkerId } from '../../../lib/roi/config';
import { PERIODS, type PeriodKey } from '../../../lib/roi/periods';

export type ChannelId = 'all' | 'slack' | 'teams' | 'portal';
export const CHANNELS: { id: ChannelId; label: string; share: number }[] = [
  { id: 'all', label: 'All channels', share: 1 },
  { id: 'slack', label: 'Slack', share: 0.43 },
  { id: 'teams', label: 'Teams', share: 0.32 },
  { id: 'portal', label: 'Portal', share: 0.25 },
];
export const channelShare = (id: ChannelId) => CHANNELS.find((c) => c.id === id)?.share ?? 1;

/** Scale a 90-day figure to the period. */
export const scale90 = (n: number, period: PeriodKey) => (n * PERIODS[period].days) / 90;

/** Hours a worker added over the 90 days before, taken off the current period: what "vs the 90 days before" compares to. */
export const HOURS_GAIN_90: Record<WorkerId, number> = { conc: 100, tr: 110, kc: 45 };

/** The three ways an hour is earned, as shares of the crew's hours. */
export const PATHS = [
  { id: 'auto', name: 'Fully autonomous', share: 0.6112, body: 'The worker finished the job end to end.', check: 'quality score above 4 of 5' },
  { id: 'hand', name: 'Before a hand-over', share: 0.2197, body: 'Jobs done before a person took over.', check: 'no one reverses it in the review window' },
  { id: 'assist', name: 'Assist accepted', share: 0.1691, body: 'A person accepted an Assist output, such as a reply or a draft.', check: 'the person accepts the output' },
];

/** Split hours across the three paths so the pieces always add up to the total. */
export function pathHours(total: number): number[] {
  const a = Math.round(total * PATHS[0]!.share);
  const b = Math.round(total * PATHS[1]!.share);
  return [a, b, Math.round(total) - a - b];
}

/** How the hours over time are spread across the buckets of a period: 7 days by day, 30 by week, 90 by month. */
const SPREAD: Record<PeriodKey, number[]> = {
  '7': [0.12, 0.13, 0.14, 0.15, 0.16, 0.16, 0.14],
  '30': [0.2095, 0.2403, 0.2608, 0.2895],
  '90': [0.279, 0.321, 0.4],
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function overTime(total: number, period: PeriodKey, now: Date = new Date()): { label: string; hours: number }[] {
  const spread = SPREAD[period];
  return spread.map((share, i) => {
    const back = spread.length - 1 - i;
    const label =
      period === '90' ? MONTHS[(now.getMonth() - back + 12) % 12]!
      : period === '30' ? `Wk ${i + 1}`
      : DAYS[(now.getDay() - back + 7) % 7]!;
    return { label, hours: Math.round(total * share) };
  });
}

export type Slice = { id: string; name: string; n: number };

/** What each worker's Value page shows beyond hours and items. All 90-day figures. */
export type WorkerDetail = {
  noun: string;
  topicsTitle: string;
  topics: Slice[];
  jobs: { name: string; pct: number }[];
  channels: Slice[];
};

export const DETAIL: Record<'concierge' | 'resolver' | 'curator', WorkerDetail> = {
  concierge: {
    noun: 'conversations',
    topicsTitle: 'Conversations by topic',
    topics: [
      { id: 'how', name: 'How-to', n: 1440 }, { id: 'pw', name: 'Password & access', n: 990 }, { id: 'sw', name: 'Software & licences', n: 720 },
      { id: 'hr', name: 'Policy & HR', n: 558 }, { id: 'dev', name: 'Devices & hardware', n: 360 }, { id: 'other', name: 'Other', n: 192 },
    ],
    jobs: [{ name: 'Understand request', pct: 34 }, { name: 'Answer from knowledge', pct: 29 }, { name: 'Route to a worker', pct: 22 }, { name: 'Hand over with a brief', pct: 15 }],
    channels: [{ id: 'slack', name: 'Slack', n: 1920 }, { id: 'teams', name: 'Teams', n: 1410 }, { id: 'portal', name: 'Portal', n: 930 }],
  },
  resolver: {
    noun: 'incidents',
    topicsTitle: 'Incidents by topic',
    topics: [
      { id: 'pw', name: 'Password & access', n: 1080 }, { id: 'sw', name: 'Software & licences', n: 900 }, { id: 'dev', name: 'Devices & hardware', n: 840 },
      { id: 'out', name: 'Outages', n: 510 }, { id: 'net', name: 'Network', n: 390 },
    ],
    jobs: [{ name: 'Triage', pct: 38 }, { name: 'Resolution', pct: 30 }, { name: 'Root cause (RCA)', pct: 20 }, { name: 'Deflection', pct: 12 }],
    channels: [{ id: 'slack', name: 'Slack', n: 1560 }, { id: 'teams', name: 'Teams', n: 1170 }, { id: 'portal', name: 'Portal', n: 990 }],
  },
  curator: {
    noun: 'articles',
    topicsTitle: 'Articles',
    topics: [],
    jobs: [{ name: 'Create', pct: 41 }, { name: 'Refresh', pct: 38 }, { name: 'Clean up', pct: 21 }],
    channels: [],
  },
};

/** The Resolver's other 90-day figures. */
export const RESOLVER_90 = {
  deflection: { n: 2808, gain: 278 },
  auto: { n: 2949, gain: 362 },
  incidents: { n: 5160, gain: 426 },
  handedOver: 771,
  withResolver: 3720,
  handovers: [{ id: 'inc', name: 'Inconclusive', n: 336 }, { id: 'blk', name: 'Blocked', n: 249 }, { id: 'mis', name: 'Misrouted', n: 186 }],
  mttr: { human: [7.8, 7.6, 7.5], worker: [2.4, 2.2, 2.1] },
  mtta: { human: [14.5, 14.2, 14], worker: [3.9, 3.6, 3.3] },
  sla: { human: [10.2, 10, 9.8], worker: [4.4, 3.9, 3.5] },
};

/** The Curator's 90-day figures. */
export const CURATOR_90 = {
  drafted: { n: 87, gain: 12 },
  published: { n: 72, gain: 12 },
  used: { n: 183, gain: 33 },
  quality: [6, 9, 12],
  views: [140, 300, 471],
  helpful: [28, 60, 91],
  fromCurator: 71,
  fromPeople: 29,
  draft: 9,
  rejected: 6,
};

export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
