import raw from '../../../docs/rollout-v21/data/studio-content.json';
import { ASSIST_GROUPS, GROUP_OF } from './assistGroups';
import type { Job, Need, NeedId, SetupStepId, Skill, StudioContent, Worker, WorkerId } from './types';

/** The one source for workers, jobs, skills, needs, apps and knowledge. Nothing else in the app keeps a copy of this copy. */
export const studio = raw as unknown as StudioContent;

/**
 * The steps each worker shows on its Overview for launch. The content file keeps the full list; a step left out
 * here is hidden, not deleted. Concierge has no knowledge or tools to set, and gains Branding. No worker shows an
 * Approvals step: approvals are not part of the product for now.
 */
/** What starts each worker, in the words the Jobs page opens with. Concierge keeps the content file's: it is where employees begin. */
const TRIGGER: Partial<Record<WorkerId, { title: string; detail: string }>> = {
  tr: { title: 'When Employee Concierge gives it the ticket', detail: 'VPN, password, MFA and access' },
  sh: { title: 'When Employee Concierge gives it the ticket', detail: 'Software requests' },
  hh: { title: 'When Employee Concierge gives it the ticket', detail: 'Device and hardware requests' },
  kc: { title: 'When a ticket is resolved', detail: 'It then looks for what the articles are missing. Only in the folders you choose.' },
};

const LAUNCH_STEPS: Partial<Record<WorkerId, SetupStepId[]>> = {
  wc: ['jobs', 'branding', 'handover'],
  tr: ['knowledge', 'tools', 'jobs', 'handover'],
  hh: ['knowledge', 'tools', 'jobs', 'handover'],
  sh: ['knowledge', 'tools', 'jobs', 'handover'],
  kc: ['knowledge', 'jobs'],
};

/**
 * Freshworker: Human assist as a worker of its own, beside Knowledge Curator. It has one job, Work assist, and the capabilities Human assist
 * sorts Freshservice AI's capabilities into. The capabilities themselves stay on Ticket Resolver, Software Handler and Hardware
 * Handler as their add-on skills, so nothing is counted twice; Freshworker is where they are switched on and off.
 */
/** The Freshservice AI capabilities, once each, in group order: the skills of Freshworker's one job. Their ids are `mc-` and the capability's id. */
function workAssistSkills(): Skill[] {
  const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const seen = new Map<string, Skill & { group: number }>();
  for (const worker of studio.workers) {
    for (const job of worker.jobs) {
      if (!job.addon) continue;
      for (const skill of job.skills) {
        const id = slug(skill.name);
        if (seen.has(id)) continue;
        const group = ASSIST_GROUPS.findIndex((item) => item.id === (GROUP_OF[skill.name] ?? 'busywork'));
        seen.set(id, { id: `mc-${id}`, name: skill.name, does: skill.does, type: skill.type, tool: null, edit: 'none', exampleRuns: 0, group });
      }
    }
  }
  return [...seen.values()].sort((a, b) => a.group - b.group).map(({ group: _group, ...skill }) => skill);
}

const MY_CONCIERGE: Worker = {
  id: 'mc',
  name: 'Freshworker',
  initials: 'MC',
  color: '#7c3aed',
  role: 'For your agents',
  about: 'Helps your agents inside the tickets they already work in: better replies, faster context and less busywork.',
  sequential: false,
  setupSteps: ['knowledge', 'jobs'],
  trigger: { title: 'Whenever a ticket is handled by a human', detail: 'Only where you switch it on.' },
  handover: null,
  comingSoon: [],
  // One job, Work assist. Each Freshservice AI capability is a skill under it, switched on and off from the job's page.
  jobs: [{
    name: 'Work assist',
    short: 'Help me do some of my day-to-day tasks (reply suggestions, summarise tickets, etc.)',
    description: 'Help me do some of my day-to-day tasks (reply suggestions, summarise tickets, etc.)',
    startsWith: 'An agent opens a ticket',
    addon: false,
    offByDefault: false,
    skills: workAssistSkills(),
  }],
  // It reads the Freshservice knowledge base like the other workers, so its Knowledge page is the same page: a copy of Knowledge Curator's source.
  knowledge: structuredClone(studio.workers.find((worker) => worker.id === 'kc')!.knowledge.filter((source) => source.app === 'Freshservice')),
  knowledgeSkillCandidates: [],
};

