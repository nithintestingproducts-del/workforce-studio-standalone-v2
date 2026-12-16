import type { IconName } from '@freshworks/dew-components';
import spark1 from '../../../assets/discover/spark-1.svg';
import spark2 from '../../../assets/discover/spark-2.svg';
import spark3 from '../../../assets/discover/spark-3.svg';
import spark4 from '../../../assets/discover/spark-4.svg';
import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../../../lib/roi/config';
import { legacyIdFor, performanceFor } from '../../../lib/roi/legacy';

export type OverviewMetric = {
  id: string;
  label: string;
  labelAccent?: string;
  value: string;
  unit?: string;
  delta: string | null;
  caption?: string;
  spark?: string;
};

export type RecommendedFix = {
  id: string;
  tag: string;
  tagTone: 'blue' | 'green';
  title: string;
  detail: string;
  impact: string;
};

export type JobEvidence = {
  /** Bold headline, usually a percentage or count */
  primary: string;
  /** Small label beside primary (e.g. "right", "unedited") */
  unit?: string;
  /** Smaller gray line below */
  secondary?: string;
};

export type JobItem = {
  id: string;
  name: string;
  /** Dew icon matched to this activity. */
  icon: IconName;
  description: string;
  /** Structured evidence, or null → default empty line (or emptyLabel) */
  evidence: JobEvidence | null;
  /** Honest gap when evidence is null, not the generic “not wired up” line */
  emptyLabel?: string;
};

export type PerformanceCategory = {
  id: string;
  name: string;
  hours: number;
  /** Right-hand label. Defaults to "{hours} hrs". */
  valueLabel?: string;
  caption?: string;
  bar: string;
};

export type FunnelSegment = {
  id: string;
  /** Full wording for notes / a11y context outside the compact box */
  label: string;
  /** Compact legend only, e.g. AI / Human */
  shortLabel: string;
  count: number;
  pct: number;
  tone: 'alone' | 'handed' | 'other';
};

export type FunnelDiagramOutput = {
  id: string;
  sourceId: string;
  title: string;
  metric: string;
  note?: string;
  tone?: FunnelSegment['tone'];
};

/** Separate populations drawn on the live diagram. Not part of the funnel sum. */
export type FunnelDiagram = {
  sources: { id: string; label: string }[];
  outputs: FunnelDiagramOutput[];
  workerLine: string;
  caption: string;
  summary: string;
};

export type PerformanceFunnel = {
  arrived: number;
  arrivedUnit: string;
  arrivedChannels: string;
  /** Extra line under a named source on the live diagram, keyed by channel label. */
  sourceNotes?: Record<string, string>;
  /** Caveat under the arrived total, not an extra funnel count. */
  arrivedCaveat?: string;
  segments: FunnelSegment[];
  note?: string;
  diagram?: FunnelDiagram;
};

export type PerformanceMoney = {
  hourly: number;
  gross: number;
  net: number;
  runCost: number;
};

export type PerformanceData = {
  heroHours: number;
  fteLabel: string;
  deltaPct?: number;
  cumulativeHours?: number;
  cumulativeSince?: string;
  funnel: PerformanceFunnel;
  categories?: PerformanceCategory[];
  /** Right-column heading. Default "By category". */
  categoriesTitle?: string;
  /**
   * hero: bar width is value / hero hours (Resolver, Curator).
   * share: bar width is value / sum of values (Concierge escalation split).
   */
  categoryScale?: 'hero' | 'share';
  /** Expected category sum when categoryScale is share. */
  categoryTotal?: number;
  /** Shown under the FTE line when there is no prior period (Curator). */
  periodLabel?: string;
  /** Shown when topic/category split isn't available (Concierge). */
  categoryUnavailableNote?: string;
  money?: PerformanceMoney;
  footnote?: string;
};

export type HelpResource = {
  id: string;
  title: string;
  body: string;
  kind: 'photo' | 'sop';
};

/** Kept for unused legacy components (TrafficSplit / Capabilities). */
export type TrafficItem = {
  label: string;
  count: string;
  color: string;
};

export type TrafficSplitData = {
  center: string;
  items: TrafficItem[];
};

export type CapabilityItem = {
  title: string;
  detail: string;
};

