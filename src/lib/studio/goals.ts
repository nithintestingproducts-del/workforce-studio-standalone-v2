import type { WorkerId } from './types';

/** What a person can come to Studio to do. Each goal brings the workers it needs. */
export type GoalId = 'automate' | 'help' | 'knowledge';

export type Goal = {
  id: GoalId;
  title: string;
  about: string;
  /** Workers in the order they are set up, each with what it does for this goal. */
  workers: { id: WorkerId; line: string }[];
  time: string;
  tools: string;
  headline: string;
  stepsLine: string;
  next: string | null;
};

export const GOALS: Goal[] = [
  {
    id: 'automate', title: 'Automate my ticketing',
    about: 'Employees ask once. Workers resolve, fulfil and keep them informed. People step in only when needed.',
    workers: [
      { id: 'wc', line: 'Talks to employees, routes the work' },
      { id: 'tr', line: 'Fixes VPN, password, MFA, access' },
      { id: 'sh', line: 'Fulfils software requests' },
      { id: 'hh', line: 'Fulfils hardware requests' },
    ],
    time: 'About 25 min, estimated', tools: 'Connects 2 connectors later',
    headline: 'Set up 4 workers, then deploy them together',
    stepsLine: 'About 25 minutes, estimated, and you can do it over several visits. Ticket Resolver goes first because it needs no connectors.',
    next: null,
  },
  {
    id: 'help', title: 'Help my team work faster',
    about: 'Assists your admins and agents inside the tickets they already work in. Employees never talk to a worker.',
    workers: [
      { id: 'tr', line: 'Assists agents on incidents' },
      { id: 'sh', line: 'Assists on software requests' },
      { id: 'hh', line: 'Assists on hardware requests' },
    ],
    time: 'About 5 min, estimated', tools: 'No connectors to set up',
    headline: 'Turn on Human assist, one worker at a time',
    stepsLine: '3 short steps. About 5 minutes, estimated. Nothing to connect, and employees never see any of it.',
    next: 'Ready to let workers resolve tickets?',
  },
  {
    id: 'knowledge', title: 'Upgrade my knowledge base',
    about: 'Find gaps, duplicates and outdated articles, and score how ready each one is for AI. Nothing is published without your approval.',
    workers: [{ id: 'kc', line: 'Drafts articles and edits; you approve' }],
    time: 'About 10 min, estimated', tools: 'No connectors required. You can connect SharePoint, Confluence or Google Drive later.',
    headline: 'Set up Knowledge Curator',
    stepsLine: 'A few short steps. About 10 minutes, estimated. It drafts; nothing is published without your approval.',
    next: 'Better knowledge makes every other worker better.',
  },
];

export const goalById = (id: GoalId): Goal => GOALS.find((goal) => goal.id === id)!;

/** What Human assist can show agents inside a ticket. Off by default. */
export const ASSIST_CAPABILITIES: { id: string; label: string }[] = [
  { id: 'ticket-summariser', label: 'Ticket summaries' },
  { id: 'reply-suggester', label: 'Suggested replies' },
  { id: 'similar-ticket-suggester', label: 'Similar tickets' },
  { id: 'resolution-notes-generator', label: 'Resolution notes' },
  { id: 'help-article-generator', label: 'Article drafts' },
];

export const ASSIST_LINES: Partial<Record<WorkerId, string>> = {
  tr: 'Summaries, suggested replies and similar tickets inside incidents.',
  sh: 'The same help on software requests.',
  hh: 'The same help on hardware requests.',
};
