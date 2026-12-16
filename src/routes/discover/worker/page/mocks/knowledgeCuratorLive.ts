/**
 * Knowledge Curator Live: Acme Corp, day 60, last 30 days. EXAMPLE DATA, label it in the UI.
 * Source: the KC PRD data file, section 8, plus rich additions (ledger, replay, workflows, jobs).
 * The PRD `value` block is not here: hours and ROI come from the shared ROI engine.
 * Components never import this file; they read `useKnowledgeCuratorLive`.
 */
import { kcInvariants } from '../kcInvariants';
import type { KcData } from '../kcTypes';
import { KC_LEDGER } from './kcLedgerRows';
import { KC_REPLAY } from './kcReplayRows';
import { KC_JOB_DEFS, KC_WORKFLOWS } from './kcWorkflows';

export const KC_EXAMPLE_LABEL = 'Example data';
export const KC_ESTIMATE_LABEL = 'estimate';

export const KC_LIVE: KcData = {
  period: 'last 30 days',
  liveForDays: 60,
  pipeline: { found: 52, reviewed: 36, accepted: 29, rejected: 7, waiting: 16, published: 24, acceptedWaitingToPublish: 5 },
  acceptance: { asIs: 15, minorEdits: 8, majorEdits: 6, adoptionPctOfReviewed: 64 },
  byJob: [
    { id: 'bootstrap', name: 'Bootstrap knowledge base', found: 4, note: 'Re-run for the new Facilities category', lastRun: '12 days ago', nextRun: 'On demand' },
    { id: 'create', name: 'Create new articles', found: 21, lastRun: 'Monday 02:00 (last week)', nextRun: 'Monday 02:00', schedule: 'Weekly' },
    { id: 'edit', name: 'Edit and refresh', found: 19, lastRun: 'Monday 02:00 (last week)', nextRun: 'Monday 02:00', schedule: 'Weekly' },
    { id: 'conflicts', name: 'Conflicts and duplicates', found: 8, clustersOpen: 8, lastRun: 'Today 02:00', nextRun: 'Tomorrow 02:00', schedule: 'Daily' },
  ],
  backlog: { duplicateOrConflictClusters: 8, needsReview: 5, expiringWithin7Days: 3, slaDays: 30 },
  deflection: { incidentsResolvedWithKcKnowledge: 312, changeVsPreviousPct: 9 },
  timeToTrustedKnowledgeDaysMedian: 6,
  securityQuality: { publishedItemsWithPersonalDataOrSecrets: 0 },
  rejectionReasons: [
    { reason: 'Already covered elsewhere', count: 3 },
    { reason: 'Not accurate', count: 2 },
    { reason: 'Too specific to one case', count: 1 },
    { reason: 'Out of scope', count: 1 },
  ],
  topRecommendations: [
    { kind: 'Edit', title: 'Update KB-204 for the new SSO sign-in', reason: '61 of 79 reopened requests came back on this article', citations: 79, impactHrsPerMonth: 12 },
    { kind: 'Create', title: 'VPN keeps dropping on hotel Wi-Fi', reason: 'Recurring issue with no article', citations: 64, impactHrsPerMonth: 9 },
    { kind: 'Conflict', title: 'Two articles disagree on MFA reset for lost phones', reason: 'Surfaced for the same question in 14 tickets', citations: 14, action: 'Merge' },
  ],
  scope: {
    inScope: [
      { id: 'it', name: 'IT help', articles: 186, autonomy: 'Level 0 Suggest' },
      { id: 'net', name: 'Network and VPN', articles: 41, autonomy: 'Level 0 Suggest' },
    ],
    notInScope: [{ id: 'assets', name: 'Assets and hardware', articles: 38 }],
    excluded: ['HR policies', 'Legal', 'Finance', 'Security'],
    externalSources: [
      { name: 'SharePoint · HR site', type: 'SharePoint', status: 'connected', lastSync: '2 hours ago', access: 'read-only' },
      { name: 'Confluence · IT runbooks', type: 'Confluence', status: 'syncing', lastSync: 'just now', access: 'read-only' },
      { name: 'Google Drive', type: 'Google Drive', status: 'not connected' },
      { name: 'vpn-setup-guide.pdf', type: 'PDF', status: 'connected', lastSync: 'uploaded 3 weeks ago', access: 'read-only' },
    ],
    lookbackMonths: 3,
    minTicketsPerTopic: 5,
    evidencePolicy: 'Two verified resolutions, or one Strong outcome with owner approval',
  },
  jobs: KC_JOB_DEFS,
  ledger: KC_LEDGER,
  replay: KC_REPLAY,
  workflows: KC_WORKFLOWS,
};

if (import.meta.env?.DEV) {
  const failed = kcInvariants(KC_LIVE);
  if (failed.length) throw new Error(`Knowledge Curator example data is inconsistent:\n- ${failed.join('\n- ')}`);
}