export type OverviewVisual = {
  dataMode: 'live' | 'hypothetical';
  /** Empty for Curator, no invented top metrics. */
  metrics: OverviewMetric[];
  jobs: JobItem[];
  jobsIntro: string;
  performance: PerformanceData;
  recommendedFixes: RecommendedFix[];
  fixTotal: number;
  /** Platform investment, shown under the cards, not a worker fix. */
  platformNote?: string;
  helpResources: HelpResource[];
};

export function uniqueById<T extends { id: string }>(
  items: T[],
  label = 'list',
): T[] {
  const seen = new Map<string, T>();
  for (const item of items) {
    if (seen.has(item.id) && import.meta.env?.DEV) {
      console.error(`[overview] duplicate id "${item.id}" in ${label}, keeping last`);
    }
    seen.set(item.id, item);
  }
  const out = [...seen.values()];
  if (import.meta.env?.DEV && out.length !== items.length) {
    console.error(`[overview] ${label} shrunk ${items.length} → ${out.length} after uniqueById`);
  }
  return out;
}

export function assertPerformanceBars(data: PerformanceData, label: string) {
  if (!data.categories?.length) return;
  const sum = data.categories.reduce((acc, c) => acc + c.hours, 0);
  if (data.categoryScale === 'share') {
    if (sum !== data.categoryTotal) {
      console.error(
        `[overview] ${label} category counts ${sum} !== total ${data.categoryTotal}`,
      );
    }
  } else if (sum !== data.heroHours) {
    console.error(`[overview] ${label} category hours ${sum} !== hero ${data.heroHours}`);
  }
  const catIds = data.categories.map((c) => c.id);
  if (new Set(catIds).size !== catIds.length) {
    console.error(`[overview] ${label} category ids are not unique`, catIds);
  }
}

export function assertFunnelSum(data: PerformanceData, label: string) {
  const sum = data.funnel.segments.reduce((acc, s) => acc + s.count, 0);
  if (sum !== data.funnel.arrived) {
    console.error(
      `[overview] ${label} funnel counts ${sum} !== arrived ${data.funnel.arrived}`,
    );
  }
}

export function assertUniqueFixes(fixes: RecommendedFix[], label: string) {
  const ids = fixes.map((f) => f.id);
  if (new Set(ids).size !== ids.length) {
    console.error(`[overview] ${label} recommendedFixes ids are not unique`, ids);
  }
}

