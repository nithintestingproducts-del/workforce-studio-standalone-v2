import { Caption } from '../components/Caption';
import { LightField } from '../components/Fields';
import { Avatar } from '../components/Graph';
import { at, enter, staggerAt, useReduce } from '../motion';
import { concierge, ticket } from '../story.config';
import { GhostCard, SlackCard } from './SlackCard';
import type { SceneProps } from './types';

/*
  Scene 1. Older messages settle in from the back, then Sam's message rises to
  the front, then the Concierge's toast confirms pickup.
  Ref: Image references/d7810a9c (refs/1).
*/
export function Arrival({ scene, progress }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;

  const stackCount = ticket.stacked.length;
  const card = at(progress, ms, 900, 640);
  const toast = at(progress, ms, 2500, 460);

  return (
    <div className="scene">
      <LightField drift={progress} />

      {/* Tilted satellites at the edges, out of focus. They drift slowly the whole scene. */}
      {ticket.satellites.map((text, index) => {
        const t = at(progress, ms, staggerAt(250, index), 640);
        const drift = reduce ? 0 : progress * (index === 0 ? 14 : -14);
        const base = index === 0
          ? { left: 64, top: 186, transform: `translateY(${drift}px) rotate(-7deg)` }
          : { right: 56, top: 548, transform: `translateY(${drift}px) rotate(6deg)` };
        return (
          <GhostCard key={text} text={text} depth={3} style={{ ...base, width: 300, opacity: 0.55 * t }} />
        );
      })}

      {/* The stack: older messages, furthest first, receding behind the live one. */}
      {ticket.stacked.map((text, index) => {
        const depth = index + 1;
        const t = at(progress, ms, staggerAt(350, stackCount - index - 1), 560);
        return (
          <GhostCard
            key={text}
            text={text}
            depth={depth * 1.4}
            style={{
              left: 330 + depth * 22,
              width: 620 - depth * 44,
              top: 364 + depth * 26,
              zIndex: 10 - depth,
              opacity: (0.7 - depth * 0.16) * t,
              transform: reduce ? undefined : `translateY(${(1 - t) * 18}px)`,
            }}
          />
        );
      })}

      <div style={{ position: 'absolute', left: 330, top: 302, width: 620, zIndex: 20, ...enter(card, reduce, { rise: 36, scaleFrom: 0.98 }) }}>
        <SlackCard />
      </div>

      <div
        className="frost toast"
        style={{ left: 760, top: 256, zIndex: 30, transformOrigin: '0% 50%', ...enter(toast, reduce, { rise: 10, scaleFrom: 0.94 }) }}
        role="status"
      >
        <Avatar actor={concierge} />
        <span>{ticket.pickedUp}</span>
      </div>

      <Caption scene={scene} progress={progress} />
    </div>
  );
}
