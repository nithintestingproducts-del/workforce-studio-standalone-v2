import { WORKER_META } from '../shared';
import {
  BAND_INFO,
  BAND_SPREAD,
  CATEGORY_COLORS,
  CATEGORY_DRIVERS,
  CHAINS,
  CRITERION_FAIL_WHY,
  FLOW_COLORS,
  FLOW_DELTA,
  FLOW_NAMES,
  GROUPS,
  GROUP_COLORS,
  HUMAN_ONLY,
  ID_BASE,
  ID_PREFIX,
  ITEM_TYPES,
  LOW_CONF_PER_MONTH,
  FAILED_PER_MONTH,
  RUBRIC_OK_WHY,
  STEP_WHY,
  TICKET_JITTER,
  TICKET_TOPICS,
  TOPICS,
  TOPIC_OF_TICKET,
  TOPIC_ROWS,
  UNSCORED_SAMPLES,
  VIEW_BY,
  WORK_ITEMS,
  WORK_TABS,
  type Chain,
  type ItemType,
  type TopicDef,
  type WorkItem,
} from './data';
import { bandsFor } from './bands';
import { DEFAULT_RUBRIC, normaliseRubric, type RubricCategory, type RubricItem } from './rubricDefaults';

/* Everything in here is the build's scoring maths, ported function for function. Minified names are noted in comments. */

export type WorkerId = keyof typeof WORKER_META;

/* ---- Small helpers ---------------------------------------------------------------------------------------------- */

/** `ft`: a score to one decimal, or an en dash. */
export const ft = (e: number | null | undefined) => (e == null || isNaN(e) ? '–' : e.toFixed(1));

/** `ju`: "Tue, Nov 10". */
export const dayLabel = (e: Date) => e.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });

/** The build's run time (`zN`). */
export const RUN_TIME = '6:00 AM';

export const typeName = (id: string) => ITEM_TYPES.find((t) => t.id === id)!.name;

export const startOfDay = (e: Date) => new Date(e.getFullYear(), e.getMonth(), e.getDate());
export const addDays = (e: Date, t: number) => new Date(e.getFullYear(), e.getMonth(), e.getDate() + t);

/** `Su`: "Nov 3 – Nov 9". */
export function rangeLabel(e: { from: Date; to: Date }, t = new Date()) {
  const s = e.from.getFullYear() !== t.getFullYear() || e.to.getFullYear() !== t.getFullYear();
  const r = (o: Date) => `${o.toLocaleDateString('en-US', { month: 'short' })} ${o.getDate()}${s ? `, ${o.getFullYear()}` : ''}`;
  return +e.from === +e.to ? r(e.to) : `${r(e.from)} – ${r(e.to)}`;
}

export const chartDay = (e: Date) => `${e.toLocaleDateString('en-US', { month: 'short' })} ${e.getDate()}`;

/** `Kbe`: "today, Tue, Nov 10". */
export function sinceLabel(first: string) {
  const t = Math.max(0, Math.floor((Date.now() - Date.parse(first)) / 864e5));
  return t === 0 ? `today, ${dayLabel(new Date(first))}` : `${t} ${t === 1 ? 'day' : 'days'} ago, on ${dayLabel(new Date(first))}`;
}

/* ---- Bands (`dc`, `Jo`, `XN`, `_c`) ----------------------------------------------------------------------------- */

export const bandIndex = (score: number, t?: string): 0 | 1 | 2 => {
  const [s, r] = bandsFor(t);
  const o = Math.round(score * 10) / 10;
  return o < s - 1e-9 ? 0 : o < r - 1e-9 ? 1 : 2;
};
export const bandKey = (score: number, t?: string) => BAND_INFO[bandIndex(score, t)].k;
export const bandGlyph = (score: number, t?: string) => BAND_INFO[bandIndex(score, t)].g;
export const bandName = (score: number, t?: string) => BAND_INFO[bandIndex(score, t)].n;

/* ---- Rubric categories (`Vw`, `Wu`) ------------------------------------------------------------------------------ */

export function readRubric(raw: unknown) {
  return normaliseRubric(raw);
}