const resolverBase: OverviewVisual = {
  dataMode: 'live',
  metrics: [
    {
      id: 'took',
      label: 'Tickets it took',
      value: '1,748',
      delta: '7%',
      caption: "More arriving isn't good or bad, it's just demand.",
    },
    {
      id: 'clean',
      label: 'Clean resolution',
      value: '94.1%',
      delta: '2.3%',
      caption: 'Stays fixed, rarely comes back · 89% liked it 🙂',
    },
    {
      id: 'time',
      label: 'Its time per ticket',
      value: '42',
      unit: 'sec',
      delta: '7%',
      caption: "A person needs 9.8 minutes. It's 14x faster.",
    },
    {
      id: 'freed',
      label: 'Human time freed',
      labelAccent: '',
      value: '0',
      unit: 'hrs',
      delta: '18%',
      caption: 'Real hours handed back to your team.',
    },
  ],
  jobsIntro: 'The activities this worker performs, not the ticket topics it covers.',
  jobs: [
    {
      id: 'triage',
      name: 'Ticket Triage',
      icon: 'Sorting',
      description: 'Reads every arriving ticket and sorts it before anyone looks at it.',
      evidence: { primary: '99.2%', unit: 'right', secondary: '1,748 sorted' },
    },
    {
      id: 'response',
      name: 'Incident-Aware Ticket Response',
      icon: 'Reply',
      description: 'Replies to the requester, aware of any live incident behind the ticket.',
      evidence: { primary: '87%', unit: 'unedited', secondary: '1,304 drafted' },
    },
    {
      id: 'rca',
      name: 'Ticket RCA',
      icon: 'Analyze',
      description: "Works out what's actually causing the issue before proposing a fix.",
      evidence: null,
    },
    {
      id: 'remediation',
      name: 'Ticket Remediation',
      icon: 'SettingWrench',
      description: "Grants access, applies the fix, or hands over what he can't do himself.",
      evidence: { primary: '91%', unit: 'accepted', secondary: '312 fixes proposed' },
    },
    {
      id: 'audit',
      name: 'Ticket Audit',
      icon: 'Admin/AuditLog',
      description: 'Checks the resolution held after the fact.',
      evidence: { primary: '94.1%', unit: 'stayed resolved', secondary: '79 of 1,348 reopened' },
    },
  ],
  performance: {
    heroHours: 0,
    fteLabel: '',
    deltaPct: 18,
    cumulativeHours: 884,
    cumulativeSince: 'March',
    funnel: {
      arrived: 1748,
      arrivedUnit: 'tickets',
      arrivedChannels: 'Portal, Concierge, Email',
      sourceNotes: { Concierge: '202 escalated' },
      arrivedCaveat: 'incl. 202 escalated by Concierge',
      segments: [
        {
          id: 'alone',
          label: 'Closed alone',
          shortLabel: 'AI',
          count: 1348,
          pct: 77.1,
          tone: 'alone',
        },
        {
          id: 'handed',
          label: 'Handed to a person',
          shortLabel: 'Human',
          count: 400,
          pct: 22.9,
          tone: 'handed',
        },
      ],
      note: 'Nothing is abandoned the way a chat can be; 18 of the 400 were guardrail stops.',
    },
    categories: [
      {
        id: 'password',
        name: 'Password & access',
        hours: 113,
        caption:
          '1,079 tickets, 86% closed alone · 93.4% stayed resolved · 7.4 min saved each',
        bar: '#009272',
      },
      {
        id: 'software',
        name: 'Software & licences',
        hours: 59,
        caption:
          '384 tickets, 70% closed alone · 95.5% stayed resolved · 13.2 min saved each, the slowest job for a person',
        bar: '#376cec',
      },
      {
        id: 'policy',
        name: 'Policy questions',
        hours: 27,
        caption:
          '285 tickets, 55% closed alone · 96.2% stayed resolved · 10.3 min saved each',
        bar: '#7656f5',
      },
    ],
    money: { hourly: 0, gross: 0, net: 0, runCost: 0 },
    footnote:
      'Only tickets closed without a person are counted. The 400 handed over earn nothing here.',
  },
  recommendedFixes: [
    {
      id: 'auto-reply',
      tag: 'Raise autonomy',
      tagTone: 'blue',
      title: 'Let him send Password & access replies without your review',
      detail:
        '1,079 drafted in this category · 96.4% went out with no edit, against 87% across all his work',
      impact: 'Takes ~1,040 a month out of your review queue, about 17 hrs back',
    },
    {
      id: 'sop-licence',
      tag: 'Write a SOP',
      tagTone: 'green',
      title: 'Software licence reassignment has no SOP, so it hands over every one',
      detail:
        "84 of its 400 handovers were the same shape, a leaver's licence moving to a new joiner.",
      impact: 'One SOP and it closes ~84 a month itself',
    },
    {
      id: 'kb-204',
      tag: 'Edit content',
      tagTone: 'blue',
      title: "KB-204 doesn't cover the new SSO sign-in, its most-cited article",
      detail: 'Cited 1,079 times · 61 of its 79 reopens last month came back on it',
      impact: 'Cuts its reopens by about 77%',
    },
  ],
  fixTotal: 7,
  helpResources: [
    {
      id: 'does',
      title: 'What Ticket Resolver actually does',
      body: 'The job in plain language, queue in, SOP applied, answer or handover out.',
      kind: 'photo',
    },
    {
      id: 'sops',
      title: 'How its SOPs decide its answers',
      body: 'Why the same question gets the same answer every time, and what happens when no SOP matches.',
      kind: 'sop',
    },
  ],
};

