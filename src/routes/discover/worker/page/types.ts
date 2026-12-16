export type WorkerKind = 'concierge' | 'curator';
export type Stage = 'setup' | 'firstWeek' | 'live';
export type StepId = 'know' | 'apps' | 'id' | 'hand' | 'auth' | 'sim' | 'aud' | 'chan' | 'scope' | 'approve' | 'evidence';
export type TabId = 'overview' | 'jobs' | 'know' | 'flow' | 'sim' | 'deploy' | 'logs';
export type ActionMode = 'ask' | 'auto' | 'person';
export type Period = '7' | '30' | '90';

export type Step = {
  id: StepId;
  title: string;
  why: string;
  without: string;
  required: boolean;
  tab: TabId;
};

export type AppDef = {
  id: string;
  name: string;
  purpose: string;
  letter: string;
};

export type Workflow = {
  id: string;
  name: string;
  category: string;
  apps: string[];
  steps: string[];
  actions: { label: string; default: ActionMode }[];
  requestsPerMonth: number;
  minutesEach: number;
  summary: string;
};

export type WorkerProfile = {
  kind: WorkerKind;
  name: string;
  role: string;
  steps: Step[];
  jobs: { title: string; body: string; gives: string; grows: string; included: boolean; live: string; sim: string }[];
  learn: { id: string; title: string; meta: string; body: string }[];
  knowledge: { id: string; name: string; collections: { id: string; name: string; articles: number; sensitive?: boolean }[] }[];
  connectors: { id: string; name: string; letter: string }[];
  apps: AppDef[];
  workflows: Workflow[];
  categories: { id: string; label: string }[];
  /** Collection switches seeded for this worker. Omit to use the shared Concierge seed. */
  kn?: Record<string, boolean>;
  flowTitle: string;
  flowLead: string;
  scopeTitle?: string;
  scopeBody?: string;
  hasDeploy: boolean;
  logs: { mark: string; who: string; title: string; outcome: string; tone: 'ok' | 'b' | 'w'; filter: string; when: string; conversationId?: string }[];
  suggestions: { id: string; area: string; title: string; evidence: string; hours: number; outcome: string; action: string }[];
  topics: { name: string; conversations: number; solvedPct: number; trend: string; noAnswer?: boolean }[];
  handoff: string;
};