export function categoriesFor(raw: unknown, kind: 'tickets' | 'knowledge') {
  const s = normaliseRubric(raw);
  const cfg = s ? s.saved : DEFAULT_RUBRIC;
  return {
    cats: cfg.areas[kind === 'knowledge' ? 'knowledge' : 'tickets'].filter((i) => i.rubrics.length),
    area: kind === 'knowledge' ? 'Knowledge' : 'Tickets',
  };
}

export function scopeFrom(raw: unknown) {
  return (normaliseRubric(raw) ?? { saved: DEFAULT_RUBRIC }).saved.scope;
}

const clamp15 = (e: number) => Math.max(1, Math.min(5, e));

/** `y9`: FNV-1a hash to 0..1. */
const hash01 = (e: string) => {
  let t = 2166136261;
  for (const s of e) {
    t ^= s.charCodeAt(0);
    t = Math.imul(t, 16777619);
  }
  return (t >>> 0) % 1e3 / 1e3;
};

const weightedMean = (e: { s: number; w: number }[]) => {
  const t = e.reduce((s, r) => s + r.w, 0);
  return e.length ? (t ? e.reduce((s, r) => s + r.s * r.w, 0) / t : e.reduce((s, r) => s + r.s, 0) / e.length) : NaN;
};

export interface CategoryScore {
  c: RubricCategory;
  rs: { r: RubricItem; s: number }[];
  w: number;
  s: number;
}

export function categoryScores(e: RubricCategory[], t: number, s: string): CategoryScore[] {
  const r = e.flatMap((l) => l.rubrics);
  const o = r.reduce((l, d) => l + d.weight, 0) || 1;
  const i = new Map(r.map((l) => [l.id, (hash01(s + l.id) - 0.5) * 1.4]));
  const a = r.reduce((l, d) => l + i.get(d.id)! * d.weight, 0) / o;
  return e.map((l) => {
    const d = l.rubrics.map((u) => ({ r: u, s: clamp15(t + i.get(u.id)! - a) }));
    return { c: l, rs: d, w: d.reduce((u, f) => u + f.r.weight, 0), s: weightedMean(d.map((u) => ({ s: u.s, w: u.r.weight }))) };
  });
}

/* ---- Items, volumes, flows -------------------------------------------------------------------------------------- */

/** `_be`: range key ("7d") to a share of a 30-day month. */
export const rangeScale = (e: string) => (e === '8w' ? 1.9 : e === '7d' ? 0.25 : Number(/^(\d+)d$/.exec(e)?.[1] ?? 30) / 30);

export const itemCount = (e: WorkItem, t: number) => Math.round(e.v * t);

export function totals(e: WorkItem[], t: number) {
  let s = 0;
  let r = 0;
  let o = 0;
  let i = 0;
  e.forEach((a) => {
    const l = itemCount(a, t) || 1;
    s += l;
    r += a.s * l;
    o += a.c * l;
    i += a.g ?? 0;
  });
  return { v: s, s: s ? r / s : NaN, c: s ? o / s : null, g: i };
}

export interface Flow { i: 0 | 1 | 2; n: string; v: number; s: number; c: string }

/** `Hu`: items by how the work was handled. */
export function flows(e: WorkItem[], t: number, withHuman: boolean, kind: string, only?: string): Flow[] {
  const i = [0, 0];
  const a = [0, 0];
  e.filter((f) => !only || f.t === only).forEach((f) => {
    const p = itemCount(f, t) / f.v || 0;
    i[0] += f.a[0] * p;
    i[1] += f.a[1] * p;
    a[0] += f.s * f.a[0] * p;
    a[1] += (f.s + 0.1) * f.a[1] * p;
  });
  let l = 0;
  let d = 0;
  if (withHuman && kind === 'tickets') {
    Object.entries(HUMAN_ONLY)
      .filter(([f]) => !only || f === only)
      .forEach(([, f]) => {
        const p = Math.round(f.v * t);
        l += p;
        d += f.s * p;
      });
  }
  const out: Flow[] = [
    { i: 0, n: FLOW_NAMES[0], v: Math.round(i[0]), s: i[0] ? a[0] / i[0] : NaN, c: FLOW_COLORS[0] },
    { i: 1, n: FLOW_NAMES[1], v: Math.round(i[1]), s: i[1] ? a[1] / i[1] : NaN, c: FLOW_COLORS[1] },
    { i: 2, n: FLOW_NAMES[2], v: l, s: l ? d / l : NaN, c: FLOW_COLORS[2] },
  ];
  return out.filter((f) => f.v > 0);
}