/**
 * Automation Architect: a standalone worker beside Knowledge Curator and Freshworker. It does one thing: it reads your tickets and
 * recommends what to automate or improve (a repeated fix to turn into a workflow, a request to route straight to a worker, an
 * article that is missing). It changes nothing itself; every recommendation is for a person to review in Improve.
 */
const AUTOMATION_ARCHITECT: Worker = {
  id: 'aa',
  name: 'Automation Architect',
  initials: 'AA',
  color: '#0e7490',
  role: 'Background',
  about: 'Finds the recurring work that still reaches your agents, drafts it as an SOP in plain language, and generates the Freshservice workflow once you approve.',
  sequential: false,
  setupSteps: ['jobs'],
  trigger: { title: 'When you turn it on, then every week', detail: 'It only reads tickets. It never changes anything.' },
  handover: null,
  comingSoon: [],
  jobs: [
    {
      name: 'Discover opportunity',
      short: 'Reads recent tickets and finds work that repeats, waits or bounces between people.',
      description: 'Looks across your recent tickets for work that repeats, waits or bounces between people, and counts how often and how long each takes. It only reads.',
      startsWith: 'Resolved tickets from the last 90 days',
      addon: false,
      offByDefault: false,
      skills: [
        { id: 'aa1', name: 'Read recent tickets', does: 'Reads closed and resolved tickets from your lookback period. Leaves out spam and duplicates.', type: 'decides', tool: null, exampleRuns: 2140, edit: 'none' },
        { id: 'aa2', name: 'Find repeated work', does: 'Groups tickets that were solved the same way, and counts how often and how long each took.', type: 'decides', tool: null, exampleRuns: 96, edit: 'none' },
      ],
    },
    {
      name: 'Recommend fixes',
      short: 'Recommends one fix for each opportunity, with the time it would give back. You decide what to do.',
      description: 'For each opportunity, recommends one fix and the time it would give back. Every recommendation appears in Improve for a person to review. Nothing changes until you act.',
      startsWith: 'An opportunity it has found',
      addon: false,
      offByDefault: false,
      skills: [
        { id: 'aa3', name: 'Recommend a fix', does: 'Picks the fix that fits: a workflow to build, a request to route straight to a worker, or an article to write.', type: 'decides', tool: null, exampleRuns: 24, edit: 'none' },
        { id: 'aa4', name: 'Estimate the time it gives back', does: 'Works out the hours a fix would give back each week, from how often and how long the work takes today.', type: 'decides', tool: null, exampleRuns: 24, edit: 'none' },
      ],
    },
  ],
  knowledge: [],
  knowledgeSkillCandidates: [],
};

/**
 * Insights Finder: a standalone worker beside Automation Architect. It watches your service data (resolution time, satisfaction,
 * ticket volume, SLA) and tells the right team what is changing. It has no settings: it is set up by its jobs alone.
 */
