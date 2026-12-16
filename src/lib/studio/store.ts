import { useSyncExternalStore } from 'react';
import { appGroups } from './content';
import type { GoalId } from './goals';
import { KC_WORKSPACES, SOURCE_CATALOG, kcSpaceKey, newSource, type KnowledgeFile } from './knowledge';
import { ASKS_DONE, SPECIALISTS, canDeploy, canMarkReady, doneOrExempt, deployBlocker, deployConfigKey, deploySelection, deployingWorkers, initialState, liveExampleState, studioTeam, waitingJobs, type ChannelId, type ChannelSetup, type SetupChannel, type StudioState } from './model';
import { USE_CASE_ORDER, WORKER_ORDER, type UseCaseId } from './usecases';
import { applySettingsPatch, type SettingsPatch } from './settings';
import { needOptionApps } from './tools';
import { workerById, workers } from './content';
import type { KnowledgeSource, NeedId, SetupStepId, WorkerId } from './types';
import { CURRENT_USER, configOf, diffConfig, editsBetween, firstVersions, publish, revertChange, revertTo, unpublishedChanges } from './versions';

export type StudioAction =
  | { type: 'choose'; need: NeedId; app: string }
  | { type: 'clear'; need: NeedId }
  | { type: 'step'; worker: WorkerId; step: SetupStepId; done: boolean }
  | { type: 'picks'; worker: WorkerId; app: string; ids: string[] }
  | { type: 'connectorOn'; worker: WorkerId; app: string; on: boolean }
  | { type: 'markReady'; worker: WorkerId }
  /** The builder says "I'm done configuring": keep the worker as it is now, for Deploy. */
  | { type: 'markDone'; worker: WorkerId }
  | { type: 'unmarkReady'; worker: WorkerId }
  | { type: 'job'; worker: WorkerId; index: number; on: boolean }
  | { type: 'skill'; skillId: string; on: boolean }
  | { type: 'skillAction'; skillId: string; action: string }
  | { type: 'goal'; goal: GoalId | null }
  | { type: 'srcAdd'; worker: WorkerId; app: string }
  | { type: 'kcSpaceItem'; space: string; group: number; item: number }
  | { type: 'kcSpaceGroup'; space: string; group: number }
  | { type: 'srcRemove'; worker: WorkerId; index: number }
  | { type: 'webAdd'; worker: WorkerId; domain: string }
  | { type: 'srcGroup'; worker: WorkerId; index: number; group: number }
  /** Stop every worker reading a website: its pages are unticked for each worker that has it. */
  | { type: 'webRemoveAll'; domain: string }
  | { type: 'srcItem'; worker: WorkerId; index: number; group: number; item: number }
  | { type: 'srcType'; worker: WorkerId; index: number; kind: number }
  | { type: 'srcSkill'; worker: WorkerId; index: number; skill: string }
  | { type: 'srcPerm'; worker: WorkerId; index: number }
  | { type: 'assist'; worker: WorkerId; caps: string[] }
  | { type: 'assistAgents'; cap: string; on: boolean }
  | { type: 'tested'; on: boolean }
  | { type: 'reviewed'; on: boolean }
  | { type: 'preconfigure' }
  | { type: 'handoverAll'; group: string; /** Every worker that hands over, instead of only the chosen team. */ workers?: WorkerId[] }
  | { type: 'prepare' }
  | { type: 'deploySelection' }
  /** Concierge's deployment: which workers are switched on, the channels, and Concierge's own settings. It never pushes another worker's changes. */
  | { type: 'updateDeployment'; note?: string }
  /** A worker that goes live on its own, outside the crew's Deploy (Knowledge Curator). */
  | { type: 'goLive'; worker: WorkerId; on: boolean }
  | { type: 'assistCap'; cap: string; workers: WorkerId[]; on: boolean }
  | { type: 'addApp'; group: string; app: string }
  | { type: 'chat'; app: string; on: boolean }
  | { type: 'autofill'; worker: WorkerId }
  | { type: 'channel'; channel: ChannelId; on: boolean }
  | { type: 'connect'; app: string }
  | { type: 'connectSet'; apps: string[] }
  | { type: 'defer'; worker: WorkerId; on: boolean }
  | { type: 'useCases'; ids: UseCaseId[] | null }
  | { type: 'approver'; who: string }
  | { type: 'channelSetup'; channel: SetupChannel; patch: Partial<ChannelSetup> }
  | { type: 'supportHours'; patch: Partial<StudioState['supportHours']> }
  | { [W in WorkerId]: { type: 'settingsDraft'; worker: W; patch: SettingsPatch<W> } }[WorkerId]
  | { type: 'settingsSave'; worker: WorkerId }
  | { type: 'settingsDiscard'; worker: WorkerId }
  | { type: 'deploy' }
  | { type: 'undeploy' }
  /** Workforce Studio switched off: everything live comes down, and is remembered. `resume` puts it back. */
  | { type: 'pause' }
  | { type: 'resume' }
  /** Load the deployed example. `notLive` are the workers it leaves set up but switched off (the Live demo's nudges). */
  | { type: 'loadLive'; notLive?: WorkerId[] }
  /** Versions: publish one live worker's draft, or every one that has changes. */
  | { type: 'publish'; worker: WorkerId; note?: string }
  | { type: 'publishAll'; note?: string }
  /** Throw the draft away and start again from a version; the live one when no version is named. */
  | { type: 'revertTo'; worker: WorkerId; n?: number }
  /** Undo one unpublished change. */
  | { type: 'revertChange'; worker: WorkerId; id: string }
  /** Knowledge: files added or removed, and the documents a worker reads in a connected app. */
  | { type: 'fileAdd'; worker: WorkerId; files: KnowledgeFile[] }
  | { type: 'fileRemove'; worker: WorkerId; id: string }
  /** Delete a file everywhere: every worker that has a file of this name loses it. */
  | { type: 'fileRemoveAll'; name: string }
  | { type: 'docPicks'; worker: WorkerId; app: string; ids: string[] }
  /** The files a worker has but does not read (unticked in the Files picker). */
  | { type: 'filesOff'; worker: WorkerId; ids: string[] }
  | { type: 'reset' };