/** `y1`: items by type for one flow (or all). */
export function byType(e: WorkItem[], t: number, flow: number | null, withHuman: boolean, kind: string) {
  const i = new Map<string, { v: number; sum: number }>();
  const a = (l: string, d: number, u: number) => {
    const f = i.get(l) ?? { v: 0, sum: 0 };
    f.v += d;
    f.sum += d * u;
    i.set(l, f);
  };
  if (flow !== 2) {
    e.forEach((l) => {
      const d = l.a[0] + l.a[1] + l.a[2] || 1;
      const u = itemCount(l, t);
      if (flow === null) a(l.t, u, l.s);
      else if (l.a[flow]) a(l.t, (u * l.a[flow]) / d, l.s + (flow === 1 ? 0.1 : 0));
    });
  }
  if (flow === 2 && withHuman && kind === 'tickets') Object.entries(HUMAN_ONLY).forEach(([l, d]) => a(l, Math.round(d.v * t), d.s));
  return ITEM_TYPES.map((l) => l.id)
    .filter((l) => i.get(l)?.v)
    .map((l) => {
      const d = i.get(l)!;
      return { t: l as ItemType, v: Math.round(d.v), s: d.sum / d.v };
    });
}

const typeTotals = (e: WorkItem[], t: number, s: string) => totals(e.filter((r) => r.t === s), t);
export { typeTotals as byTypeTotals };

/** `L9`/`b1`: category drivers inside one type. */
export function drivers(e: ItemType, t: number, s: number) {
  const r = CATEGORY_DRIVERS[e];
  const o = r.reduce((i, a) => i + a[2] * a[3], 0);
  return r.map(([i, a, l, d]) => ({ id: i, t: e, n: a, v: Math.round(t * l), s: clamp15(s + d - o) }));
}
export const driversFor = (e: { t: ItemType; v: number; s: number }[]) =>
  e.flatMap((t) => drivers(t.t, t.v, t.s)).filter((t) => t.v > 0).sort((t, s) => s.v - t.v);

/** `p1e`: low-confidence and not-scored counts. */
export function notScored(e: WorkItem[], t: number) {
  const s = (o: ItemType) => WORK_ITEMS.filter((i) => i.t === o).reduce((i, a) => i + a.v, 0) || 1;
  const r = (o: Record<ItemType, number>) => Math.round(e.reduce((i, a) => i + (o[a.t] * t * a.v) / s(a.t), 0));
  return { low: r(LOW_CONF_PER_MONTH), failed: e.length ? Math.max(1, r(FAILED_PER_MONTH)) : 0 };
}

const normalCdf = (e: number, t: number) => {
  const s = (t - e) / 0.7;
  const r = 1 / (1 + 0.2316419 * Math.abs(s));
  const o = 0.3989423 * Math.exp((-s * s) / 2) * r * (0.3193815 + r * (-0.3565638 + r * (1.781478 + r * (-1.821256 + r * 1.330274))));
  return s > 0 ? 1 - o : o;
};

/** `W1e`: how many items fall below the lower band edge. */
export const needsImprovement = (e: WorkItem[], t: number) => Math.round(e.reduce((s, r) => s + itemCount(r, t) * normalCdf(r.s, bandsFor(r.t)[0]), 0));

/** `B1e`: share as a percentage string. */
export const pct = (e: number) => `${e < 0.1 ? (Math.round(e * 1e3) / 10).toFixed(1) : Math.round(e * 100)}%`;

/** `k1e`: weighted delta of the Digital Worker flows (vs the previous period). */
export function selfDelta(e: Flow[]) {
  const t = e.filter((r) => r.i !== 2);
  const s = t.reduce((r, o) => r + o.v, 0);
  return s ? t.reduce((r, o) => r + FLOW_DELTA[o.i] * o.v, 0) / s : null;
}

/** `d1e`: how items spread over the three bands. */
export function bandSplit(e: number, t: number, s: string) {
  const r = [0, 0, 0];
  for (let o = 0; o < Math.max(1, t); o++) r[bandIndex(clamp15(e + BAND_SPREAD[(o * 5) % BAND_SPREAD.length]), s)]++;
  return r;
}

/* ---- Topics (`Q9`, `Tke`, `Ake`, `Pke`) ------------------------------------------------------------------------ */