const conciergeBase: OverviewVisual = {
  dataMode: 'live',
  metrics: [
    {
      id: 'took',
      label: 'Conversations it took',
      value: '2,100',
      delta: '5%',
      spark: spark1,
      caption: "More chats isn't good or bad, just demand.",
    },
    {
      id: 'deflect',
      label: 'Deflection rate',
      value: '80.5%',
      delta: '1.8%',
      spark: spark2,
      caption: '1,690 of 2,100 needed no ticket.',
    },
    {
      id: 'time',
      label: 'Its time per chat',
      value: '35s',
      delta: null,
      spark: spark3,
      caption: "A person needs about 4 minutes. It's ~7x faster.",
    },
    {
      id: 'freed',
      label: 'Human time freed',
      labelAccent: '',
      value: '0',
      unit: 'hrs',
      delta: null,
      spark: spark4,
      caption: 'Real hours handed back to your team.',
    },
  ],
  jobsIntro: 'The activities this worker performs, not the chat topics it covers.',
  jobs: [
    {
      id: 'intent',
      name: 'Intent Understanding',
      icon: 'Search',
      description: 'Works out what the employee actually needs before doing anything else.',
      evidence: { primary: '94%', unit: 'confidence', secondary: 'at intent identification' },
    },
    {
      id: 'deflection',
      name: 'Issue Deflection',
      icon: 'ChatFAQ',
      description: 'Resolves the bounded, L1 need itself, with no ticket ever raised.',
      evidence: { primary: '80.5%', unit: 'deflected', secondary: '1,690 of 2,100' },
    },
    {
      id: 'visibility',
      name: 'Customer Visibility',
      icon: 'EyeVisible',
      description: 'Keeps the employee informed of where their request stands.',
      evidence: null,
    },
    {
      id: 'grounding',
      name: 'Employee Context Grounding',
      icon: 'User',
      description: "Grounds its answer in who's asking.",
      evidence: null,
    },
    {
      id: 'handoff',
      name: 'Agent Handoff & Orchestration',
      icon: 'Handshake',
      description:
        "Hands what it can't resolve to the right worker or person, with context attached.",
      evidence: {
        primary: '410',
        unit: 'escalated',
        secondary: "202 to Ticket Resolver's categories",
      },
    },
  ],
  performance: {
    heroHours: 0,
    fteLabel: '',
    funnel: {
      arrived: 2100,
      arrivedUnit: 'conversations',
      arrivedChannels: 'Slack, Teams',
      segments: [
        {
          id: 'alone',
          label: 'Deflected, no ticket raised',
          shortLabel: 'AI',
          count: 1690,
          pct: 80.5,
          tone: 'alone',
        },
        {
          id: 'handed',
          label: 'Escalated',
          shortLabel: 'Human',
          count: 410,
          pct: 19.5,
          tone: 'handed',
        },
      ],
    },
    categoriesTitle: 'Where escalations go',
    categoryScale: 'share',
    categoryTotal: 410,
    categories: [
      {
        id: 'resolver',
        name: "To Ticket Resolver's categories",
        hours: 202,
        valueLabel: '202 (49.3%)',
        bar: '#009272',
      },
      {
        id: 'unrouted',
        name: 'Not yet routed anywhere live',
        hours: 208,
        valueLabel: '208 (50.7%)',
        bar: '#376cec',
      },
    ],
    categoryUnavailableNote:
      'Topic-level split isn’t available for this worker yet, hero and funnel only.',
    footnote: 'Only conversations answered without a ticket are counted.',
  },
  recommendedFixes: [
    {
      id: 'start-waiting',
      tag: "Start what's waiting",
      tagTone: 'green',
      title: '208 of its escalations have nowhere live to land',
      detail:
        "208 of its 410 monthly escalations go to workers or workspaces that aren't started yet, the other 202 already route to Ticket Resolver's categories.",
      impact: 'Starting whichever worker covers that gap absorbs this directly',
    },
    {
      id: 'instrument-gap',
      tag: 'Instrument the gap',
      tagTone: 'blue',
      title: 'Two of its five jobs have zero evidence wired up',
      detail:
        'Customer Visibility and Employee Context Grounding show no measurement at all, not because nothing happens, but because nothing’s tracked.',
      impact: 'Add tracking before claiming anything about how well these work',
    },
  ],
  fixTotal: 2,
  platformNote:
    'Intent & classification model capability is listed as Partial in the source model, 3 jobs depend on it platform-wide. This is a platform investment, not a Concierge-side fix.',
  helpResources: [
    {
      id: 'does',
      title: 'What Employee Concierge actually does',
      body: 'Chat in, knowledge out, or a ticket raised when citation fails.',
      kind: 'photo',
    },
    {
      id: 'cite',
      title: 'Why it refuses to guess',
      body: 'The citation rule that turns a weak answer into an escalation.',
      kind: 'sop',
    },
  ],
};

