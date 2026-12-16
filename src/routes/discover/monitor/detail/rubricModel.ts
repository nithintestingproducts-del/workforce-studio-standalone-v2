/**
 * The rubric builder's model: default rubric, data scope, validation, ticket consumption maths and the
 * "preview before saving" scorer. Ported from the product-full build.
 */
import { DEFAULT_AREAS, type RubricCategory } from './model';

export type Area = 'tickets' | 'knowledge';
export const AREAS: { id: Area; n: string; item: string }[] = [
  { id: 'tickets', n: 'Tickets', item: 'ticket' },
  { id: 'knowledge', n: 'Knowledge', item: 'article' },
];

export interface FilterRow { id: string; field: string; op: 'is' | 'is not'; value: string }
export interface Scope {
  mode: 'all' | 'custom';
  join?: 'and' | 'or';
  handling: string[];
  statuses: string[];
  period: string;
  from: string;
  to: string;
  pct: number;
  cap: number;
  filters: FilterRow[];
}
export interface RubricSet { pass: number; areas: Record<Area, RubricCategory[]>; scope: Scope }
export interface RubricStore { v: 2; draft: RubricSet; saved: RubricSet; used: number; wk?: number; savedAt?: string; mapHidden?: boolean }

export const FILTER_FIELDS: Record<string, { n: string; v: string[] }> = {
  urgency: { n: 'Urgency', v: ['High', 'Medium', 'Low'] },
  priority: { n: 'Priority', v: ['Urgent', 'High', 'Medium', 'Low'] },
  type: { n: 'Ticket type', v: ['Incident', 'Service request'] },
  source: { n: 'Source', v: ['Portal', 'Email', 'Chat', 'Phone'] },
  group: { n: 'Group', v: ['Service Desk', 'Network', 'Desktop Support', 'Field Services'] },
};
export const FREQUENCY: Record<string, { n: string; vol: number; at: string; of: string }> = {
  '1d': { n: 'Every day', vol: 41, at: 'every day', of: 'the past day' },
  '1w': { n: 'Every week', vol: 290, at: 'every week', of: 'the past week' },
  '1m': { n: 'Every month', vol: 1240, at: 'every month', of: 'the past month' },
  '6m': { n: 'Every 6 months', vol: 7020, at: 'every 6 months', of: 'the past 6 months' },
};
export const HANDLING: Record<string, { n: string; hint: string; buckets: string[] }> = {
  autonomous: { n: 'Autonomous', hint: 'AI resolved it with no human involved', buckets: ['A'] },
  'human-handled': { n: 'Human Handled', hint: 'A human worked it, with or without AI help', buckets: ['S', 'H'] },
  'human-only': { n: 'Human Only', hint: 'A human resolved it with no AI help', buckets: ['H'] },
};
const BUCKET_SHARE: Record<string, number> = { A: 0.35, S: 0.25, H: 0.4 };
export const STATUSES = ['Resolved', 'Closed'];
const STATUS_SHARE: Record<string, number> = { Resolved: 0.7, Closed: 0.3 };
const PER_DAY = 1240 / 30;
export const SAMPLE_PCTS = [10, 25, 50, 100];
export const TICKET_CAPS = [50, 100, 250, 500, 1000, 2500];
/** Scores 1 to 5: a "falls short" line caps the rubric at this score. */
export const FALL_SHORT_CAP = 2;
export const PLAN_TICKETS = 25000;
export const PLAN_USED_BASE = 6820;
/** More previews and re-scoring were used up in the Issue story. */
export const planUsedBase = (scenario: 'live' | 'issue' = 'live'): number => (scenario === 'issue' ? 7640 : PLAN_USED_BASE);
export const PLAN_YEAR = { from: new Date(2026, 3, 1), to: new Date(2027, 2, 31) };

export const clone = <T,>(e: T): T => JSON.parse(JSON.stringify(e));
let idSeq = 0;
export const newId = (e: string): string => `${e}${Date.now().toString(36)}${(idSeq++).toString(36)}`;

export const DEFAULT_SET: RubricSet = {
  pass: 3.5,
  areas: { tickets: DEFAULT_AREAS.tickets, knowledge: DEFAULT_AREAS.knowledge },
  scope: {
    mode: 'all',
    handling: Object.keys(HANDLING),
    statuses: ['Resolved', 'Closed'],
    period: '1w',
    from: '',
    to: '',
    pct: 100,
    cap: 500,
    filters: [{ id: 'f1', field: 'urgency', op: 'is', value: 'High' }],
  },
};
export const newStore = (): RubricStore => ({ v: 2, draft: clone(DEFAULT_SET), saved: clone(DEFAULT_SET), used: 0, wk: 1 });

