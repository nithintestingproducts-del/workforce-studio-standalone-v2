import WorkerAvatar, { hasDigit } from '../../../../components/WorkerAvatar';
import type { Actor } from './stories';

/**
 * The round-corner badge beside an actor in the thread (`mav`) and the relay map (`lav`).
 * Workers with a Digit show it; people, the Library and other non-worker actors keep their initials.
 */
export default function ActorAvatar({ actor, variant, small = false }: { actor: Actor; variant: 'mav' | 'lav'; small?: boolean }) {
  const cls = `${variant}${small ? ' sm' : ''} ${actor.kind}`;
  if (hasDigit(actor.id)) {
    return (
      <span className={`${cls} is-art`}>
        <WorkerAvatar worker={actor.id} size={variant === 'lav' ? 46 : small ? 22 : 38} motion="none" />
      </span>
    );
  }
  return <span className={cls}>{actor.initials}</span>;
}
