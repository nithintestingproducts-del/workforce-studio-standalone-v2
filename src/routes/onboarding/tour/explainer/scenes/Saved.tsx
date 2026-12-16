import { accent } from '../components/Caption';
import { LightField } from '../components/Fields';
import { Check } from '../components/Graph';
import { at, enter, mix, staggerAt, useReduce } from '../motion';
import { exampleLabel, saved, savedStamp } from '../story.config';
import type { SceneProps } from './types';

/*
  Scene 4. The camera pulls back into a room. What was persisted floats in
  from deeper in the room, one record after another, and each is stamped
  Saved as it settles. Ref: Image references/c7c6d25a (refs/2).
*/

/** Depth placement per card: position on the stage, distance, and a slight turn toward the centre. */
const PLACES = [
  { left: 88, top: 176, z: -140, turn: 16 },
  { left: 936, top: 150, z: -90, turn: -16 },
  { left: 132, top: 470, z: 30, turn: 12 },
  { left: 900, top: 466, z: 0, turn: -12 },
];

const T = { camera: 0, cameraFor: 1500, pane: 250, cards: 700, cardStep: 90, stampAfter: 560 };

export function Saved({ scene, progress }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;

  const camera = at(progress, ms, T.camera, T.cameraFor);
  const pane = at(progress, ms, T.pane, 640);
  const head = at(progress, ms, T.pane + 120, 600);
  const sub = at(progress, ms, T.pane + 280, 520);
  const note = at(progress, ms, 2200, 500);

  // The pull-back: everything starts a little closer and settles to rest.
  const cameraStyle = reduce ? undefined : { transform: `scale(${mix(1.1, 1, camera)})` };

  return (
    <div className="scene">
      <LightField drift={progress} />

      <div className="camera" style={cameraStyle}>
        <div className="room" aria-hidden="true">
          <div className="room-floor" style={{ opacity: camera }} />
        </div>

        <div className="room-cards">
          {saved.map((card, index) => {
            const place = PLACES[index % PLACES.length];
            const start = staggerAt(T.cards, index, T.cardStep);
            const t = at(progress, ms, start, 720);
            const stamp = at(progress, ms, start + T.stampAfter, 380);
            const far = place.z < -60;
            const z = reduce ? place.z : mix(place.z - 220, place.z, t);
            return (
              <section
                key={card.id}
                className="frost saved-card"
                style={{
                  left: place.left,
                  top: place.top,
                  opacity: t,
                  transform: `translateZ(${z}px) rotateY(${place.turn}deg)`,
                  filter: far ? 'blur(0.6px)' : undefined,
                }}
                aria-label={`${card.title}, ${savedStamp.toLowerCase()}`}
              >
                <header className="saved-head">
                  <span className="saved-title">{card.title}</span>
                  <span className="status is-done" style={enter(stamp, reduce, { rise: 0, scaleFrom: 0.9 })}>
                    <Check /> {savedStamp}
                  </span>
                </header>
                <dl className="saved-rows">
                  {card.rows.map(([label, value]) => (
                    <div key={label} className="saved-row">
                      <dt className="num">{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          })}
        </div>

        {/* The glass headline, with the iridescent glow behind it. */}
        <div className="glass-glow" style={{ opacity: 0.75 * pane }} aria-hidden="true" />
        <div className="frost glass-pane" style={{ opacity: pane, transform: `translate(-50%, -50%) scale(${reduce ? 1 : mix(0.96, 1, pane)})` }}>
          <h2 className="cap-title" style={enter(head, reduce, { rise: 12 })}>
            {accent(scene.caption)}
          </h2>
          <p className="cap-sub" style={enter(sub, reduce, { rise: 8 })}>
            {scene.sub}
          </p>
        </div>
      </div>

      <span className="eyebrow-note" style={{ opacity: note }}>
        {exampleLabel}
      </span>
    </div>
  );
}
