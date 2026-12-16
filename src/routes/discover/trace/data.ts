import { workerTraces } from './workerTraces';

export type TraceBadgeTone = 'inbound' | 'confidence' | 'warn' | 'danger' | 'success' | 'neutral';

export type TraceStepKind =
  | 'received'
  | 'intent'
  | 'handoff'
  | 'investigate'
  | 'maya-handoff'
  | 'maya-review'
  | 'maya-update'
  | 'confirm';

/** A tool call this step made: the app, what it did there, and (for the audit view) the exact action it ran. */
export type TraceTool = { app: string; action: string; endpoint?: string };

export type TraceStep = {
  id: string;
  kind: TraceStepKind;
  title: string;
  time: string;
  meta?: string;
  badge?: { label: string; tone: TraceBadgeTone };
  /** Tool chips: which app this step called, shown the same way the Try pane shows them. */
  tools?: TraceTool[];
  /** The real channel this step reached the employee through (Slack, Teams, Portal), for received/confirm steps. */
  channel?: string;
  /** Chain of thought: the reasoning behind this step. Collapsed by default, opens for a full audit. */
  thought?: string[];
  /** Chat bubble text */
  bubble?: string;
  /** Key-value rows */
  fields?: { label: string; value: string }[];
  /** Mono / code block */
  code?: string;
  /** Bullet investigation lines */
  bullets?: string[];
  /** Result / payload box */
  resultBox?: { tone: 'purple' | 'amber' | 'green' | 'neutral'; lines: string[] };
  /** Handoff card for Maya */
  handoffCard?: {
    summary: string;
    suggestedFix: string;
    similar: string;
    confidence: string;
    ctaLabel: string;
    ctaTo: string;
  };
  reviewLine?: string;
  reviewLink?: { label: string; to: string };
  sorLine?: string;
  sorLink?: { label: string; to: string };
  confirmLine?: string;
};

export type TraceConversation = {
  id: string;
  title: string;
  status: 'escalated' | 'closed';
  statusLabel: string;
  subtitle: string;
  duration: string;
  logsBackTo: string;
  steps: TraceStep[];
  summary: { label: string; value: string; channelIcon?: boolean }[];
  rootCause: {
    title: string;
    body: string;
    fix: string;
    ctaLabel: string;
    ctaTo: string;
  };
  similar: {
    countLabel: string;
    items: { id: string; query: string; when: string }[];
    conclusion: string;
    viewAllTo: string;
  };
  next: {
    label: string;
    steps: { label: string; to: string }[];
  };
};

