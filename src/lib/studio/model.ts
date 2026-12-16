import { LIVE_WAITING } from './example';
import { assistCapabilityById, assistSkillInfo, assistWorkersOf } from './assist';
import { allSkills, choosableNeeds, jobKey, jobOf, needById, OPTIONAL_WORKERS, skillNeed, workerById, workers } from './content';
import type { GoalId } from './goals';
import { connectedFlowApps, connectedKnowledge, initialSources, newSource, initialFiles, type KnowledgeFile } from './knowledge';
import { defaultSettingsAll, sameSettings, type WorkerSettings } from './settings';
import { workerHasConnectors, workerHasKnowledge } from './routes';
import type { KnowledgeSource, Need, NeedId, SetupStepId, Skill, WorkerId } from './types';
import { teamOf, USE_CASE_ORDER, USE_CASES, WORKER_ORDER, type UseCaseId } from './usecases';
import { rulesComplete, sameRules, type AudienceRule, type RuleOutcome } from './rules';
import type { VersionEdit, WorkerConfig, WorkerVersion } from './versions';

/** Everything the person decides. The rest is derived from this and the content. */
export type StudioState = {
  /** Need id to the app chosen for it, for the needs that have options. */
  chosen: Partial<Record<NeedId, string>>;
  /** Setup steps the person has confirmed ("Looks right"), per worker. `tools` is derived, never stored. */
  stepsDone: Partial<Record<WorkerId, Partial<Record<SetupStepId, boolean>>>>;
  /** Workers marked ready. */
  ready: Partial<Record<WorkerId, boolean>>;
  /** Switches the person has flipped on jobs, by job key. Without one, a job follows its `offByDefault`. */
  jobOn: Record<string, boolean>;
  /** Apps added from a group's catalog, by group name. For People and Devices these become options for the need. */
  addedApps: Record<string, string[]>;
  /** Chat apps (Slack, Teams, added ones) that are connected. */
  chatConnected: Record<string, boolean>;
  /** What each worker may use inside a connector, as `worker:app` to item ids. A key that is absent means the connector's starting list. */
  connectorPicks: Record<string, string[]>;
  /** Whether a worker has a connected connector switched on, as `worker:app`. A key that is absent means it is on. */
  connectorOn: Record<string, boolean>;
  /** Skills the person switched off, by skill id. A skill is on unless it is here. */
  skillOff: Record<string, boolean>;
  /** An action chosen for one skill, instead of the one it ships with. */
  skillAction: Record<string, string>;
  /** The goal picked on the Overview, or null before one is. */
  goal: GoalId | null;
  /** Human assist: the capabilities turned on for agents, per worker. A worker is on once it has any. */
  assist: Partial<Record<WorkerId, string[]>>;
  /** Human assist switched on for the human agents themselves, by capability id. Separate from the workers. */
  assistAgents: string[];
  /** The person tried the workers in Test it and said "Looks good". Go live recommends it, never requires it. */
  tested: boolean;
  /** The person looked over "Review your worker setup" and said it looks good. Test it waits for this. */
  reviewed: boolean;
  /** Each worker's knowledge sources, with the folders, content types and skills chosen. Starts from the content. */
  sources: Record<WorkerId, KnowledgeSource[]>;
  /** Knowledge Curator only: the folders chosen in each Freshservice workspace besides IT Support (which lives on the source), as `category:folder` keys. */
  kcSpaces: Record<string, string[]>;
  /** Where employees reach Concierge. At least one must be on to deploy. Portal is on to start with. */
  channels: Record<ChannelId, boolean>;
  /** Third-party apps the person connected in setup, on top of what Freshservice ships. */
  connected: string[];
  /** What the person chose to automate on the Overview, or null before they choose. It decides the team and the questions. */
  useCases: UseCaseId[] | null;
  /** The workers that have actually been deployed. A worker is live only when it is here and still ready, never just because something else went live. */
  liveWorkers: WorkerId[];
  /** What was live at the last deploy (workers and channels), so Deploy can tell when there are changes still to deploy. */
  deployedConfig: string | null;
  /** When the last deploy went through (ms since epoch). Shown as "Deployed today at 14:32". Null or missing before the first one. */
  deployedAt?: number | null;
  /** The choices that have been deployed, so the Overview can show them as live. */
  liveUseCases: UseCaseId[];
  /** Workforce Studio is switched off: what was live is taken down and kept here, so switching it back on brings it back. */
  paused?: { liveWorkers: WorkerId[]; deployed: boolean; deployedConfig: string | null; deployedAt?: number | null; liveUseCases: UseCaseId[] } | null;
  /** Who approves knowledge drafts, for the choices that include Knowledge Curator. */
  approver: string;
  /** Workers the person is not deploying yet. They stay set up and can be started later; they never block a deploy. */
  deferred: Partial<Record<WorkerId, boolean>>;
  /** Workers whose Deploy switch the person has set themselves. Until then a worker that becomes ready starts switched off. */
  deployChosen?: Partial<Record<WorkerId, true>>;
  /** How each channel is set up: where it goes, and whether everyone gets it or a pilot group first. */
  channelSettings: Record<SetupChannel, ChannelSetup>;
  /** When the team answers handovers: `always`, `work` (Mon to Fri, 9 to 18) or `custom` with its own hours. */
  supportHours: { mode: string; from: string; to: string; days: string };
  /** True once the Studio has deployed everything that was ready. */
  deployed: boolean;
  /** Each worker's saved settings (handover, approvals, behaviour). Starts from the defaults. */
  settings: Record<WorkerId, WorkerSettings>;
  /** What the person is editing on Settings. Starts equal to `settings`; Save copies it over, Discard resets it. */
  settingsDraft: Record<WorkerId, WorkerSettings>;
  /** Workers whose settings have been saved at least once. This is what completes the Approvals and Handover setup steps. */
  settingsSaved: Partial<Record<WorkerId, boolean>>;
  /** Each live worker's published versions, oldest first. The last one is what employees get; edits since then are a draft. */
  versions: Partial<Record<WorkerId, WorkerVersion[]>>;
  /** The audit log of each live worker's draft: every edit since the last publish, oldest first. */
  edits: Partial<Record<WorkerId, VersionEdit[]>>;
  /**
   * Before a worker first goes live, the moment its builder says "I'm done configuring": when, by whom, and what it was set to then.
   * Deploy takes the worker as it was marked done; later edits wait until it is marked done again. Only Ticket Resolver asks for it for now.
   */
  markedDone?: Partial<Record<WorkerId, { at: number; by: string; config: WorkerConfig }>>;
  /** The files each worker reads, added from Add knowledge. */
  files: Record<WorkerId, KnowledgeFile[]>;
  /** The documents a worker reads in a connected app, by `${worker}:${app}`. Connecting an app chooses nothing. */
  docPicks: Record<string, string[]>;
  /** Files a worker has but is not reading: unticked in the Files picker. A file added later reads by default. */
  filesOff: Record<string, string[]>;
};

