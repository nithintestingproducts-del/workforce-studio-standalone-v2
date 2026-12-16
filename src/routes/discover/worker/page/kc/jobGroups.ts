import type { KcFoundJobId, KcJobId } from '../kcTypes';

export type SkillId = KcJobId | 'capture';
export type SkillSetting = 'lookback' | 'minTickets' | 'every';

export type Skill = {
  id: SkillId;
  /** Names from the data when the skill is one of the five jobs. */
  name: string;
  short: string;
  kind: 'drafts' | 'scores';
  example?: string;
  tool: string;
  settings: SkillSetting[];
  /** Whether a person can start it by hand. */
  runNow?: string;
  /** The job in the ledger and the Overview, when there is one. */
  jobId?: KcJobId;
  ledgerJob?: KcFoundJobId;
};

export const SKILLS: Record<SkillId, Skill> = {
  bootstrap: {
    id: 'bootstrap', name: 'Bootstrap knowledge base', short: 'Builds a first set of articles from your ticket history.', kind: 'drafts',
    example: '3 months of resolved tickets → 18 draft articles', tool: 'Knowledge base', settings: ['lookback'],
    runNow: 'Run started. Drafts will appear in your review queue.', jobId: 'bootstrap', ledgerJob: 'bootstrap',
  },
  create: {
    id: 'create', name: 'Create new articles', short: 'Drafts a new article when an issue keeps recurring with no article.', kind: 'drafts',
    example: 'VPN on hotel Wi-Fi, 64 tickets, no article → draft created', tool: 'Knowledge base', settings: ['minTickets', 'every'], jobId: 'create', ledgerJob: 'create',
  },
  capture: {
    id: 'capture', name: 'In-ticket capture', short: 'Offers to save a fix as an article while an agent closes a ticket.', kind: 'drafts',
    example: 'INC-48213 closed → “Save this fix as an article?”', tool: 'Freshservice', settings: [],
  },
  conflicts: {
    id: 'conflicts', name: 'Conflicts and duplicates', short: 'Finds articles that contradict or repeat each other and recommends one fix.', kind: 'drafts',
    example: '3 MFA articles → 2 disagree, recommends Merge', tool: 'Knowledge base', settings: ['every'], jobId: 'conflicts', ledgerJob: 'conflicts',
  },
  edit: {
    id: 'edit', name: 'Edit and refresh', short: 'Proposes small, visible changes to articles that are out of date.', kind: 'drafts',
    example: 'KB-204 vs 79 tickets → 3 gaps, 2 sections edited', tool: 'Knowledge base', settings: ['minTickets', 'every'], jobId: 'edit', ledgerJob: 'edit',
  },
};

export type SkillGroup = { id: string; name: string; lead: string; skills: SkillId[] };

/** The four groups the page shows, mapped onto the five jobs. */
export const GROUPS: SkillGroup[] = [
  { id: 'creation', name: 'Knowledge creation', lead: 'Turns resolved tickets into new articles.', skills: ['bootstrap', 'create', 'capture'] },
  { id: 'validation', name: 'Knowledge validation', lead: 'Keeps your articles consistent.', skills: ['conflicts'] },
  { id: 'maintenance', name: 'Knowledge maintenance', lead: 'Keeps published articles accurate.', skills: ['edit'] },
];

export const KIND_TEXT = {
  drafts: ['Drafts', 'Prepares a draft for you to approve. It never publishes.'],
  scores: ['Scores', 'Reads articles and gives a score. It changes nothing.'],
} as const;
