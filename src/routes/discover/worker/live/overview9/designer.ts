import { SPEC } from '../../../../../prototype/lib/economics/handlers';
import { workerDetail, type Block } from '../../../../../prototype/lib/economics/workers';
import { workerDist, type Drill, type Reason } from '../../../../../prototype/lib/economics/records';
import { PERIODS, scaleMonthly, type PeriodKey } from '../../../../../prototype/lib/roi/periods';
import type { WorkerId } from '../../../../../lib/studio';
import type { EcoPeriod } from '../../../value/ecoData';

/*
  What the other designer's build knows about one digit, read into plain lists. We take the data and own the picture: nothing here
  draws anything. `workerDetail` is the build's own per-digit sheet (headline numbers, capacity groups, speed, topics, mix).
*/

const ID: Partial<Record<WorkerId, { id: string; key: Drill['worker'] }>> = {
  wc: { id: 'concierge', key: 'concierge' }, tr: { id: 'resolver', key: 'resolver' }, sh: { id: 'software', key: 'software' },
  hh: { id: 'hardware', key: 'hardware' }, kc: { id: 'curator', key: 'curator' }, mc: { id: 'assist', key: undefined },
};

export type DKpi = { label: string; value: string; unit?: string; delta?: string; bad: boolean; note?: string };
export type DSpeed = { id: string; label: string; digit: string; human?: string; better?: number; drill?: Drill; note?: string; change?: number };
export type DGroup = { id: string; title: string; hrs: number; items?: number; rows: { label: string; hrs: number; count?: number; drill?: Drill }[] };
export type DRow = { label: string; value: number; drill?: Drill };
/** Average resolution time over every ticket the digit worked on: the weighted average of resolved-by and assisted-by, by how many of each. */
export type Blended = { minutes: number; resolved: number; assisted: number; pctResolved: number; change: number };
export type DData = {
  blended?: Blended;
  drillKey?: Drill['worker'];
  kpis: DKpi[];
  speed: DSpeed[];
  groups: DGroup[];
  reasons: DRow[];
  mixes: { title: string; rows: DRow[] }[];
  topics?: { title: string; unit: string; items: DRow[] };
  views?: number;
  /** Where the work went, by flow: deflected, resolved autonomously, human-assisted. */
  flow?: DRow[];
  /** Where the conversations came from: Slack, Teams, Portal. */
  channels?: DRow[];
  /** Curator article statistics. */
  helpful?: number;
  /** The donuts a Handler shows: its two type splits (software type and publisher, or hardware type and location). */
  donuts?: { title: string; rows: DRow[] }[];
};

const mins = (m: number) => (m >= 90 ? `${(m / 60).toFixed(1)} hrs` : `${Math.round(m)} min`);

/** Whether a change reads as bad: the figure went the wrong way for that metric. */
const isBad = (delta: string | undefined, goodWhen: string | undefined) => {
  if (!delta) return false;
  const up = delta.trim().startsWith('▲');
  return goodWhen === 'down' ? up : !up && delta.trim().startsWith('▼');
};

