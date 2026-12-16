/**
 * Crew-tab metrics from the Economics metric spec: capacity created, digit FTEs, work handled by
 * flow and type, MTTR, topics, channels, worker leaderboard and requesters.
 * EXAMPLE DATA (Acme). Hours come from the engine, so they match every other Economics view;
 * the 30-day counts below add up to the engine's 2,698 work items and scale with the period.
 */
import type { WorkerId } from '../roi/config';
import { PERIODS, type PeriodKey } from '../roi/periods';
import { TREND } from './data';
import { crewEconomics, type CrewEconomics } from './engine';
import { WORKER_KEYS, apportion, workerDist, type WorkerKey } from './records';

/** Share of the handed-over items that a Digit Worker passed on to a person to resolve (Routed to Human); the rest a person finished with the worker's help. EXAMPLE DATA. */
export const ROUTED_SHARE = 0.42;

export type FlowId = 'deflected' | 'auto' | 'handover';
export const FLOW_IDS: readonly FlowId[] = ['deflected', 'auto', 'handover'];
export const FLOW_LABEL: Record<FlowId, { name: string; note: string }> = {
  deflected: { name: 'Deflection', note: 'Solved in conversation, no ticket created. Counted on the Resolver' },
  auto: { name: 'Autonomous', note: 'Ticket or article completed by workers' },
  handover: { name: 'Human assisted', note: 'A person finished it' },
};

/** Engine worker id → records worker. */
const REC: Record<WorkerId, WorkerKey> = { conc: 'concierge', tr: 'resolver', sh: 'software', hh: 'hardware', kc: 'curator' };

/** Splits a worker's flow counts across its item types, in the same shares as its item-type totals. */
function splitFlowByType(flow: Record<FlowId, number>, types: Record<string, number>): Record<string, Record<FlowId, number>> {
  const perFlow = Object.fromEntries(FLOW_IDS.map((f) => [f, apportion(types, flow[f])])) as Record<FlowId, Record<string, number>>;
  return Object.fromEntries(Object.keys(types).map((type) => [type, Object.fromEntries(FLOW_IDS.map((f) => [f, perFlow[f][type]])) as Record<FlowId, number>]));
}

const TOPIC_MTTR: Record<string, string> = {
  'Password & access': '38 min', 'Software & licences': '2.6 hrs', 'How-to': '1.5 min', 'Devices & hardware': '3.4 hrs',
  'Policy & HR': '2 min', Outages: '1.1 hrs', Network: '1.8 hrs', Other: '–', 'Knowledge articles': '–',
};

type TopicRow = { id: string; name: string; items: number; hours: number; mttr: string };
type ChannelRow = { id: string; name: string; items: number; deltaPct: number };

/** How each channel's volume is trending vs. the period before. EXAMPLE DATA. */
const CHANNEL_DELTA: Record<string, number> = { Slack: 22, Teams: 9, Portal: -6 };

/** Crew topics and channels: the sum of each worker's, so they match the drill-down rows. */
function crewBreakdowns(period: PeriodKey): { topics: TopicRow[]; channels: ChannelRow[] } {
  const topics = new Map<string, TopicRow>();
  const channels = new Map<string, ChannelRow>();
  WORKER_KEYS.forEach((w) => {
    const d = workerDist(w, period);
    Object.entries(d.topics).forEach(([name, items]) => {
      const t = topics.get(name) ?? { id: name, name, items: 0, hours: 0, mttr: TOPIC_MTTR[name] ?? '–' };
      t.items += items; t.hours += (items * d.minutes) / 60; topics.set(name, t);
    });
    Object.entries(d.channels).forEach(([name, items]) => {
      const c = channels.get(name) ?? { id: name.toLowerCase(), name, items: 0, deltaPct: CHANNEL_DELTA[name] ?? 0 };
      c.items += items; channels.set(name, c);
    });
  });
  return { topics: [...topics.values()].sort((a, b) => b.items - a.items), channels: [...channels.values()].sort((a, b) => b.items - a.items) };
}

/** Distinct requesters do not scale linearly with days, so each period has its own figure. */
const UNIQUE_REQUESTERS: Record<'7' | '30' | '90', number> = { '7': 318, '30': 612, '90': 874 };

/** Distinct people grow slower than days: interpolate between the presets, then flatten. */
function uniqueRequesters(period: PeriodKey): number {
  if (period !== 'custom') return UNIQUE_REQUESTERS[period];
  const d = PERIODS.custom.days;
  if (d <= 7) return Math.round((318 * d) / 7);
  if (d <= 30) return Math.round(318 + ((612 - 318) * (d - 7)) / 23);
  if (d <= 90) return Math.round(612 + ((874 - 612) * (d - 30)) / 60);
  return Math.min(EMPLOYEES, Math.round(874 + (d - 90) * 1.2));
}
export const EMPLOYEES = 1240;
const HOURS_PER_FTE_YEAR = 2080;