export type ChannelId = 'slack' | 'teams' | 'portal' | 'email';
export type SetupChannel = 'slack' | 'teams' | 'portal';
export type ChannelAudience = 'everyone' | 'pilot' | 'rules';
/**
 * `where` is the workspace, team or portal. A pilot goes to `people` first, in a private channel (Slack and Teams) named `pilotChannel`.
 * Custom conditions (`rules`) decide by requester property, first match wins, and `otherwise` covers everyone else.
 */
export type ChannelSetup = { where: string; audience: ChannelAudience | null; people: string[]; pilotChannel: string; rules: AudienceRule[]; otherwise: RuleOutcome };
// The portal is on from the start and already reaches every employee, so it starts as everyone. Slack and Teams start empty and ask.
export const defaultChannelSettings = (): Record<SetupChannel, ChannelSetup> => ({
  slack: { where: '', audience: null, people: [], pilotChannel: '#it-help-pilot', rules: [], otherwise: { kind: 'concierge' } },
  teams: { where: '', audience: null, people: [], pilotChannel: 'IT Help pilot', rules: [], otherwise: { kind: 'concierge' } },
  portal: { where: 'Employee portal', audience: 'everyone', people: [], pilotChannel: '', rules: [], otherwise: { kind: 'concierge' } },
});

