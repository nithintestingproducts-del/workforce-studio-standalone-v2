export type NodeKind =
  | 'event'
  | 'condition'
  | 'action'
  | 'reader'
  | 'app'
  | 'json'
  | 'expression'
  | 'web'
  | 'timer'
  | 'loop'
  | 'subflow';

export interface FlowNode {
  id: string;
  kind: NodeKind;
  title: string;
  /** Short step tag shown before the title, e.g. "T1" or "W4". */
  tag?: string;
  x: number;
  y: number;
}

export interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  /** `elbow` leaves the right side, runs across, then drops into the top of the target. */
  route?: 'straight' | 'elbow';
}

export const NODE_W = 214;
export const NODE_H = 74;
export const CANVAS_W = 2120;
export const CANVAS_H = 520;

export const KIND_META: Record<NodeKind, { label: string; color: string }> = {
  event: { label: 'Event', color: '#4aa88a' },
  condition: { label: 'Condition', color: '#e07f35' },
  action: { label: 'Action', color: '#86b4f6' },
  reader: { label: 'Reader', color: '#2f62dc' },
  app: { label: 'App', color: '#2f62dc' },
  json: { label: 'JSON Parser', color: '#2f62dc' },
  expression: { label: 'Expression', color: '#2f62dc' },
  web: { label: 'Web Request', color: '#2f62dc' },
  timer: { label: 'Timer', color: '#2f62dc' },
  loop: { label: 'Loop Block', color: '#7a3fd0' },
  subflow: { label: 'Subflow', color: '#2d6a4f' },
};

export const PALETTE: NodeKind[][] = [
  ['event', 'condition', 'action'],
  ['reader', 'app', 'json', 'expression', 'web', 'timer'],
  ['loop', 'subflow'],
];

const ROW1 = 70;
const ROW2 = 360;
const STEP = 300;

export const AMEX_NODES: FlowNode[] = [
  { id: 'n1', kind: 'event', title: 'Ticket is raised', x: 40, y: ROW1 },
  { id: 'n2', kind: 'condition', title: 'Ticket fields.priority is high', x: 40 + STEP, y: ROW1 },
  { id: 'n3', kind: 'action', title: 'Assign to Group', x: 40 + STEP * 2, y: ROW1 },
  { id: 'n4', kind: 'timer', tag: 'T1', title: 'Timer for 1 minutes', x: 40 + STEP * 3, y: ROW1 },
  { id: 'n5', kind: 'condition', title: 'Ticket fields.group is not none', x: 40 + STEP * 4, y: ROW2 },
  { id: 'n6', kind: 'web', tag: 'W4', title: 'Fetch Ticket info (Group ID)', x: 40 + STEP * 5, y: ROW2 },
  { id: 'n7', kind: 'json', title: 'Parse group response', x: 40 + STEP * 6, y: ROW2 },
  { id: 'n8', kind: 'expression', title: 'Set task due date', x: 40 + STEP * 7, y: ROW2 },
  { id: 'n9', kind: 'web', tag: 'W5', title: 'Create GBT task', x: 40 + STEP * 8, y: ROW2 },
  { id: 'n10', kind: 'action', title: 'Add note to ticket', x: 40 + STEP * 9, y: ROW2 },
];

export const AMEX_EDGES: FlowEdge[] = [
  { from: 'n1', to: 'n2' },
  { from: 'n2', to: 'n3', label: 'YES' },
  { from: 'n3', to: 'n4' },
  { from: 'n4', to: 'n5', route: 'elbow' },
  { from: 'n5', to: 'n6', label: 'YES' },
  { from: 'n6', to: 'n7' },
  { from: 'n7', to: 'n8' },
  { from: 'n8', to: 'n9' },
  { from: 'n9', to: 'n10' },
];

export interface WorkflowSummary {
  id: string;
  name: string;
  draft?: boolean;
  active: boolean;
  activatedOn?: string;
  updatedOn: string;
  by: string;
}

const BY = 'Gopinath Shunmuganathan';

export const WORKFLOWS: WorkflowSummary[] = [
  { id: 'amex-gbt-task', name: 'Amex GBT Task', active: true, activatedOn: '29 Mar, 2026', updatedOn: '29 Mar, 2026', by: BY },
  { id: 'amex-gbt-task-draft', name: 'Amex GBT Task', draft: true, active: false, updatedOn: '10 Nov, 2026', by: BY },
  { id: 'amex-gbt-second-workflow', name: 'Amex GBT Second workflow', active: true, activatedOn: '29 Mar, 2026', updatedOn: '29 Mar, 2026', by: BY },
  { id: 'loop-multiple-service-items', name: 'Copy of Loop for multiple service items', active: true, activatedOn: '08 May, 2026', updatedOn: '08 May, 2026', by: BY },
  { id: 'deleted-ticket', name: 'Deleted ticket', active: true, activatedOn: '20 May, 2026', updatedOn: '20 May, 2026', by: BY },
];

export function findWorkflow(id: string | undefined): WorkflowSummary {
  return WORKFLOWS.find((w) => w.id === id) ?? WORKFLOWS[0];
}

/** Example data for the last 30 days across all IT workflows. */
export const METRICS = {
  hoursSaved: 1108,
  deltaPct: 12.4,
  workingWeeks: 28,
  hourlyRate: 37,
  dollars: 41000,
  runs: 15820,
  minPerRun: 4.2,
  active: 98,
  total: 127,
};

/** A workflow created from an Improve recommendation: the trigger, then one node per SOP step, in order. */
export function flowFromSop(sop: string[], kindOf: (text: string) => { tone: 'act' | 'msg' | 'cond' | 'appr' | 'wait' }) {
  const KIND: Record<string, NodeKind> = { act: 'action', msg: 'action', cond: 'condition', appr: 'action', wait: 'timer' };
  const short = (t: string) => (t.length > 44 ? `${t.slice(0, 42).trimEnd()}…` : t);
  const nodes: FlowNode[] = [{ id: 'a0', kind: 'event', title: 'Ticket is raised', x: 40, y: 120 }];
  const edges: FlowEdge[] = [];
  sop.forEach((text, i) => {
    const kind = KIND[kindOf(text).tone] ?? 'action';
    nodes.push({ id: `a${i + 1}`, kind, title: short(text), x: 40 + 300 * (i + 1), y: 120 });
    edges.push({ from: `a${i}`, to: `a${i + 1}`, label: nodes[i].kind === 'condition' ? 'YES' : undefined });
  });
  return { nodes, edges };
}
