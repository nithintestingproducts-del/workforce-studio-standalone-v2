import ActorAvatar from './ActorAvatar';
import type { Actor } from './stories';

export default function TypingIndicator({ actor }: { actor: Actor }) {
  return (
    <div className="typing">
      <ActorAvatar actor={actor} variant="mav" small />
      {actor.name} is working
      <span className="dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
