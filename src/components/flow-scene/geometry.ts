import type { FlowConfig } from './flowTypes';

/*
  Where everything sits in the frame, worked out from the flow's data so that any number of sources and endings lays out the same way:
  the pills are spread evenly around the centre line, so are the endings, and every route is the same smooth curve between two points.
  The frame is the Figma frame (950 x 457), scaled to fit its container.
*/

export const FRAME = { w: 950, h: 457 } as const;
/** The centre line everything is aligned to. */
export const CY = 227.42;

export const SOURCE = { left: 64, w: 130, h: 40, pitch: 68.65, routeX: 193.6 } as const;
export const TICKET = { x: 259.48, right: 437.68 } as const;
export const WORKER_CARD = { left: 519.04, minRight: 663 } as const;
export const ENDING = { left: 698.83, w: 162, h: 44, routeX: 712 } as const;
export const STEP = { h: 18, gap: 9 } as const;

/** `n` positions spread evenly around the centre line, `pitch` apart. */
export const spread = (n: number, pitch: number): number[] => Array.from({ length: n }, (_, i) => CY + (i - (n - 1) / 2) * pitch);

/** A smooth route from (x0, y0) to (x1, y1): level, a gentle S, then level again. */
export function curve(x0: number, y0: number, x1: number, y1: number): string {
  if (Math.abs(y0 - y1) < 0.5) return `M${x0},${y0} H${x1}`;
  const m = x0 + (x1 - x0) * 0.35;
  const k = Math.min(18, (x1 - x0) * 0.28);
  return `M${x0},${y0} H${m - k} C${m + k * 0.6},${y0} ${m - k * 0.2},${y1} ${m + k * 1.4},${y1} H${x1}`;
}

export type Route = { d: string; startX: number; startY: number; x: number; y: number };

export type Layout = {
  sourceTop: Record<string, number>;
  endTop: Record<string, number>;
  tagLeft: number;
  tagTop: number[];
  /** Where the worker's card ends: wide enough for its widest step. */
  cardRight: number;
  ins: Record<string, Route>;
  outs: Record<string, Route>;
  mid: Route;
  /** The grey wires that are always there, under the ones that light up. */
  base: string[];
};

/** The layout of a flow. `widest` is the width of its widest step tag, measured on screen (or estimated before that). */
export function layoutFlow(flow: FlowConfig, widest: number): Layout {
  const { digit } = flow;
  const tagLeft = digit.x + digit.w + 7;
  const cardRight = Math.max(WORKER_CARD.minRight, tagLeft + widest + 13);
  const top0 = CY - (flow.steps.length * STEP.h + (flow.steps.length - 1) * STEP.gap) / 2;
  const srcY = spread(flow.sources.length, SOURCE.pitch);
  const endY = spread(flow.endings.length, flow.endings.length > 2 ? 67.3 : 72);
  const ins: Layout['ins'] = {};
  const outs: Layout['outs'] = {};
  const sourceTop: Layout['sourceTop'] = {};
  const endTop: Layout['endTop'] = {};
  flow.sources.forEach((s, i) => {
    ins[s.key] = { d: curve(SOURCE.routeX, srcY[i]!, TICKET.x, CY), startX: SOURCE.routeX, startY: srcY[i]!, x: TICKET.x, y: CY };
    sourceTop[s.key] = srcY[i]! - SOURCE.h / 2;
  });
  flow.endings.forEach((e, i) => {
    outs[e.key] = { d: curve(cardRight, CY, ENDING.routeX, endY[i]!), startX: cardRight, startY: CY, x: ENDING.routeX, y: endY[i]! };
    endTop[e.key] = endY[i]! - ENDING.h / 2;
  });
  const mid: Route = { d: `M${TICKET.right},${CY} H${digit.x}`, startX: TICKET.right, startY: CY, x: digit.x, y: CY };
  const base = [...Object.values(ins).map((r) => r.d), mid.d, `M${digit.x + digit.w},${CY} H${cardRight}`, ...Object.values(outs).map((r) => r.d)];
  return { sourceTop, endTop, tagLeft, tagTop: flow.steps.map((_, i) => top0 + i * (STEP.h + STEP.gap)), cardRight, ins, outs, mid, base };
}

/** A rough width for a step tag before it has been measured: 10.8px type plus its icon and padding. */
export const estimateTagWidth = (label: string): number => Math.round(label.length * 5.9 + 30);

/** The length of a route, measured once. Falls back to a plausible length where there is no SVG to ask (tests, server). */
export function lengthOf(d: string): number {
  if (typeof document === 'undefined') return 120;
  try {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const len = path.getTotalLength();
    return Number.isFinite(len) && len > 0 ? len : 120;
  } catch { return 120; }
}