const editSources = (state: StudioState, worker: WorkerId, fn: (list: KnowledgeSource[]) => KnowledgeSource[]): StudioState => ({ ...state, sources: { ...state.sources, [worker]: fn(state.sources[worker]) } });
const editSource = (state: StudioState, at: { worker: WorkerId; index: number }, fn: (source: KnowledgeSource) => KnowledgeSource): StudioState =>
  editSources(state, at.worker, (list) => list.map((source, i) => (i === at.index ? fn(source) : source)));

/**
 * Pure, so the tests can walk the whole path without a browser. Guards keep a worker from being marked ready early.
 * Versions sit on top: a worker that goes live gets its first version, and the version actions work on the draft.
 */
export function reduceStudio(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'publish':
      return publish(state, action.worker, action.note);
    case 'updateDeployment': {
      const deployed = reduceStudio(state, { type: 'deploySelection' });
      if (deployed === state) return state;
      // Concierge's own unit only: its deployment, and its own new version. Every other worker updates from its own page.
      return reduceStudio(deployed, { type: 'publish', worker: 'wc', note: action.note });
    }
    case 'publishAll':
      return state.liveWorkers.reduce((next, worker) => (unpublishedChanges(next, worker).length ? publish(next, worker, action.note) : next), state);
    case 'revertTo': {
      const n = action.n ?? state.versions[action.worker]?.slice(-1)[0]?.n;
      return n === undefined ? state : revertTo(state, action.worker, n);
    }
    case 'revertChange':
      return revertChange(state, action.worker, action.id);
    default: {
      const next = withFirstVersions(withAutoReady(reduceCore(state, action), action), action.type === 'loadLive');
      if (action.type === 'loadLive') return withExampleDraft(next);
      // Every edit to a worker that is already live goes into its draft's audit log.
      const touched = next.liveWorkers.filter((worker) => state.versions[worker]?.length && next.versions[worker]?.length);
      let edits = next.edits;
      for (const worker of touched) {
        const made = editsBetween(state, next, worker);
        if (made.length) edits = { ...edits, [worker]: [...(edits[worker] ?? []), ...made] };
      }
      return edits === next.edits ? next : { ...next, edits };
    }
  }
}

