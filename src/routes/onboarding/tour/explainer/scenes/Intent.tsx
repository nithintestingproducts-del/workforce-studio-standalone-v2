import WorkerAvatar from '../../../../../components/WorkerAvatar';
import { Caption } from '../components/Caption';
import { LightField } from '../components/Fields';
import { Avatar } from '../components/Graph';
import { at, easeInOut, enter, mix, staggerAt, useReduce } from '../motion';
import { concierge, customer, intent, palette, workers } from '../story.config';
import { phase } from '../timeline';
import type { SceneProps } from './types';

/*
  Scene 2. The ticket flies along the rail from Sam into the Concierge, which
  shimmers while it reads. Intent chips fan out from the hub, two fall away
  and one locks in, then a line draws toward the first worker.
  Ref: refs/4-hub-intent (hub with satellites on a rail, dotted guides).
*/

const HUB = { x: 640, y: 456 };
const RAIL_Y = HUB.y;
const PANEL = { left: 128, top: 360, width: 1024, height: 272 };
// Chips fan in an arc above the hub, clear of the panel's top edge.
const CHIP_RADIUS = 172;
const CHIP_ARC = { from: -146, to: -34 };

/** Storyboard, in ms of scene time. */
const T = {
  panel: 80,
  hub: 200,
  satellites: 320,
  tokenFrom: 700,
  tokenFor: 900,
  readFrom: 1600,
  readFor: 1500,
  chipsFrom: 3100,
  lockAt: 4300,
  lineFrom: 5200,
  lineFor: 800,
};

/** Satellites on the rail: the customer on the left, workers on the right. */
const satellites = [
  { key: 'customer', x: 232, actor: customer, label: customer.name },
  ...workers.map((worker, index) => ({ key: worker.id, x: 900 + index * 168, actor: worker, label: worker.name })),
];

