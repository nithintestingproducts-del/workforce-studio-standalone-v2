import { workers } from './content';
import { ASSIST_GROUPS, GROUP_OF, type AssistGroupId } from './assistGroups';
import type { Skill, WorkerId } from './types';

/** The workers that carry Human assist. Each lists the same Freshservice AI skills under its own ids. */
export const ASSIST_WORKERS: readonly WorkerId[] = ['tr', 'sh', 'hh'];

export { ASSIST_GROUPS, type AssistGroupId } from './assistGroups';

/** One thing Human assist can do for agents, whichever worker it runs on. */
export type AssistCapability = {
  id: string;
  name: string;
  does: string;
  type: Skill['type'];
  group: AssistGroupId;
  /** The workers that have it, with the skill id it goes by in each. */
  skills: Partial<Record<WorkerId, string>>;
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function build(): AssistCapability[] {
  const byId = new Map<string, AssistCapability>();
  for (const worker of workers) {
    for (const job of worker.jobs) {
      if (!job.addon) continue;
      for (const skill of job.skills) {
        const id = slug(skill.name);
        const found = byId.get(id) ?? { id, name: skill.name, does: skill.does, type: skill.type, group: GROUP_OF[skill.name] ?? 'busywork', skills: {} };
        found.skills[worker.id] = skill.id;
        byId.set(id, found);
      }
    }
  }
  // Group order first, then the order the content lists them in.
  const order = ASSIST_GROUPS.map((group) => group.id);
  return [...byId.values()].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
}

export const ASSIST_CATALOG: readonly AssistCapability[] = build();
export const assistCapabilityById = (id: string) => ASSIST_CATALOG.find((cap) => cap.id === id) ?? null;
export const assistWorkersOf = (cap: AssistCapability): WorkerId[] => ASSIST_WORKERS.filter((worker) => cap.skills[worker]);

const bySkill = new Map<string, { worker: WorkerId; cap: string }>(
  ASSIST_CATALOG.flatMap((cap) => assistWorkersOf(cap).map((worker) => [cap.skills[worker]!, { worker, cap: cap.id }] as const)),
);
/** The capability and worker behind a Human assist skill id, or null for any other skill. */
export const assistSkillInfo = (skillId: string) => bySkill.get(skillId) ?? null;