/**
 * A worker is ready the moment its required steps are done: there is no separate "Mark ready" to press. Taking a worker off
 * (`unmarkReady`) or resetting is respected, and a worker that is already live or ready is left alone.
 */
/** Records "done configuring" for a worker that asks for it and has not said so yet. */
function withDone(state: StudioState, worker: WorkerId): StudioState {
  if (state.markedDone?.[worker]) return state;
  return { ...state, markedDone: { ...(state.markedDone ?? {}), [worker]: { at: Date.now(), by: CURRENT_USER, config: configOf(state, worker) } } };
}

function withAutoReady(next: StudioState, action: StudioAction): StudioState {
  if (action.type === 'unmarkReady' || action.type === 'reset') return next;
  let out = next;
  for (const { id: worker } of workers) {
    // There is no "Mark as done" step any more. A worker whose steps are all done counts as done. The record of what goes live follows
    // every change while the worker is switched off on Deploy; the moment it is switched on, it is kept as it was then. Changes after that
    // wait until they are pushed from the worker ("Push changes"), and after it is live they wait as updates.
    if (ASKS_DONE.includes(worker) && !out.liveWorkers.includes(worker) && canMarkReady(out, worker)) {
      const done = out.markedDone?.[worker];
      const on = deploySelection(out).includes(worker);
      if (!done || (!on && diffConfig(worker, done.config, configOf(out, worker)).length)) out = { ...out, markedDone: { ...(out.markedDone ?? {}), [worker]: { at: Date.now(), by: CURRENT_USER, config: configOf(out, worker) } } };
    }
    // Never set: ready as soon as the steps are done. Set back to false by a job waiting on an app: ready again once nothing waits.
    // A worker that asks to be marked done is ready once it is, not the moment its steps are.
    if (!doneOrExempt(out, worker)) continue;
    if (!out.ready[worker] && canMarkReady(out, worker) && (out.ready[worker] === undefined || waitingJobs(out, worker).length === 0)) {
      out = { ...out, ready: { ...out.ready, [worker]: true } };
      // A worker under Concierge that becomes ready starts switched off on Deploy: the person turns it on there themselves.
      if (SPECIALISTS.includes(worker) && !out.liveWorkers.includes(worker) && !out.deployChosen?.[worker]) out = { ...out, deferred: { ...out.deferred, [worker]: true } };
    }
  }
  return out;
}

/** The live example opens with an edit waiting to be published: Confluence added to Ticket Resolver's knowledge, a few hours ago. */
function withExampleDraft(state: StudioState): StudioState {
  const next = reduceCore(state, { type: 'srcAdd', worker: 'tr', app: 'Confluence' });
  const made = editsBetween(state, next, 'tr', CURRENT_USER, Date.now() - 3 * 3_600_000);
  return { ...next, edits: { ...next.edits, tr: made } };
}

/** Every live worker without a version gets its first one, taken from how it is set up as it goes live. */
function withFirstVersions(state: StudioState, example: boolean): StudioState {
  const missing = state.liveWorkers.filter((worker) => !state.versions[worker]?.length);
  if (!missing.length) return state;
  return { ...state, versions: { ...state.versions, ...Object.fromEntries(missing.map((worker) => [worker, firstVersions(state, worker, example)])) } };
}

