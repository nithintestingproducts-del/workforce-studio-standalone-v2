import type { WorkerProfile } from '../types';

export const curatorProfile: WorkerProfile = {
  kind: 'curator',
  name: 'Knowledge Curator',
  role: 'Turns fixes into articles you approve.',
  hasDeploy: false,
  flowTitle: 'What it reviews',
  flowLead: 'reviews on. You approve each article before it goes live.',
  scopeTitle: 'Which collections it reviews',
  scopeBody: 'It only drafts from collections you leave on. Sensitive collections stay with the people allowed to see them.',
  handoff: 'Every draft waits for you. Nothing is published on its own.',
  kn: { it: true, net: true, assets: false, gd: false, cf: false, sp: false, up: false },
  steps: [
    { id: 'scope', title: 'Choose what it may read', why: 'It reads only the folders and sources you tick.', without: 'It has nothing to review.', required: true, tab: 'know' },
    { id: 'evidence', title: 'Set evidence rules', why: 'A proposal needs enough resolved tickets behind it.', without: 'It could propose from a single ticket.', required: true, tab: 'flow' },
    { id: 'approve', title: 'Confirm who approves', why: 'A person approves every proposal before it is published.', without: 'Nothing is published. The safe default is already set.', required: true, tab: 'flow' },
  ],
  jobs: [
    { title: 'Draft from a fix', body: 'Turns a resolved ticket into an article you can approve.', gives: 'A draft, with the source tickets', grows: 'Suggests only', included: true, live: '21 new article drafts', sim: 'Would draft 21' },
    { title: 'Refresh what is out of date', body: 'Flags articles that no longer match how you work.', gives: 'The article and what changed', grows: 'Suggests only', included: true, live: '19 refresh suggestions', sim: 'Would flag 19' },
    { title: 'Find duplicates and conflicts', body: 'Shows articles that overlap or disagree.', gives: 'The articles and a recommendation', grows: 'Suggests only', included: true, live: '8 findings', sim: 'Would find 8' },
  ],
  learn: [
    { id: 'book', title: 'How a draft becomes an article', meta: '4 min read', body: 'You approve every draft. Nothing is published on its own.' },
  ],
  knowledge: [
    { id: 'fskb', name: 'Freshservice knowledge base', collections: [
      { id: 'it', name: 'IT help', articles: 186 },
      { id: 'net', name: 'Network and VPN', articles: 41 },
      { id: 'assets', name: 'Assets and hardware', articles: 38 },
    ] },
  ],
  connectors: [
    { id: 'gd', name: 'Google Drive', letter: 'D' },
    { id: 'cf', name: 'Confluence', letter: 'C' },
  ],
  apps: [
    { id: 'fs', name: 'Freshservice', purpose: 'Tickets and the knowledge base', letter: 'F' },
  ],
  categories: [
    { id: 'all', label: 'All' },
    { id: 'draft', label: 'Draft' },
    { id: 'refresh', label: 'Refresh' },
  ],
  workflows: [
    { id: 'draft', name: 'Draft from a resolved ticket', category: 'draft', apps: ['fs'], steps: ['Read the resolution', 'Draft the article', 'Send it to you'], actions: [], requestsPerMonth: 18, minutesEach: 20, summary: 'Writes a draft from a fix that had no article.' },
    { id: 'refresh', name: 'Refresh an out-of-date article', category: 'refresh', apps: ['fs'], steps: ['Compare the article with recent tickets', 'Mark what changed', 'Send the refresh to you'], actions: [], requestsPerMonth: 12, minutesEach: 15, summary: 'Flags articles that no longer match the fix.' },
  ],
  suggestions: [
    { id: 'kb', area: 'Knowledge', title: 'Update KB-204 for the new SSO sign-in', evidence: 'Linked from 1,079 tickets. 61 of the 79 reopened tickets came back to this article.', hours: 12, outcome: 'About 77% fewer reopened tickets', action: 'Update it' },
  ],
  topics: [
    { name: 'VPN client', conversations: 79, solvedPct: 40, trend: '−4%', noAnswer: false },
    { name: 'Badges and buildings', conversations: 41, solvedPct: 0, trend: 'new', noAnswer: true },
  ],
  logs: [
    { mark: 'D', who: 'Draft', title: 'Connect to the new VPN client', outcome: 'Waiting for you', tone: 'w', filter: 'person', when: 'Today' },
    { mark: 'R', who: 'Review', title: 'KB-204 SSO sign-in', outcome: 'Refresh suggested', tone: 'b', filter: 'passed', when: 'Yesterday' },
    { mark: 'A', who: 'Approved', title: 'Reset a password', outcome: 'Published', tone: 'ok', filter: 'solved', when: '2 days ago' },
  ],
};
