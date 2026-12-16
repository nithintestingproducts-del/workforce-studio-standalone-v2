/** Knowledge Curator (KC) Live: data shape and the view models the hook returns. No logic here. */

export type KcPeriod = '7' | '30' | '90';
export type KcJobId = 'bootstrap' | 'create' | 'edit' | 'conflicts';
/** Every job produces proposals ("found"). */
export type KcFoundJobId = KcJobId;
export type KcStatus = 'waiting' | 'accepted' | 'dismissed' | 'published' | 'expired';
export type KcRecommendationKind = 'Merge' | 'Split' | 'Update' | 'Retire';
export type KcEditClass = 'asIs' | 'minor' | 'major';
export type KcRejectionReason =
  | 'Already covered elsewhere' | 'Not accurate' | 'Too specific to one case' | 'Out of scope' | 'Other';

/** One proposal KC made in the last 30 days. */
export type KcLedgerRow = {
  id: string;
  job: KcFoundJobId;
  article: string;
  status: KcStatus;
  /** 0 to 29. 0 is today. */
  daysAgo: number;
  /** Source tickets behind the proposal. */
  evidence: number;
  approvedBy?: string;
  /** Why it was dismissed. */
  reason?: KcRejectionReason;
  /** Conflicts findings only. */
  recommendation?: KcRecommendationKind;
  /** Accepted and published rows only. */
  edit?: KcEditClass;
  /** Waiting rows only: days left before the proposal expires. */
  expiresInDays?: number;
  needsReview?: boolean;
};

/* ---------- the data (one mock) ---------- */
export type KcPipeline = {
  found: number; reviewed: number; accepted: number; rejected: number;
  waiting: number; published: number; acceptedWaitingToPublish: number;
};
export type KcAcceptance = { asIs: number; minorEdits: number; majorEdits: number; adoptionPctOfReviewed: number };
export type KcReasonRow = { reason: KcRejectionReason; count: number };
export type KcByJob = {
  id: KcJobId;
  name: string;
  /** Proposals found. */
  found?: number;
  clustersOpen?: number;
  note?: string;
  lastRun: string;
  nextRun: string;
  schedule?: string;
};
export type KcBacklog = { duplicateOrConflictClusters: number; needsReview: number; expiringWithin7Days: number; slaDays: number };
export type KcDeflectionData = { incidentsResolvedWithKcKnowledge: number; changeVsPreviousPct: number };
export type KcRecommendationData = {
  kind: 'Edit' | 'Create' | 'Conflict'; title: string; reason: string; citations: number;
  impactHrsPerMonth?: number; action?: KcRecommendationKind;
};
export type KcCollection = { id: string; name: string; articles: number };
export type KcExternalSource = {
  name: string; type: string; status: 'connected' | 'syncing' | 'failed' | 'not connected';
  lastSync?: string; access?: 'read-only';
};
export type KcScope = {
  inScope: (KcCollection & { autonomy: string })[];
  notInScope: KcCollection[];
  excluded: string[];
  externalSources: KcExternalSource[];
  lookbackMonths: number; minTicketsPerTopic: number; evidencePolicy: string;
};
export type KcReplayDraft = { id: string; article: string; job: 'create' | 'edit'; evidence: number; why: string };
export type KcReplayFinding = { id: string; cluster: string; recommendation: KcRecommendationKind; evidence: number };
export type KcReplay = {
  windowLabel: string; ticketsAnalysed: number; topicsFound: number;
  totals: { newDrafts: number; refreshes: number; findings: number };
  drafts: KcReplayDraft[]; findings: KcReplayFinding[];
  estimateLabel: string; safetyNote: string;
};
export type KcPermissionRow = { job: KcJobId; detectsAndDrafts: string; needsApproval: string; neverAllowed: string };
export type KcAutonomyLevel = { level: 0 | 1 | 2; name: string; available: boolean };
export type KcWorkflows = {
  permissions: KcPermissionRow[];
  autonomyLevels: KcAutonomyLevel[];
  neverList: string[];
  approvalWorkflow: string;
  bulkPublish: { enabled: boolean; confirmation: string };
  identity: { name: string; role: string; nonHuman: boolean };
  openProposalCap: { perOwner: number };
  expirySlaDays: number;
  notifications: { agentPortal: boolean; slack: boolean; teams: boolean };
  guardrails: { id: string; name: string }[];
};
export type KcJobDef = {
  id: KcJobId; number: number; name: string; plainDescription: string; trigger: string;
  schedule: string; scheduleNote?: string; runNow: boolean;
  /** "draft article", "refresh suggestion": singular and plural nouns for this job's output. */
  outputNoun: { one: string; many: string };
};
export type KcData = {
  period: string;
  liveForDays: number;
  pipeline: KcPipeline;
  acceptance: KcAcceptance;
  byJob: KcByJob[];
  backlog: KcBacklog;
  deflection: KcDeflectionData;
  timeToTrustedKnowledgeDaysMedian: number;
  securityQuality: { publishedItemsWithPersonalDataOrSecrets: number };
  rejectionReasons: KcReasonRow[];
  topRecommendations: KcRecommendationData[];
  scope: KcScope;
  jobs: KcJobDef[];
  ledger: KcLedgerRow[];
  replay: KcReplay;
  workflows: KcWorkflows;
};

