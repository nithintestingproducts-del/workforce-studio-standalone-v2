import { useId } from 'react';
import { motion } from 'motion/react';
import { move, useReducedMotion } from '../../motion';
import { STORIES } from './stories';

/** The five example requests. The selection highlight slides between them. */
export default function StoryChips({ storyId, onPick }: { storyId: string; onPick: (id: string) => void }) {
  const reduce = useReducedMotion();
  const pillId = useId();

  return (
    <div className="rl-chips" role="group" aria-label="Example request">
      {STORIES.map((item) => {
        const on = item.id === storyId;
        return (
          <button key={item.id} type="button" className={`rl-chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onPick(item.id)}>
            {on ? (
              <motion.span className="rl-chip-pill" layoutId={reduce ? undefined : pillId} transition={move} aria-hidden="true" />
            ) : null}
            <span className="rl-chip-title">{item.title}</span>
            <span className="rl-chip-tag">{item.tag}</span>
          </button>
        );
      })}
    </div>
  );
}
