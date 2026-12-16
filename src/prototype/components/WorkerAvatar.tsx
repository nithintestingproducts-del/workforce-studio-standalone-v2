import { workers, workersSprite } from '../routes/onboarding/data';
import './worker-avatar.css';

/** The built workers. Three id spellings are in use: roi/home (`conc`), routes (`concierge`). */
export type WorkerAvatarId = 'conc' | 'tr' | 'kc' | 'if' | 'concierge' | 'resolver' | 'curator' | 'insights' | 'hardware' | 'software';
export type WorkerAvatarSize = 'xs' | 'sm' | 'md' | 'lg';

const ROUTE_ID = {
  conc: 'concierge',
  tr: 'resolver',
  kc: 'curator',
  if: 'insights',
  concierge: 'concierge',
  resolver: 'resolver',
  curator: 'curator',
  insights: 'insights',
  hardware: 'hardware',
} as const;

/**
 * Software Handler is not in the roster sprite's worker list; it uses the shield-check cell, the same
 * icon the home page crew list shows. It has no route of its own, so it is not a built worker.
 */
const SOFTWARE = {
  name: 'Software Handler',
  crop: { ...workers.find((w) => w.id === 'hardware')!.crop, top: '-187.59%' },
};

/** Maps either id spelling to the route id (`concierge | resolver | curator | insights`). */
export function workerRouteId(id: Exclude<WorkerAvatarId, 'software'>): (typeof ROUTE_ID)[keyof typeof ROUTE_ID] {
  return ROUTE_ID[id];
}

/** True when the id is one of the built workers (either spelling). */
export function isBuiltWorker(id: string): id is WorkerAvatarId {
  return id in ROUTE_ID;
}

/** Display name, exactly as the app prints it. */
export function workerAvatarName(id: WorkerAvatarId): string {
  if (id === 'software') return SOFTWARE.name;
  return workers.find((w) => w.id === ROUTE_ID[id])!.name;
}

/**
 * A built worker's icon: the same sprite crop the sidebar crew list shows.
 * Decorative unless `label` is given (use it when the name is not printed beside it).
 * Override the size per place with `--wa-size` on a parent class.
 */
export default function WorkerAvatar({
  worker,
  size = 'md',
  label,
  className,
}: {
  worker: WorkerAvatarId;
  size?: WorkerAvatarSize;
  label?: string;
  className?: string;
}) {
  const crop = worker === 'software' ? SOFTWARE.crop : workers.find((w) => w.id === ROUTE_ID[worker])!.crop;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <span className={`wa is-${size}${className ? ` ${className}` : ''}`} {...a11y}>
      <img
        src={workersSprite}
        alt=""
        draggable={false}
        style={{ width: crop.imgW, height: crop.imgH, left: crop.left, top: crop.top }}
      />
    </span>
  );
}
