/**
 * Software and Hardware Handler pages, from their metric sheets. EXAMPLE DATA (Acme). These figures
 * do not feed the crew totals yet. Deflection is counted here (and on the Resolver), never on the Concierge.
 */
import { PERIODS, periodLead, scaleMonthly, type PeriodKey } from '../roi/periods';
import { capacityOf, hoursByTopic, mttrOf, ramp, up } from './detailKit';
import softwareArt from '../../assets/discover/workers/software-handler.png';
import hardwareArt from '../../assets/discover/workers/hardware-handler.png';
import type { WorkerDetail } from './workers';

type Kind = 'software' | 'hardware';

/** 30-day example figures per Handler. Flow parts add up to `withHandler`. */
export const SPEC: Record<Kind, {
  name: string; role: string; hours: number; total: number; withHandler: number;
  flow: { deflected: number; auto: number; handover: number };
  mttr: { dw: number; human: number; unit: 'hrs' }; mtta: { dw: number; human: number };
  sla: { dw: number; human: number };
  jobs: Record<string, number>; topics: Record<string, number>; channels: Record<string, number>;
  typeA: { title: string; parts: Record<string, number> }; typeB: { title: string; parts: Record<string, number> };
  reasons: Record<string, number>;
}> = {
  software: {
    name: 'Software Handler', role: 'Fulfils software access and install requests',
    hours: 96, total: 640, withHandler: 452,
    flow: { deflected: 118, auto: 254, handover: 80 },
    mttr: { dw: 1.4, human: 9.6, unit: 'hrs' }, mtta: { dw: 2.1, human: 22 }, sla: { dw: 9, human: 41 },
    jobs: { Validate: 36, 'Select workflow': 28, Fulfil: 36 },
    topics: { 'Licence request': 150, 'Install software': 112, 'Access to an app': 96, 'Licence renewal': 54, 'Remove software': 40 },
    channels: { Slack: 210, Teams: 148, Portal: 94 },
    typeA: { title: 'Requests by software type', parts: { SaaS: 286, Desktop: 166 } },
    typeB: { title: 'Requests by publisher', parts: { Microsoft: 124, Adobe: 92, Atlassian: 78, Figma: 64, Other: 94 } },
    reasons: { Inconclusive: 34, Blocked: 29, Misrouted: 17 },
  },
  hardware: {
    name: 'Hardware Handler', role: 'Fulfils hardware requests',
    hours: 74, total: 410, withHandler: 286,
    flow: { deflected: 52, auto: 168, handover: 66 },
    mttr: { dw: 18, human: 52, unit: 'hrs' }, mtta: { dw: 3.0, human: 35 }, sla: { dw: 8, human: 29 },
    jobs: { Validate: 31, 'Select workflow': 24, Fulfil: 45 },
    topics: { 'New laptop': 92, 'Monitor or dock': 70, 'Replace broken device': 58, Peripherals: 42, 'Mobile phone': 24 },
    channels: { Slack: 124, Teams: 98, Portal: 64 },
    typeA: { title: 'Service requests by hardware type', parts: { Laptop: 122, Monitor: 68, Peripherals: 58, Mobile: 38 } },
    typeB: { title: 'Requests by location', parts: { London: 88, 'New York': 76, Bengaluru: 72, Remote: 50 } },
    reasons: { Inconclusive: 21, Blocked: 16, Misrouted: 11, 'Stock unavailable': 18 },
  },
};

const scaleAll = (m: Record<string, number>, f: (v: number) => number) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, f(v)]));
const fmt = (v: number) => v.toLocaleString('en-US');

export function handlerDetail(kind: Kind, period: PeriodKey, _labels: string[]): WorkerDetail {
  return kind === 'software' ? softwareDetail(period) : hardwareDetail(period);
}

/**
 * The Hardware Handler's page, from its metric sheet: KPI tiles (capacity, service requests, MTTR, first response, SLA breached),
 * with vs without the Handler, flow, jobs usage and topic. Trends, requests by type and handed-over reasons are left out,
 * as the sheet strikes them. EXAMPLE DATA.
 */