const validSet = (e: unknown): e is RubricSet => {
  const t = e as RubricSet | undefined;
  return !!t && typeof t.pass === 'number' && !!t.scope && Array.isArray(t.scope.filters) && Array.isArray(t.scope.handling) && Array.isArray(t.scope.statuses)
    && t.scope.filters.every((x) => x.field in FILTER_FIELDS)
    && AREAS.every((a) => Array.isArray(t.areas?.[a.id]) && t.areas[a.id].every((r) => Array.isArray(r.rubrics) && r.rubrics.every((o) => Array.isArray(o.meet) && Array.isArray(o.fail))));
};
function normalise(e: RubricSet): void {
  const t = e.scope;
  t.statuses = [...STATUSES];
  t.handling = [...new Set(t.handling.flatMap((s) => (s === 'assist' ? ['human-handled'] : [s])))].filter((s) => s in HANDLING);
  if (t.period !== 'custom' && !(t.period in FREQUENCY)) t.period = '1w';
}
/** Read a stored rubric safely; returns null when it is not a usable store. */
export function readStore(e: unknown): RubricStore | null {
  const t = e as RubricStore | null;
  if (t && t.v === 2 && validSet(t.draft) && validSet(t.saved) && typeof t.used === 'number') {
    normalise(t.draft);
    normalise(t.saved);
    if (!t.wk) {
      t.draft.scope.period = '1w';
      t.saved.scope.period = '1w';
      t.wk = 1;
    }
    return t;
  }
  return null;
}

export const catWeight = (e: RubricCategory): number => e.rubrics.reduce((t, s) => t + (s.weight || 0), 0);
export const totalWeight = (e: RubricCategory[]): number => e.reduce((t, s) => t + catWeight(s), 0);
export const rubricCount = (e: RubricCategory[]): number => e.reduce((t, s) => t + s.rubrics.length, 0);
export const clampPct = (e: number | string): number => {
  const t = Math.round(Number(e));
  return Number.isFinite(t) ? Math.max(0, Math.min(100, t)) : 0;
};
/** Scale every weight so they add up to 100. */
export function scaleWeights(e: RubricCategory[]): void {
  const t = e.flatMap((a) => a.rubrics);
  if (!t.length) return;
  const s = totalWeight(e);
  const r = t.map((a) => (s ? a.weight / s * 100 : 100 / t.length));
  const o = r.map(Math.floor);
  let i = 100 - o.reduce((a, l) => a + l, 0);
  r.map((a, l) => ({ i: l, f: a - o[l] })).sort((a, l) => l.f - a.f).forEach(({ i: a }) => {
    if (i > 0) {
      o[a]++;
      i--;
    }
  });
  t.forEach((a, l) => {
    a.weight = o[l];
  });
}

export const datesOk = (e: { from: string; to: string }): boolean => !!e.from && !!e.to && e.from <= e.to;
const dayCount = (e: { from: string; to: string }): number => (datesOk(e) ? Math.round((Date.parse(e.to) - Date.parse(e.from)) / 864e5) + 1 : 0);
export const conflicting = (e: Scope): boolean => e.mode === 'custom' && e.join !== 'or' && e.filters.some((t) => t.op === 'is' && e.filters.some((s) => s !== t && s.field === t.field && s.op === 'is' && s.value !== t.value));

