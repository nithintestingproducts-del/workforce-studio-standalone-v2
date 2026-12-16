import { isSettingsTab, settingsTabs, type SettingsTab } from './settings';
import type { WorkerId } from './types';

/** URL names for the workers. The first three kept the names they already had. */
export const WORKER_SLUG: Record<WorkerId, string> = { wc: 'concierge', tr: 'resolver', sh: 'software', hh: 'hardware', kc: 'curator', mc: 'my-concierge', aa: 'architect', if: 'insights' };

/**
 * Which pages a worker has: one rule for the left navigation and for everything that points at those pages. Concierge talks and hands over,
 * so it has no Knowledge or Connectors, and its jobs show neither. Automation Architect and Insights Finder have no Knowledge either, and
 * Knowledge Curator and Freshworker have no Connectors.
 */
export const workerHasKnowledge = (worker: WorkerId): boolean => !(worker === 'wc' || worker === 'aa' || worker === 'if');
export const workerHasConnectors = (worker: WorkerId): boolean => !(worker === 'wc' || worker === 'kc' || worker === 'mc' || worker === 'aa' || worker === 'if');

export const workerIdFromSlug = (slug: string | undefined): WorkerId | null =>
  (Object.keys(WORKER_SLUG) as WorkerId[]).find((id) => WORKER_SLUG[id] === slug) ?? null;

/** `approvals` and `handover` are not pages any more: they are Settings tabs. The ids stay so old links and code that names them still compile. */
export type WorkerPageId = 'overview' | 'app-actions' | 'jobs' | 'procedures' | 'knowledge' | 'tools' | 'settings' | 'approvals' | 'handover' | 'performance' | 'improve' | 'logs' | 'channels' | 'go-live';
export const WORKER_PAGES: readonly WorkerPageId[] = ['overview', 'app-actions', 'jobs', 'knowledge', 'tools', 'settings', 'channels', 'go-live', 'performance', 'improve', 'logs'];
export const isWorkerPage = (value: string | undefined): value is WorkerPageId => WORKER_PAGES.includes(value as WorkerPageId);

export const workerPath = (worker: WorkerId, page: WorkerPageId = 'overview') => `/discover/agents/${WORKER_SLUG[worker]}/${page}`;

/**
 * Concierge's Deploy page. From a worker's "Go to Deploy", say which worker you came from: once something is live, the page opens its
 * workers card and highlights that worker so it can be switched on straight away. The same for every worker. It goes to the page itself, so
 * nothing is lost to a redirect on the way.
 */
export const deployPath = (from?: WorkerId) => `${workerPath('wc', 'channels')}${from ? `?from=${WORKER_SLUG[from]}` : ''}`;

/** The Settings page of a worker, on one of its tabs. A tab it does not have is left off. */
export const settingsPath = (worker: WorkerId, tab?: SettingsTab) => {
  const wanted = tab && settingsTabs(worker).includes(tab) ? tab : undefined;
  return `${workerPath(worker, 'settings')}${wanted ? `?tab=${wanted}` : ''}`;
};

export type LegacyRoute = { page: WorkerPageId | 'deploy'; tab?: SettingsTab };

/** The tab of a worker's Settings that holds what an old name used to hold. Nothing when that worker has no such tab. */
const settingsTabFor = (worker: WorkerId, tab: SettingsTab): SettingsTab | undefined => (settingsTabs(worker).includes(tab) ? tab : undefined);

/**
 * The old tab and page names, and where each now lives. Old links keep working.
 * Approvals and Handover moved into Settings, so they land on that worker's matching tab.
 */
export function legacyRoute(worker: WorkerId, tab: string): LegacyRoute | null {
  if (tab === 'approvals' || tab === 'handover') return { page: 'settings', tab: settingsTabFor(worker, tab) };
  if (tab === 'flow' || tab === 'workflows' || tab === 'authority') return { page: 'settings', tab: worker === 'kc' || worker === 'tr' ? settingsTabFor(worker, 'approvals') : undefined };
  const common: Record<string, WorkerPageId | 'deploy'> = { know: 'knowledge', knowledge: 'knowledge', scope: 'knowledge', deploy: 'deploy', deployment: 'deploy', sim: 'settings', simulations: 'settings' };
  const page = common[tab];
  return page ? { page } : null;
}

/** Same as `legacyRoute`, for callers that only need the page. */
export const legacyPage = (worker: WorkerId, tab: string): WorkerPageId | 'deploy' | null => legacyRoute(worker, tab)?.page ?? null;

/** The tab named in a `?tab=` value, if it is one this worker has. */
export const settingsTabFromQuery = (worker: WorkerId, value: string | null | undefined): SettingsTab | undefined =>
  isSettingsTab(value) ? settingsTabFor(worker, value) : undefined;

export type NavSection = { id: 'configure' | 'deploy' | 'monitor'; label: string; pages: WorkerPageId[] };

/**
 * What a worker's sidebar shows (SPEC §2). Items a worker does not need are left out, never moved. Approvals and Handover are tabs of Settings, not items.
 * Concierge talks, it doesn't act or read a library, so it carries no Tools or Knowledge tab. Freshworker uses no app of its own, so it has no Tools tab either, and no Settings.
 * Performance, Improve and Logs belong to Monitor, which shows for every worker in every state, live or not.
 */