const INSIGHTS_FINDER: Worker = {
  id: 'if',
  name: 'Insights Finder',
  initials: 'IF',
  color: '#6d28d9',
  role: 'Background',
  about: 'Finds what is changing in your service data, and tells the right person.',
  sequential: false,
  setupSteps: ['jobs'],
  trigger: { title: 'When you turn it on, then every week and month', detail: 'It only reads your data. It never changes anything.' },
  handover: null,
  comingSoon: [],
  jobs: [
    {
      name: 'Signal detection',
      short: 'Notices spikes, drops and targets at risk in your tickets, before anyone reports them.',
      description: 'Watches resolution time, satisfaction, ticket volume and SLA compliance, and notices when one moves, or when a target is at risk. It only reads.',
      startsWith: 'A weekly or monthly refresh',
      addon: false,
      offByDefault: false,
      skills: [
        { id: 'if1', name: 'Watch the service metrics', does: 'Compares each metric with the period before, per group and workspace, and flags the ones that moved.', type: 'decides', tool: null, exampleRuns: 4, edit: 'none' },
        { id: 'if2', name: 'Spot targets at risk', does: 'Finds the tickets that will miss their resolution target soon, and counts them.', type: 'decides', tool: null, exampleRuns: 4, edit: 'none' },
      ],
    },
    {
      name: 'Systemic diagnosis',
      short: 'Groups tickets that share a cause and works out what is behind them.',
      description: 'Groups tickets that share a cause, like a change or an out-of-date article, and works out what is behind the movement (root cause analysis).',
      startsWith: 'A signal it has detected',
      addon: false,
      offByDefault: false,
      skills: [
        { id: 'if3', name: 'Group tickets by cause', does: 'Finds tickets that share a cause and shows what they have in common.', type: 'decides', tool: null, exampleRuns: 10, edit: 'none' },
      ],
    },
    {
      name: 'Action recommendation',
      short: 'Suggests the next step and sends it to the team that owns it.',
      description: 'Suggests the next step (a fix, an article, or work a worker could take on) and sends it to the team that owns the area. Nothing changes until a person acts.',
      startsWith: 'A diagnosed cause',
      addon: false,
      offByDefault: false,
      skills: [
        { id: 'if4', name: 'Recommend the next step', does: 'Picks the next step and the team that owns it, and writes it up as an insight.', type: 'decides', tool: null, exampleRuns: 10, edit: 'none' },
      ],
    },
  ],
  knowledge: [],
  knowledgeSkillCandidates: [],
};

export const workers: readonly Worker[] = [
  ...studio.workers.map((worker) => {
    const next = LAUNCH_STEPS[worker.id] ? { ...worker, setupSteps: LAUNCH_STEPS[worker.id]! } : worker;
    return TRIGGER[worker.id] ? { ...next, trigger: TRIGGER[worker.id]! } : next;
  }),
  MY_CONCIERGE,
  AUTOMATION_ARCHITECT,
  INSIGHTS_FINDER,
];
export const needs: readonly Need[] = studio.needs;
/**
 * The tool groups the Studio offers. Custom MCP servers are not one of them: people cannot bring their own tools in. The content
 * file still lists that group and its example servers; neither is read.
 */
export const appGroups = studio.appGroups.filter((group) => group.kind !== 'mcp');

/** Optional workers do not hold up the Studio's deploy. Knowledge Curator works in the background (SPEC §3), and Freshworker works inside agents' tickets. */
export const OPTIONAL_WORKERS: readonly WorkerId[] = ['kc', 'mc', 'aa', 'if'];

export const workerById = (id: WorkerId): Worker => {
  const worker = workers.find((item) => item.id === id);
  if (!worker) throw new Error(`Unknown worker: ${id}`);
  return worker;
};

export const needById = (id: NeedId): Need => {
  const need = needs.find((item) => item.id === id);
  if (!need) throw new Error(`Unknown need: ${id}`);
  return need;
};

/** Needs that someone has to choose an app for. */
export const choosableNeeds: readonly Need[] = needs.filter((need) => need.options);

/** Which need an app name stands for: the included app, the placeholder a skill uses before one is chosen, or Knowledge. */
export function needForApp(app: string): Need | null {
  if (app === 'Knowledge') return needs.find((need) => need.id === 'kb') ?? null;
  return needs.find((need) => need.included === app || need.placeholderApp === app) ?? null;
}

export const skillNeed = (skill: Skill): Need | null => (skill.tool ? needForApp(skill.tool.app) : null);

export const jobKey = (worker: WorkerId, index: number) => `${worker}:${index}`;
export const jobOf = (worker: WorkerId, index: number): Job => {
  const job = workerById(worker).jobs[index];
  if (!job) throw new Error(`Unknown job: ${worker}:${index}`);
  return job;
};

export const allSkills: readonly { worker: WorkerId; job: number; skill: Skill }[] = workers.flatMap((worker) =>
  worker.jobs.flatMap((job, index) => job.skills.map((skill) => ({ worker: worker.id, job: index, skill }))),
);
export const skillById = (id: string) => allSkills.find((entry) => entry.skill.id === id) ?? null;
