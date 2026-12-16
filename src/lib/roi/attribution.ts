/**
 * Attribution rule. Credit the work, not the request.
 * - Each job has "minutes saved"; each worker earns the minutes of the jobs it did.
 * - Several workers on one request: each earns its own jobs. The request total is capped at what a
 *   person would have spent; over the cap, every share scales down in proportion.
 * - A request handed to a person earns only the jobs done before the handoff.
 * - Reopened requests earn nothing. Solved = confirmed by the person, or no reply for 24 hours.
 * - Knowledge Curator earns from reopens it prevents and from questions answered by articles it wrote.
 */
import { WORKER_IDS, type WorkerId } from './config';

export const SOLVED_AFTER_MS = 24 * 60 * 60 * 1000;

export type Job = {
  worker: WorkerId;
  /** Minutes a person would have spent on this job. */
  minutes: number;
  /** When the job was done (ms since epoch). */
  doneAt: number;
};

export type RequestRecord = {
  id: string;
  /** Minutes a person would have spent on the whole request. The request never earns more than this. */
  humanMinutes: number;
  jobs: Job[];
  /** When the request went to a person (ms). Jobs done at or after this earn nothing. */
  handoffAt?: number;
  reopened?: boolean;
  /** The person confirmed it was solved. */
  confirmed?: boolean;
  /** When the crew last answered (ms). */
  lastAnswerAt?: number;
  /** When the requester replied after that answer (ms). */
  requesterRepliedAt?: number;
};

export type Attribution = {
  solved: boolean;
  /** Minutes earned per worker, after the handoff filter and the cap. */
  minutes: Record<WorkerId, number>;
  total: number;
  /** True when the shares were scaled down to the cap. */
  capped: boolean;
};

function emptyMinutes(): Record<WorkerId, number> {
  return Object.fromEntries(WORKER_IDS.map((id) => [id, 0])) as Record<WorkerId, number>;
}

/** Solved: not reopened, and either confirmed, or the crew answered and nobody replied for 24 hours. */
export function isSolved(r: RequestRecord, now: number): boolean {
  if (r.reopened) return false;
  if (r.confirmed) return true;
  if (r.lastAnswerAt === undefined) return false;
  if (r.requesterRepliedAt !== undefined && r.requesterRepliedAt >= r.lastAnswerAt) return false;
  return now - r.lastAnswerAt >= SOLVED_AFTER_MS;
}

export function attribute(r: RequestRecord, now: number): Attribution {
  const minutes = emptyMinutes();
  if (!isSolved(r, now)) return { solved: false, minutes, total: 0, capped: false };
  const counted = r.jobs.filter((j) => r.handoffAt === undefined || j.doneAt < r.handoffAt);
  for (const job of counted) minutes[job.worker] += job.minutes;
  const sum = WORKER_IDS.reduce((s, id) => s + minutes[id], 0);
  const capped = sum > r.humanMinutes && sum > 0;
  const scale = capped ? r.humanMinutes / sum : 1;
  if (capped) for (const id of WORKER_IDS) minutes[id] *= scale;
  return { solved: true, minutes, total: capped ? r.humanMinutes : sum, capped };
}

export type CuratorInput = {
  /** Reopens in the comparison window before the article existed, and after. */
  reopensBefore: number;
  reopensAfter: number;
  minutesPerReopen: number;
  /** Questions answered by articles the Curator wrote. */
  answers: number;
  minutesPerAnswer: number;
};

/** Minutes the Knowledge Curator earns, measured by comparing before and after. */
export function curatorMinutes(c: CuratorInput): number {
  const prevented = Math.max(0, c.reopensBefore - c.reopensAfter);
  return prevented * c.minutesPerReopen + c.answers * c.minutesPerAnswer;
}
