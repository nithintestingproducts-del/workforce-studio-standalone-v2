/**
 * Worker detail pages, from the per-worker metric sheets. Headline = the green metrics in each sheet;
 * the rest sit in groups (Speed, Work mix, Demand, Hand-overs, Performance).
 * EXAMPLE DATA (Acme). Capacity comes from the engine so it matches the crew page; counts scale with
 * the period; rates and shares do not.
 */
import type { WorkerId } from '../roi/config';
import { PERIODS, periodLead, scaleMonthly, type PeriodKey } from '../roi/periods';
import { TREND } from './data';
import { capacityOf, hoursByTopic, mttrOf, ramp, up, type Capacity, type MttrView } from './detailKit';
import { handlerDetail } from './handlers';
import { crewEconomics, workerEconomics } from './engine';
import { specView } from './spec';
import { workerDist, type Drill, type WorkerKey } from './records';

export type Tone = 'w1' | 'w2' | 'w3' | 'auto' | 'handover' | 'deflected' | 'human' | 'warn' | 'danger';

export type Block =
  | { kind: 'kpi'; label: string; value: string; unit?: string; delta?: string; note?: string; info?: string; hero?: boolean; /** Which way is good for the change; up when omitted. */ goodWhen?: 'up' | 'down'; /** Sits in a second row of KPI cards. */ row2?: boolean; /** Points for the small trend under the figure. */ trend?: number[] }
  | { kind: 'flow'; title: string; meta?: string; parts: { label: string; value: number; tone: Tone; drill?: Drill }[]; extra?: string }
  | { kind: 'donut'; title: string; meta?: string; percent?: boolean; /** The word under the count in the middle of a percent donut (default "jobs"). */ unit?: string; flag?: string; parts: { label: string; value: number; tone?: Tone }[] }
  | { kind: 'bars'; title: string; meta?: string; items: { label: string; value: number; drill?: Drill }[] }
  | { kind: 'tree'; title: string; meta?: string; wide?: boolean; unit?: string; items: { label: string; value: number; drill?: Drill }[] }
  | { kind: 'trend'; title: string; meta?: string; value?: string; unit?: string; delta?: string; note?: string; wide?: boolean;
      labels: string[]; series: { label: string; values: number[]; human?: boolean; tone?: Tone }[]; suffix?: string };

export type Section = { title: string; blocks: Block[] };

export type WorkerDetail = {
  id: string;
  name: string;
  short: string;
  role: string;
  live: boolean;
  /** For built workers, the id the avatar and engine use. */
  engineId?: WorkerId;
  hours?: number;
  headline: Block[];
  sections: Section[];
  /** Not-live workers: what the page will show once switched on. */
  willShow?: string[];
  /** Icon art for workers without a sprite crop (the Handlers). */
  art?: string;
  /** Hero band: one plain sentence (HTML-free; numbers wrapped in **bold** markers) and three supporting numbers. */
  sentence?: string;
  minis?: { label: string; value: string; note?: string }[];
  /** The Value-style Capacity created card for this worker (donut, Digit FTEs, groups). */
  capacity?: Capacity;
  /** The Value-style MTTR card for this worker, split into resolved and assisted. */
  mttr?: MttrView;
};

const DELTA: Record<WorkerId, number> = { conc: 18, tr: 22, sh: 24, hh: 24, kc: 31 };