export const curatorOverviewVisual: OverviewVisual = {
  dataMode: 'live',
  metrics: [
    {
      id: 'drafted',
      label: 'Articles drafted',
      value: '44',
      delta: null,
      caption: 'From tickets and chats already resolved elsewhere',
    },
    {
      id: 'unedited',
      label: 'Published without edits',
      value: '91%',
      delta: null,
      caption: '40 of 44 drafts went out as written',
    },
    {
      id: 'reviewed',
      label: 'Articles reviewed',
      value: '212',
      delta: null,
      caption: '38 refreshed · 25 retired or merged',
    },
    {
      id: 'freed',
      label: 'Human time freed',
      labelAccent: '≈0.85 FTE',
      value: '136',
      unit: 'hrs',
      delta: null,
      caption: 'From fewer duplicate searches and reopens',
    },
  ],
  jobsIntro: 'How an article actually moves through her hands, from spotting the gap to closing it.',
  jobs: [
    {
      id: 'create',
      name: 'Create knowledge from resolved work',
      icon: 'Article',
      description: 'Turns what other workers just resolved into a reusable article.',
      evidence: { primary: '91%', unit: 'unedited', secondary: '44 articles drafted' },
    },
    {
      id: 'validate',
      name: 'Validate & refresh knowledge',
      icon: 'Refresh',
      description: 'Checks existing articles are still accurate.',
      evidence: { primary: '212', unit: 'reviewed', secondary: '38 refreshed' },
    },
    {
      id: 'remove',
      name: 'Remove obsolete or duplicate knowledge',
      icon: 'Archive',
      description: "Retires what's stale or repeated.",
      evidence: {
        primary: '25',
        unit: 'retired/merged',
        secondary: '19 retired, 6 duplicates merged',
      },
    },
    {
      id: 'gaps',
      name: 'Find knowledge gaps',
      icon: 'Search',
      description: "Spots what's missing before it causes a reopen or an escalation.",
      evidence: {
        primary: '12',
        unit: 'gaps flagged',
        secondary: "including KB-204's missing SSO coverage",
      },
    },
    {
      id: 'localize',
      name: 'Localize knowledge',
      icon: 'UntranslatedArticle',
      description: 'Adapts articles for language or region.',
      evidence: null,
      emptyLabel: 'Not needed yet, single-locale today',
    },
  ],
  performance: {
    heroHours: 136,
    fteLabel: '≈0.85 FTE',
    periodLabel: 'first full month live',
    funnel: {
      arrived: 212,
      arrivedUnit: 'items reviewed',
      arrivedChannels: 'Knowledge base',
      segments: [
        {
          id: 'refreshed',
          label: 'Refreshed',
          shortLabel: 'Refreshed',
          count: 38,
          pct: 17.9,
          tone: 'alone',
        },
        {
          id: 'retired',
          label: 'Retired or merged',
          shortLabel: 'Retired',
          count: 25,
          pct: 11.8,
          tone: 'handed',
        },
        {
          id: 'accurate',
          label: 'Confirmed still accurate',
          shortLabel: 'Accurate',
          count: 149,
          pct: 70.3,
          tone: 'other',
        },
      ],
      note: '38 refreshed (17.9%) · 25 retired or merged (11.8%) · 149 confirmed still accurate (70.3%).',
      diagram: {
        sources: [
          { id: 'tickets', label: 'Tickets' },
          { id: 'knowledge-base', label: 'Knowledge base' },
        ],
        outputs: [
          {
            id: 'drafted',
            sourceId: 'tickets',
            title: '44 drafted',
            metric: '91%',
            note: 'unedited',
          },
          {
            id: 'refreshed',
            sourceId: 'knowledge-base',
            title: 'Refreshed',
            metric: '38',
            note: '· 17.9%',
            tone: 'alone',
          },
          {
            id: 'retired',
            sourceId: 'knowledge-base',
            title: 'Retired or merged',
            metric: '25',
            note: '· 11.8%',
            tone: 'handed',
          },
          {
            id: 'accurate',
            sourceId: 'knowledge-base',
            title: 'Confirmed still accurate',
            metric: '149',
            note: '· 70.3%',
            tone: 'other',
          },
        ],
        workerLine: '44 drafted · 212 reviewed',
        caption:
          'Every dot is one item moving right now, a draft from a closed ticket, or an article already in the knowledge base.',
        summary:
          'Tickets to 44 drafted, 91% unedited. Knowledge base, 212 reviewed. Refreshed 38 · 17.9%. Retired or merged 25 · 11.8%. Confirmed still accurate 149 · 70.3%.',
      },
    },
    categoriesTitle: 'By topic',
    categories: [
      {
        id: 'it',
        name: 'IT knowledge',
        hours: 89,
        caption:
          '38 articles refreshed · fewer duplicate searches on Password & Access and Software & Licences',
        bar: '#009272',
      },
      {
        id: 'hr',
        name: 'HR knowledge',
        hours: 47,
        caption:
          'Policy questions content kept current · fewer escalations for missing answers',
        bar: '#7656f5',
      },
    ],
  },
  recommendedFixes: [
    {
      id: 'kb-204-gap',
      tag: 'Close the gap she found',
      tagTone: 'blue',
      title: "KB-204 still doesn't cover the new SSO sign-in",
      detail:
        'She flagged it, the same article Ticket Resolver cites in 61 of its 79 reopens.',
      impact: 'Fixing this one article cuts those reopens directly',
    },
    {
      id: 'raise-autonomy',
      tag: 'Raise autonomy',
      tagTone: 'blue',
      title: 'Let her publish low-risk articles without review',
      detail:
        '91% of her 44 drafts this month went out unedited (40 of 44), the same high-acceptance signal Ticket Resolver used to raise his own autonomy',
      impact:
        'Moving high-confidence, internal-only categories to Auto would cut her review queue without touching anything external-facing',
    },
  ],
  fixTotal: 2,
  helpResources: [
    {
      id: 'does',
      title: 'What Knowledge Curator actually does',
      body: 'The job in plain language, gap found, article drafted, review, publish.',
      kind: 'photo',
    },
    {
      id: 'suggest',
      title: 'Why she stays on Suggest',
      body: 'Both her jobs write outward-facing content, that needs a person first.',
      kind: 'sop',
    },
  ],
};

