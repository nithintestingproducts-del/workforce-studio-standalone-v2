import type { Period } from '../../worker/page/types';

export type { Period };

/** `notStarted` before launch, `live` once a worker has started. Derived from `home.mode`. */
export type CrewState = 'notStarted' | 'live';
export type OverviewPhase = 'firstWeek' | 'established';

export type StepId = 'apps' | 'lib' | 'hand' | 'kc' | 'tr' | 'conc';
export type AppId = 'fs' | 'id' | 'wd' | 'm365' | 'intune' | 'sp' | 'cf';
export type NudgeId = 'wd' | 'hr' | 'auto' | 'kb';
export type WorkerId = 'conc' | 'tr' | 'kc';
export type PresetId = 'notStarted' | 'partial' | 'firstWeek' | 'live' | 'issue';

export type SetupStepDef = {
  id: StepId;
  title: string;
  why: string;
  /** `page` opens a shared page, `worker` opens that worker's setup. */
  kind: 'page' | 'worker';
  target: string;
};

export type AppDef = {
  id: AppId;
  name: string;
  /** What the app is for. Shown once connected, and always for core apps. */
  purpose: string;
  /** What connecting it adds. Shown while it is not connected. */
  unlocks: string;
  core: boolean;
  /** Hours a month it would add. Only for apps that unlock workflows. */
  hours?: number;
  /** Workflows that wait for this app until it is connected. */
  workflows: string[];
  /** Logo key in worker/page/marks.tsx, when one exists. */
  logo?: string;
};

export type NudgeDef = {
  id: NudgeId;
  title: string;
  why: string;
  hours: number;
  cta: string;
  area: string;
};

export type HelpArticle = {
  id: number;
  title: string;
  kind: 'book' | 'vid';
  length: string;
  blurb: string;
};

/** Copy only. Hours and cost come from lib/roi and the saved assumptions. */
export type CrewResultDef = {
  id: WorkerId;
  name: string;
  volume: string;
  quality: string;
};

export type IssueDef = {
  app: AppId;
  appName: string;
  ago: string;
  worker: WorkerId;
  workerName: string;
  /** What still works, finishing "{Worker} still ...". */
  stillWorks: string;
  /** What does not, finishing ", but ...". */
  broken: string;
};

/** The `overview` slice held by DiscoverShell. */
export type OverviewState = {
  phase: OverviewPhase;
  steps: Record<StepId, boolean>;
  apps: Record<AppId, boolean>;
  busyApp: AppId | null;
  period: Period;
  nudged: Record<NudgeId, boolean>;
  issue: AppId | null;
  /** Workflows that were waiting for an app and now run. */
  unblocked: Record<string, boolean>;
};

export type OverviewAction =
  | { type: 'completeStep'; id: StepId }
  | { type: 'undoStep'; id: StepId }
  | { type: 'connectStart'; id: AppId }
  | { type: 'connectDone'; id: AppId }
  | { type: 'actNudge'; id: NudgeId }
  | { type: 'undoNudge'; id: NudgeId }
  | { type: 'reconnect' }
  | { type: 'start' }
  | { type: 'setPeriod'; period: Period }
  | { type: 'applyPreset'; preset: PresetId };
