import { concierge, stage, workers, type Actor } from './story.config';

/*
  The route graph: the Concierge, then each worker, left to right in a gentle
  zigzag. Positions and connector paths are computed from the worker list, so
  adding a worker in the config re-lays out the graph.

  Scenes 3, 5 and 6 all use these same paths. The return trip in scene 6
  walks them backwards, which is what makes "same route back" read.
*/

export const NODE_W = 248;
export const NODE_H = 128;

const MARGIN_X = 96;
// A shallow zigzag: enough to read as a route, low enough that the brief fits under any node.
const ROW_HIGH = 244;
const ROW_LOW = 336;

export type GraphNode = { actor: Actor; x: number; y: number; index: number };

export const route: Actor[] = [concierge, ...workers];

export const nodes: GraphNode[] = route.map((actor, index) => {
  const count = route.length;
  const usable = stage.width - MARGIN_X * 2 - NODE_W;
  const x = count === 1 ? stage.width / 2 - NODE_W / 2 : MARGIN_X + (usable * index) / (count - 1);
  return { actor, x, y: index % 2 === 0 ? ROW_HIGH : ROW_LOW, index };
});

/** Where a connector leaves a node (right edge, middle) and enters one (left edge, middle). */
export const portOut = (node: GraphNode) => ({ x: node.x + NODE_W, y: node.y + NODE_H / 2 });
export const portIn = (node: GraphNode) => ({ x: node.x, y: node.y + NODE_H / 2 });

/** A rounded elbow from one node's right port to the next node's left port. */
export function connectorPath(from: GraphNode, to: GraphNode, radius = 20) {
  const a = portOut(from);
  const b = portIn(to);
  if (Math.abs(a.y - b.y) < 1) return `M${a.x} ${a.y} H${b.x}`;
  const mid = (a.x + b.x) / 2;
  const dir = b.y > a.y ? 1 : -1;
  const r = Math.min(radius, Math.abs(b.y - a.y) / 2, (b.x - a.x) / 4);
  return [
    `M${a.x} ${a.y}`,
    `H${mid - r}`,
    `Q${mid} ${a.y} ${mid} ${a.y + dir * r}`,
    `V${b.y - dir * r}`,
    `Q${mid} ${b.y} ${mid + r} ${b.y}`,
    `H${b.x}`,
  ].join(' ');
}

/** One path per hop: route[i] to route[i + 1]. */
export const connectors = nodes.slice(1).map((node, index) => ({
  id: `${nodes[index].actor.id}-${node.actor.id}`,
  d: connectorPath(nodes[index], node),
  from: nodes[index],
  to: node,
}));

export const hopCount = connectors.length;