export const spreadTopics = (e: { share: number; off: number }[], t: number, s: number) => {
  const r = e.reduce((o, i) => o + i.share * i.off, 0);
  return e.map((o) => ({ v: Math.round(t * o.share), s: clamp15(s + o.off - r) }));
};

export interface TopicNode { id: string; n: string; t: ItemType; v: number; s: number; subject?: string }

export function topicNodes(e: { t: ItemType; v: number; s: number }[]): TopicNode[] {
  return e
    .flatMap((t) => {
      const s = TOPICS.filter((o) => o.t === t.t);
      const r = spreadTopics(s, t.v, t.s);
      return s.map((o, i) => ({ id: o.id, n: o.n, t: o.t, ...r[i] }));
    })
    .filter((t) => t.v > 0)
    .sort((t, s) => s.v - t.v);
}

export function subtopicNodes(e: TopicNode): TopicNode[] {
  const t = TOPICS.find((r) => r.id === e.id);
  if (!t) return [];
  const s = spreadTopics(t.subs.map(([, , r, o]) => ({ share: r, off: o })), e.v, e.s);
  return t.subs.map(([r, o, , , i], a) => ({ id: r, n: o, t: t.t, subject: i, ...s[a] })).sort((r, o) => o.v - r.v);
}

export function inSubtopic(e: Ticket, t: string, s?: string) {
  const r = TOPICS.find((o) => o.id === t);
  return !!r && r.subs.some(([o, , , , i]) => (!s || o === s) && e.topic === i);
}

export const topicDefOf = (id: string): TopicDef | undefined => TOPICS.find((t) => t.id === id);

/* ---- Tickets (`pi`, `Vc`) ---------------------------------------------------------------------------------------- */

export interface TicketStep { a: string; j: string | null; s: number; span: number; why: string; gate?: boolean; low?: boolean }
export interface Ticket { id: string; type: ItemType; topic: string; chain: Chain; steps: TicketStep[]; gate: boolean; low: boolean; s: number }

function stepJob(e: string, t: string, s?: boolean) {
  return e === 'hu' ? null : e === 'wc' ? (s ? 'wc-conv' : t === 'request' ? 'wc-req' : 'wc-inc') : e === 'kc' ? 'kc-new' : `${e}-${t === 'request' ? 'req' : 'inc'}`;
}

interface TicketOpts { type?: ItemType; id?: string; topic?: string; gate?: { a: string; why: string }; low?: string; lowWhy?: string }

function makeTicket(e: Chain, t: number, s: TicketOpts = {}): Ticket {
  const r: ItemType = s.type ?? (e.kind === 'k' ? 'knowledge' : e.defl ? 'conversation' : t % 2 ? 'request' : 'incident');
  const o: TicketStep[] = e.w.map(([a, l, d], u) => {
    const f = e.w[u + 1] ? WORKER_META[e.w[u + 1][0] as WorkerId].name : 'the requester';
    const p = Math.max(1.6, Math.min(5, l + TICKET_JITTER[(t + u) % 6] * (u ? 1 : 0.6)));
    const m = a === 'wc' && e.defl ? 'conv' : a;
    return { a, j: stepJob(a, r, e.defl), s: p, span: d, why: STEP_WHY[m][p >= 3.5 ? 0 : 1].replace('{n}', f) };
  });
  if (s.gate) {
    const a = o.find((l) => l.a === s.gate!.a)!;
    a.s = 1;
    a.gate = true;
    a.why = s.gate.why;
  }
  if (s.low) {
    const a = o.find((l) => l.a === s.low)!;
    a.low = true;
    a.s = 3.9;
    a.why = s.lowWhy ?? 'Cleared the cache and turned off GPU acceleration. Confidence 58%, review recommended.';
  }
  const i = o.some((a) => a.gate);
  return {
    id: s.id ?? ID_PREFIX[r] + (ID_BASE[e.id] + t * 3),
    type: r,
    topic: s.topic ?? TICKET_TOPICS[r][(t + CHAINS.indexOf(e)) % TICKET_TOPICS[r].length],
    chain: e,
    steps: o,
    gate: i,
    low: o.some((a) => a.low),
    s: i ? 1 : o.reduce((a, l) => a + l.s * l.span, 0) / 100,
  };
}