function reduceCore(state: StudioState, action: StudioAction): StudioState {
  switch (action.type) {
    case 'choose': {
      // Only an app the need actually offers can be chosen.
      if (!needOptionApps(state, action.need).includes(action.app)) return state;
      return settle({ ...state, chosen: { ...state.chosen, [action.need]: action.app } });
    }
    case 'clear': {
      const { [action.need]: _gone, ...chosen } = state.chosen;
      return settle({ ...state, chosen });
    }
    case 'step':
      return { ...state, stepsDone: { ...state.stepsDone, [action.worker]: { ...state.stepsDone[action.worker], [action.step]: action.done } } };
    case 'markDone':
      return { ...state, markedDone: { ...(state.markedDone ?? {}), [action.worker]: { at: Date.now(), by: CURRENT_USER, config: configOf(state, action.worker) } } };
    case 'markReady':
      // Marking ready is the person saying it is done: it counts as "Mark as done".
      return canMarkReady(state, action.worker) ? { ...withDone(state, action.worker), ready: { ...state.ready, [action.worker]: true } } : state;
    case 'unmarkReady':
      return { ...state, ready: { ...state.ready, [action.worker]: false }, ...withoutLive(state, [action.worker]) };
    case 'job':
      return { ...state, jobOn: { ...state.jobOn, [`${action.worker}:${action.index}`]: action.on } };
    case 'autofill': {
      // "Use recommended settings": every step the person confirms is confirmed. Tools is derived, so it is never stored.
      const done = Object.fromEntries(workerById(action.worker).setupSteps.filter((step) => step !== 'tools').map((step) => [step, true]));
      return { ...state, stepsDone: { ...state.stepsDone, [action.worker]: { ...state.stepsDone[action.worker], ...done } } };
    }
    case 'channel':
      return { ...state, channels: { ...state.channels, [action.channel]: action.on } };
    case 'connect':
      return state.connected.includes(action.app) ? state : { ...state, connected: [...state.connected, action.app] };
    case 'connectSet':
      return { ...state, connected: [...new Set(action.apps)] };
    case 'useCases': {
      // A different choice means a different setup, so what was reviewed and tested no longer holds.
      const next = { ...state, useCases: action.ids, reviewed: false, tested: false, deferred: {} };
      return action.ids ? setUp(next) : next;
    }
    case 'approver':
      return { ...state, approver: action.who };
    case 'defer': {
      // Concierge can be switched off only on Deploy, and even then it goes live whenever a worker it hands to does.
      const { [action.worker]: _was, ...rest } = state.deferred;
      return { ...state, deferred: action.on ? { ...rest, [action.worker]: true } : rest, deployChosen: { ...(state.deployChosen ?? {}), [action.worker]: true } };
    }
    case 'channelSetup':
      return { ...state, channelSettings: { ...state.channelSettings, [action.channel]: { ...state.channelSettings[action.channel], ...action.patch } } };
    case 'supportHours':
      return { ...state, supportHours: { ...state.supportHours, ...action.patch } };
    case 'addApp': {
      const group = appGroups.find((item) => item.name === action.group);
      if (!group || !group.catalogExtras.includes(action.app) || (state.addedApps[action.group] ?? []).includes(action.app)) return state;
      return { ...state, addedApps: { ...state.addedApps, [action.group]: [...(state.addedApps[action.group] ?? []), action.app] } };
    }
    case 'picks':
      return { ...state, connectorPicks: { ...state.connectorPicks, [`${action.worker}:${action.app}`]: action.ids } };
    case 'connectorOn':
      return { ...state, connectorOn: { ...state.connectorOn, [`${action.worker}:${action.app}`]: action.on } };
    case 'chat':
      return { ...state, chatConnected: { ...state.chatConnected, [action.app]: action.on } };
    case 'skill': {
      const { [action.skillId]: _was, ...rest } = state.skillOff;
      return { ...state, skillOff: action.on ? rest : { ...rest, [action.skillId]: true } };
    }
    case 'skillAction':
      return { ...state, skillAction: { ...state.skillAction, [action.skillId]: action.action } };
    case 'goal':
      return { ...state, goal: action.goal };
    case 'srcAdd':
      return editSources(state, action.worker, (list) => {
        if (list.some((source) => source.app === action.app) || !SOURCE_CATALOG[action.app]) return list;
        // Knowledge Curator: a source added beside the Freshservice knowledge base is read by the same skills, so it joins the same jobs.
        // (The other workers inherit every source through their own skill list, and pick skills one by one.)
        const kb = action.worker === 'kc' ? list.find((source) => source.app === 'Freshservice') : undefined;
        return [...list, { ...newSource(action.app), readBy: kb ? [...kb.readBy] : [] }];
      });
    case 'kcSpaceItem': {
      const key = kcSpaceKey(action.group, action.item);
      const now = state.kcSpaces[action.space] ?? [];
      return { ...state, kcSpaces: { ...state.kcSpaces, [action.space]: now.includes(key) ? now.filter((k) => k !== key) : [...now, key] } };
    }
    case 'kcSpaceGroup': {
      const space = KC_WORKSPACES.find((item) => item.name === action.space);
      const group = space?.groups?.[action.group];
      if (!group) return state;
      const keys = group.items.map((_, ii) => kcSpaceKey(action.group, ii));
      const now = state.kcSpaces[action.space] ?? [];
      const all = keys.every((key) => now.includes(key));
      return { ...state, kcSpaces: { ...state.kcSpaces, [action.space]: all ? now.filter((key) => !keys.includes(key)) : [...new Set([...now, ...keys])] } };
    }
    case 'fileAdd':
      return { ...state, files: { ...state.files, [action.worker]: [...action.files, ...(state.files[action.worker] ?? [])] } };
    case 'fileRemove':
      return { ...state, files: { ...state.files, [action.worker]: (state.files[action.worker] ?? []).filter((file) => file.id !== action.id) } };
    case 'fileRemoveAll':
      return { ...state, files: Object.fromEntries(Object.entries(state.files).map(([worker, list]) => [worker, (list ?? []).filter((file) => file.name !== action.name)])) as StudioState['files'] };
    case 'filesOff':
      return { ...state, filesOff: { ...state.filesOff, [action.worker]: action.ids } };
    case 'docPicks':
      return { ...state, docPicks: { ...state.docPicks, [`${action.worker}:${action.app}`]: action.ids } };
    case 'srcRemove':
      return editSources(state, action.worker, (list) => list.filter((_, i) => i !== action.index));
    case 'webAdd':
      return editSources(state, action.worker, (list) => list.map((source) => {
        if (source.app !== 'Public website' || source.folders.some((group) => group.group === action.domain)) return source;
        // Example data: a site brings a believable number of pages, chosen from its name so it is the same every time.
        const pages = 24 + (action.domain.length * 7) % 90;
        return { ...source, folders: [...source.folders, { group: action.domain, locked: false, items: [{ name: 'Pages', count: pages, selected: true }] }] };
      }));
    case 'webRemoveAll': {
      const sources = Object.fromEntries(Object.entries(state.sources).map(([worker, list]) => [worker, list.map((source) => (source.app !== 'Public website' ? source : {
        ...source, folders: source.folders.map((group) => (group.group === action.domain && !group.locked ? { ...group, items: group.items.map((item) => ({ ...item, selected: false })) } : group)),
      }))])) as StudioState['sources'];
      return { ...state, sources };
    }
    case 'srcGroup':
      return editSource(state, action, (source) => {
        const group = source.folders[action.group];
        if (!group || group.locked) return source;
        const all = group.items.every((item) => item.selected);
        return { ...source, folders: source.folders.map((g, i) => (i === action.group ? { ...g, items: g.items.map((item) => ({ ...item, selected: !all })) } : g)) };
      });
    case 'srcItem':
      return editSource(state, action, (source) => {
        if (source.folders[action.group]?.locked) return source;
        return { ...source, folders: source.folders.map((g, i) => (i === action.group ? { ...g, items: g.items.map((item, j) => (j === action.item ? { ...item, selected: !item.selected } : item)) } : g)) };
      });
    case 'srcType':
      return editSource(state, action, (source) => ({ ...source, contentTypes: source.contentTypes.map((t, i) => (i === action.kind ? { ...t, on: !t.on } : t)) }));
    case 'srcSkill':
      return editSource(state, action, (source) => ({ ...source, readBy: source.readBy.includes(action.skill) ? source.readBy.filter((id) => id !== action.skill) : [...source.readBy, action.skill] }));
    case 'srcPerm':
      return editSource(state, action, (source) => ({ ...source, respectPermissions: !source.respectPermissions }));
    case 'assistAgents': {
      const rest = state.assistAgents.filter((id) => id !== action.cap);
      return { ...state, assistAgents: action.on ? [...rest, action.cap] : rest };
    }
    case 'tested':
      return { ...state, tested: action.on };
    case 'reviewed':
      return { ...state, reviewed: action.on };
    case 'preconfigure': {
      // What the Studio ships ready: jobs, knowledge, tools and approvals confirmed, Slack as the channel. Handover is the one thing left for the person.
      // Only what Freshservice ships is connected. Third-party apps are the person's choice in "What we need from you".
      return { ...setUp(state), channels: { ...state.channels, portal: true, slack: false, teams: false } };
    }
    case 'handoverAll': {
      // One human group takes over from every worker that hands over.
      let next = state;
      const team = action.workers ?? studioTeam(next);
      for (const worker of team) {
        if (!workerById(worker).handover) continue;
        const settings = { ...next.settings[worker], handover: { ...(next.settings[worker] as { handover: object }).handover, group: action.group } } as typeof next.settings[typeof worker];
        const draft = { ...next.settingsDraft[worker], handover: { ...(next.settingsDraft[worker] as { handover: object }).handover, group: action.group } } as typeof next.settings[typeof worker];
        next = {
          ...next,
          settings: { ...next.settings, [worker]: settings },
          settingsDraft: { ...next.settingsDraft, [worker]: draft },
          stepsDone: { ...next.stepsDone, [worker]: { ...next.stepsDone[worker], handover: true } },
        };
      }
      // Everything else was confirmed already, so a worker that can be marked ready is.
      // Choosing one group for everyone is the person finishing every worker at once: it counts as "Mark as done" for each.
      for (const worker of team) if (canMarkReady(next, worker)) next = { ...withDone(next, worker), ready: { ...next.ready, [worker]: true } };
      return next;
    }
    case 'prepare':
      // Deploy shows every worker, so every one gets the steps the Studio ships ready. Channels are left as they are.
      return setUp(state, WORKER_ORDER);
    case 'deploySelection': {
      // Deploy puts exactly what is switched on live: a worker switched off here goes off.
      if (deployBlocker(state)) return state;
      const crew = deploySelection(state);
      // Knowledge Curator and Automation Architect are not part of the crew's release: if one is live already, it stays live.
      const liveWorkers = [...crew, ...(['kc', 'aa', 'if'] as WorkerId[]).filter((id) => state.liveWorkers.includes(id))];
      return { ...state, liveWorkers, deployed: crew.length > 0, deployedConfig: deployConfigKey(state, crew), deployedAt: Date.now() };
    }
    case 'goLive': {
      if (action.on && !state.ready[action.worker]) return state;
      const rest = state.liveWorkers.filter((id) => id !== action.worker);
      return { ...state, liveWorkers: action.on ? [...rest, action.worker] : rest };
    }
    case 'assistCap': {
      const next = { ...state.assist };
      for (const worker of action.workers) {
        const list = (next[worker] ?? []).filter((id) => id !== action.cap);
        const updated = action.on ? [...list, action.cap] : list;
        if (updated.length) next[worker] = updated; else delete next[worker];
      }
      return { ...state, assist: next };
    }
    case 'assist': {
      const { [action.worker]: _was, ...rest } = state.assist;
      return { ...state, assist: action.caps.length ? { ...rest, [action.worker]: action.caps } : rest };
    }
    case 'settingsDraft':
      return { ...state, settingsDraft: { ...state.settingsDraft, [action.worker]: applySettingsPatch(state.settingsDraft[action.worker], action.patch) } };
    case 'settingsSave':
      return { ...state, settings: { ...state.settings, [action.worker]: state.settingsDraft[action.worker] }, settingsSaved: { ...state.settingsSaved, [action.worker]: true } };
    case 'settingsDiscard':
      return { ...state, settingsDraft: { ...state.settingsDraft, [action.worker]: state.settings[action.worker] } };
    case 'deploy':
      return canDeploy(state)
        ? { ...state, deployed: true, liveWorkers: [...new Set([...state.liveWorkers, ...deployingWorkers(state)])], deployedConfig: deployConfigKey(state, [...new Set([...state.liveWorkers, ...deployingWorkers(state)])]), liveUseCases: [...new Set([...state.liveUseCases, ...(state.useCases ?? USE_CASE_ORDER)])] }
        : state;
    case 'pause':
      if (state.paused || !state.liveWorkers.length) return state;
      return { ...state, paused: { liveWorkers: state.liveWorkers, deployed: state.deployed, deployedConfig: state.deployedConfig, deployedAt: state.deployedAt, liveUseCases: state.liveUseCases }, deployed: false, liveWorkers: [], liveUseCases: [], deployedConfig: null, deployedAt: null };
    case 'resume':
      return state.paused ? { ...state, ...state.paused, paused: null } : state;
    case 'undeploy':
      return { ...state, paused: null, deployed: false, liveWorkers: [], liveUseCases: [], deployedConfig: null, deployedAt: null, versions: {}, edits: {} };
    case 'loadLive':
      return liveExampleState(action.notLive);
    case 'reset':
      return initialState();
    default:
      return state;
  }
}