/** Estimated tickets per run for a scope. */
export function ticketsPerRun(e: Scope): number {
  let t = e.period === 'custom' ? dayCount(e) * PER_DAY : FREQUENCY[e.period].vol;
  const s = new Set(e.handling.flatMap((r) => HANDLING[r].buckets));
  t *= [...s].reduce((r, o) => r + BUCKET_SHARE[o], 0);
  t *= e.statuses.reduce((r, o) => r + STATUS_SHARE[o], 0);
  if (e.mode === 'custom' && e.join === 'or') {
    const r = (o: FilterRow) => {
      const i = FILTER_FIELDS[o.field].v.length;
      return o.op === 'is' ? Math.min(1, 1.6 / i) : 1 - 1 / i;
    };
    t *= 1 - e.filters.reduce((o, i) => o * (1 - r(i)), 1);
  } else if (e.mode === 'custom') {
    const r = new Set<string>();
    e.filters.forEach((o) => {
      const i = FILTER_FIELDS[o.field].v.length;
      if (o.op === 'is' && e.filters.some((a) => a !== o && a.field === o.field && a.op === 'is' && a.value !== o.value)) t = 0;
      t *= o.op === 'is' ? (r.has(o.field) ? 1 : 1.6 / i) : 1 - 1 / i;
      r.add(o.field);
    });
  }
  return Math.min(Math.round(t * e.pct / 100), e.cap);
}
export function scopeSentence(e: Scope): string {
  const t = (i: string[]) => (i.length < 2 ? i.join('') : `${i.slice(0, -1).join(', ')} or ${i[i.length - 1]}`);
  const s = e.handling.length ? t(e.handling.map((i) => HANDLING[i].n)) : 'no handling type';
  const r = e.period === 'custom' ? `Between ${datesOk(e) ? `${e.from} and ${e.to}` : 'the chosen dates'}, score` : `${FREQUENCY[e.period].at[0].toUpperCase()}${FREQUENCY[e.period].at.slice(1)}, score`;
  const o = e.pct === 100 ? 'every one of them' : `a random ${e.pct}% of them`;
  return `${r} resolved and closed tickets handled as ${s}${e.mode === 'custom' ? `, which match ${e.join === 'or' ? 'any' : 'all'} of your filters` : ''}. Take ${o}, but never more than ${e.cap.toLocaleString()} tickets per run.`;
}

export interface Problem { area: Area; msg: string }
export function problemsOf(e: RubricSet): Problem[] {
  const t: Problem[] = [];
  AREAS.forEach((s) => {
    const r = e.areas[s.id];
    if (!rubricCount(r)) return;
    const o = totalWeight(r);
    if (o !== 100) t.push({ area: s.id, msg: `${s.n} weights add up to ${o}%. Make them 100% to save.` });
    r.forEach((i) => i.rubrics.forEach((a) => {
      if (!a.meet.length && !a.fail.length) t.push({ area: s.id, msg: `"${a.name}" needs at least one line under Looks good when or Falls short when.` });
    }));
  });
  if (!e.scope.handling.length) t.push({ area: 'tickets', msg: 'Pick at least one handling type in the data scope.' });
  if (e.scope.period === 'custom' && !datesOk(e.scope)) t.push({ area: 'tickets', msg: 'Choose a start and end date in the data scope, with the start on or before the end.' });
  if (e.scope.mode === 'custom' && ticketsPerRun(e.scope) === 0) t.push({ area: 'tickets', msg: 'No tickets match the data scope filters. Change the filters to save.' });
  return t;
}

// Run dates in the plan year
function runDates(period: string, now = new Date(), end = PLAN_YEAR.to): Date[] {
  const r = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const o: Date[] = [];
  if (period === 'custom') return [r];
  const add = (l: Date, d: number) => new Date(l.getFullYear(), l.getMonth(), l.getDate() + d);
  const last = (l: number, d: number) => new Date(l, d + 1, 0);
  if (period === '1d' || period === '1w') {
    for (let l = period === '1d' ? add(r, 1) : add(r, 7 - r.getDay()); l <= end; l = add(l, period === '1d' ? 1 : 7)) o.push(l);
    return o;
  }
  for (let l = 0; ; l++) {
    const d = last(r.getFullYear(), r.getMonth() + l);
    if (d > end) return o;
    if (d > r && (period === '1m' || d.getMonth() === 5 || d.getMonth() === 11)) o.push(d);
  }
}
export interface Runway { per: number; runs: number; planned: number; use: number; rest: number; short: boolean; lastRun: Date | null; missed: number; outOn: Date | null }
export function runway(period: string, per: number, left: number, now = new Date()): Runway {
  const o = runDates(period, now);
  const i = per > 0 ? Math.floor(Math.max(0, left) / per) : o.length;
  const a = Math.min(o.length, i);
  const l = a * per;
  return { per, runs: a, planned: o.length, use: l, rest: left - l, short: i < o.length, lastRun: a ? o[a - 1] : null, missed: o.length - a, outOn: i < o.length ? o[i] : null };
}

