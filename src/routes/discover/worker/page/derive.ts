import type { Step, TabId, WorkerProfile, Workflow } from './types';
import type { WorkerSnapshot } from './state';

export function appOn(state: WorkerSnapshot, id: string) {
  if (id === 'id') return Boolean(state.idp) && !(state.issue && !state.entraFixed);
  return Boolean(state.apps[id]);
}

export function onWorkflows(profile: WorkerProfile, state: WorkerSnapshot) {
  return profile.workflows.filter((workflow) => state.wf[workflow.id]);
}

export function waitingApps(profile: WorkerProfile, state: WorkerSnapshot) {
  const missing = new Set<string>();
  onWorkflows(profile, state).forEach((workflow) => {
    workflow.apps.forEach((id) => {
      if (id !== 'id' && !appOn(state, id)) missing.add(id);
    });
  });
  return [...missing];
}

export function missingFor(state: WorkerSnapshot, workflow: Workflow) {
  return workflow.apps.filter((id) => !appOn(state, id));
}

export function stepDone(profile: WorkerProfile, state: WorkerSnapshot, step: Step) {
  if (step.id === 'apps') return waitingApps(profile, state).length === 0;
  if (step.id === 'id') return Boolean(state.idp) && !(state.issue && !state.entraFixed);
  if (step.id === 'know') return knowledgeOn(profile, state) > 0;
  if (step.id === 'chan') return Object.keys(state.chan).length > 0;
  if (profile.kind === 'curator' && step.id === 'scope') return knowledgeOn(profile, state) > 0;
  return Boolean(state.done[step.id]);
}

/** Collections switched on. A profile with its own `kn` seed counts only its own collections. */
export function knowledgeOn(profile: WorkerProfile, state: WorkerSnapshot) {
  if (!profile.kn) return Object.values(state.kn).filter(Boolean).length;
  const own = new Set([...Object.keys(profile.kn), ...state.collections.map((item) => item.id)]);
  return Object.entries(state.kn).filter(([id, on]) => on && own.has(id)).length;
}

export function ready(profile: WorkerProfile, state: WorkerSnapshot) {
  return profile.steps.filter((step) => step.required).every((step) => stepDone(profile, state, step));
}

export function doneCount(profile: WorkerProfile, state: WorkerSnapshot) {
  return profile.steps.filter((step) => stepDone(profile, state, step)).length;
}

export function tabBadge(profile: WorkerProfile, state: WorkerSnapshot, tab: TabId): { label: string; tone: 'ok' | 'warn' | 'muted' } | null {
  if (tab === 'flow' && state.issue && !state.entraFixed) return { label: 'Fix', tone: 'warn' };
  if (state.stage === 'setup') {
    const steps = profile.steps.filter((step) => step.tab === tab);
    if (steps.length) {
      const ok = steps.every((step) => stepDone(profile, state, step));
      return { label: ok ? '✓' : 'To do', tone: ok ? 'ok' : 'muted' };
    }
  }
  if (tab === 'know') return { label: `${knowledgeOn(profile, state)} on`, tone: 'muted' };
  return null;
}

const STAGES = [
  { id: 'setup', label: 'Setup', issue: false },
  { id: 'firstWeek', label: 'First week', issue: false },
  { id: 'live', label: 'Live', issue: false },
  { id: 'issue', label: 'Issue', issue: true },
] as const;

export type DisplayStage = (typeof STAGES)[number];

/** The Display state options: Setup and Live, for every worker. Issue is no longer offered. */
export function displayStages(_profile: WorkerProfile): readonly DisplayStage[] {
  return STAGES.filter((item) => item.id !== 'firstWeek' && item.id !== 'issue');
}

export function isLive(state: WorkerSnapshot) {
  return state.stage !== 'setup';
}