/** A channel can deploy once it knows where, and who: everyone, at least one person in the pilot, or complete rules. */
export const channelComplete = (s: ChannelSetup) =>
  Boolean(s.where) && (s.audience === 'everyone' || (s.audience === 'pilot' && s.people.length > 0) || (s.audience === 'rules' && rulesComplete(s.rules)));

/** True while a channel's open panel still matches what was saved, so there is nothing to save. */
export const sameSetup = (a: ChannelSetup, b: ChannelSetup) =>
  a.where === b.where && a.audience === b.audience && a.pilotChannel === b.pilotChannel
  && a.people.length === b.people.length && a.people.every((p) => b.people.includes(p))
  && sameRules(a.rules, b.rules, a.otherwise, b.otherwise);

/** The workers that ask their builder to mark them done before they count as ready. */
export const ASKS_DONE: readonly WorkerId[] = ['wc', 'tr', 'sh', 'hh'];

/**
 * Whether a worker may count as ready as far as "done configuring" goes: it was marked done, it does not ask for it, or it is (or was) live
 * and only held back. Every path that makes a worker ready checks this, so finishing the steps alone never switches it on for Deploy.
 */
export const doneOrExempt = (state: Pick<StudioState, 'markedDone' | 'liveWorkers' | 'deferred'>, worker: WorkerId): boolean =>
  !ASKS_DONE.includes(worker) || Boolean(state.markedDone?.[worker]) || state.liveWorkers.includes(worker) || Boolean(state.deferred?.[worker]);

export const initialState = (): StudioState => ({ chosen: {}, stepsDone: {}, ready: {}, jobOn: {}, addedApps: {}, chatConnected: {}, connectorPicks: {}, connectorOn: {}, skillOff: {}, skillAction: {}, goal: null, assist: {}, assistAgents: [], tested: false, reviewed: false, sources: initialSources(), kcSpaces: {}, channels: { slack: false, teams: false, portal: true, email: false }, connected: [], useCases: null, liveUseCases: [], liveWorkers: [], deployedConfig: null, approver: 'Knowledge managers', deferred: {}, channelSettings: defaultChannelSettings(), supportHours: { mode: 'always', from: '09:00', to: '18:00', days: 'Mon to Fri' }, deployed: false, settings: defaultSettingsAll(), settingsDraft: defaultSettingsAll(), settingsSaved: {}, versions: {}, edits: {}, markedDone: {}, files: initialFiles(), docPicks: {}, filesOff: {} });

/* ---- Apps and needs ---------------------------------------------------- */

/** The app that fills a need right now, or null while it is still waiting for a choice. */
export function appFor(state: StudioState, need: Need): string | null {
  if (need.included) return need.included;
  if (need.managedOn) return need.managedOn;
  return state.chosen[need.id] ?? null;
}

export const needFilled = (state: StudioState, need: Need) => appFor(state, need) !== null;

/** Needs with options that still have no app. This is the "n to choose" badge. */
export const needsToChoose = (state: StudioState): Need[] => choosableNeeds.filter((need) => !state.chosen[need.id]);

/* ---- Jobs -------------------------------------------------------------- */

export const jobIsOn = (state: StudioState, worker: WorkerId, index: number): boolean => {
  if (jobOf(worker, index).addon) return (state.assist[worker]?.length ?? 0) > 0;
  const set = state.jobOn[jobKey(worker, index)];
  return set ?? !jobOf(worker, index).offByDefault;
};

/** The needs a job asks for that no app fills yet, in the order its skills appear. */
export function missingNeeds(state: StudioState, worker: WorkerId, index: number): Need[] {
  const out: Need[] = [];
  for (const skill of jobOf(worker, index).skills) {
    const need = skillNeed(skill);
    if (need && !needFilled(state, need) && !out.includes(need)) out.push(need);
  }
  return out;
}