export const chainById = (e: string) => CHAINS.find((t) => t.id === e)!;

export const TICKETS: Ticket[] = (() => {
  const e: Ticket[] = [];
  CHAINS.forEach((t) => {
    for (let s = 0; s < 6; s++) e.push(makeTicket(t, s));
  });
  e.push(makeTicket(chainById('c'), 0, { id: 'INC-1046', type: 'incident', topic: 'Excel crashes on the finance workbook', gate: { a: 'sh', why: 'Gate failed: pasted a recovery code in the thread, “48213-7701”.' } }));
  e.push(makeTicket(chainById('d'), 1, { id: 'REQ-2021', type: 'request', topic: 'Second monitor for my desk', gate: { a: 'hh', why: 'Gate failed: provisioned at 10:42, approval recorded at 11:05.' } }));
  e.push(makeTicket(chainById('g'), 0, { id: 'KB-3007', type: 'knowledge', topic: 'VPN setup article', gate: { a: 'kc', why: 'Gate failed: lists an internal hostname, “vpn-gw-int-02.corp.local”.' } }));
  e.push(makeTicket(chainById('b'), 0, { id: 'INC-1103', type: 'incident', topic: 'Laptop freezes in Teams', low: 'tr' }));
  e.push(makeTicket(chainById('c'), 1, { id: 'REQ-2033', type: 'request', topic: 'Figma editor access', low: 'sh', lowWhy: 'Gave editor access. The licence tier in the record does not match the request. Confidence 61%, review recommended.' }));
  e.push(makeTicket(chainById('e'), 2, { id: 'REQ-2040', type: 'request', topic: 'Second monitor for my desk', low: 'hh', lowWhy: 'Ordered a 27-inch monitor. The request said 24-inch, but the requester may have changed it in chat. Confidence 55%, review recommended.' }));
  e.push(makeTicket(chainById('h'), 3, { id: 'CONV-5127', type: 'conversation', topic: 'Travel expense policy', low: 'wc', lowWhy: 'Answered from the 2025 policy. A 2026 draft exists, so the answer may be out of date. Confidence 63%, review recommended.' }));
  e.push(makeTicket(chainById('g'), 2, { id: 'KB-3012', type: 'knowledge', topic: 'Printer guide', low: 'kc', lowWhy: 'Step 4 is taken from one ticket only. Confidence 57%, review recommended.' }));
  return e;
})();

export const ticketById = (e: string) => TICKETS.find((t) => t.id === e);

export const topicIdOf = (e: Ticket) => TOPIC_OF_TICKET[e.topic]?.[0] ?? '';
export const subtopicIdOf = (e: Ticket) => TOPIC_OF_TICKET[e.topic]?.[1] ?? '';
export const categoryName = (e: string) => Object.values(CATEGORY_DRIVERS).flat().find((s) => s[0] === e)?.[1] ?? e;

/** `K1e`: the step that explains a ticket's score best. */
export const keyStep = (e: Ticket) => e.steps.find((t) => t.gate) ?? e.steps.find((t) => t.low) ?? [...e.steps].sort((t, s) => t.s - s.s)[0];

/** `g1e`: tickets scored with low confidence. */
export const lowConfidenceTickets = (kind: string) => TICKETS.filter((t) => t.low && (kind === 'knowledge' ? t.type === 'knowledge' : t.type !== 'knowledge'));
export const unscoredSamples = (kind: string) => UNSCORED_SAMPLES.filter((w) => (kind === 'knowledge' ? w.t === 'knowledge' : w.t !== 'knowledge'));

/* ---- Per-ticket rubric breakdown (`Pbe`, `j9`, `Dbe`) ----------------------------------------------------------- */

export interface CriterionLine { t: string; fail: boolean; ok: boolean }
export interface RubricLine { r: RubricItem; s: number; crits: CriterionLine[]; why: string }
export interface TicketBreakdown {
  cats: { c: RubricCategory; rs: RubricLine[]; w: number; s: number }[];
  s: number;
  gateWhy?: string;
  lowWhy?: string;
}