/**
 * Confirm every step the Studio ships ready, for the team the choice needs: jobs, knowledge, approvals.
 * Handover is the one thing left for the person, and tools are derived, so neither is stored.
 */
function setUp(state: StudioState, workers: readonly WorkerId[] = studioTeam(state)): StudioState {
  let next = state;
  for (const worker of workers) {
    const done = Object.fromEntries(workerById(worker).setupSteps.filter((step) => step !== 'tools' && step !== 'handover').map((step) => [step, true]));
    next = { ...next, stepsDone: { ...next.stepsDone, [worker]: { ...next.stepsDone[worker], ...done } } };
  }
  // A team with nothing to hand over (Knowledge Curator on its own) is ready as soon as its steps are confirmed.
  for (const worker of workers) if (canMarkReady(next, worker) && doneOrExempt(next, worker)) next = { ...next, ready: { ...next.ready, [worker]: true } };
  return next;
}

/** The live set and flag once some workers stop being live. Anything still live keeps `deployed` true. */
function withoutLive(state: StudioState, workers: WorkerId[]): Pick<StudioState, 'liveWorkers' | 'deployed'> {
  const liveWorkers = state.liveWorkers.filter((worker) => !workers.includes(worker));
  return { liveWorkers, deployed: liveWorkers.length > 0 };
}

/** A worker that is marked ready but now has a job waiting for an app goes back to setting up. */
function settle(next: StudioState): StudioState {
  const ready = { ...next.ready };
  for (const worker of Object.keys(ready) as WorkerId[]) {
    if (ready[worker] && waitingJobs(next, worker).length > 0) ready[worker] = false;
  }
  // A worker that is no longer ready is no longer live either.
  const dropped = (Object.keys(ready) as WorkerId[]).filter((worker) => !ready[worker]);
  return { ...next, ready, ...withoutLive(next, dropped) };
}

let state: StudioState = initialState();
const listeners = new Set<() => void>();

export const getStudioState = () => state;
export function dispatchStudio(action: StudioAction) {
  state = reduceStudio(state, action);
  listeners.forEach((fn) => fn());
}
export function useStudio(): StudioState {
  return useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, getStudioState, getStudioState);
}
