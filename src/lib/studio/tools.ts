import { allSkills, appGroups, needs, skillNeed, workerById } from './content';
import { KNOWLEDGE_CONNECTORS } from './knowledge';
import { appFor, type StudioState } from './model';
import type { AppGroup, Need, NeedId, Skill, WorkerId } from './types';

/** The group that fills a People or Devices style need: the one whose apps are the need's options. */
export function groupOfNeed(need: Need): AppGroup | null {
  if (!need.options) return null;
  return appGroups.find((group) => group.kind === 'need' && need.options!.some((option) => group.apps.includes(option.app))) ?? null;
}
export const needOfGroup = (group: AppGroup): Need | null => needs.find((need) => need.options && groupOfNeed(need)?.name === group.name) ?? null;

/** Every app a group shows: its own, then any the person added from the catalog. */
export const groupApps = (state: StudioState, group: AppGroup): string[] => [...group.apps, ...(state.addedApps[group.name] ?? [])];

/** The apps that can fill a need: the listed options plus anything added to its group. */
export function needOptionApps(state: StudioState, needId: NeedId): string[] {
  const need = needs.find((item) => item.id === needId);
  const group = need ? groupOfNeed(need) : null;
  if (!need?.options || !group) return [];
  return [...need.options.map((option) => option.app), ...(state.addedApps[group.name] ?? [])];
}

export type SkillUse = { worker: WorkerId; job: number; jobName: string; skill: Skill };

/** Every skill that asks for this need, optionally for one worker. These are the skills an app fills. */
export function skillsForNeed(need: Need, worker?: WorkerId): SkillUse[] {
  return allSkills
    .filter((entry) => (!worker || entry.worker === worker) && skillNeed(entry.skill)?.id === need.id)
    .map((entry) => ({ worker: entry.worker, job: entry.job, jobName: workerById(entry.worker).jobs[entry.job]!.name, skill: entry.skill }));
}

/** The names of what those skills do with the app, with no repeats ("Look up person", "Check existing installs"). */
export const actionsFor = (uses: SkillUse[]) => [...new Set(uses.map((use) => use.skill.tool?.action).filter((action): action is string => Boolean(action)))];

export type ConnectorTool = { name: string; kind: 'read' | 'act' };

/**
 * The real capabilities of a connected app, by the need it fills: what it can read, and what it
 * can act on. Only needs with options (a third-party app is actually chosen) have a catalog; an
 * included Freshservice need has nothing separate to show here. Some rows are not yet called by
 * any skill — the detail view says so rather than hiding them, since the app can still do them.
 */
const CONNECTOR_TOOLS: Partial<Record<NeedId, ConnectorTool[]>> = {
  dev: [
    { name: 'Read device', kind: 'read' },
    { name: 'Read install status', kind: 'read' },
    { name: 'Push a configuration profile', kind: 'act' },
    { name: 'Restart or sync a device', kind: 'act' },
    { name: 'Wipe a managed device', kind: 'act' },
  ],
};

/** The capability rows for this need's connected app; empty for a need with no catalog yet. */
export const connectorTools = (needId: NeedId): ConnectorTool[] => CONNECTOR_TOOLS[needId] ?? [];

/** Which of these skill uses call this exact capability. */
export const usersOfTool = (uses: SkillUse[], toolName: string): SkillUse[] => uses.filter((use) => use.skill.tool?.action === toolName);

/** The connector that sits in the Freshservice section and is connected by choice. */
export const TORII = 'Torii';

export type CardStatus = 'included' | 'in-use' | 'not-connected' | 'connected';
export type AppCard = {
  app: string;
  status: CardStatus;
  /** "Fills Service desk", "Can fill People directory"... */
  fill: string;
  /** For an app in use: how many skills it serves and the first few by name. */
  skills: { count: number; names: string[] } | null;
  action: 'use' | 'switch' | 'connect' | null;
  /** The need this card is about, when clicking it should open the side sheet. */
  need: Need | null;
  note?: string;
  /** One line on what the app does for the Studio. */
  about: string;
  /** How many different things the skills do with it. Null when the card is not about actions (a chat channel). */
  actions: number | null;
  /** The small label under the card when there is no action count. */
  tag?: string;
  /** Shown as a small "Recommended" tag until the connector is connected. */
  recommended?: boolean;
};

const unique = (items: string[]) => [...new Set(items)];