export type JobStatus = { kind: 'ready' } | { kind: 'off' } | { kind: 'waiting'; need: Need };

export function jobStatus(state: StudioState, worker: WorkerId, index: number): JobStatus {
  if (!jobIsOn(state, worker, index)) return { kind: 'off' };
  const missing = missingNeeds(state, worker, index)[0];
  return missing ? { kind: 'waiting', need: missing } : { kind: 'ready' };
}

/** Indexes of the jobs that are on and waiting for an app. */
export const waitingJobs = (state: StudioState, worker: WorkerId): number[] =>
  workerById(worker).jobs.flatMap((_, index) => (jobStatus(state, worker, index).kind === 'waiting' ? [index] : []));

/** Needs a worker's switched-on jobs ask for that have options. These are what its Tools step is about. */
export function workerChoices(state: StudioState, worker: WorkerId): Need[] {
  const out: Need[] = [];
  workerById(worker).jobs.forEach((job, index) => {
    if (!jobIsOn(state, worker, index)) return;
    for (const skill of job.skills) {
      const need = skillNeed(skill);
      if (need?.options && !out.includes(need)) out.push(need);
    }
  });
  return out;
}

/* ---- Workers ----------------------------------------------------------- */

export type StepKey = SetupStepId | 'markReady';

/** A worker's steps in order, ending with Mark ready. */
// "Ready" is not a step: a worker is ready the moment its setup steps are done, so nothing is left to press.
export const workerSteps = (worker: WorkerId): StepKey[] => [...workerById(worker).setupSteps];

export function stepDone(state: StudioState, worker: WorkerId, step: StepKey): boolean {
  if (step === 'markReady') return Boolean(state.ready[worker]);
  // Tools are included with Freshservice. Connecting a third-party app is optional, so this step never blocks.
  if (step === 'tools') return true;
  // Saving a worker's Settings counts for the steps that live there: Approvals, Branding and Handover.
  if ((step === 'approvals' || step === 'branding' || step === 'handover') && state.settingsSaved[worker]) return true;
  return Boolean(state.stepsDone[worker]?.[step]);
}

/* ---- Settings ------------------------------------------------------------ */

/** True while the draft differs from what was last saved. */
export const settingsDirty = (state: StudioState, worker: WorkerId): boolean => !sameSettings(state.settings[worker], state.settingsDraft[worker]);

export function workerProgress(state: StudioState, worker: WorkerId): { done: number; total: number } {
  const steps = workerSteps(worker);
  return { done: steps.filter((step) => stepDone(state, worker, step)).length, total: steps.length };
}

/**
 * Mark ready needs every other step done. A job waiting on a third-party app no longer blocks it:
 * the workers run on what Freshservice ships, and connecting an app only lets them do more.
 */
export function canMarkReady(state: StudioState, worker: WorkerId): boolean {
  return workerSteps(worker).filter((step) => step !== 'markReady').every((step) => stepDone(state, worker, step));
}

export type WorkerStatus = 'setting-up' | 'ready' | 'live';

/** True once this worker itself has been deployed. Another worker going live does not make it so. */
export const workerLive = (state: StudioState, worker: WorkerId): boolean => state.liveWorkers.includes(worker) && Boolean(state.ready[worker]);
export function workerStatus(state: StudioState, worker: WorkerId): WorkerStatus {
  if (workerLive(state, worker)) return 'live';
  return state.ready[worker] ? 'ready' : 'setting-up';
}

/** The first step that is not done, so the Overview can open it. Null when everything, including Mark ready, is done. */
export const currentStep = (state: StudioState, worker: WorkerId): StepKey | null =>
  workerSteps(worker).find((step) => !stepDone(state, worker, step)) ?? null;

/* ---- The Studio -------------------------------------------------------- */

export const requiredWorkers: WorkerId[] = workers.filter((worker) => !OPTIONAL_WORKERS.includes(worker.id)).map((worker) => worker.id);

