import type { WorkerId } from '../../lib/studio';
import type { FlowIconKey } from './flowIcons';

/*
  What a flow is, as data. A flow is one worker's "how it works" story: where requests arrive (sources), what the worker does (steps), how a
  request can end (endings), and the example requests to play (scenes), plus the worker's own look (its shape, colours and ring pattern).
  The picture reads this and draws it; the story reads this and plays it. A new worker's flow is one config object of this shape, registered
  in flows/index.ts. Positions are computed (geometry.ts), so any number of sources and endings works.
*/

/** The colours of a request's route, its signal and the running steps it leads to. Hex: they are the worker's own brand colours. */
export type FlowTheme = { lc: string; cc: string; rt: string; rb: string };
/** A worker's colours: the route and step colours, its own colour (`digit`) and the colour of its rings (`pat`). */
export type WorkerTheme = FlowTheme & { digit: string; pat: string };

/** One part of the worker's drawn shape. The fill is always the worker's colour. */
export type ShapePart = { tag: 'path'; d: string; transform?: string } | { tag: 'rect'; width: number; height: number; rx: number };

export type FlowDigit = {
  /** Where the worker sits in the 950 x 457 frame, and how big it is. */
  x: number; y: number; w: number; h: number;
  shape: ShapePart[];
  /** The eyes, relative to the shape. */
  eyes: { x: number; y: number; w: number; h: number; gap: number; r: number };
};

/** Where a request comes from: the pill on the left. */
export type FlowSource = { key: string; label: string; icon: FlowIconKey };

export type EndKind = 'done' | 'person' | 'handoff';
/** How a request can end: a card on the right. `becomes` is what the card turns into when the request is handed to another worker. */
export type FlowEnding = { key: string; kind: EndKind; icon: FlowIconKey; title: string; sub: string; becomes?: { title: string; icon: FlowIconKey } };

export type FlowScene = {
  key: string;
  /** The button's label: what the person says. */
  tab: string;
  source: string;
  ending: string;
  /** This request's own route colours, where they differ from the worker's. */
  theme?: Partial<FlowTheme>;
  /** The line at the top of the ticket card. */
  header: string;
  initials?: string;
  name: string;
  /** What the person wrote. */
  text: string;
  /** The line under the picture when the request arrives. */
  arrive: string;
  /** The line for each step, in order, as it runs. `null` for a step with no line. */
  steps?: (string | null)[];
  /** Steps this request does not need (by index): they show dim and are skipped. */
  skip?: number[];
  /** The line under the picture when the request has ended. */
  end: string;
  /** When another worker finished it: what happens as the result comes back to Concierge. */
  back?: string;
  /** What the worker says as it wakes, where this request differs from the worker's usual line. */
  take?: string;
};

export type FlowConfig = {
  id: string;
  worker: WorkerId;
  title: string;
  /** The picture's alt text. */
  label: string;
  theme: WorkerTheme;
  copy: { heading: string; sub: string; idle: string; take?: string };
  digit: FlowDigit;
  /** The worker's outline, repeated behind the picture. */
  pattern: { transform?: string; opacity?: number; paths: string[] };
  steps: string[];
  sources: FlowSource[];
  endings: FlowEnding[];
  scenes: FlowScene[];
};
