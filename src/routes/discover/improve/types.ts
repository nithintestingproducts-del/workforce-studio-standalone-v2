/** Who found a fix. `others` is every Digital Worker that is not one of these three. */
export type FinderId = 'aa' | 'if' | 'kc';
export type FinderFilter = 'all' | FinderId | 'others';
export type FixType = 'workflow' | 'connection' | 'skill' | 'article';
export type Status = 'new' | 'shadow' | 'approved' | 'dismissed' | 'archived';
export type SliceKind = 'wait' | 'work' | 'decision';
export type Change = 'new' | 'removed' | 'kept';

export type TimelineStep = { when: string; what: string; kind: string; who: string };
export type Slice = { label: string; minutes: number; kind: SliceKind };
export type FlowStep = { title: string; tool?: string; change?: Change };
export type Check = { title: string; result: string };

/** One fix, as the build's tables hold it. */
export type InsightRow = {
  id: string;
  worker: FinderId;
  pattern: string;
  service: string;
  short: string;
  fix: string;
  line: string;
  ticket: string;
  date: string;
  total: string;
  steps?: TimelineStep[];
  slices: Slice[];
  afterSlices?: Slice[];
  afterLabel?: string;
  after?: TimelineStep[];
  value: { requests: number; fte: [number, number]; before: string; after: string; measure?: string };
  /** Hours a request waits, today and with the fix. */
  wait: [number, number];
  workflow: { name: string; before: FlowStep[]; after: FlowStep[] };
  checks: Check[];
};

export type SkillSource = { id: string; name: string; kind: string; note: string };
export type SkillSpec = {
  worker: string;
  name: string;
  asks: string[];
  instructions: string;
  sources: SkillSource[];
  guardrails: { id: string; text: string }[];
  examples: { ask: string; reply: string; cite: string }[];
};

export type Scope = { id: string; name: string; what: string; have: boolean; needed: boolean };
export type ConnectionSpec = {
  app: string;
  account: string;
  status: { ok: boolean; text: string };
  scopes: Scope[];
  unlocks: string[];
};