export function workerDetail(id: string, period: PeriodKey): WorkerDetail | null {
  const days = PERIODS[period].days;
  const n = (v: number) => Math.round(scaleMonthly(v, days));
  const labels = [...TREND[period].labels];
  const spec = specView(period);
  const cd = workerDist('concierge' as WorkerKey, period);
  const rd = workerDist('resolver', period);
  const lead = periodLead(period);
  /** The Value page's summary, for one worker: "In the last 7 days, X has created 51 hrs of digital capacity, the equivalent of 1.3 FTEs." */
  const summary = (name: string, hours: number, f: number) => {
    const t = f.toFixed(1);
    return `${lead} ${name} has created **${Math.round(hours).toLocaleString('en-US')} hrs** of digital capacity, the equivalent of **${t} ${t === '1.0' ? 'FTE' : 'FTEs'}**.`;
  };
  const cap = (wid: WorkerId): Block => {
    const w = workerEconomics(wid, period);
    return { kind: 'kpi', hero: true, label: 'Capacity created', value: Math.round(w.hours).toLocaleString('en-US'), unit: 'hrs', delta: up(w.hours, DELTA[wid], ' hrs'), info: 'Human-equivalent hours of every job this worker did and did right' };
  };

  const fte = (wid: WorkerId): Block => ({ kind: 'kpi', label: 'Digit FTEs', value: spec.workerFte[wid].toFixed(1), delta: up(spec.workerFte[wid], DELTA[wid]), info: 'Capacity created ÷ hours of one full-time person for the period (2,080 hours a year)' });

  if (id === 'concierge') {
    const hrs = workerEconomics('conc', period).hours;
    return {
      id, name: 'Employee Concierge', short: 'Concierge', role: 'The employee-facing worker that understands requests and routes them', live: true, engineId: 'conc',
      hours: hrs,
      sentence: summary('Employee Concierge', hrs, spec.workerFte.conc),
      mttr: mttrOf(6, 14, [-12, -5]),
      headline: [cap('conc'), fte('conc'), { kind: 'kpi', label: 'Total conversations', value: n(1420).toLocaleString('en-US'), delta: '▲ 12%', info: 'Conversations started with the Concierge in the period' },
        { kind: 'tree', wide: true, title: 'Capacity created by topic', meta: 'Size = hours saved', unit: 'hrs', items: hoursByTopic(cd.topics, hrs, (t) => ({ type: 'Conversation', topic: t })) }],
      sections: [
      ],
    };
  }
  if (id === 'resolver') {
    const hrs = workerEconomics('tr', period).hours;
    const dflt = cd.flow.deflected ?? 0, auto = rd.flow.auto ?? 0, hand = rd.flow.handover ?? 0;
    // With the Resolver = every incident it worked on, so it equals the three flows; without = handled by people only.
    const touched = dflt + auto + hand, without = n(480);
    return {
      id, name: 'Ticket Resolver', short: 'Resolver', role: 'Deflects issues, or creates and resolves incidents', live: true, engineId: 'tr',
      hours: hrs,
      sentence: summary('Ticket Resolver', hrs, spec.workerFte.tr),
      capacity: capacityOf(hrs, DELTA.tr, spec.workerFte.tr, [
        { id: 'resolved', tone: 'auto', title: 'Resolved by Digits', rows: [
          { label: 'Deflection', weight: dflt, count: dflt, drill: { worker: 'resolver', flow: 'deflected' } },
          { label: 'Autonomous', weight: auto, count: auto, drill: { worker: 'resolver', flow: 'auto' } }] },
        { id: 'assisted', tone: 'handover', title: 'Assisted by Digits', rows: [
          { label: 'Handed over', weight: Math.max(1, Math.round(hand * 0.5)), count: hand, drill: { worker: 'resolver', flow: 'handover' } }] }]),
      mttr: mttrOf(126, 324),
      headline: [cap('tr'),
        { kind: 'kpi', label: 'Total incidents from DW', value: touched + without > 0 ? (touched + without).toLocaleString('en-US') : '0', delta: up(touched + without, 9), info: 'Incidents created in the period' },
        { kind: 'kpi', label: 'First response (MTTA)', value: '3.3', unit: 'min', delta: '▼ 0.4 min', goodWhen: 'down', info: 'Average time to the first response on an incident' },
        { kind: 'kpi', label: 'SLA breached', value: '3.5', unit: '%', delta: '▼ 0.6 pts', goodWhen: 'down', info: 'Incidents that breached their resolution SLA' },
        // Hidden when there is no capacity to split by topic.
        ...(hrs > 0 ? [{ kind: 'tree' as const, wide: true, title: 'Capacity created by topic', meta: 'Size = hours saved', unit: 'hrs', items: hoursByTopic(rd.topics, hrs, (t) => ({ worker: 'resolver', type: 'Incident', topic: t })) }] : [])],
      sections: [
      ],
    };
  }
  if (id === 'curator') {
    const hrs = workerEconomics('kc', period).hours;
    return {
      id, name: 'Knowledge Curator', short: 'Curator', role: 'Creates, refreshes and cleans up knowledge articles', live: true, engineId: 'kc',
      hours: hrs,
      sentence: summary('Knowledge Curator', hrs, spec.workerFte.kc),
      mttr: mttrOf(108, 240, [-9, -4]),
      headline: [cap('kc'), fte('kc'),
        { kind: 'kpi', label: 'Articles drafted', value: String(n(29)), delta: up(n(29), 16), info: 'Articles drafted by the Curator in the period' },
        { kind: 'kpi', label: 'Articles published', value: String(n(24)), delta: up(n(24), 20), info: 'Articles drafted by the Curator in the period, that were published' }],
      sections: [
        { title: 'Performance', blocks: [
          { kind: 'trend', title: 'Article views', labels, series: [{ label: 'Views of Curator articles', values: ramp(period, 210, 410) }] },
          { kind: 'trend', title: 'Helpful marks', labels, series: [{ label: 'Helpful marks', values: ramp(period, 38, 79), tone: 'w3' }] }] },
      ],
    };
  }
  if (id === 'assist') {
    // Agent Concierge: the Assist tools a person uses on a ticket after hand-over. EXAMPLE DATA, a share of the crew's figures like the Value table.
    const AC = 0.05;
    const hrs = crewEconomics(period).hours * AC;
    const days = PERIODS[period].days;
    const f = hrs / ((2080 * days) / 365);
    const handled = Math.round(spec.workHandled * AC);
    const without = Math.round(handled * 0.55);
    return {
      id, name: 'Agent Concierge', short: 'Agent Concierge', role: 'Helps your agents with summaries, resolution notes, replies and translation', live: true, art: undefined, hours: hrs,
      sentence: summary('Agent Concierge', hrs, f),
      headline: [
        { kind: 'kpi', hero: true, label: 'Capacity created', value: Math.round(hrs).toLocaleString('en-US'), unit: 'hrs', delta: up(hrs, 9, ' hrs'), info: 'Capacity created by the Assist outputs that agents accepted' },
        { kind: 'kpi', label: 'Work handled', value: handled.toLocaleString('en-US'), delta: up(handled, 11), info: 'Tickets, service requests, conversations and articles with at least one realized job. Slices by work item type are to be decided.' },
        { kind: 'kpi', label: 'Acceptance rate', value: '78', unit: '%', delta: '▲ 4%', info: 'Outputs the person accepted without rejecting or overriding, divided by outputs shown' },
      ],
      sections: [
        { title: 'Assist', blocks: [
          { kind: 'donut', title: 'Work items with vs without Assist', meta: 'With = the person used at least one Assist tool on the incident', parts: [
            { label: 'With Assist', value: handled, tone: 'auto' }, { label: 'Without Assist', value: without, tone: 'human' }] },
          { kind: 'donut', title: 'Assist tools usage', meta: 'Share of Assist uses by tool', percent: true, unit: 'tools', parts: [
            { label: 'Summary', value: 38 }, { label: 'Resolution note', value: 27 }, { label: 'Reply', value: 24 }, { label: 'Translation', value: 11 }] }] },
      ],
    };
  }
  if (id === 'software' || id === 'hardware') return handlerDetail(id, period, labels);
  return null;
}
