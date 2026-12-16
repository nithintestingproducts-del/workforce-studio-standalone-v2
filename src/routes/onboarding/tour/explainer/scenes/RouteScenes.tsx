import type { CSSProperties } from 'react';
import { Caption } from '../components/Caption';
import { LightField } from '../components/Fields';
import { Brief, Check, Graph, Token } from '../components/Graph';
import { nodes, NODE_H } from '../graph';
import { at, enter, staggerAt, useReduce } from '../motion';
import { resolution, ticket } from '../story.config';
import { forwardFrame, resolvedFrame, returnFrame, type RouteFrame } from './route';
import type { SceneProps } from './types';

/*
  Scenes 3, 5 and 6 share one graph and one set of paths.
  Ref: Image references/183c46c0 (refs/3): white node cards on elbow connectors.
*/

function RouteStage({
  frame,
  onOpenActor,
  glow,
  showBrief = true,
  enterAt,
  briefStyle,
  tokenStyle,
}: {
  frame: RouteFrame;
  onOpenActor?: SceneProps['onOpenActor'];
  glow?: number;
  showBrief?: boolean;
  enterAt?: (index: number) => CSSProperties;
  briefStyle?: CSSProperties;
  tokenStyle?: CSSProperties;
}) {
  return (
    <>
      <Graph
        statuses={frame.statuses}
        lights={frame.lights}
        focus={frame.focus}
        glow={glow}
        trail={frame.trail}
        enterAt={enterAt}
        onOpen={onOpenActor}
      />
      {showBrief ? (
        <Brief lines={frame.brief} x={frame.briefAt.x} y={frame.briefAt.y} ticketId={ticket.id} style={briefStyle} />
      ) : null}
      <Token x={frame.token.x} y={frame.token.y} tone={frame.tokenTone} style={{ opacity: frame.tokenOpacity, ...tokenStyle }} />
    </>
  );
}

/** Scene 3. The token travels worker to worker; the brief fills a line at each. */
export function Traversal({ scene, progress, onOpenActor }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;
  const intro = 800;
  const frame = forwardFrame(progress, ms, reduce, intro);
  const briefIn = at(progress, ms, 420, 520);
  return (
    <div className="scene">
      <LightField drift={progress} />
      <RouteStage
        frame={frame}
        onOpenActor={onOpenActor}
        enterAt={(index) => enter(at(progress, ms, staggerAt(80, index, 90), 520), reduce, { rise: 16 })}
        briefStyle={{ opacity: briefIn }}
        tokenStyle={{ opacity: frame.tokenOpacity * at(progress, ms, 560, 300) }}
      />
      <Caption scene={scene} progress={progress} />
    </div>
  );
}

/** Scene 5. The last worker glows green and the resolution rises in beside it. */
export function Resolved({ scene, progress, onOpenActor }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;
  const last = nodes[nodes.length - 1];
  const cardX = Math.min(last.x - 36, 1280 - 32 - 340);
  const card = at(progress, ms, 800, 560);
  return (
    <div className="scene">
      <LightField drift={progress} />
      <RouteStage frame={resolvedFrame()} onOpenActor={onOpenActor} glow={at(progress, ms, 250, 700)} showBrief={false} />
      <div
        className="frost resolution"
        style={{ left: cardX, top: last.y + NODE_H + 28, ...enter(card, reduce, { rise: 18 }) }}
        role="status"
      >
        <span className="status is-done">
          <Check /> {resolution.title}
        </span>
        <p className="resolution-body">{resolution.body}</p>
        <p className="resolution-detail">{resolution.detail}</p>
      </div>
      <Caption scene={scene} progress={progress} />
    </div>
  );
}

/** Scene 6. The same route, walked back, re-lit in coral as the token passes. */
export function Return({ scene, progress, onOpenActor }: SceneProps) {
  const reduce = useReduce();
  const ms = scene.durationMs;
  const frame = returnFrame(progress, ms, reduce, 600);
  return (
    <div className="scene">
      <LightField drift={progress} />
      <RouteStage frame={frame} onOpenActor={onOpenActor} briefStyle={{ opacity: at(progress, ms, 200, 480) }} />
      <Caption scene={scene} progress={progress} />
    </div>
  );
}