/** Whole numbers that add up to `total`, in the proportions of `weights` (largest remainder). */
function apportion(weights: number[], total: number): number[] {
  const sum = weights.reduce((a, w) => a + w, 0);
  if (!sum) return weights.map(() => 0);
  const exact = weights.map((w) => (w / sum) * total);
  const out = exact.map(Math.floor);
  let left = Math.round(total) - out.reduce((a, n) => a + n, 0);
  const order = exact.map((e, i) => ({ i, r: e - Math.floor(e) })).sort((a, b) => b.r - a.r);
  for (const { i } of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

/**
 * Fills a worker's hours, FTE and money from the shared ROI dataset (30 days, current assumptions).
 * Other copy is untouched. Workers without a legacy entry come back unchanged.
 */
export function overviewWithValue(visual: OverviewVisual, routeId: string, a: Assumptions): OverviewVisual {
  const id = legacyIdFor(routeId);
  if (!id) return visual;
  const p = performanceFor(a, id);
  const perf = visual.performance;
  const hours = perf.categoryScale === 'share' || !perf.categories?.length
    ? null
    : apportion(perf.categories.map((c) => c.hours), p.heroHours);
  return {
    ...visual,
    metrics: visual.metrics.map((m) =>
      m.id === 'freed' ? { ...m, value: String(p.heroHours), labelAccent: p.fteLabel } : m,
    ),
    performance: {
      ...perf,
      heroHours: p.heroHours,
      fteLabel: p.fteLabel,
      money: perf.money ? p.money : undefined,
      categories: hours
        ? perf.categories?.map((c, i) => ({ ...c, hours: hours[i] }))
        : perf.categories,
    },
  };
}

export const resolverOverviewVisual = overviewWithValue(resolverBase, 'resolver', DEFAULT_ASSUMPTIONS);
export const conciergeOverviewVisual = overviewWithValue(conciergeBase, 'concierge', DEFAULT_ASSUMPTIONS);

if (import.meta.env?.DEV) {
  assertPerformanceBars(resolverOverviewVisual.performance, 'Ticket Resolver');
  assertPerformanceBars(conciergeOverviewVisual.performance, 'Employee Concierge');
  assertPerformanceBars(curatorOverviewVisual.performance, 'Knowledge Curator');
  assertFunnelSum(resolverOverviewVisual.performance, 'Ticket Resolver');
  assertFunnelSum(conciergeOverviewVisual.performance, 'Employee Concierge');
  assertFunnelSum(curatorOverviewVisual.performance, 'Knowledge Curator');
  assertUniqueFixes(resolverOverviewVisual.recommendedFixes, 'Ticket Resolver');
  assertUniqueFixes(conciergeOverviewVisual.recommendedFixes, 'Employee Concierge');
  assertUniqueFixes(curatorOverviewVisual.recommendedFixes, 'Knowledge Curator');
}