export type StudioStepId = 'tools' | 'workers' | 'deploy';
export type StudioStep = { id: StudioStepId; done: boolean };

export const readyWorkerCount = (state: StudioState) => requiredWorkers.filter((id) => state.ready[id]).length;

/** The choices that are live: every worker one needs has been deployed and is still ready. A held-back worker keeps its choice off the list. */
export const liveChoices = (state: StudioState): UseCaseId[] => USE_CASE_ORDER.filter((id) => USE_CASES[id].workers.every((worker) => workerLive(state, worker)));

/** The workers the chosen use cases need. Without a choice, the four that ship ready. */
export const studioTeam = (state: StudioState): WorkerId[] => (state.useCases ? teamOf(state.useCases) : requiredWorkers);

/** The workers this deploy actually starts. A deferred worker is set up, just not going live yet. Concierge always goes: it is the front door. */
export const deployingWorkers = (state: StudioState): WorkerId[] => studioTeam(state).filter((id) => id === 'wc' || !state.deferred[id]);

/* ---- Concierge's Deploy page: the whole release in one place ------------------------------------ */

/** The workers that only act on what Concierge passes them. They need Concierge live to get any work. */
export const SPECIALISTS: readonly WorkerId[] = ['tr', 'sh', 'hh'];

/**
 * The workers switched on for the next deploy: ready and not held back, in reading order.
 * Concierge goes whenever a specialist goes, because it is how requests reach them.
 */
export function deploySelection(state: StudioState): WorkerId[] {
  // Knowledge Curator and Automation Architect go live on their own, from their Overview, so the crew's Deploy never includes them.
  // Concierge is the front door: once it is set up it is always in the deploy. The workers under it are the ones that can be left out.
  const on = (id: WorkerId) => id !== 'kc' && id !== 'aa' && id !== 'if' && Boolean(state.ready[id]) && (id === 'wc' || !state.deferred[id]);
  const front = SPECIALISTS.some((id) => on(id)) && Boolean(state.ready.wc);
  return WORKER_ORDER.filter((id) => (id === 'wc' ? on('wc') || front : SPECIALISTS.includes(id) ? on(id) && Boolean(state.ready.wc) : on(id)));
}

/** Why Deploy is off, in a few words, or null when it can go. */
export function deployBlocker(state: StudioState): string | null {
  const set = deploySelection(state);
  if (!set.length) return 'Turn on at least one worker';
  if (set.includes('wc')) {
    // Concierge only hands work on: it cannot be the whole release, one of the workers under it has to go live with it.
    if (!set.some((id) => SPECIALISTS.includes(id))) return 'Turn on at least one worker under Concierge';
    if (channelsOn(state).length === 0) return 'Choose where employees ask';
    if (!channelsComplete(state)) return 'Finish setting up a channel';
  }
  return null;
}

/** Where a readiness item takes you: a step of the Deploy page (optionally one channel's setup), or a worker's own setup. */
export type DeployIssueTarget = { kind: 'step'; step: 1 | 2; channel?: SetupChannel } | { kind: 'worker'; worker: WorkerId };
/** What an issue is about, so the list can show it: a worker's icon, a channel's logo, or the workers or channels as a group. */
export type DeployIssueSubject = { kind: 'worker'; id: WorkerId } | { kind: 'channel'; id: SetupChannel } | { kind: 'workers' } | { kind: 'channels' };
export type DeployIssue = { key: string; text: string; /** One quiet line under the text: why, or how much is left. */ hint: string; fix: string; target: DeployIssueTarget; subject: DeployIssueSubject };
const CHANNEL_NAME: Record<SetupChannel, string> = { slack: 'Slack', teams: 'Teams', portal: 'Portal' };

/**
 * Everything that stands between you and Deploy, all at once and each with the way to fix it. The same checks as
 * `deployBlocker`, which only names the first, so the readiness line can say "2 things left" and link to each.
 */
