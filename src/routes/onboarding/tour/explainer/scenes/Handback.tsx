import { Caption } from '../components/Caption';
import { LightField } from '../components/Fields';
import { Kinetic, QuietField } from '../components/Kinetic';
import { at, enter, mix, useReduce } from '../motion';
import { closingType, handbackCloseAt } from '../story.config';
import { SlackCard } from './SlackCard';
import type { SceneProps } from './types';

/*
  Scene 7. Sam's message comes back into view, the Concierge's reply eases in
  under it, and the badge turns to Resolved. Then the card gathers into one
  point and the closing card sets its words in, kinetic-type style.
  Refs: Image references/d7810a9c (refs/1), then Image references/19ce7630.
*/
export function Handback({ scene, progress }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;
  const closeMs = handbackCloseAt * ms;

  const card = at(progress, ms, 150, 620);
  const reply = at(progress, ms, 1000, 620);
  const resolved = progress * ms >= 2100;

  // The gather: the card shrinks toward its centre and fades, just before the close.
  const gather = at(progress, ms, closeMs - 700, 700);
  const leadOut = 1 - at(progress, ms, closeMs - 600, 500);

  // The closing card fades up while the card is still gathering, so there is no empty frame.
  const closing = at(progress, ms, closeMs - 650, 800);

  const cardStyle = {
    ...enter(card, reduce, { rise: 30, scaleFrom: 0.98 }),
    ...(gather > 0
      ? {
          opacity: card * (1 - gather),
          transform: reduce ? undefined : `scale(${mix(1, 0.08, gather)})`,
        }
      : null),
  };

  return (
    <div className="scene">
      {closing < 1 ? (
        <div className="scene" style={{ opacity: 1 - closing }}>
          <LightField drift={progress} />
          <div style={{ position: 'absolute', left: 300, top: 236, width: 680, transformOrigin: '50% 50%', ...cardStyle }}>
            <SlackCard reply={reply} resolved={resolved} />
          </div>
          <div style={{ opacity: leadOut }}>
            <Caption scene={scene} progress={progress} text={scene.leadCaption ?? scene.caption} />
          </div>
        </div>
      ) : null}

      {closing > 0 ? (
        <div className="scene" style={{ opacity: closing }}>
          <QuietField />
          <Kinetic lines={closingType} caption={scene.caption} sub={scene.sub} progress={progress} sceneMs={ms} startMs={closeMs - 200} />
        </div>
      ) : null}
    </div>
  );
}