export const conversation4821: TraceConversation = {
  id: '4821',
  title: 'Conversation #4821',
  status: 'escalated',
  statusLabel: 'Escalated',
  subtitle: 'Apr 16 · 2:14 PM · Slack · Priya Ramesh',
  duration: '8m 32s',
  logsBackTo: '/discover/agents/concierge/logs',
  steps: [
    {
      id: '1',
      kind: 'received',
      title: 'Received by Employee Concierge',
      time: '2:14:03 PM',
      meta: 'Slack · EMP-4821',
      badge: { label: 'Inbound', tone: 'inbound' },
      channel: 'Slack',
      bubble: 'What is the parental leave policy for primary caregivers?',
    },
    {
      id: '2',
      kind: 'intent',
      title: 'Worker and job identified',
      time: '2:14:03 PM',
      badge: { label: '94% confidence', tone: 'confidence' },
      tools: [{ app: 'Freddy AI', action: 'Identify worker and job', endpoint: 'intent.classify' }],
      thought: [
        'Matched “parental leave policy for primary caregivers” against known categories: leave, policy, benefits.',
        'No identity action, no system change, no urgency words, so this is a knowledge question, not an incident.',
        'Ticket Resolver owns leave and policy topics, so routing goes there rather than answering directly.',
      ],
      fields: [
        { label: 'Digital worker', value: 'Ticket Resolver' },
        { label: 'Job', value: 'Incident Deflection' },
        { label: 'Skills', value: 'Match known resolution' },
      ],
      code: 'reason: Query matches Ticket Resolver categories: leave, policy, benefits',
    },
    {
      id: '3',
      kind: 'handoff',
      title: 'Handed to Ticket Resolver',
      time: '2:14:04 PM',
      tools: [{ app: 'Freshservice', action: 'Route to worker', endpoint: 'tickets.route' }],
      resultBox: {
        tone: 'purple',
        lines: [
          'employee_id: EMP-4821',
          'query_topic: parental_leave_primary',
          'channel: slack',
          'context_window: last_6_msgs',
        ],
      },
    },
    {
      id: '4',
      kind: 'investigate',
      title: 'Ticket Resolver investigates',
      time: '2:14:05 PM',
      badge: { label: 'Judgment: escalate', tone: 'warn' },
      tools: [
        { app: 'Freshservice Knowledge', action: 'Search articles', endpoint: 'kb.search' },
        { app: 'Freddy AI', action: 'Self-check coverage', endpoint: 'policy.coverage_check' },
      ],
      thought: [
        'Searched the HR policy library for the 2025 primary-caregiver update. Nothing came back above the citation bar.',
        'Could phrase a plausible-sounding answer, but that would be inventing policy wording it is not allowed to.',
        'Decision: write an escalation brief rather than guess.',
      ],
      bullets: [
        'Searched 3 KB articles and the HR policy library',
        'No match for “2025 parental leave policy for primary caregivers”',
        'Self-check: resolving this would exceed what it’s allowed to invent, needs a person',
      ],
      resultBox: {
        tone: 'amber',
        lines: [
          'attempts: FAQ search · policy lookup · doc retrieval',
          'result: insufficient coverage, escalate with a brief',
        ],
      },
    },
    {
      id: '5',
      kind: 'maya-handoff',
      title: 'Handoff to Maya Chen',
      time: '2:14:06 PM',
      handoffCard: {
        summary:
          'Priya asked about parental leave for primary caregivers. Ticket Resolver found no current policy covering the 2025 update.',
        suggestedFix:
          'Confirm the 2025 primary-caregiver leave entitlement and reply in the Slack thread with the authoritative wording.',
        similar: '3 similar escalations this week, same gap, same recommended reply shape.',
        confidence: 'Brief rated ready · 4.6/5 on prior handovers of this shape',
        ctaLabel: 'Open and review',
        ctaTo: '/discover/improve',
      },
    },
    {
      id: '6',
      kind: 'maya-review',
      title: "Maya's review",
      time: '2:18:40 PM',
      reviewLine:
        'Maya reviewed the recommendation and the incidents behind it in Freshworks Studio, a back-and-forth, not a rubber stamp.',
      reviewLink: { label: 'View review →', to: '/discover/improve' },
    },
    {
      id: '7',
      kind: 'maya-update',
      title: 'Maya updated the policy in Freshservice',
      time: '2:21:10 PM',
      tools: [{ app: 'Freshservice Knowledge', action: 'Edit article', endpoint: 'kb.articles.update' }],
      sorLine:
        "Edited the Parental Leave (Primary Caregiver) article in Freshservice Knowledge, the system of record, under Maya's name.",
      sorLink: { label: 'Open Freshservice record →', to: '/discover/knowledge' },
    },
    {
      id: '8',
      kind: 'confirm',
      title: 'Confirmation delivered to the employee',
      time: '2:22:20 PM',
      meta: 'total 8m 32s',
      badge: { label: 'Resolved', tone: 'success' },
      channel: 'Slack',
      confirmLine:
        'Employee Concierge replied in the original Slack thread. Priya sees one seamless answer, the seams between Concierge, Resolver, and Maya stay on this admin trace only.',
    },
  ],
  summary: [
    { label: 'Total duration', value: '8m 32s' },
    {
      label: 'Agents involved',
      value: '3 · Employee Concierge, Ticket Resolver, Maya Chen',
    },
    { label: 'Routing confidence', value: '94%' },
    { label: 'Resolution status', value: 'Human judgment + SoR edit' },
    { label: 'Channel', value: 'Slack', channelIcon: true },
    { label: 'User', value: 'Priya Ramesh' },
    { label: 'Tokens used', value: '1,284' },
    { label: 'Cost', value: '$0.0094' },
  ],
  rootCause: {
    title: 'Root cause',
    body: 'The 2025 parental leave update for primary caregivers wasn’t in the library Ticket Resolver is allowed to cite. It chose not to invent an answer, that’s the system working.',
    fix: 'Knowledge Curator drafts the article; Ethan Brooks (Human Knowledge Admin) reviews and publishes. You don’t patch the KB by hand from here.',
    ctaLabel: 'Open Curator review →',
    ctaTo: '/discover/improve',
  },
  similar: {
    countLabel: '3 this week',
    items: [
      { id: 'a', query: 'Maternity leave for contractors?', when: 'Apr 15' },
      { id: 'b', query: 'Primary caregiver leave, how many weeks?', when: 'Apr 14' },
      { id: 'c', query: 'Parental leave policy 2025 update?', when: 'Apr 13' },
    ],
    conclusion:
      '3 similar escalations this week, all resolved the same way Ticket Resolver recommended, worth considering for an autonomy raise.',
    viewAllTo: '/discover/improve',
  },
  next: {
    label: 'What happens next (off-cycle)',
    steps: [
      { label: 'Ticket Resolver flagged a knowledge gap', to: '/discover/improve' },
      { label: 'Knowledge Curator drafted an update', to: '/discover/agents/curator/overview' },
      { label: 'Ethan Brooks reviews', to: '/discover/improve' },
      { label: 'Published · changelog links here', to: '/discover/knowledge' },
    ],
  },
};

const byId: Record<string, TraceConversation> = {
  '4821': conversation4821,
  ...workerTraces,
};

export function getConversation(id: string): TraceConversation | undefined {
  return byId[id.replace(/^#/, '')];
}

/** Ticket cells that should deep-link into a trace (Concierge Logs first row → #4821). */
export function conversationIdFromTicket(ticket: string): string | undefined {
  const normalized = ticket.trim();
  if (normalized === '#4821' || normalized === '4821') return '4821';
  const m = normalized.match(/#(\d{4,})/);
  if (m && byId[m[1]]) return m[1];
  return undefined;
}