/** The cards a group shows for the Studio (no worker) or for one worker. */
export function groupCards(state: StudioState, group: AppGroup, worker?: WorkerId): AppCard[] {
  if (group.kind === 'fs') {
    // Torii sits with Freshservice's own apps but is connected by choice: it carries a Recommended tag until it is.
    const torii = (): AppCard => {
      const connected = Boolean(state.chatConnected[TORII]);
      return { app: TORII, need: null, skills: null, status: connected ? 'connected' : 'not-connected', fill: 'Connect it once for every worker', about: 'Discover the apps and assets your company uses, and fix who has access to them.', actions: null, action: connected ? null : 'connect', recommended: !connected };
    };
    return [...group.apps.map((app) => {
      const need = needs.find((item) => item.included === app) ?? null;
      const uses = need ? skillsForNeed(need, worker) : [];
      return {
        app, status: 'included' as const, need, action: null,
        fill: uses.length ? `Fills ${need!.name}` : `Not used${worker ? ` by ${workerById(worker).name}` : ''}`,
        skills: uses.length ? { count: uses.length, names: unique(uses.map((use) => use.skill.name)) } : null,
        about: need ? need.meaning : 'Included with Freshservice.',
        actions: actionsFor(uses).length || null,
      };
    }), ...(group.name === 'Freshservice' ? [torii()] : [])];
  }
  if (group.kind === 'need') {
    const need = needOfGroup(group)!;
    const chosen = appFor(state, need);
    const uses = skillsForNeed(need, worker);
    return groupApps(state, group).map((app) => {
      const inUse = chosen === app;
      return {
        app, need, status: inUse ? 'in-use' : 'not-connected',
        fill: inUse ? `Fills ${need.name}` : `Can fill ${need.name}`,
        skills: inUse && uses.length ? { count: uses.length, names: unique(uses.map((use) => use.skill.name)) } : null,
        about: `${need.meaning}${need.options?.find((option) => option.app === app)?.note ? ` ${need.options.find((option) => option.app === app)!.note}.` : ''}`,
        actions: actionsFor(uses).length || null,
        action: !inUse && (uses.length > 0 || !worker) ? (chosen ? 'switch' : 'use') : null,
      } satisfies AppCard;
    });
  }
  if (group.kind === 'connector') {
    // Out-of-the-box connectors: a plain list, each connected or not, tied to no need.
    return groupApps(state, group).map((app) => {
      const connected = Boolean(state.chatConnected[app]);
      return { app, need: null, skills: null, status: connected ? 'connected' : 'not-connected', fill: 'Connect it once for every worker', about: `Let your workers reach ${app}.`, actions: null, action: connected ? null : 'connect' } satisfies AppCard;
    });
  }
  if (group.kind === 'chat') {
    return groupApps(state, group).map((app) => {
      const connected = Boolean(state.chatConnected[app]);
      return { app, need: null, skills: null, status: connected ? 'connected' : 'not-connected', fill: 'Employees reach Concierge here', about: `Employees reach Employee Concierge in ${app}, and it answers there.`, actions: null, tag: 'Chat channel', action: connected ? null : 'connect' } satisfies AppCard;
    });
  }
  // No other kind of group is offered: there are no custom MCP servers.
  return [];
}

/**
 * The skills that lose a connector when it is disconnected, by worker: a knowledge connector is read by every skill that reads
 * knowledge, and any other connector is reached through Freshservice workflows. Chat apps also carry a channel, said apart.
 */
/** Whether one skill reaches this connector without calling it by name: a knowledge app is read by every knowledge skill, any other app through Freshservice workflows. */
export const skillReachesConnector = (app: string, item: { worker: WorkerId; skill: { id: string; tool?: { app: string } | null } }): boolean =>
  KNOWLEDGE_CONNECTORS[app] !== undefined ? workerById(item.worker).knowledgeSkillCandidates.includes(item.skill.id) : item.skill.tool?.app === 'Freshservice workflows';

export function skillsUsingConnector(app: string): { worker: WorkerId; names: string[] }[] {
  const hit = allSkills.filter((item) => skillReachesConnector(app, item));
  return [...new Set(hit.map((item) => item.worker))].map((worker) => ({ worker, names: hit.filter((item) => item.worker === worker).map((item) => item.skill.name) }));
}

/** Which worker's Tools page shows a group. Chat is Concierge's. */
export const groupShownFor = (group: AppGroup, worker?: WorkerId) => !group.onlyFor || !worker || worker === group.onlyFor;

/**
 * Does a tool match what someone typed in the Tools search? Its name, what it does and its
 * small label, every word of the query, in any order. An empty query matches everything.
 */
export function cardMatches(card: AppCard, query: string): boolean {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const hay = `${card.app} ${card.about} ${card.tag ?? ''}`.toLowerCase();
  return terms.every((term) => hay.includes(term));
}

/**
 * The jobs of a worker a connector's tool can apply to, worked out from the skills. A Freshservice workflow applies to the jobs whose skills
 * call it by name. Any other tool applies by what it does: a tool that only reads applies to every job; a tool that acts applies only to jobs
 * that have a skill that acts in a tool. A tool nothing qualifies for applies to every job, so the list is never empty.
 */
export function jobsUsingTool(worker: WorkerId, app: string, item: { name: string; kind: 'read' | 'act' }): string[] {
  const jobs = workerById(worker).jobs.filter((job) => !job.addon);
  const names = jobs.map((job) => job.name);
  // A tool no job can use applies to none: the list is empty, and the tool shows no job choice at all.
  const pick = (test: (job: (typeof jobs)[number]) => boolean) => jobs.filter(test).map((job) => job.name);
  if (app === 'Freshservice workflows') return pick((job) => job.skills.some((skill) => skill.tool?.app === app && skill.tool.action === item.name));
  if (item.kind === 'read') return names;
  return pick((job) => job.skills.some((skill) => skill.type === 'acts in a tool'));
}