export function workerNav(worker: WorkerId, live: boolean): NavSection[] {
  // Knowledge and Tools come first and are the only places they are set; Jobs come after, because a job only inherits them.
  const configure: WorkerPageId[] = [
    ...(workerHasKnowledge(worker) ? (['knowledge'] as const) : []),
    ...(workerHasConnectors(worker) ? (['tools'] as const) : []),
    'jobs',
    // Freshworker also has App actions: which apps it may act in, for which agent groups, and whether each action waits for approval.
    ...(worker === 'mc' ? (['app-actions'] as const) : []),
    // Freshworker has no Settings for now: its help is switched on on Jobs, and its knowledge is just the amount.
    ...(worker === 'mc' || worker === 'if' ? [] : (['settings'] as const)),
  ];
  const sections: NavSection[] = [{ id: 'configure', label: 'Configure', pages: configure }];
  // Go live is the group, and Deploy is the page under it. It lives with Concierge, the front door: where employees reach it, and the one release.
  if (worker === 'wc') sections.push({ id: 'deploy', label: 'Go live', pages: ['channels'] });
  // Knowledge Curator is not in the crew's Deploy: it has its own, a summary of everything it can reach, under the same Go live group.
  if (worker === 'kc' || worker === 'aa' || worker === 'if') sections.push({ id: 'deploy', label: 'Go live', pages: ['go-live'] });
  // Monitor is in every state, live or not, for every worker (Freshworker too): Performance, Improve and Logs. `live` is kept for callers that still pass it.
  void live;
  // Knowledge Curator has no Performance: it works in the background, so Monitor is Recommendations (the improve page) and Logs.
  // Every other worker's Recommendations is hidden for now and Performance is removed, so its Monitor is Logs only.
  // Insights Finder is minimal: Overview and Jobs, and the Go live to switch it on. It has no Monitor group of its own.
  // Freshworker works inside agents' tickets and is not measured by Performance or Logs, so it has no Monitor group either.
  if (worker !== 'if' && worker !== 'mc') sections.push({ id: 'monitor', label: 'Monitor', pages: worker === 'kc' || worker === 'aa' ? ['improve', 'logs'] : ['logs'] });
  return sections;
}

/**
 * The sidebar for the Future state version: Procedures is added straight after Jobs, and Jobs stays exactly as in Development. With `postWeb`
 * false it is exactly `workerNav`, so nothing changes for the Development version.
 */
export function workerNavFor(worker: WorkerId, live: boolean, postWeb: boolean): NavSection[] {
  const sections = workerNav(worker, live);
  if (!postWeb) return sections;
  return sections.map((section) => ({ ...section, pages: section.pages.flatMap((page): WorkerPageId[] => (page === 'jobs' ? ['jobs', 'procedures'] : [page])) }));
}

export const PAGE_LABEL: Record<WorkerPageId, string> = {
  overview: 'Overview', 'app-actions': 'App actions', jobs: 'Jobs', procedures: 'Skills', knowledge: 'Knowledge', tools: 'Connectors', settings: 'Settings',
  approvals: 'Approvals', handover: 'Handover', performance: 'Performance', improve: 'Recommendations', logs: 'Logs', channels: 'Deploy', 'go-live': 'Deploy',
};

export const hasPage = (worker: WorkerId, live: boolean, page: WorkerPageId) =>
  page === 'overview' || workerNav(worker, live).some((section) => section.pages.includes(page));

/** The line under each page's title. Pages that name the worker take it as an argument. */
export const PAGE_SUB: Record<WorkerPageId, (worker: string) => string> = {
  overview: (worker) => `Where ${worker} stands, and what to do next.`,
  'app-actions': (worker) => `${worker} can recommend internal and third-party actions to your agents while they work on a conversation.`,
  jobs: (worker) => (worker === 'Freshworker'
    ? 'Help for your agents, inside the tickets they already work in. Open the job to switch each skill on.'
    : worker === 'Insights Finder'
      ? 'The jobs it can use.'
      : 'The jobs it can use. Open one to see its skills.'),
  // Kept generic on purpose: what to read is set on the page itself, so the line only says what the page is for.
  knowledge: () => 'Train your agent on your content.',
  tools: (worker) => `The apps ${worker} works in. Pick an app once, and every skill that needs it uses it.`,
  settings: (worker) => (/^((Employee|Workplace) )?Concierge$/.test(worker)
    ? `How ${worker} looks to employees, how its conversations run, and when a person takes over.`
    : worker === 'Automation Architect'
      ? `Who hears when ${worker} has a recommendation for you, and where. More controls come later.`
    : worker === 'Knowledge Curator'
      ? `How ${worker} starts, when it runs in a batch, how much evidence an insight needs, the language it writes in, and who hears about it.`
      // The three working workers have no approvals or hours here: where they hand over, and what happens when an employee goes quiet.
      : `Who ${worker} hands over to when it can’t answer, and what it does when an employee goes quiet.`),
  procedures: (worker) => `The steps ${worker} follows for something specific to your company. Write your own, keep it as a draft, or make it live.`,
  approvals: (worker) => `What ${worker} may do on its own, and what waits for a person.`,
  handover: (worker) => `Who ${worker} hands over to when it can’t finish, and what they receive.`,
  performance: (worker) => `How ${worker} is doing: what it handles on its own and what it hands over.`,
  improve: (worker) => `Where ${worker} could do more, ranked by the hours it would give back.`,
  logs: (worker) => `Every run of ${worker}, newest first.`,
  // Neutral on purpose: it heads both the first-time steps and the live page.
  channels: () => 'The digital workers behind Concierge, and where employees can ask.',
  'go-live': (worker) => `What ${worker} can reach, then the one button that puts it live.`,
};
