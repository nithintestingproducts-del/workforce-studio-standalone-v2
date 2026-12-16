import { connectors, hopCount, nodes, NODE_H, NODE_W, portIn, portOut } from '../graph';
import type { BriefLine, ConnectorLight, NodeStatus, Trail } from '../components/Graph';
import { concierge, stage, ticket, workers } from '../story.config';
import { easeInOut, easeOut, mix } from '../motion';
import { phase } from '../timeline';

/*
  Pure route state for scenes 3, 5 and 6: given progress, where is the token,
  what is each node's status, how much of each connector is lit, what is on
  the brief. No React and no timers, so any frame can be computed straight
  from the scrubber, and dragging backwards rewinds exactly.
*/

type Point = { x: number; y: number };

/* ---- Token position along the real connector path ------------------------------ */

let samplers: { path: SVGPathElement; length: number }[] | null = null;

/** Hidden copies of the connector paths, measured once, so the token follows the exact curve. */
function pathSamplers() {
  if (samplers || typeof document === 'undefined') return samplers;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.style.visibility = 'hidden';
  document.body.appendChild(svg);
  samplers = connectors.map((connector) => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', connector.d);
    svg.appendChild(path);
    return { path, length: path.getTotalLength() };
  });
  return samplers;
}

/** A point along connector `index`, `t` from 0 (start) to 1 (end). */
export function pointOnConnector(index: number, t: number): Point {
  const clamped = Math.min(Math.max(t, 0), 1);
  const sampled = pathSamplers()?.[index];
  if (sampled) {
    const point = sampled.path.getPointAtLength(sampled.length * clamped);
    return { x: point.x, y: point.y };
  }
  // No DOM (tests): straight line between the ports.
  const a = portOut(connectors[index].from);
  const b = portIn(connectors[index].to);
  return { x: mix(a.x, b.x, clamped), y: mix(a.y, b.y, clamped) };
}

/* ---- The brief ----------------------------------------------------------------- */

const BRIEF_W = 344;

/** The brief rides one baseline below the lowest node, so it slides sideways and never crosses a card or a connector. */
const BRIEF_Y = Math.max(...nodes.map((node) => node.y)) + NODE_H + 24;

/** Where the brief sits for a node: centred under it, inside the stage. */
export function briefPosition(nodeIndex: number): Point {
  const node = nodes[nodeIndex];
  const x = Math.min(Math.max(node.x + NODE_W / 2 - BRIEF_W / 2, 32), stage.width - 32 - BRIEF_W);
  return { x, y: BRIEF_Y };
}

const lerpPoint = (a: Point, b: Point, t: number): Point => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

/** Every line the route will add, with how filled-in each one is. */
function briefLines(filled: (workerIndex: number) => number): BriefLine[] {
  return [
    { actor: concierge, text: ticket.briefLine, filled: 1 },
    ...workers.map((worker, index) => ({ actor: worker, text: worker.briefLine, filled: filled(index) })),
  ];
}

export type RouteFrame = {
  token: Point;
  /** Token opacity: under reduced motion the token crossfades instead of travelling. */
  tokenOpacity: number;
  tokenTone: 'forward' | 'return';
  statuses: NodeStatus[];
  lights: ConnectorLight[];
  trail: Trail | null;
  focus: number | null;
  brief: BriefLine[];
  briefAt: Point;
};

/* ---- Scene 3: forward ------------------------------------------------------------ */

/** Within each hop, as fractions of the hop: travel, then Received, Working, Done. */
const FORWARD = { travelEnd: 0.32, receivedEnd: 0.45, workingEnd: 0.77, fill: 0.12 };

