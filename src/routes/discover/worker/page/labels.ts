import type { TabId, WorkerProfile } from './types';
import type { WorkerSnapshot } from './state';

export const TAB_LABEL: Record<TabId, string> = {
  overview: 'Overview',
  jobs: 'Jobs',
  know: 'Knowledge',
  flow: 'Workflows',
  sim: 'Simulations',
  deploy: 'Deployment',
  logs: 'Logs',
};

/** The tab's name for this worker. Knowledge Curator calls them Scope and Authority. */
export function tabLabel(profile: WorkerProfile, id: TabId): string {
  if (profile.kind === 'curator') {
    if (id === 'know') return 'Scope';
    if (id === 'flow') return 'Authority';
  }
  return TAB_LABEL[id];
}

export function visibleTabs(profile: WorkerProfile, state: WorkerSnapshot): TabId[] {
  if (profile.kind === 'curator') return ['overview', 'jobs', 'know', 'flow', 'logs'];
  const tabs: TabId[] = ['overview', 'jobs', 'know', 'flow', 'sim'];
  if (profile.hasDeploy) tabs.push('deploy');
  if (state.stage !== 'setup') tabs.push('logs');
  return tabs;
}

export function resolveTab(profile: WorkerProfile, state: WorkerSnapshot, raw: string): TabId {
  const alias: Record<string, TabId> = {
    overview: 'overview',
    jobs: 'jobs',
    know: 'know',
    knowledge: 'know',
    flow: 'flow',
    workflows: 'flow',
    authority: 'flow',
    sim: 'sim',
    simulations: 'sim',
    deploy: 'deploy',
    deployment: 'deploy',
    scope: profile.hasDeploy ? 'deploy' : 'flow',
    logs: 'logs',
  };
  const curatorAlias: Record<string, TabId> = { scope: 'know', authority: 'flow', sim: 'jobs', simulations: 'jobs' };
  const tab = (profile.kind === 'curator' ? curatorAlias[raw] : undefined) ?? alias[raw] ?? 'overview';
  if (tab === 'logs') return 'logs';
  return visibleTabs(profile, state).includes(tab) ? tab : 'overview';
}

export function appName(profile: WorkerProfile, id: string) {
  return profile.apps.find((app) => app.id === id)?.name ?? id;
}

export function sectionFor(stepId: string) {
  return `sec_${stepId}`;
}
