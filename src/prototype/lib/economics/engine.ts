/** Pure Economics views. Hours only (Phase 1): no money, no FTE. Every Economics screen reads these. */
import { WORKER_IDS, type WorkerId } from '../roi/config';
import { WORKERS, workerById } from '../roi/mock';
import { PERIODS, scaleMonthly, type PeriodKey } from '../roi/periods';
import { JOB_META, TREND, WORKER_META, type Category, type PathId, type WorkerMeta } from './data';

export const PATH_IDS: readonly PathId[] = ['auto', 'handover', 'assist'];

export type JobRow = {
  id: string;
  name: string;
  category: Category;
  minutes: number;
  realized: number;
  attempted: number;
  hours: number;
  unrealizedHours: number;
};

export type PathHours = Record<PathId, number>;

export type WorkerEconomics = {
  id: WorkerId;
  routeId: 'concierge' | 'resolver' | 'software' | 'hardware' | 'curator';
  name: string;
  meta: WorkerMeta;
  jobs: JobRow[];
  /** Capacity freed: realized jobs × human-equivalent minutes. */
  hours: number;
  unrealizedHours: number;
  pendingHours: number;
  realized: number;
  attempted: number;
  /** Artefacts with at least one realized job. */
  artefacts: number;
  deflected: number;
  paths: PathHours;
  /** Human minutes per realized job, on average. */
  humanMinPerJob: number;
  /** How many times faster than a person. */
  speedMultiple: number;
};

export type CrewEconomics = {
  period: PeriodKey;
  workers: WorkerEconomics[];
  hours: number;
  unrealizedHours: number;
  pendingHours: number;
  realized: number;
  attempted: number;
  artefacts: number;
  deflected: number;
  paths: PathHours;
  deltaPct: number;
};

const sum = <T>(list: T[], pick: (x: T) => number) => list.reduce((s, x) => s + pick(x), 0);
const emptyPaths = (): PathHours => ({ auto: 0, handover: 0, assist: 0 });

export function workerEconomics(id: WorkerId, period: PeriodKey): WorkerEconomics {
  const w = workerById(id);
  const meta = WORKER_META[id];
  const days = PERIODS[period].days;
  const paths = emptyPaths();

  const jobs = w.items.map((item): JobRow => {
    const job = JOB_META[item.id];
    const realized = scaleMonthly(item.count30, days);
    const attempted = realized / job.realizedRate;
    const hours = (realized * item.minutes) / 60;
    PATH_IDS.forEach((p) => { paths[p] += hours * job.paths[p]; });
    return {
      id: item.id, name: item.name, category: job.category, minutes: item.minutes, realized, attempted, hours,
      unrealizedHours: ((attempted - realized) * item.minutes) / 60,
    };
  });

  const hours = sum(jobs, (j) => j.hours);
  const realized = sum(jobs, (j) => j.realized);
  const humanMinPerJob = realized ? (hours * 60) / realized : 0;
  return {
    id, routeId: w.routeId, name: w.name, meta, jobs, hours, realized, paths, humanMinPerJob,
    attempted: sum(jobs, (j) => j.attempted),
    unrealizedHours: sum(jobs, (j) => j.unrealizedHours),
    pendingHours: meta.pendingHours,
    artefacts: scaleMonthly(w.base30, days),
    deflected: scaleMonthly(meta.deflected30, days),
    speedMultiple: (humanMinPerJob * 60) / meta.agentSeconds,
  };
}

export function crewEconomics(period: PeriodKey): CrewEconomics {
  const workers = WORKER_IDS.map((id) => workerEconomics(id, period));
  const paths = emptyPaths();
  workers.forEach((w) => PATH_IDS.forEach((p) => { paths[p] += w.paths[p]; }));
  return {
    period, workers, paths,
    hours: sum(workers, (w) => w.hours),
    unrealizedHours: sum(workers, (w) => w.unrealizedHours),
    pendingHours: sum(workers, (w) => w.pendingHours),
    realized: sum(workers, (w) => w.realized),
    attempted: sum(workers, (w) => w.attempted),
    artefacts: sum(workers, (w) => w.artefacts),
    deflected: sum(workers, (w) => w.deflected),
    deltaPct: TREND[period].deltaPct,
  };
}

export type TrendPoint = { label: string; hours: number };

/** The period's hours split into days, weeks or months. Points add up to `hours`. */
export function trendSeries(hours: number, period: PeriodKey): TrendPoint[] {
  const t = TREND[period];
  return t.labels.map((label, i) => ({ label, hours: hours * t.shape[i] }));
}

export function workerByRouteId(routeId: string): WorkerId | undefined {
  return WORKERS.find((w) => w.routeId === routeId)?.id;
}

/** "1.7 min", "2.1 hrs". */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes.toFixed(minutes < 10 ? 1 : 0)} min`;
  return `${(minutes / 60).toFixed(1)} hrs`;
}