/** Human MTTR (minutes) for tickets; the digital figure comes from Ticket Resolver. */
const HUMAN_TICKET_MTTR_MIN = 450;

export type SpecView = {
  crew: CrewEconomics;
  fte: number;
  workerFte: Record<WorkerId, number>;
  workHandled: number;
  workDeltaPct: number;
  flow: Record<FlowId, number>;
  /** The handed-over items in two: Human assisted and Routed to Human. They add up to flow.handover. */
  human: { assisted: number; routed: number };
  byType: { id: string; workerId: WorkerId; type: string; total: number; flow: Record<FlowId, number> }[];
  mttr: { worker: number; human: number };
  topics: TopicRow[];
  channels: ChannelRow[];
  requesters: { unique: number; sharePct: number; deltaPct: number; series: { label: string; value: number; quiet: boolean }[] };
  capacitySeries: { label: string; byWorker: Record<WorkerId, number>; total: number }[];
  /** Work no Human touched (deflected or autonomously resolved) and the share of capacity it created. */
  digitsAlone: { items: number; hours: number };
};


function requesterSeries(period: PeriodKey): SpecView['requesters']['series'] {
  if (period === '90') {
    return Array.from({ length: 13 }, (_, i) => ({ label: `W${i + 1}`, value: 300 + i * 9 + ((i * 37) % 23), quiet: false }));
  }
  const n = PERIODS[period].days;
  return Array.from({ length: n }, (_, i) => {
    const weekend = i % 7 === 5 || i % 7 === 6;
    const value = weekend ? 22 + (i % 3) : 80 + Math.round(i * 0.9) + ((i * 7) % 11);
    return { label: `Day ${i + 1}`, value, quiet: weekend };
  });
}

function humanSplit(handover: number): { assisted: number; routed: number } {
  const routed = Math.round(handover * ROUTED_SHARE);
  return { assisted: handover - routed, routed };
}

export function specView(period: PeriodKey): SpecView {
  const crew = crewEconomics(period);
  const days = PERIODS[period].days;
  const fteHours = (HOURS_PER_FTE_YEAR * days) / 365;

  const byType = crew.workers.flatMap((w) => {
    const d = workerDist(REC[w.id], period);
    const flow = { deflected: d.flow.deflected ?? 0, auto: d.flow.auto ?? 0, handover: d.flow.handover ?? 0 };
    const split = splitFlowByType(flow, d.types);
    return Object.entries(d.types).map(([type, total], i) => ({ id: i === 0 ? w.id : `${w.id}-${i}`, workerId: w.id, type, total, flow: split[type] }));
  });
  const flow = { deflected: 0, auto: 0, handover: 0 };
  byType.forEach((t) => FLOW_IDS.forEach((f) => { flow[f] += t.flow[f]; }));

  const tr = crew.workers.find((w) => w.id === 'tr');
  const shape = TREND[period];
  const capacitySeries = shape.labels.map((label, i) => {
    const byWorker = Object.fromEntries(crew.workers.map((w) => [w.id, w.hours * shape.shape[i]])) as Record<WorkerId, number>;
    return { label, byWorker, total: crew.hours * shape.shape[i] };
  });
  const unique = uniqueRequesters(period);

  // Hours follow each worker's minutes per item, scaled so the part never exceeds crew capacity.
  let aloneMin = 0;
  let allMin = 0;
  crew.workers.forEach((w) => {
    const d = workerDist(REC[w.id], period);
    aloneMin += ((d.flow.deflected ?? 0) + (d.flow.auto ?? 0)) * d.minutes;
    allMin += d.total * d.minutes;
  });

  return {
    crew,
    fte: crew.hours / fteHours,
    workerFte: Object.fromEntries(crew.workers.map((w) => [w.id, w.hours / fteHours])) as Record<WorkerId, number>,
    workHandled: byType.reduce((t, x) => t + x.total, 0),
    workDeltaPct: 12,
    flow,
    human: humanSplit(flow.handover),
    byType,
    mttr: { worker: tr?.meta.resolutionMin?.worker ?? 0, human: HUMAN_TICKET_MTTR_MIN },
    ...crewBreakdowns(period),
    requesters: { unique, sharePct: (unique / EMPLOYEES) * 100, deltaPct: 9, series: requesterSeries(period) },
    capacitySeries,
    digitsAlone: { items: flow.deflected + flow.auto, hours: allMin ? crew.hours * (aloneMin / allMin) : 0 },
  };
}