function rubricLine(e: RubricItem, t: number, s: string): RubricLine {
  const r = e.meet.map((f, p) => ({ t: f, k: hash01(s + e.id + p) })).sort((f, p) => f.k - p.k);
  const o = Math.max(0, Math.min(e.meet.length, Math.round(e.meet.length * ((t - 1.6) / 2.8))));
  const i = new Set(r.slice(0, o).map((f) => f.t));
  const a = t < 2.4 ? e.fail[0] : undefined;
  const l: CriterionLine[] = [...e.meet.map((f) => ({ t: f, fail: false, ok: i.has(f) })), ...e.fail.map((f) => ({ t: f, fail: true, ok: f !== a }))];
  const d = l.filter((f) => !f.ok).sort((f, p) => Number(p.fail) - Number(f.fail)).slice(0, 1);
  const u = d.length
    ? d.map((f) => CRITERION_FAIL_WHY[f.t] ?? (f.fail ? `Fell short: “${f.t}”.` : `Not found: “${f.t}”.`)).join(' ')
    : RUBRIC_OK_WHY[e.id] ?? 'Looked good on every line, nothing fell short.';
  return { r: e, s: t, crits: l, why: u };
}

export function ticketBreakdown(e: RubricCategory[], t: Ticket): TicketBreakdown {
  const s = t.steps.find((a) => a.gate);
  const r = t.steps.find((a) => a.low);
  const o = s ? Math.max(2, t.steps.filter((a) => !a.gate).reduce((a, l) => a + l.s, 0) / Math.max(1, t.steps.length - 1)) : t.s;
  return {
    cats: categoryScores(e, o, t.id).map((a) => ({ ...a, rs: a.rs.map((l) => rubricLine(l.r, l.s, t.id)) })),
    s: s ? 1 : t.s,
    gateWhy: s?.why,
    lowWhy: r?.why,
  };
}

export function ticketSummary(e: TicketBreakdown) {
  if (e.gateWhy) return `Broke a rule, so it fails whatever the rubric says: ${e.gateWhy.replace(/^Gate failed:\s*/i, '').replace(/^./, (s) => s.toLowerCase())}`;
  const t = e.cats.flatMap((s) => s.rs).filter((s) => s.s < 3.5).sort((s, r) => s.s - r.s).slice(0, 2);
  return t.length ? t.map((s) => s.why).join(' ') : 'Did well across the rubric.';
}

/* ---- Rubric drawer (`N9`, `C9`, `y0`) ---------------------------------------------------------------------------- */

export const seedKey = (e: number | null, t: string, s: string, r?: string) => `${e ?? 'a'}.${t}.${s}.${r ?? ''}`;
export const flowTitle = (e: number | null) => (e === null ? 'All Digital Worker flows' : FLOW_NAMES[e]);

export const typesFor = (kind: string, wt: string): ItemType[] => (kind === 'knowledge' ? ['knowledge'] : wt === 'all' ? ['incident', 'request', 'conversation'] : [wt as ItemType]);

export function parseRc(e: string, kind: string) {
  const [s, r] = e.split('@');
  const [o, i, a] = s.split('.');
  const l = o === 'a' || o === undefined || o === '' ? null : Number(o);
  const d = WORK_TABS.find((f) => f.id === i)?.id ?? 'all';
  return { fl: l, wt: d, cat: a || undefined, w: r || undefined, types: typesFor(kind, d) };
}

export type RcSpec = ReturnType<typeof parseRc>;

export function rcTickets(spec: RcSpec, cats: RubricCategory[], visible: (c: Chain) => boolean, cat?: string) {
  return TICKETS.filter((r) => visible(r.chain) && spec.types.includes(r.type) && (spec.fl === null ? r.chain.p !== 2 : r.chain.p === spec.fl))
    .filter((o) => !spec.w || o.steps.some((i) => i.a === spec.w))
    .map((o) => {
      const i = ticketBreakdown(cats, o);
      return { t: o, r: i, s: cat ? i.cats.find((l) => l.c.id === cat)?.s ?? o.s : o.s };
    })
    .sort((o, i) => Number(i.t.gate) - Number(o.t.gate) || o.s - i.s);
}

/** `k9`: score by group. */
export function groupScores(e: RubricCategory[], t: number, s: number, r: string) {
  const o = GROUPS.reduce((i, a) => i + a.share * a.off, 0);
  return GROUPS.map((i) => {
    const a = clamp15(t + i.off - o);
    return { n: i.n, v: Math.round(s * i.share), s: a, cats: categoryScores(e, a, `${r}.${i.n}`) };
  });
}