export function forwardFrame(progress: number, sceneMs: number, reduce: boolean, introMs: number): RouteFrame {
  const tailMs = 500;
  const hopMs = (sceneMs - introMs - tailMs) / hopCount;
  const ms = progress * sceneMs - introMs;
  const scaled = Math.min(Math.max(ms / hopMs, 0), hopCount - 0.0001);
  const hop = Math.floor(scaled);
  const local = ms < 0 ? 0 : scaled - hop;
  const target = hop + 1;

  const travelLinear = ms < 0 ? 0 : phase(local, 0, FORWARD.travelEnd);
  const travel = easeInOut(travelLinear);
  const arrived = local >= FORWARD.travelEnd;
  const onRoute = reduce ? (travelLinear < 0.5 ? 0 : 1) : travel;

  const statuses: NodeStatus[] = nodes.map((node) => {
    if (node.index < target) return 'done';
    if (node.index > target || !arrived) return 'idle';
    if (local < FORWARD.receivedEnd) return 'received';
    if (local < FORWARD.workingEnd) return 'working';
    return 'done';
  });

  const lights: ConnectorLight[] = connectors.map((_c, index) => ({
    forward: index < hop ? 1 : index === hop ? onRoute : 0,
    back: 0,
  }));

  // A worker's line fills in as it finishes, easing over a short window.
  const filled = (workerIndex: number) => {
    if (workerIndex < hop) return 1;
    if (workerIndex > hop) return 0;
    return easeOut(phase(local, FORWARD.workingEnd, FORWARD.workingEnd + FORWARD.fill));
  };

  // The brief follows the token a beat behind, so it reads as being carried.
  const follow = easeInOut(phase(travelLinear, 0.2, 1));

  return {
    token: pointOnConnector(hop, onRoute),
    tokenOpacity: reduce ? Math.abs(1 - 2 * travelLinear) * 0.999 + 0.001 : 1,
    tokenTone: 'forward',
    statuses,
    lights,
    trail: !reduce && travelLinear > 0 && travelLinear < 1 ? { connector: hop, t: travel, direction: 'forward' } : null,
    focus: travelLinear > 0.5 ? target : hop,
    brief: briefLines(filled),
    briefAt: lerpPoint(briefPosition(hop), briefPosition(target), reduce ? (travelLinear < 0.5 ? 0 : 1) : follow),
  };
}

/* ---- Scene 5: resolved ------------------------------------------------------------ */

export function resolvedFrame(): RouteFrame {
  const lastIndex = nodes.length - 1;
  return {
    token: portIn(nodes[lastIndex]),
    tokenOpacity: 1,
    tokenTone: 'forward',
    statuses: nodes.map(() => 'done'),
    lights: connectors.map(() => ({ forward: 1, back: 0 })),
    trail: null,
    focus: lastIndex,
    brief: briefLines(() => 1),
    briefAt: briefPosition(lastIndex),
  };
}

/* ---- Scene 6: the same paths, walked backwards ------------------------------------ */

/** Within each return hop: the node flashes "Handed back", then the token travels home. */
const RETURN = { travelStart: 0.14, travelEnd: 0.64 };

export function returnFrame(progress: number, sceneMs: number, reduce: boolean, introMs: number): RouteFrame {
  const tailMs = 700;
  const hopMs = (sceneMs - introMs - tailMs) / hopCount;
  const ms = progress * sceneMs - introMs;
  const scaled = Math.min(Math.max(ms / hopMs, 0), hopCount - 0.0001);
  const hop = Math.floor(scaled);
  const local = ms < 0 ? 0 : scaled - hop;
  const done = ms >= hopMs * hopCount;

  // Return hop 0 walks the last connector backwards.
  const connector = hopCount - 1 - hop;
  const fromNode = connector + 1;
  const toNode = connector;

  const travelLinear = done ? 1 : ms < 0 ? 0 : phase(local, RETURN.travelStart, RETURN.travelEnd);
  const travel = easeInOut(travelLinear);
  const onRoute = reduce ? (travelLinear < 0.5 ? 0 : 1) : travel;
  const arrived = done || local >= RETURN.travelEnd;

  const statuses: NodeStatus[] = nodes.map((node) => {
    // The node that just handed back flashes, then settles.
    if (node.index === fromNode && ms >= 0 && !arrived) return 'back';
    if (node.index === toNode && arrived) return toNode === 0 ? 'received' : 'back';
    return 'done';
  });

  const lights: ConnectorLight[] = connectors.map((_c, index) => ({
    forward: 1,
    back: index > connector ? 1 : index === connector ? onRoute : 0,
  }));

  const follow = easeInOut(phase(travelLinear, 0.2, 1));

  return {
    token: pointOnConnector(connector, 1 - onRoute),
    tokenOpacity: reduce ? Math.abs(1 - 2 * travelLinear) * 0.999 + 0.001 : 1,
    tokenTone: 'return',
    statuses,
    lights,
    trail: !reduce && travelLinear > 0 && travelLinear < 1 ? { connector, t: 1 - travel, direction: 'back' } : null,
    focus: travelLinear > 0.5 ? toNode : fromNode,
    brief: briefLines(() => 1),
    briefAt: lerpPoint(briefPosition(fromNode), briefPosition(toNode), reduce ? (travelLinear < 0.5 ? 0 : 1) : follow),
  };
}
