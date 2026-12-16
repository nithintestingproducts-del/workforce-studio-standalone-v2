import type { CSSProperties } from 'react';
import { Icon } from '@freshworks/dew-components';
import { workers } from '../routes/onboarding/data';
import { DIGIT_SVG } from './digits/digitSvg';
import { ICON_BY_SLUG, ICON_BY_WORKER } from './digits/digitIcons';
import { DigitMotion, hasDigitMotion, type DigitExpression } from './digits/DigitMotion';
import { FALLBACK_ICON, WORKER_ICONS, digitSlug } from '../lib/workers/digits';
import './worker-avatar.css';

/** Any worker id spelling in use (`conc`, `concierge`, `software`, `change-planner`...). */
export type WorkerAvatarId = string;
/** The three workers with a built page, in either spelling. */
export type BuiltWorkerId = 'conc' | 'tr' | 'kc' | 'concierge' | 'resolver' | 'curator';
export type WorkerAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero' | number;
export type WorkerAvatarMotion = 'bob' | 'hover' | 'none';

type RouteId = 'concierge' | 'resolver' | 'curator';

const ROUTE_ID: Record<BuiltWorkerId, RouteId> = {
  conc: 'concierge',
  tr: 'resolver',
  kc: 'curator',
  concierge: 'concierge',
  resolver: 'resolver',
  curator: 'curator',
};

/** Maps either id spelling of a built worker to the route id; `undefined` for any other id. */
export function workerRouteId(id: BuiltWorkerId): RouteId;
export function workerRouteId(id: string): RouteId | undefined;
export function workerRouteId(id: string): RouteId | undefined {
  return isBuiltWorker(id) ? ROUTE_ID[id] : undefined;
}

/** True when the id is one of the three workers with a built page (either spelling). */
export function isBuiltWorker(id: string): id is BuiltWorkerId {
  return Object.prototype.hasOwnProperty.call(ROUTE_ID, id);
}

/** True when the id has Digit art (a wider question than `isBuiltWorker`). */
export function hasDigit(id: string): boolean {
  return digitSlug(id) !== undefined;
}

/** Display name of a built worker, exactly as the app prints it; `undefined` for any other id. */
export function workerAvatarName(id: BuiltWorkerId): string;
export function workerAvatarName(id: string): string | undefined;
export function workerAvatarName(id: string): string | undefined {
  const route = workerRouteId(id);
  return route && workers.find((w) => w.id === route)?.name;
}

/**
 * A worker's avatar: the gradient icon art where it exists, the Digit character (inline SVG,
 * bobs/blinks/hops on hover) for ids that don't have icon art yet, or a Dew icon as the last
 * resort. Decorative unless `label` is given (use it when the name is not printed beside it).
 * `size` is a named step or a pixel number; a parent class can still override `--wa-size`.
 */
const NAMED_PX: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero', number> = { xs: 20, sm: 24, md: 32, lg: 44, xl: 64, hero: 120 };

export default function WorkerAvatar({
  worker,
  size = 'md',
  motion = 'bob',
  label,
  className,
  expression,
  play,
}: {
  worker: WorkerAvatarId;
  size?: WorkerAvatarSize;
  motion?: WorkerAvatarMotion;
  label?: string;
  className?: string;
  /** What the worker is doing or feeling (Johnny's Digits expressions). Without it, a moving avatar idles at Neutral. */
  expression?: DigitExpression;
  /** Change it to replay a one-off expression. */
  play?: number;
}) {
  const slug = digitSlug(worker);
  const icon = ICON_BY_WORKER[worker] ?? (slug ? ICON_BY_SLUG[slug] : undefined);
  const named = typeof size === 'string';
  const style = {
    '--wa-delay': `${(worker.length % 5) * -0.5}s`,
    ...(named ? null : { '--wa-size': `${size}px` }),
  } as CSSProperties;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  const flat = named ? size === 'xs' : size < 24;
  const big = named ? size === 'lg' || size === 'xl' || size === 'hero' : size >= 44;
  const cls = [
    'wa',
    named ? `is-${size}` : '',
    `is-${motion}`,
    slug ? '' : 'is-fallback',
    icon ? 'is-icon' : '',
    flat ? 'is-flat' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  // The five main workers are drawn by the Digits expression engine: alive at rest, and able to show what they are doing.
  // Without a DOM (server render, tests) the icon art below is used instead.
  // They are alive everywhere, in Simple mode (subtle, made for the product); reduced motion keeps the same drawing still.
  if (slug && !ICON_BY_WORKER[worker] && hasDigitMotion(slug) && typeof DOMParser !== 'undefined') {
    const px = named ? NAMED_PX[size] : size;
    return (
      <span className={`${cls} is-engine`} style={style} {...a11y}>
        <DigitMotion slug={slug} size={px} expression={expression ?? 'default'} still={false} play={play} />
      </span>
    );
  }
  if (icon) {
    return (
      <span className={cls} style={style} {...a11y}>
        <img src={icon} alt="" />
      </span>
    );
  }
  return slug ? (
    <span className={cls} style={style} {...a11y} dangerouslySetInnerHTML={{ __html: DIGIT_SVG[slug] }} />
  ) : (
    <span className={cls} style={style} {...a11y}>
      <Icon name={WORKER_ICONS[worker] ?? FALLBACK_ICON} size={big ? 'md' : 'sm'} />
    </span>
  );
}