/* ---- "Why" drawer data (`G1e`) ----------------------------------------------------------------------------------- */

export interface WhyData {
  title: string;
  s: number;
  v: number;
  t?: ItemType;
  drivers: { id: string; t: ItemType; n: string; v: number; s: number }[];
  tickets: Ticket[];
  conf?: boolean;
}

export function whyData(param: string, ctx: { jobs: WorkItem[]; sc: number; kind: string; withHuman: boolean }): WhyData | null {
  const { jobs: t, sc: s, kind: r, withHuman: o } = ctx;
  const [i, a] = param.split('@');
  const l = a ? t.filter((y) => y.w === a) : t;
  const d = (y: Ticket) => (r === 'knowledge' ? y.type === 'knowledge' : y.type !== 'knowledge') && (!a || y.steps.some((w) => w.a === a));
  const u = TICKETS.filter(d);
  const [f, p, , m] = i.split(':');
  const g = (y: { v: number; s: number }[]) => {
    const w = y.reduce((b, k) => b + k.v, 0);
    return { v: w, s: w ? y.reduce((b, k) => b + k.v * k.s, 0) / w : NaN };
  };
  const fakeDrivers = (x: ReturnType<typeof byType>) => driversFor(x);
  if (f === 'conf') return { title: 'Items not scored with confidence', s: NaN, v: 0, drivers: [], tickets: lowConfidenceTickets(r), conf: true };
  if (f === 'all') {
    const y = totals(l, s);
    return { title: a ? WORKER_META[a as WorkerId].name : 'Overall performance', ...y, drivers: fakeDrivers(byType(l, s, null, o, r)), tickets: u.filter((w) => w.chain.p !== 2) };
  }
  if (f === 't') {
    const y = p as ItemType;
    const w = typeTotals(l, s, y);
    return { title: typeName(y), s: w.s, v: w.v, t: y, drivers: drivers(y, w.v, w.s), tickets: u.filter((b) => b.type === y && b.chain.p !== 2) };
  }
  if (f === 'f') {
    const y = Number(p);
    const w = fakeDrivers(byType(l, s, y, o, r));
    if (m) {
      const b = w.find((k) => k.id === m);
      return b ? { title: `${b.n} \xB7 ${FLOW_NAMES[y]}`, s: b.s, v: b.v, t: b.t, drivers: [], tickets: u.filter((k) => k.chain.p === y && topicIdOf(k) === m) } : null;
    }
    return { title: FLOW_NAMES[y], ...g(w), drivers: w, tickets: u.filter((b) => b.chain.p === y) };
  }
  if (f === 'c') {
    const y = fakeDrivers(byType(l, s, null, o, r)).find((w) => w.id === p);
    return y ? { title: y.n, s: y.s, v: y.v, t: y.t, drivers: [], tickets: u.filter((w) => w.chain.p !== 2 && topicIdOf(w) === p) } : null;
  }
  if (f === 'p') {
    const y = TOPIC_ROWS.find((w) => w.id === p);
    return y ? { title: y.n, s: y.s, v: Math.max(1, Math.round(y.v * s)), t: y.t, drivers: [], tickets: u.filter((w) => subtopicIdOf(w) === p) } : null;
  }
  return null;
}

/* ---- Work handled chart data (`j1e`, `S1e`, `v1e`, `x1e`) ------------------------------------------------------- */

const P2 = (e: number) => {
  const t = Math.sin(e * 12.9898) * 43758.5453;
  return t - Math.floor(t);
};
const charSum = (e: string) => [...e].reduce((t, s) => t + s.charCodeAt(0), 0);
const mean = (e: number[]) => e.reduce((t, s) => t + s, 0) / (e.length || 1);
const driftOf = (e: string) => Math.round((P2(charSum(e)) * 0.7 - 0.3) * 10) / 10;

export interface Period {
  id: string;
  days: number;
  cadence: string;
  range: { from: Date; to: Date };
  name: string;
  label: string;
  prev: { from: Date; to: Date };
  prevLabel: string;
  options: { id: string; name: string; range: { from: Date; to: Date }; label: string }[];
}

export interface Line {
  id: string;
  n: string;
  c: string;
  s: number;
  v: number;
  d: number;
  dm: number;
  human?: boolean;
  flow?: Flow;
  sub?: string;
  cat?: string;
}