export function Intent({ scene, progress }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;
  const now = progress * ms;

  const panel = at(progress, ms, T.panel, 600);
  const hub = at(progress, ms, T.hub, 600);

  // The ticket travels the rail from Sam into the hub, then is absorbed.
  const flyLinear = phase(now, T.tokenFrom, T.tokenFrom + T.tokenFor);
  const fly = easeInOut(flyLinear);
  const tokenX = reduce ? HUB.x : mix(satellites[0].x + 40, HUB.x - 70, fly);
  const tokenOpacity = flyLinear <= 0 ? 0 : reduce ? 1 - phase(now, T.tokenFrom + T.tokenFor, T.tokenFrom + T.tokenFor + 300) : 1 - at(progress, ms, T.tokenFrom + T.tokenFor - 80, 260);

  // While it reads: a soft highlight sweeps round the ring.
  const reading = phase(now, T.readFrom, T.readFrom + T.readFor);
  const readingVisible = at(progress, ms, T.readFrom, 300) * (1 - at(progress, ms, T.readFrom + T.readFor - 200, 300));
  const sweep = reduce ? 0 : reading * 540;

  const lock = at(progress, ms, T.lockAt, 420);
  const line = at(progress, ms, T.lineFrom, T.lineFor);
  const firstWorker = satellites[1];
  const lineStart = HUB.x + 74;
  const lineEnd = firstWorker.x - 38;

  return (
    <div className="scene">
      <LightField drift={progress} />

      {/* Soft panel and dotted guides, the structure from the hub reference. */}
      <div className="frost hub-panel" style={{ ...PANEL, ...enter(panel, reduce, { rise: 20 }) }} aria-hidden="true" />
      <svg width="1280" height="720" style={{ position: 'absolute', inset: 0, opacity: panel }} aria-hidden="true">
        <line x1="180" x2="1180" y1={RAIL_Y} y2={RAIL_Y} stroke="rgba(18,52,77,0.18)" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" />
        {satellites.map((satellite) => (
          <line
            key={satellite.key}
            x1={satellite.x}
            x2={satellite.x}
            y1={PANEL.top + 12}
            y2={PANEL.top + PANEL.height - 12}
            stroke="rgba(18,52,77,0.1)"
            strokeWidth="1.5"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        ))}
        {/* The match: a lit dotted path that draws from the hub to the first worker. */}
        {line > 0 ? (
          <line
            x1={lineStart}
            x2={reduce ? lineEnd : mix(lineStart, lineEnd, line)}
            y1={RAIL_Y}
            y2={RAIL_Y}
            stroke={palette.forward}
            strokeWidth="3"
            strokeDasharray="3 8"
            strokeLinecap="round"
            opacity={reduce ? line : 1}
          />
        ) : null}
      </svg>

      {satellites.map((satellite, index) => {
        const t = at(progress, ms, staggerAt(T.satellites, index), 560);
        const lit = index === 1 ? line : 0;
        const base = index === 0 ? 1 : mix(0.6, 1, lit);
        return (
          <div key={satellite.key} className="sat" style={{ left: satellite.x, top: RAIL_Y }}>
            <div style={{ ...enter(t, reduce, { rise: 12 }), opacity: t * base }}>
              <span className="sat-disc frost">
                <span className="sat-ring" style={{ opacity: lit }} aria-hidden="true" />
                <Avatar actor={satellite.actor} />
              </span>
              <span className="sat-label">{satellite.label}</span>
            </div>
          </div>
        );
      })}

      {/* The ticket, in flight along the rail. */}
      <span className="token" style={{ transform: `translate(${tokenX - 10}px, ${RAIL_Y - 10}px)`, opacity: tokenOpacity }} aria-hidden="true" />

      {/* The hub. */}
      <div className="hub" style={{ left: HUB.x, top: HUB.y }}>
        <div className="hub-inner" style={enter(hub, reduce, { rise: 0, scaleFrom: 0.9 })}>
          <span className="hub-glow" style={{ opacity: 0.55 + 0.45 * readingVisible }} aria-hidden="true" />
          <span className="hub-ring">
            <span className="hub-sweep" style={{ opacity: readingVisible, transform: `rotate(${sweep}deg)` }} aria-hidden="true" />
            <span className="hub-core">
              <WorkerAvatar worker="concierge" size={76} />
            </span>
          </span>
          <span className="hub-label">{concierge.name}</span>
          <span className="hub-reading" style={{ opacity: readingVisible }}>
            Reading the request
          </span>
        </div>
      </div>

      {/* Intent chips fan out from the hub, then two fall away and one locks in. */}
      {intent.chips.map((chip, index) => {
        const t = at(progress, ms, staggerAt(T.chipsFrom, index), 560);
        if (t <= 0) return null;
        const span = intent.chips.length > 1 ? index / (intent.chips.length - 1) : 0.5;
        const angle = (CHIP_ARC.from + (CHIP_ARC.to - CHIP_ARC.from) * span) * (Math.PI / 180);
        const radius = reduce ? CHIP_RADIUS : mix(48, CHIP_RADIUS, t);
        const x = HUB.x + Math.cos(angle) * radius;
        const y = HUB.y - 36 + Math.sin(angle) * radius;
        const opacity = chip.locked ? t : t * mix(1, 0.38, lock);
        return (
          <span
            key={chip.label}
            className={`chip intent-chip${chip.locked && lock > 0.5 ? ' is-locked' : ''}`}
            style={{ left: x, top: y, opacity, transform: `translate(-50%, -50%) scale(${reduce ? 1 : mix(0.88, 1, t)})` }}
          >
            {chip.label}
            {chip.locked ? (
              <span className="chip-meta chip-meta-float num" style={{ opacity: lock }}>
                {intent.confidence.toFixed(2)} · {intent.confidenceNote}
              </span>
            ) : null}
          </span>
        );
      })}

      <Caption scene={scene} progress={progress} />
    </div>
  );
}