function hardwareDetail(period: PeriodKey): WorkerDetail {
  const s = SPEC.hardware;
  const days = PERIODS[period].days;
  const n = (v: number) => Math.round(scaleMonthly(v, days));
  const hours = n(s.hours);
  const flow = { deflected: n(s.flow.deflected), auto: n(s.flow.auto), handover: n(s.flow.handover) };
  // With the Handler = every request it worked on, so it equals the three flows; without = handled by people only.
  const withH = flow.deflected + flow.auto + flow.handover;
  const without = n(s.total - s.withHandler);
  const total = withH + without;
  const sla = n(s.sla.dw);
  const fte = hours / ((2080 * days) / 365);
  return {
    id: 'hardware', name: s.name, short: 'Hardware Handler', role: s.role, live: true, art: hardwareArt, hours,
    sentence: `${periodLead(period)} ${s.name} has created **${fmt(hours)} hrs** of digital capacity, the equivalent of **${fte.toFixed(1)} ${fte.toFixed(1) === '1.0' ? 'FTE' : 'FTEs'}**.`,
    capacity: capacityOf(hours, 24, fte, [
      { id: 'resolved', tone: 'auto', title: 'Resolved by Digits', rows: [
        { label: 'Deflection', weight: flow.deflected, count: flow.deflected },
        { label: 'Autonomous', weight: flow.auto, count: flow.auto }] },
      { id: 'assisted', tone: 'handover', title: 'Assisted by Digits', rows: [
        { label: 'Handed over', weight: Math.max(1, Math.round(flow.handover * 0.5)), count: flow.handover }] }]),
    headline: [
      { kind: 'kpi', hero: true, label: 'Capacity created', value: fmt(hours), unit: 'hrs', delta: up(hours, 24, ' hrs'), info: 'Capacity created by the Handler’s jobs' },
      { kind: 'kpi', label: 'Total service requests from DW', value: fmt(total), delta: up(total, 8), info: 'Hardware service requests in the period' },
      { kind: 'kpi', goodWhen: 'down', label: 'MTTR (Fulfilment time)', value: String(s.mttr.dw), unit: s.mttr.unit, delta: '▼ 2 hrs', info: 'Average fulfilment time of requests in the period, using the time rule' },
      { kind: 'kpi', goodWhen: 'down', label: 'First response (MTTA)', value: String(s.mtta.dw), unit: 'min', delta: '▼ 0.4 min', info: 'First response time' },
      { kind: 'kpi', goodWhen: 'down', label: 'SLA breached', value: fmt(sla), delta: `▼ ${Math.max(1, Math.round(sla * 0.3 / 0.7))}`, info: 'Items that breached their resolution SLA' },
      // Hidden when there is no capacity to split by topic.
      ...(hours > 0 ? [{ kind: 'tree' as const, wide: true, title: 'Service requests by topic', meta: 'Size = capacity created (hrs)', unit: 'hrs', items: hoursByTopic(scaleAll(s.topics, n), hours) }] : []),
    ],
    sections: [
      { title: 'Work mix', blocks: [
        { kind: 'donut', title: 'Service requests by hardware type', meta: 'By hardware type', flag: 'TBD', parts: Object.entries(s.typeA.parts).map(([label, value]) => ({ label, value: n(value) })) }] },
    ],
  };
}

/**
 * The Software Handler's page, from its metric sheet: KPI tiles (capacity, FTEs, service requests, MTTR, first response, SLA breached),
 * with vs without the Handler, flow, jobs usage, topic, channel, software type and handed-over reasons. Trends of each metric are
 * left out, as the sheet strikes them. EXAMPLE DATA.
 */
function softwareDetail(period: PeriodKey): WorkerDetail {
  const s = SPEC.software;
  const days = PERIODS[period].days;
  const n = (v: number) => Math.round(scaleMonthly(v, days));
  const hours = n(s.hours), total = n(s.total), withH = n(s.withHandler);
  const flow = { deflected: n(s.flow.deflected), auto: n(s.flow.auto), handover: n(s.flow.handover) };
  const sla = n(s.sla.dw);
  const fte = hours / ((2080 * days) / 365);
  const share = (m: Record<string, number>) => Object.entries(m).map(([label, value]) => ({ label, value: n(value) }));
  return {
    id: 'software', name: s.name, short: 'Software Handler', role: s.role, live: true, art: softwareArt, hours,
    sentence: `${periodLead(period)} ${s.name} has created **${fmt(hours)} hrs** of digital capacity, the equivalent of **${fte.toFixed(1)} ${fte.toFixed(1) === '1.0' ? 'FTE' : 'FTEs'}**.`,
    mttr: { ...mttrOf(Math.round(s.mttr.dw * 60), Math.round(s.mttr.dw * 60 * 2.6)), trend: ramp(period, s.mttr.dw * 1.3, s.mttr.dw * 0.85) },
    capacity: capacityOf(hours, 24, fte, [
      { id: 'resolved', tone: 'auto', title: 'Resolved by Digits', rows: [
        { label: 'Deflection', weight: flow.deflected, count: flow.deflected },
        { label: 'Autonomous', weight: flow.auto, count: flow.auto }] },
      { id: 'assisted', tone: 'handover', title: 'Assisted by Digits', rows: [
        { label: 'Handed over', weight: Math.max(1, Math.round(flow.handover * 0.5)), count: flow.handover }] }]),
    headline: [
      { kind: 'kpi', hero: true, label: 'Capacity created', value: fmt(hours), unit: 'hrs', delta: up(hours, 24, ' hrs'), info: 'Capacity created by the Handler’s jobs' },
      { kind: 'kpi', label: 'Digit FTEs', value: fte.toFixed(1), delta: up(fte, 24), info: 'Capacity created ÷ hours of one full-time person for the period (2,080 hours a year)' },
      { kind: 'kpi', label: 'Total service requests from DW', value: fmt(total), delta: up(total, 8), note: `${fmt(withH)} touched by the Handler`, info: 'Software service requests in the period' },
      { kind: 'kpi', row2: true, goodWhen: 'down', label: 'First response (MTTA)', value: String(s.mtta.dw), unit: 'min', delta: '▼ 15%', trend: ramp(period, s.mtta.dw * 1.4, s.mtta.dw * 0.8), info: 'First response time' },
      { kind: 'kpi', row2: true, goodWhen: 'down', label: 'SLA breached', value: fmt(sla), delta: `▼ ${Math.max(1, Math.round(sla * 0.3 / 0.7))}`, trend: ramp(period, (sla / 7) * 1.4, (sla / 7) * 0.7), info: 'Items that breached their resolution SLA' },
      { kind: 'tree', wide: true, title: 'Capacity created by topic', meta: 'Size = hours saved', unit: 'hrs', items: hoursByTopic(scaleAll(s.topics, n), hours) },
    ],
    sections: [
      { title: 'Work mix', blocks: [
        { kind: 'donut', title: s.typeA.title.replace('Requests', 'Service requests'), meta: 'By software type', flag: 'TBD', parts: share(s.typeA.parts) }] },
    ],
  };
}