export function deployIssues(state: StudioState): DeployIssue[] {
  const issues: DeployIssue[] = [];
  const set = deploySelection(state);
  const left = (id: WorkerId) => { const { done, total } = workerProgress(state, id); const n = Math.max(1, total - done); return n === 1 ? 'One step left' : `${n} steps left`; };
  if (!state.ready.wc) issues.push({ key: 'wc', text: 'Finish setting up Concierge', hint: left('wc'), fix: 'Continue', target: { kind: 'worker', worker: 'wc' }, subject: { kind: 'worker', id: 'wc' } });
  if (!set.some((id) => SPECIALISTS.includes(id))) {
    const readyOne = SPECIALISTS.some((id) => state.ready[id]);
    const firstUnready = SPECIALISTS.find((id) => !state.ready[id]);
    issues.push(readyOne || !firstUnready
      ? { key: 'workers', text: 'Turn on a worker under Concierge', hint: 'Concierge hands requests to them', fix: 'Choose workers', target: { kind: 'step', step: 1 }, subject: { kind: 'workers' } }
      : { key: 'workers', text: `Finish setting up ${workerById(firstUnready).name}`, hint: left(firstUnready), fix: 'Continue', target: { kind: 'worker', worker: firstUnready }, subject: { kind: 'worker', id: firstUnready } });
  }
  const on = channelsOn(state).filter((id): id is SetupChannel => id !== 'email');
  if (!on.length) issues.push({ key: 'channels', text: 'Choose where employees ask', hint: 'Turn on at least one channel', fix: 'Choose channels', target: { kind: 'step', step: 2 }, subject: { kind: 'channels' } });
  for (const id of on) if (!channelComplete(state.channelSettings[id])) issues.push({ key: `ch-${id}`, text: `Finish setting up ${CHANNEL_NAME[id]}`, hint: state.channelSettings[id].where ? 'Choose who can ask' : 'Choose where it runs', fix: 'Open', target: { kind: 'step', step: 2, channel: id }, subject: { kind: 'channel', id } });
  return issues;
}

/** A fingerprint of what a deploy puts live: the workers, and each channel that is on with its settings. */
export function deployConfigKey(state: StudioState, workers: readonly WorkerId[]): string {
  const channels = (['slack', 'teams', 'portal'] as SetupChannel[]).filter((id) => state.channels[id]).map((id) => [id, state.channelSettings[id]]);
  return JSON.stringify({ workers: [...workers].sort(), channels: workers.includes('wc') ? channels : [] });
}

/** True when what is switched on now differs from what was deployed. */
export const hasUndeployedChanges = (state: StudioState) =>
  state.deployedConfig !== null && deployConfigKey(state, deploySelection(state)) !== state.deployedConfig;

/** Only a team that talks to employees needs somewhere to be reached. Knowledge Curator works on its own. */
export const needsChannels = (state: StudioState) => studioTeam(state).includes('wc');

export const channelsOn = (state: StudioState) => (Object.keys(state.channels) as ChannelId[]).filter((id) => state.channels[id]);

/** Every channel that is on and set up in setup is complete. Email has no setup. */
export const channelsComplete = (state: StudioState) =>
  channelsOn(state).every((id) => id === 'email' || channelComplete(state.channelSettings[id as SetupChannel]));

export function canDeploy(state: StudioState): boolean {
  const going = deployingWorkers(state);
  if (needsChannels(state) && (channelsOn(state).length === 0 || !channelsComplete(state))) return false;
  return going.length > 0 && going.every((id) => state.ready[id]);
}

export function studioSteps(state: StudioState): StudioStep[] {
  return [
    { id: 'tools', done: needsToChoose(state).length === 0 },
    { id: 'workers', done: readyWorkerCount(state) === requiredWorkers.length },
    { id: 'deploy', done: state.deployed },
  ];
}

/** Progress for the Studio ring: steps done out of three. */
export const studioProgress = (state: StudioState) => {
  const steps = studioSteps(state);
  return { done: steps.filter((step) => step.done).length, total: steps.length };
};

