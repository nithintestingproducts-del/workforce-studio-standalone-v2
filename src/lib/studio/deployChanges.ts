import { workerById } from './content';
import { deploySelection, hasUndeployedChanges, sameSetup, type ChannelSetup, type SetupChannel, type StudioState } from './model';
import { dispatchStudio } from './store';
import { liveVersion, unpublishedChanges, type ChangeArea, type ChangeField, type ChangeKind } from './versions';
import type { WorkerId } from './types';

/*
  What differs between what is live and what the working copy says now. The live version is the last deploy; everything else is a
  change waiting to be deployed. Each change can be undone on its own, and all of them at once.
*/

export type DeployChange = {
  id: string;
  kind: 'worker' | 'channel' | 'setting';
  /** A worker, a channel, or for a setting "worker|change id". */
  target: string;
  title: string;
  /** What changed, in a few words: "Goes off", "Added", "Everyone → 6 people first". */
  line: string;
  /** Where it sits in the update summary. Workers and channels are Concierge's own. */
  area: ChangeArea | 'Workers' | 'Channels';
  effect: ChangeKind;
  fields?: ChangeField[];
  /** The app or channel it is about, for its logo. */
  app?: string;
};

type Deployed = { workers: WorkerId[]; channels: [SetupChannel, ChannelSetup][] };
const CHANNEL_NAME: Record<SetupChannel, string> = { slack: 'Slack', teams: 'Teams', portal: 'Portal' };
const CHANNEL_ORDER: SetupChannel[] = ['portal', 'slack', 'teams'];

export function deployedParts(state: StudioState): Deployed | null {
  if (!state.deployedConfig) return null;
  try { return JSON.parse(state.deployedConfig) as Deployed; } catch { return null; }
}

const audience = (cs: ChannelSetup) =>
  cs.audience === 'everyone' ? 'Everyone'
    : cs.audience === 'pilot' ? `${cs.people.length} ${cs.people.length === 1 ? 'person' : 'people'} first`
      : cs.audience === 'rules' ? `${cs.rules.length} ${cs.rules.length === 1 ? 'rule' : 'rules'}` : 'Not chosen';

/** Every difference between the live deploy and now, workers first, then channels. Empty when nothing is live or nothing changed. */
export function deployChanges(state: StudioState): DeployChange[] {
  const live = deployedParts(state);
  const out: DeployChange[] = [];
  const now = deploySelection(state);
  // Workers and channels are compared with the last deploy; when there is no record of it, only the settings below are.
  if (live) {
  for (const id of now) if (!live.workers.includes(id)) out.push({ id: `w:${id}`, kind: 'worker', target: id, title: workerById(id).name, line: 'Goes live', area: 'Workers', effect: 'added' });
  for (const id of live.workers) if (!now.includes(id)) out.push({ id: `w:${id}`, kind: 'worker', target: id, title: workerById(id).name, line: 'Goes off', area: 'Workers', effect: 'removed' });
  // Channels only count while Concierge is part of the deploy, as in the fingerprint.
  if (now.includes('wc') || live.workers.includes('wc')) {
    for (const id of CHANNEL_ORDER) {
      const was = live.channels.find(([c]) => c === id)?.[1];
      const on = Boolean(state.channels[id]);
      const setup = state.channelSettings[id];
      if (was && !on) out.push({ id: `c:${id}`, kind: 'channel', target: id, title: CHANNEL_NAME[id], line: 'Removed', area: 'Channels', effect: 'removed', app: CHANNEL_NAME[id] });
      else if (!was && on) out.push({ id: `c:${id}`, kind: 'channel', target: id, title: CHANNEL_NAME[id], line: `Added, ${audience(setup)}`, area: 'Channels', effect: 'added', app: CHANNEL_NAME[id], fields: [{ label: 'Audience', to: audience(setup) }] });
      else if (was && on && !sameSetup(was, setup)) out.push({ id: `c:${id}`, kind: 'channel', target: id, title: CHANNEL_NAME[id], line: was.where !== setup.where ? `${was.where} → ${setup.where}` : `${audience(was)} → ${audience(setup)}`, area: 'Channels', effect: 'changed', fields: [was.where !== setup.where ? { label: 'Where', from: String(was.where), to: String(setup.where) } : { label: 'Audience', from: audience(was), to: audience(setup) }] });
    }
  }
  }
  // Concierge's own settings and setup go out with its deployment. Another worker's do not: each worker updates from its own page.
  if (state.liveWorkers.includes('wc')) out.push(...workerPending(state, 'wc'));
  return out;
}

/** One worker's own changes that are not live yet: its settings, jobs, knowledge and connectors. Updated from that worker's own page. */
export function workerPending(state: StudioState, worker: WorkerId): DeployChange[] {
  return unpublishedChanges(state, worker).map((change) => ({
    id: `v:${worker}:${change.id}`, kind: 'setting', target: `${worker}|${change.id}`, title: change.label, line: `${workerById(worker).name} · ${change.area}`,
    area: change.area, effect: change.kind ?? 'changed', fields: change.fields, app: change.app,
  }));
}

/**
 * One line for a worker that is being switched back on for this deploy, was live before, is not live now, and has been changed
 * since: its updates ride along with this deployment. Null for anyone else (a worker that never went live has nothing "also" to push,
 * and a live worker's changes are an update of their own, not a re-association).
 */
export function rejoiningUpdates(state: StudioState, worker: WorkerId): string | null {
  if (worker === 'wc' || !deploySelection(state).includes(worker)) return null;
  if (state.liveWorkers.includes(worker) || !liveVersion(state, worker)) return null;
  if (!unpublishedChanges(state, worker).length) return null;
  return `Some updates were made to ${workerById(worker).name} that will also go live with this deployment.`;
}

/** Other workers (not Concierge) that are live and have changes waiting. Shown on Concierge as a note; they cannot be updated from there. */
export function pendingElsewhere(state: StudioState): { worker: WorkerId; name: string; count: number }[] {
  return state.liveWorkers
    .filter((worker) => worker !== 'wc')
    .map((worker) => ({ worker, name: workerById(worker).name, count: unpublishedChanges(state, worker).length }))
    .filter((item) => item.count > 0);
}

/** Anything of Concierge's own that is not live yet: workers or channels switched, or its own settings and setup changed. */
export const hasAnythingToDeploy = (state: StudioState): boolean => deployChanges(state).length > 0 || hasUndeployedChanges(state);

/** Put one change back the way the live deploy has it. */
export function undoDeployChange(state: StudioState, change: DeployChange): void {
  const live = deployedParts(state);
  if (change.kind === 'setting') {
    const [worker, ...rest] = change.target.split('|');
    dispatchStudio({ type: 'revertChange', worker: worker as WorkerId, id: rest.join('|') });
    return;
  }
  if (change.kind === 'worker') {
    const wasLive = Boolean(live?.workers.includes(change.target as WorkerId));
    dispatchStudio({ type: 'defer', worker: change.target as WorkerId, on: !wasLive });
    return;
  }
  const id = change.target as SetupChannel;
  const was = live?.channels.find(([c]) => c === id)?.[1];
  if (was) { dispatchStudio({ type: 'channelSetup', channel: id, patch: was }); dispatchStudio({ type: 'channel', channel: id, on: true }); }
  else dispatchStudio({ type: 'channel', channel: id, on: false });
}

/** Undo everything, one change at a time, from the state as it is when each is undone. */
export function undoAllDeployChanges(getState: () => StudioState): void {
  for (const change of deployChanges(getState())) undoDeployChange(getState(), change);
}