// Preview before saving
export const PREVIEW_SAMPLES: Record<Area, { id: string; title: string; by: string; body: string }[]> = {
  tickets: [
    { id: 'INC-89241', title: 'Okta SAML Single Sign-On failing for 40 EMEA users after certificate update', by: 'AI Agent', body: 'We just updated our IdP signing certificate in Okta, and now our London and Berlin offices (around 40 users) get "SAML StatusCode: Responder" when signing in.' },
    { id: 'INC-89198', title: 'Laptop will not connect to VPN from home', by: 'AI Agent', body: 'Since this morning the VPN client says "authentication failed". I have restarted twice and it still does not work.' },
    { id: 'INC-89155', title: 'Outlook crashes when opening a shared calendar', by: 'Human agent', body: 'Every time I open the team calendar Outlook freezes and closes. It started after the update on Monday.' },
    { id: 'REQ-41022', title: 'Access to the Finance shared drive', by: 'AI Agent', body: 'I moved to the FP&A team and need access to the Finance shared drive for the month-end close.' },
    { id: 'INC-89102', title: 'Printer on floor 3 shows offline', by: 'Human agent', body: 'The printer near the kitchen on floor 3 shows offline for everyone. Nothing prints.' },
  ],
  knowledge: [
    { id: 'KB-1204', title: 'Reset your VPN profile on macOS', by: 'Knowledge Curator', body: 'Steps to remove and re-add the VPN profile when the client reports "authentication failed".' },
    { id: 'KB-1180', title: 'Request access to a shared drive', by: 'Human author', body: 'How to ask for access to a team drive, and who approves it.' },
    { id: 'KB-1092', title: 'Set up a new laptop on day one', by: 'Knowledge Curator', body: 'Sign in, enrol the device, install the standard apps and connect to Wi-Fi.' },
  ],
};
export interface PreviewLine { t: string; ok?: boolean; hit?: boolean }
export interface PreviewResult {
  score: number | null;
  pass: boolean;
  why: string;
  cats: { c: RubricCategory; score: number | null; rs: { r: RubricCategory['rubrics'][number]; score: number; meet: { t: string; ok: boolean }[]; fail: { t: string; hit: boolean }[] }[] }[];
}
const hash01 = (e: string): number => {
  let t = 2166136261;
  for (const s of e) {
    t ^= s.charCodeAt(0);
    t = Math.imul(t, 16777619);
  }
  return (t >>> 0) % 1e3 / 1e3;
};
export function previewScore(areas: RubricCategory[], sampleId: string, pass: number): PreviewResult {
  const r = (y: RubricCategory['rubrics'][number]) => {
    const w = y.meet.map((j, S) => ({ t: j, ok: hash01(sampleId + y.name + j + S) > 0.22 }));
    const b = y.fail.map((j, S) => ({ t: j, hit: hash01(sampleId + j + y.name + S) < 0.14 }));
    let k = w.length ? 1 + Math.round(4 * w.filter((j) => j.ok).length / w.length) : 5;
    if (b.some((j) => j.hit)) k = Math.min(k, FALL_SHORT_CAP);
    return { r: y, score: k, meet: w, fail: b };
  };
  const o = (y: ReturnType<typeof r>[]) => {
    const w = y.reduce((b, k) => b + k.r.weight, 0);
    return y.length ? Math.round(10 * (w ? y.reduce((b, k) => b + k.score * k.r.weight, 0) / w : y.reduce((b, k) => b + k.score, 0) / y.length)) / 10 : null;
  };
  const i = areas.map((y) => {
    const w = y.rubrics.map(r);
    return { c: y, rs: w, score: o(w) };
  });
  const a = i.flatMap((y) => y.rs);
  const l = a.filter((y) => y.r.weight > 0);
  const d = l.length ? o(l) : null;
  const u = [...l].sort((y, w) => y.score - w.score)[0];
  const f = [...l].sort((y, w) => w.score - y.score)[0];
  const p = u?.fail.find((y) => y.hit);
  const m = u?.meet.find((y) => !y.ok);
  const g = u ? (u.score === 5 ? 'Every rubric looked good on every line, and nothing fell short.' : `Strongest: ${f.r.name}. Lowest: ${u.r.name}, ${p ? `fell short: "${p.t}"` : m ? `not found: "${m.t}"` : 'partly there'}.`) : '';
  return { score: d, pass: d != null && d >= pass, cats: i, why: g };
}