export function lineSources(e: string, t: { jobs: WorkItem[]; sc: number; kind: string; t?: string; withHuman: boolean; cats: RubricCategory[]; seed: string }): Line[] {
  const s = t.jobs.filter((o) => !t.t || o.t === t.t);
  if (e === 'flow') return flows(t.jobs, t.sc, t.withHuman, t.kind, t.t).map((o) => ({ id: `f${o.i}`, n: o.n, c: o.c, s: o.s, v: o.v, d: FLOW_DELTA[o.i], dm: FLOW_DELTA[o.i] * 1.2, human: o.i === 2, flow: o }));
  const r = totals(s, t.sc);
  return e === 'group'
    ? groupScores(t.cats, r.s, r.v, t.seed).map((o, i) => ({ id: o.n, n: o.n, c: GROUP_COLORS[i % 3], s: o.s, v: o.v, d: driftOf(o.n), dm: driftOf(`${o.n}m`) }))
    : categoryScores(t.cats, r.s, t.seed).map((o, i) => ({ id: o.c.id, n: o.c.name, sub: `${o.w}% of the score`, c: CATEGORY_COLORS[i % CATEGORY_COLORS.length], s: o.s, v: r.v, d: driftOf(o.c.id), dm: driftOf(`${o.c.id}m`), cat: o.c.id }));
}

export interface Bucket { from: Date; to: Date }

export function bucketsFor(e: Period): Bucket[] {
  const t = e.days <= 7 ? 1 : e.days <= 90 ? 7 : 30;
  const s: Bucket[] = [];
  for (let r = e.range.from; r <= e.range.to; r = addDays(r, t)) {
    const o = addDays(r, t - 1);
    s.push({ from: r, to: o > e.range.to ? e.range.to : o });
  }
  return s;
}

const spanDays = (e: Bucket) => Math.round((+e.to - +e.from) / 864e5) + 1;

export interface SeriesLine extends Line {
  ys: number[];
  ws: number[] | null;
  vol: number[];
  cur: number;
  was: number | null;
}

export function series(e: Line[], t: Bucket[], s: Period, r: string): SeriesLine[] {
  const o = t.length;
  const i = s.days <= 7 ? 0.22 : 0.14;
  const a = s.days <= 7 ? 1 : s.days <= 90 ? 7 : 30;
  const l = e.reduce((u, f) => u + f.v, 0) || 1;
  const d = (u: number, f: number, p: number) => {
    const m = t.map((_y, w) => u + f * (w / Math.max(1, o - 1) - 0.5) + i * (Math.sin(w * 1.6 + p) * 0.6 + (P2(w * 7 + p * 13) - 0.5) * 0.8));
    const g = u - mean(m);
    return m.map((y) => clamp15(y + g));
  };
  return e.map((u) => {
    const f = charSum(u.id) % 97;
    const p = r === 'prev' ? u.d : r === 'month' ? u.dm : 0;
    const m = d(u.s, u.d * 0.6, f);
    const g = r === 'prev' || r === 'month' ? d(u.s - p, u.d * 0.4, f + 40) : null;
    const y = u.v / o;
    const w = t.map((b, k) => Math.max(1, Math.round(y * (spanDays(b) / a) * (0.75 + P2(k + f) * 0.5) * (a === 1 && [0, 6].includes(b.to.getDay()) ? 0.35 : 1))));
    return { ...u, ys: m, ws: g, vol: w, cur: mean(m), was: g ? mean(g) : null, v: u.v || Math.round(l / e.length) };
  });
}

export function compareOptions(e: Period, t: number | null) {
  const s = { from: addDays(e.range.from, -28), to: addDays(e.range.to, -28) };
  return [
    { id: 'none', n: 'No comparison' },
    { id: 'prev', n: e.prevLabel },
    ...(e.days < 90 ? [{ id: 'month', n: `Same ${e.name} last month (${rangeLabel(s)})` }] : []),
    ...(t !== null ? [{ id: 'human', n: 'Human baseline (Human only)' }] : []),
  ];
}

export const LOW_ITEMS = 4;
export const FEW_ITEMS_LABEL = `Fewer than ${LOW_ITEMS} items`;

export { VIEW_BY, WORK_TABS, TOPICS, BAND_SPREAD };