/** The flow counts the period scaler touches. */
export type KcCounts = {
  pipeline: KcPipeline;
  acceptance: KcAcceptance;
  byJob: Record<KcFoundJobId, number>;
  rejectionReasons: KcReasonRow[];
  deflectionIncidents: number;
};

/* ---------- view models (what the hook returns) ---------- */
export type KcStat = { id: string; label: string; value: number; sub: string };
export type KcPipelineView = {
  found: number; reviewed: number; accepted: number; rejected: number;
  published: number; waiting: number; acceptedWaiting: number;
  /** The strip, in order: found, reviewed, accepted, published, waiting. */
  stats: KcStat[];
};
export type KcJobView = KcJobDef & {
  /** This period's count. */
  count: number;
  /** "21 new article drafts" */
  output: string;
  note?: string;
  lastRun: string;
  nextRun: string;
  mode: 'Suggest only';
};
export type KcQueueView = {
  waiting: number;
  expiringSoon: number;
  adoptionPct: number;
  adoptionLabel: string;
  slaDays: number;
  dismissedTotal: number;
  dismissed: KcReasonRow[];
};
export type KcDeflectionView = {
  incidents: number;
  label: string;
  /** "estimate" */
  estimate: string;
  changePct: number | null;
  changeLabel: string | null;
  medianDays: number;
  medianLabel: string;
};
export type KcTrendWeek = { id: string; label: string; found: number; /** 0 to 100 against the biggest week. */ heightPct: number };
export type KcTrendView = {
  label: string;
  total: number;
  /** Newest first (this week, 1 week ago, ...). */
  weeks: KcTrendWeek[];
  /** Oldest first, for left-to-right charts. */
  chronological: KcTrendWeek[];
};
export type KcRecommendationView = KcRecommendationData & {
  id: string; citationsLabel: string; impactLabel: string | null;
};
export type KcScopeView = {
  inScope: { id: string; name: string; articles: number; autonomy: string; autonomyLabel: string }[];
  /** `on` is the seed: off. */
  notInScope: { id: string; name: string; articles: number; on: boolean }[];
  inScopeArticles: number;
  onCount: number;
  excluded: string[];
  externalSources: (KcExternalSource & { statusLabel: string; lastSyncLabel: string; accessLabel: string })[];
  lookbackMonths: number;
  lookbackLabel: string;
  minTicketsPerTopic: number;
  minTicketsLabel: string;
  evidencePolicy: string;
};
export type KcAuthorityView = {
  levels: (KcAutonomyLevel & { label: string })[];
  permissions: (KcPermissionRow & { jobNumber: number; jobName: string })[];
  neverList: string[];
  approvalWorkflow: string;
  bulkPublish: { enabled: boolean; confirmation: string };
  identity: { name: string; role: string; nonHuman: boolean };
  openProposalCap: { perOwner: number; label: string };
  expirySlaDays: number;
  expiryLabel: string;
  notifications: { agentPortal: boolean; slack: boolean; teams: boolean };
  guardrails: { id: string; name: string }[];
};
export type KcReplayView = Omit<KcReplay, 'drafts' | 'findings'> & {
  drafts: (KcReplayDraft & { jobLabel: string })[];
  findings: KcReplayFinding[];
  shownNote: string;
};
export type KcLedgerRowView = KcLedgerRow & {
  jobLabel: string; statusLabel: string; whenLabel: string; evidenceLabel: string; detail: string; approvedByLabel: string;
};
export type KcFilterOption<T extends string> = { id: T | 'all'; label: string; count: number };
export type KcLedgerFilter = { job?: KcJobId | 'all'; status?: KcStatus | 'all' };
export type KcLedgerFilters = {
  jobs: KcFilterOption<KcJobId>[];
  statuses: KcFilterOption<KcStatus>[];
  apply: (filter: KcLedgerFilter) => KcLedgerRowView[];
};
export type KcBulkPublishView = {
  enabled: boolean;
  confirmation: string;
  count: number;
  articles: { id: string; article: string; jobLabel: string; approvedBy: string; evidence: number; editLabel: string }[];
};
export type KcPeriodMeta = {
  key: KcPeriod; label: string; short: string; compare: string; days: number;
  comparisonAvailable: boolean;
  ledgerLabel: string;
  snapshotNote: string;
};
export type KcLive = {
  example: { label: string; estimate: string };
  periodMeta: KcPeriodMeta;
  pipeline: KcPipelineView;
  jobs: KcJobView[];
  queue: KcQueueView;
  deflection: KcDeflectionView;
  trend: KcTrendView;
  recommendations: KcRecommendationView[];
  scope: KcScopeView;
  authority: KcAuthorityView;
  replay: KcReplayView;
  ledger: KcLedgerRowView[];
  ledgerFilters: KcLedgerFilters;
  bulkPublish: KcBulkPublishView;
};
