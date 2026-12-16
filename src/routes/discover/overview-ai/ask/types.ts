/* The shape of one answer. The engine (engine.ts) decides what to say and in which form; the thread only renders it.
   An answer is a list of blocks, in reading order, the way a model streams a reply: some prose, then a table or a chart, then more prose. */

export type View = 'chart' | 'table';

export type Unit = '%' | 'hrs' | 'count';

export type Series = { id: string; label: string; values: number[] };

export type ChartSpec =
  /** Change over time: one or two lines over the same days, with an optional target line. */
  | { type: 'line'; title: string; subtitle: string; unit: Unit; x: string[]; series: Series[]; target?: { value: number; label: string }; domain?: [number, number] }
  /** Columns over days or categories. Two series are drawn side by side (grouped), never stacked on a second axis. */
  | { type: 'column'; title: string; subtitle: string; unit: Unit; x: string[]; series: Series[] }
  /** A ranked list: horizontal bars, largest first. */
  | { type: 'bar'; title: string; subtitle: string; unit: Unit; rows: { label: string; value: number; note?: string }[] };

export type MetricTile = { label: string; value: string; delta?: string; up?: boolean; good?: boolean | null; foot: string };

export type SlaState = 'breached' | 'due' | 'ok';

export type TicketRow = {
  /** A number in the Freshservice queue (#5152210), or a search ticket's key (#FS-197). */
  id: number | string;
  subject: string;
  type: 'Incident' | 'Service request';
  group: string;
  requester: string;
  assignee: string;
  age: string;
  sla: SlaState;
  slaText: string;
};

export type Block =
  | { kind: 'text'; md: string }
  | { kind: 'metrics'; items: MetricTile[] }
  | { kind: 'chart'; chart: ChartSpec; view?: View }
  | { kind: 'heatmap'; title: string; rowHead: string; columns: { id: string; label: string; risk?: boolean }[]; rows: { label: string; cells: number[]; total: number }[] }
  | { kind: 'tickets'; title: string; rows: TicketRow[]; total: number; pageSize: number }
  | { kind: 'callout'; tone: 'info' | 'warning'; md: string; action?: { label: string; prompt: string } };

export type Intent =
  | 'tickets' | 'tickets-breached' | 'tickets-unowned' | 'tickets-by-group'
  | 'sla' | 'solved' | 'csat' | 'mttr' | 'volume' | 'categories' | 'summary'
  | 'greeting' | 'fallback'
  /* Answers about the tickets raised in a window, from the AI Assistant search (search/searchEngine.ts). */
  | 'window-overview' | 'window-topics' | 'window-open' | 'window-health';

export type Reply = {
  intent: Intent;
  /** What the model "did" before answering. Shown one at a time while it works, then folded away. */
  steps: string[];
  blocks: Block[];
  /** The basis for every number in the answer: source, filters and period. */
  basis: string;
  followups: string[];
  /** The question whose filters a follow-up keeps ("Why is health critical?" after "billing tickets this month"). */
  scope?: string;
};

/** What the engine remembers between turns, so "next", "as a table" or "only the breached ones" refer to the last answer. */
export type Context = { last?: { intent: Intent; page: number }; scope?: string };
