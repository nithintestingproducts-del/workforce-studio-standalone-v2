/** Example data: Workflows settings and the five job definitions. Facts come from the PRD, sections 2 and 4. */
import type { KcJobDef, KcWorkflows } from '../kcTypes';

export const KC_JOB_DEFS: KcJobDef[] = [
  {
    id: 'bootstrap', number: 1, name: 'Bootstrap knowledge base',
    plainDescription: 'Reads your past resolved tickets and drafts a starter set of articles for areas with little or no help content.',
    trigger: 'Once when switched on, then whenever you run it for a new area',
    schedule: 'Once, then on demand', runNow: true,
    outputNoun: { one: 'draft article', many: 'draft articles' },
  },
  {
    id: 'create', number: 2, name: 'Create new articles',
    plainDescription: 'Finds problems that keep coming up with no article, and drafts one using the tickets that back it up.',
    trigger: 'Weekly batch', schedule: 'Weekly', runNow: false,
    outputNoun: { one: 'new article draft', many: 'new article drafts' },
  },
  {
    id: 'edit', number: 3, name: 'Edit and refresh',
    plainDescription: 'Spots articles that are missing steps or out of date, and suggests specific changes you can compare side by side.',
    trigger: 'Weekly batch', schedule: 'Weekly', runNow: false,
    outputNoun: { one: 'refresh suggestion', many: 'refresh suggestions' },
  },
  {
    id: 'conflicts', number: 4, name: 'Conflicts and duplicates',
    plainDescription: 'Finds articles that disagree, repeat each other or overlap. You get one finding per group, with one recommendation: merge, split, update or retire.',
    trigger: 'Daily, and whenever an article is newly drafted or published',
    schedule: 'Daily', scheduleNote: 'Your choice. The default is weekly.', runNow: false,
    outputNoun: { one: 'group to review', many: 'groups to review' },
  },
];

export const KC_WORKFLOWS: KcWorkflows = {
  permissions: [
    { job: 'bootstrap', detectsAndDrafts: 'Draft articles into the knowledge base', needsApproval: 'Always. Bulk publish adds an explicit confirmation', neverAllowed: 'Publishing, or making drafts visible to AI agents' },
    { job: 'create', detectsAndDrafts: 'Draft new articles', needsApproval: 'Always', neverAllowed: 'Self-publishing' },
    { job: 'edit', detectsAndDrafts: 'Draft revised versions with a visible diff', needsApproval: 'Always in Phase 1', neverAllowed: 'Editing a published article in place; auto-revert' },
    { job: 'conflicts', detectsAndDrafts: 'Prepare Merge, Split, Update and Retire drafts', needsApproval: 'Always for merge, split and retire', neverAllowed: 'Deleting an article' },
  ],
  autonomyLevels: [
    { level: 0, name: 'Suggest', available: true },
    { level: 1, name: 'Assist', available: false },
    { level: 2, name: 'Publish agent-only', available: false },
  ],
  neverList: [
    'Publish requester-facing content without approval',
    'Touch security, HR, legal or finance content',
    'Delete content (Retire means archive)',
  ],
  approvalWorkflow: 'Your existing knowledge base approval workflow. KC adds nothing new to it.',
  bulkPublish: {
    enabled: true,
    confirmation: 'Bulk publish always asks you to confirm, and lists every article first.',
  },
  identity: { name: 'Knowledge Curator', role: 'Draft-only knowledge base role', nonHuman: true },
  openProposalCap: { perOwner: 10 },
  expirySlaDays: 30,
  notifications: { agentPortal: true, slack: false, teams: false },
  guardrails: [
    { id: 'G1', name: 'Grounding and evidence' },
    { id: 'G2', name: 'Humans own publishing' },
    { id: 'G3', name: 'Own identity, least privilege' },
    { id: 'G4', name: 'Personal data removed' },
    { id: 'G5', name: 'Visibility inherited' },
    { id: 'G6', name: 'Versioned and reversible' },
    { id: 'G7', name: 'Runs in the background' },
    { id: 'G8', name: 'Source precedence' },
    { id: 'G9', name: 'Sensitive content off limits' },
    { id: 'G10', name: 'Approval workflow' },
    { id: 'G11', name: 'Audit trail' },
  ],
};
