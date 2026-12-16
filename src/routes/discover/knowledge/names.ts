import { allSkills, type WorkerId } from '../../../lib/studio';

/** A skill's name from its id, for "Read by …" lines. */
export const skillNameOf = (_worker: WorkerId, id: string): string => allSkills.find((entry) => entry.skill.id === id)?.skill.name ?? '';
