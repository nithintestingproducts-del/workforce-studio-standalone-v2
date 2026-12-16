/** The shape of docs/rollout-v21/data/studio-content.json. Keep in step with it; the tests check the counts. */

export type NeedId = 'desk' | 'req' | 'asset' | 'flow' | 'ai' | 'dev' | 'kb';
export type WorkerId = 'wc' | 'tr' | 'sh' | 'hh' | 'kc' | 'mc' | 'aa' | 'if';
export type SetupStepId = 'jobs' | 'branding' | 'knowledge' | 'tools' | 'approvals' | 'handover';
export type SkillType = 'decides' | 'talks to a person' | 'acts in a tool' | 'knowledge' | 'brings in a person';

export type NeedOption = { app: string; recommended: boolean; note: string };

/** What a skill needs from an app. "Included" needs come with Freshservice; "options" needs are chosen once, at Studio level. */
export type Need = {
  id: NeedId;
  name: string;
  meaning: string;
  included: string | null;
  options: NeedOption[] | null;
  /** Needs that are set on a page of their own, not chosen as an app (Knowledge). */
  managedOn: string | null;
  /** The name skills use for the app while none is chosen yet. */
  placeholderApp: string | null;
};

export type Skill = {
  id: string;
  name: string;
  does: string;
  type: SkillType;
  tool: { app: string; action: string } | null;
  /**
   * Whether the person can change what this skill works with, from the skills sheet: `none` is read only (Freshservice's own tools),
   * `knowledge` lets them add knowledge, `tools` lets them add a tool. Absent means the skill is not in the sheet, so nothing is locked.
   */
  edit?: 'none' | 'knowledge' | 'tools';
  exampleRuns: number;
};

export type Job = {
  name: string;
  short: string;
  description: string;
  startsWith: string;
  addon: boolean;
  offByDefault: boolean;
  skills: Skill[];
};

export type KnowledgeItem = { name: string; count: number; selected: boolean };
export type KnowledgeGroup = { group: string; locked: boolean; items: KnowledgeItem[] };
export type KnowledgeSource = {
  app: string;
  name: string;
  unit: string;
  folders: KnowledgeGroup[];
  contentTypes: { name: string; on: boolean }[];
  /** Skill ids that read this source. */
  readBy: string[];
  respectPermissions: boolean;
  aiReady: number;
};

export type Worker = {
  id: WorkerId;
  name: string;
  initials: string;
  color: string;
  role: string;
  about: string;
  /** Jobs run in order. Knowledge Curator's do not. */
  sequential: boolean;
  setupSteps: SetupStepId[];
  trigger: { title: string; detail: string };
  handover: { team: string; when: string[] } | null;
  comingSoon: string[];
  jobs: Job[];
  knowledge: KnowledgeSource[];
  knowledgeSkillCandidates: string[];
};

export type AppGroupKind = 'fs' | 'need' | 'chat' | 'connector' | 'mcp';
export type AppGroup = {
  name: string;
  meaning: string;
  kind: AppGroupKind;
  apps: string[];
  /** Only this worker shows the group (Chat is Concierge's). */
  onlyFor: WorkerId | 'wc' | null;
  catalogExtras: string[];
};

export type CustomMcp = { name: string; address: string; owner: string; review: string };

export type StudioContent = { workers: Worker[]; needs: Need[]; appGroups: AppGroup[]; customMcp: CustomMcp[] };
