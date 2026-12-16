import WorkerAvatar from './WorkerAvatar';
import './worker-mark.css';

/** Every spelling of a worker id used around the app, mapped to the worker's own icon art. Anything else is left to the caller. */
const SLUG: Record<string, string> = {
  concierge: 'concierge', conc: 'concierge', wc: 'concierge', 'workplace-concierge': 'concierge',
  resolver: 'resolver', tr: 'resolver', 'ticket-resolver': 'resolver',
  software: 'software', sh: 'software', 'software-handler': 'software',
  hardware: 'hardware', hh: 'hardware', 'hardware-handler': 'hardware',
  curator: 'curator', kc: 'curator', 'knowledge-curator': 'curator',
  'my-concierge': 'my-concierge', mc: 'my-concierge',
};

export const ownIcon = (id: unknown): string | undefined => (typeof id === 'string' ? SLUG[id] : undefined);

/** A number is the size you asked for. The named small steps are 16 x 16, the icon beside a worker's name. */
export const markSize = (size: unknown): number => (typeof size === 'number' ? size : size === 'lg' || size === 'xl' || size === 'hero' ? 32 : 16);

/**
 * A worker's icon in a square bounding box with equal padding on every side. The box is the same for every worker; the
 * art is scaled to fit inside it without stretching, so a wide icon (the ticket) and a round one (the concierge) take
 * the same room and read at the same weight.
 */
export function WorkerMark({ worker, size = 16, label, className }: { worker: string; size?: unknown; label?: string; className?: string }) {
  const box = markSize(size);
  const pad = box >= 24 ? 2 : 1;
  return (
    <span className={`wm${className ? ` ${className}` : ''}`} style={{ width: box, height: box, padding: pad }}>
      <WorkerAvatar worker={ownIcon(worker) ?? worker} size={box - pad * 2} motion="none" label={label} />
    </span>
  );
}