export function designerFor(worker: WorkerId, period: EcoPeriod): DData | null {
  const meta = ID[worker];
  if (!meta) return null;
  const key = period as PeriodKey;
  const d = workerDetail(meta.id, key);
  if (!d || !d.live) return null;
  const blocks: Block[] = [...d.headline, ...d.sections.flatMap((s) => s.blocks)];
  const days = PERIODS[key].days;
  const n = (v: number) => Math.round(scaleMonthly(v, days));

  const kpis: DKpi[] = d.headline.flatMap((b) => (b.kind === 'kpi' ? [{ label: b.label, value: b.value, unit: b.unit, delta: b.delta, bad: isBad(b.delta, b.goodWhen), note: b.note }] : []));

  const speed: DSpeed[] = [];
  const handler = worker === 'sh' ? SPEC.software : worker === 'hh' ? SPEC.hardware : null;
  if (d.mttr) {
    for (const r of d.mttr.rows) {
      speed.push({ id: r.id, label: r.id === 'resolved' ? 'Resolved by Digits' : 'Assisted by Digits', digit: mins(r.min), change: r.change, drill: meta.key ? { worker: meta.key, flow: r.id === 'resolved' ? 'auto' : 'handover' } : undefined });
    }
  }
  if (handler) {
    const unit = handler.mttr.unit;
    speed.unshift({
      id: 'mttr', label: worker === 'hh' ? 'Fulfilment time' : 'Resolution time', digit: `${handler.mttr.dw} ${unit}`, human: `${handler.mttr.human} ${unit}`,
      better: Math.round((1 - handler.mttr.dw / handler.mttr.human) * 100),
    });
    speed.push({ id: 'mtta', label: 'First response', digit: `${handler.mtta.dw} min`, human: `${handler.mtta.human} min`, better: Math.round((1 - handler.mtta.dw / handler.mtta.human) * 100) });
    speed.push({ id: 'sla', label: 'SLA breached', digit: String(n(handler.sla.dw)), human: String(n(handler.sla.human)), better: Math.round((1 - handler.sla.dw / handler.sla.human) * 100) });
  } else {
    // The designer gives the Ticket Resolver its first response and SLA with no baseline of its own, so they are shown as they stand.
    for (const k of kpis.filter((x) => /First response|SLA breached/.test(x.label))) {
      speed.push({ id: k.label.startsWith('First') ? 'mtta' : 'sla', label: k.label.replace(' (MTTA)', ''), digit: `${k.value}${k.unit ? ` ${k.unit === '%' ? '%' : k.unit}` : ''}`.replace(' %', '%') });
    }
  }

  const groups: DGroup[] = (d.capacity?.groups ?? []).map((g) => ({
    id: g.id, title: g.title, hrs: g.hrs, items: g.items,
    rows: (g.rows ?? []).map((r) => ({ label: r.label, hrs: r.hrs, count: r.count, drill: r.drill })),
  }));

  const reasons: DRow[] = handler
    ? Object.entries(handler.reasons).map(([label, value]) => ({ label, value: n(value), drill: meta.key ? { worker: meta.key, flow: 'handover' as const, ...(['Inconclusive', 'Blocked', 'Misrouted'].includes(label) ? { reason: label as Reason } : {}) } : undefined }))
    : [];

  const mixes = d.sections.flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'donut' ? [{ title: b.title, rows: b.parts.map((p) => ({ label: p.label, value: p.value })) }] : [])));
  if (handler) mixes.push({ title: handler.typeB.title, rows: Object.entries(handler.typeB.parts).map(([label, value]) => ({ label, value: n(value) })) });

  const tree = blocks.find((b) => b.kind === 'tree');
  const topics = tree && tree.kind === 'tree' && tree.items.length ? { title: tree.title.replace(/^(Capacity created|Service requests) by topic$/, 'Capacity created by topic'), unit: tree.unit ?? 'hrs', items: tree.items.map((i) => ({ label: i.label, value: i.value, drill: i.drill })) } : undefined;

  let blended: Blended | undefined;
  if (d.mttr && meta.key) {
    const flow = workerDist(meta.key, key).flow;
    const resolved = (flow.deflected ?? 0) + (flow.auto ?? 0), assisted = flow.handover ?? 0;
    const r = d.mttr.rows.find((x) => x.id === 'resolved'), a = d.mttr.rows.find((x) => x.id === 'assisted');
    if (r && a && resolved + assisted > 0) {
      const all = resolved + assisted;
      blended = {
        minutes: (r.min * resolved + a.min * assisted) / all, resolved, assisted,
        pctResolved: Math.round((resolved / all) * 100),
        change: Math.round((r.change * resolved + a.change * assisted) / all),
      };
    }
  }
  let flow: DRow[] | undefined;
  let channels: DRow[] | undefined;
  if (meta.key && worker !== 'kc' && worker !== 'mc') {
    const dist = workerDist(meta.key, key);
    const f = dist.flow;
    const rows: DRow[] = [
      { label: 'Deflected', value: worker === 'tr' ? workerDist('concierge', key).flow.deflected ?? 0 : f.deflected ?? 0, drill: { worker: meta.key, flow: 'deflected' as const } },
      ...(worker === 'wc' ? [] : [{ label: 'Resolved autonomously', value: f.auto ?? 0, drill: { worker: meta.key, flow: 'auto' as const } }]),
      { label: worker === 'wc' ? 'Routed to human' : 'Human-assisted', value: f.handover ?? 0, drill: { worker: meta.key, flow: 'handover' as const } },
    ].filter((r) => r.value > 0);
    if (worker === 'wc') channels = Object.entries(dist.channels).map(([label, value]) => ({ label, value, drill: { worker: meta.key!, channel: label } })).filter((r) => r.value > 0);
    flow = rows.length ? rows : undefined;
  }
  const donuts = handler
    ? [handler.typeA, handler.typeB].map((t) => ({ title: t.title.replace(/^Requests/, 'Service requests'), rows: Object.entries(t.parts).map(([label, value]) => ({ label, value: n(value) })) }))
    : undefined;
  const views = blocks.find((b) => b.kind === 'trend' && /Article views/.test(b.title));
  const helpful = blocks.find((b) => b.kind === 'trend' && /Helpful marks/.test(b.title));
  const sum = (b: typeof views) => (b && b.kind === 'trend' ? Math.round(b.series[0]!.values.reduce((a, v) => a + v, 0)) : undefined);
  return { blended, flow, channels, helpful: sum(helpful), donuts, drillKey: meta.key, kpis, speed, groups, reasons, mixes, topics, views: views && views.kind === 'trend' ? Math.round(views.series[0]!.values.reduce((a, v) => a + v, 0)) : undefined };
}