/** The Studio sidebar's badge for a worker: "n/m" while setting up, Ready once marked, and how many things wait on a person when live (example data). */
export function workerBadge(state: StudioState, worker: WorkerId): string {
  const status = workerStatus(state, worker);
  if (status === 'live') return LIVE_WAITING[worker] > 0 ? String(LIVE_WAITING[worker]) : '';
  if (status === 'ready') return 'Ready';
  const { done, total } = workerProgress(state, worker);
  return `${done}/${total}`;
}

export { needById };

/** A fully set up, deployed Studio, for pages that show the live view of the Studio (the Live display state). */
/** In the Live demo Hardware Handler is set up but not switched on yet: the Studio's landing page nudges it (device requests still reach a person). Only the Studio's screens read this; the store's live example keeps every worker live. */
export const LIVE_DEMO_NOT_LIVE: WorkerId[] = ['hh'];

export function liveExampleState(notLive: WorkerId[] = []): StudioState {
  const ready = Object.fromEntries(workers.map((worker) => [worker.id, true]));
  const base: StudioState = { ...initialState(), chosen: { dev: 'Intune' }, ready, deployed: true, liveWorkers: workers.map((worker) => worker.id).filter((id) => !notLive.includes(id)), reviewed: true, useCases: [...USE_CASE_ORDER], liveUseCases: [...USE_CASE_ORDER], stepsDone: Object.fromEntries(workers.map((worker) => [worker.id, Object.fromEntries(worker.setupSteps.map((step) => [step, true]))])) };
  if (!notLive.length) return base;
  // A worker the demo leaves off is set up and held back, so Deploy shows it as switched off and turning it on is a change to deploy.
  const held = { ...base, deferred: Object.fromEntries(notLive.map((id) => [id, true])) };
  return { ...held, deployedConfig: deployConfigKey(held, deploySelection(held)), deployedAt: Date.now() };
}

/* ---- Jobs ---------------------------------------------------------------- */

/** A Human assist skill is on when its capability is on for that worker. Everything else follows its own switch. */
export const skillIsOn = (state: StudioState, skillId: string) => {
  // A Work assist skill of Freshworker is on when its capability is on for every worker it covers and for human agents.
  if (skillId.startsWith('mc-')) {
    const cap = assistCapabilityById(skillId.slice(3));
    return Boolean(cap) && assistWorkersOf(cap!).every((worker) => state.assist[worker]?.includes(cap!.id)) && state.assistAgents.includes(cap!.id);
  }
  const assist = assistSkillInfo(skillId);
  return assist ? Boolean(state.assist[assist.worker]?.includes(assist.cap)) : !state.skillOff[skillId];
};

/** The app a skill uses right now: what fills its need, or the placeholder while nothing does. Null for skills with no tool or that read knowledge. */
export function skillApp(state: StudioState, skill: Skill): { app: string; filled: boolean } | null {
  if (!skill.tool || skill.tool.app === 'Knowledge') return null;
  const need = skillNeed(skill);
  if (!need) return { app: skill.tool.app, filled: true };
  const app = appFor(state, need);
  return { app: app ?? skill.tool.app, filled: app !== null };
}

/** Skill ids that read a knowledge source for this worker. A source counts as soon as a skill is switched on for it; folders can follow. */
export function knowledgeReaders(state: StudioState, worker: WorkerId): Set<string> {
  // Knowledge is the one place sources are chosen: the skills that read knowledge inherit every source the worker has.
  const inherit = state.sources[worker].length ? workerById(worker).knowledgeSkillCandidates : [];
  return new Set([...inherit, ...state.sources[worker].flatMap((source) => source.readBy)]);
}
export const sourceHasFolders = (source: KnowledgeSource) => source.folders.some((group) => !group.locked && group.items.some((item) => item.selected));

/** The sources one skill reads, with each source's place in the worker's list (the Knowledge sheet opens by that place). */
export function knowledgeSourcesFor(state: StudioState, worker: WorkerId, skillId: string): { source: KnowledgeSource; index: number; needsFolders: boolean; viaConnector?: boolean }[] {
  const own: { source: KnowledgeSource; index: number; needsFolders: boolean; viaConnector?: boolean }[] = state.sources[worker]
    .map((source, index) => ({ source, index, needsFolders: !sourceHasFolders(source) }))
    .filter((entry) => workerById(worker).knowledgeSkillCandidates.includes(skillId) || entry.source.readBy.includes(skillId));
  // A knowledge connector connected on Tools reaches every skill that reads knowledge, beside the sources the worker already has.
  // A skill that reads the Freshservice knowledge base is such a skill: Confluence, Google Drive or SharePoint added beside it joins the same jobs.
  const readsKb = own.some((entry) => entry.source.app === 'Freshservice');
  if (!workerById(worker).knowledgeSkillCandidates.includes(skillId) && !readsKb) return own;
  const extra = connectedKnowledge(state).filter((app) => !state.sources[worker].some((source) => source.app === app));
  return [...own, ...extra.map((app) => ({ source: newSource(app), index: -1, needsFolders: false, viaConnector: true }))];
}

/** Every knowledge app the skills of one job read, in order: its own sources, then the connected apps that join them (see knowledgeSourcesFor). */
export function jobKnowledgeApps(state: StudioState, worker: WorkerId, skillIds: string[]): string[] {
  const apps: string[] = [];
  // A worker with no Knowledge page has no knowledge on its jobs either.
  if (!workerHasKnowledge(worker)) return apps;
  for (const id of skillIds) for (const entry of knowledgeSourcesFor(state, worker, id)) if (!apps.includes(entry.source.app)) apps.push(entry.source.app);
  return apps;
}

export type JobSummary = {
  skills: number;
  /** Distinct apps in the order the skills use them, with whether each is connected. */
  apps: { app: string; filled: boolean }[];
  knowledge: boolean;
  runs: number;
  status: JobStatus;
};

export function jobSummary(state: StudioState, worker: WorkerId, index: number): JobSummary {
  const job = jobOf(worker, index);
  const readers = knowledgeReaders(state, worker);
  const apps: JobSummary['apps'] = [];
  // A worker with no Connectors page shows no connectors on its jobs, and one with no Knowledge page shows no knowledge.
  for (const skill of workerHasConnectors(worker) ? job.skills : []) {
    const used = skillApp(state, skill);
    if (used && !apps.some((item) => item.app === used.app)) apps.push(used);
  }
  // Connectors connected on Connectors join every job that runs through Freshservice workflows.
  if (apps.some((item) => item.app === 'Freshservice workflows')) {
    for (const app of connectedFlowApps(state)) if (!apps.some((item) => item.app === app)) apps.push({ app, filled: true });
  }
  return {
    skills: job.skills.length,
    apps,
    knowledge: workerHasKnowledge(worker) && job.skills.some((skill) => readers.has(skill.id) || skill.tool?.app === 'Knowledge'),
    runs: job.skills.reduce((sum, skill) => sum + skill.exampleRuns, 0),
    status: jobStatus(state, worker, index),
  };
}

/** The action a skill runs in its tool: the one picked for it, or the one it ships with. */
export const skillActionOf = (state: StudioState, skill: Skill) => state.skillAction[skill.id] ?? skill.tool?.action ?? '';

/** Whether an action only looks things up or changes something. Judged from the verb; the content does not say. */
export const actionMode = (action: string): 'Reads' | 'Changes' =>
  /^(identify|check|look|read|find|search|verify|score|list|get|match)/i.test(action) ? 'Reads' : 'Changes';

/** The actions a skill could use in its app: every action any skill uses in that app, its own first. */
export function actionChoices(skill: Skill): string[] {
  if (!skill.tool) return [];
  const same = allSkills.filter((item) => item.skill.tool?.app === skill.tool!.app).map((item) => item.skill.tool!.action);
  return [skill.tool.action, ...new Set(same.filter((action) => action !== skill.tool!.action))];
}

export const assistOn = (state: StudioState, worker: WorkerId) => (state.assist[worker]?.length ?? 0) > 0;
