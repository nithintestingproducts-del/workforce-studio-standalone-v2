import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FIRST_RUN_REPLAY_EVENT, useStored } from '../shared';
import { BUCKET_SHARE, CADENCE_DAYS, CHANNELS, FIELDS, HANDLING, PERIODS_META, PERIOD_DAYS, STATUS_SHARE, PERIOD_NAME, PERIOD_OPTIONS, WORK_TABS, workItemsFor } from './data';
import { useScenario } from '../../demo/scenario';
import { RUBRIC_STORE_KEY, type RubricStore } from './rubricDefaults';
import { addDays, rangeLabel, rangeScale, scopeFrom, startOfDay, type Period } from './logic';

/* ---- URL state (`_p`, `Tn`, `Na`) ------------------------------------------------------------------------------- */

const URL_DEFAULTS: Record<string, string> = { ws: 'all', range: '30d', type: 'all' };

/** The build's `_p`: read and write search params with `replace: true`. Setting a default, empty or undefined value removes the param. */
export function useParams2() {
  const [sp, setSp] = useSearchParams();
  const period = sp.get('period');
  const f = {
    ws: sp.get('ws') ?? 'all',
    range: period ? (period === 'custom' ? 'custom' : `${period}d`) : sp.get('range') ?? '30d',
    from: sp.get('from') ?? undefined,
    to: sp.get('to') ?? undefined,
    type: sp.get('type') ?? 'all',
    topic: sp.get('topic') ?? undefined,
  };
  const set = useCallback(
    (l: Record<string, string | undefined>) => {
      const d = new URLSearchParams(sp);
      Object.entries(l).forEach(([u, v]) => (v === undefined || v === '' || (u in URL_DEFAULTS && v === URL_DEFAULTS[u]) ? d.delete(u) : d.set(u, v)));
      setSp(d, { replace: true });
    },
    [sp, setSp],
  );
  return { f, sp, set };
}

/** The build's `Tn` for the manager persona: the page's selection and what to show for it. */
export function usePerf() {
  const { f, sp, set } = useParams2();
  const kind: 'tickets' | 'knowledge' = sp.get('kind') === 'knowledge' ? 'knowledge' : 'tickets';
  const sc = f.range === 'custom' && f.from && f.to ? Math.max(1, (Date.parse(f.to) - Date.parse(f.from)) / 864e5 + 1) / 30 : rangeScale(f.range);
  const wt = kind === 'tickets' ? WORK_TABS.find((y) => y.id === sp.get('wt'))?.id ?? 'all' : 'all';
  const scenario = useScenario();
  const jobs = useMemo(() => workItemsFor(scenario).filter((y) => (kind === 'tickets' ? y.t !== 'knowledge' : y.t === 'knowledge')), [kind, scenario]);
  return {
    kind,
    wt,
    sc,
    jobs,
    withHuman: true,
    visible: (_chain: unknown) => true,
    openTicket: (id: string, step?: number) => set({ tk: id, tks: step === undefined ? undefined : String(step) }),
    sp,
    set,
    range: f.range,
  };
}

/* ---- Rubric store, run schedule ----------------------------------------------------------------------------------- */

export function useRubricStore(): unknown {
  const [raw] = useStored<RubricStore | null>(RUBRIC_STORE_KEY, null);
  return raw;
}

/** The build's `Ip`: the saved data scope (how often the run happens, how many items it scores). */
export function useScope() {
  const raw = useRubricStore();
  return useMemo(() => scopeFrom(raw), [raw]);
}

/** `qN`: the run schedule ("Weekly, every Sunday"). */
export function runSchedule(e: { period: string; from?: string; to?: string }, t = new Date()) {
  const s = startOfDay(t);
  const r = (d: number, u: number, f: number) => new Date(d, u, f);
  if (e.period === 'custom') {
    const ok = !!e.from && !!e.to && e.from <= e.to;
    return { every: 'One-off', when: ok ? `once, for ${e.from} to ${e.to}` : 'once, for the dates you choose', next: null as Date | null };
  }
  if (e.period === '1d') return { every: 'Daily', when: 'every day', next: r(s.getFullYear(), s.getMonth(), s.getDate() + 1) as Date | null };
  if (e.period === '1w') return { every: 'Weekly', when: 'every Sunday', next: r(s.getFullYear(), s.getMonth(), s.getDate() + (7 - s.getDay())) as Date | null };
  const o = (d: number, u: number) => r(d, u + 1, 0);
  if (e.period === '1m') {
    const d = o(s.getFullYear(), s.getMonth());
    return { every: 'Monthly', when: 'on the last day of each month', next: (s < d ? d : o(s.getFullYear(), s.getMonth() + 1)) as Date | null };
  }
  const i = s.getFullYear();
  const a = o(i, 5);
  const l = o(i, 11);
  return { every: 'Every 6 months', when: 'on 30 June and 31 December', next: (s < a ? a : s < l ? l : o(i + 1, 5)) as Date | null };
}

/** `w0`: how many items the first run scores, from the data scope. */
export function runVolume(e: ReturnType<typeof useScope>) {
  const days = e.period === 'custom' ? (e.from && e.to && e.from <= e.to ? Math.round((Date.parse(e.to) - Date.parse(e.from)) / 864e5) + 1 : 0) : 0;
  let t = e.period === 'custom' ? days * (1240 / 30) : PERIODS_META[e.period].vol;
  const s = new Set(e.handling.flatMap((r) => HANDLING[r].buckets));
  t *= [...s].reduce((r, o) => r + BUCKET_SHARE[o], 0);
  t *= e.statuses.reduce((r, o) => r + STATUS_SHARE[o], 0);
  const FIELD_COUNT = (field: string) => FIELDS[field].v.length;
  if (e.mode === 'custom' && e.join === 'or') {
    const r = (o: { field: string; op: string }) => {
      const i = FIELD_COUNT(o.field);
      return o.op === 'is' ? Math.min(1, 1.6 / i) : 1 - 1 / i;
    };
    t *= 1 - e.filters.reduce((o, i) => o * (1 - r(i)), 1);
  } else if (e.mode === 'custom') {
    const r = new Set<string>();
    e.filters.forEach((o) => {
      const i = FIELD_COUNT(o.field);
      if (o.op === 'is' && e.filters.some((a) => a !== o && a.field === o.field && a.op === 'is' && a.value !== o.value)) t = 0;
      t *= o.op === 'is' ? (r.has(o.field) ? 1 : 1.6 / i) : 1 - 1 / i;
      r.add(o.field);
    });
  }
  return Math.min(Math.round((t * e.pct) / 100), e.cap);
}

/* ---- Period (`Bw`) ------------------------------------------------------------------------------------------------ */

/** `Bbe`: the date of the latest completed run for a cadence. */
function lastRun(e: string, t: Date) {
  const s = startOfDay(t);
  const r = s.getFullYear();
  const o = s.getMonth();
  if (e === '1d') return s;
  if (e === '1w') return addDays(s, -s.getDay());
  const i = (d: number, u: number) => new Date(d, u + 1, 0);
  if (e === '1m') return +i(r, o) === +s ? s : i(r, o - 1);
  const a = i(r, 5);
  const l = i(r, 11);
  return s >= l ? l : s >= a ? a : i(r - 1, 11);
}

/** `qbe`: the anchor day for the period options. The first run counts if it happened after the last scheduled one. */
export function anchorDay(e: string, t?: string, s = new Date()) {
  const r = lastRun(e, s);
  const o = t ? startOfDay(new Date(t)) : null;
  return o && o > r && o <= startOfDay(s) ? o : r;
}

export function usePeriod(): Period & { set: (id: string) => void } {
  const scope = useScope();
  const [first] = useStored<{ first: string; welcomed: boolean; closed: boolean } | null>('run.first.v2', null);
  const { sp, set } = usePerf();
  const o = scope.period === 'custom' ? '1w' : scope.period;
  const opts = PERIOD_OPTIONS[o];
  const a = sp.get('period');
  const id = a && opts.includes(a) ? a : opts.includes('7') ? '7' : opts[0];
  const d = addDays(anchorDay(o, first?.first), -1);
  const build = (g: string) => {
    const range = { from: addDays(d, -(PERIOD_DAYS[g] - 1)), to: d };
    return { id: g, name: PERIOD_NAME[g], range, label: `${g === '1' ? 'Yesterday' : `Last ${PERIOD_NAME[g]}`} (${rangeLabel(range)})` };
  };
  const f = build(id);
  const days = PERIOD_DAYS[id];
  const prev = { from: addDays(f.range.from, -days), to: addDays(f.range.from, -1) };
  return {
    id,
    days,
    cadence: o,
    range: f.range,
    name: f.name,
    label: f.label,
    prev,
    prevLabel: `${id === '1' ? 'Previous day' : `Previous ${PERIOD_NAME[id]}`} (${rangeLabel(prev)})`,
    options: opts.map(build),
    set: (g: string) => set({ period: g, range: undefined, from: undefined, to: undefined }),
  };
}

/** `_9`: the span the first run scored ("the last 7 days", "Nov 3 – Nov 9"). */
export function firstRunSpan(e: { period: string; from?: string; to?: string }, t: string) {
  if (e.period === 'custom') return { n: 'the chosen dates', r: rangeLabel({ from: new Date(`${e.from}T00:00`), to: new Date(`${e.to}T00:00`) }) };
  const s = new Date(t);
  const r = CADENCE_DAYS[e.period];
  const o = { from: addDays(new Date(s.getFullYear(), s.getMonth(), s.getDate()), -1 - (r - 1)), to: addDays(new Date(s.getFullYear(), s.getMonth(), s.getDate()), -1) };
  return { n: r === 1 ? 'the day before' : r === 180 ? 'the last 6 months' : `the last ${r} days`, r: rangeLabel(o) };
}

/* ---- First run (`Ybe`) -------------------------------------------------------------------------------------------- */

export function useFirstRun() {
  const [seen, setSeen] = useStored<{ first: string; welcomed: boolean; closed: boolean } | null>('run.first.v2', null);
  useEffect(() => {
    if (!seen) setSeen({ first: new Date().toISOString(), welcomed: false, closed: false });
  }, [seen, setSeen]);
  useEffect(() => {
    const onReplay = () => setSeen({ first: new Date().toISOString(), welcomed: false, closed: false });
    window.addEventListener(FIRST_RUN_REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(FIRST_RUN_REPLAY_EVENT, onReplay);
  }, [setSeen]);
  return {
    seen,
    welcome: !seen || !seen.welcomed,
    enter: () => seen && setSeen({ ...seen, welcomed: true }),
    close: () => seen && setSeen({ ...seen, closed: true }),
  };
}

/* ---- Channel (`J9`, `Y9`): one value the whole page shares -------------------------------------------------------- */

let channel = { channel: CHANNELS[0] };
const channelSubs = new Set<() => void>();
export const setChannel = (e: { channel: string }) => {
  channel = { ...channel, ...e };
  channelSubs.forEach((t) => t());
};
export const useChannel = () =>
  useSyncExternalStore(
    (fn) => {
      channelSubs.add(fn);
      return () => {
        channelSubs.delete(fn);
      };
    },
    () => channel,
    () => channel,
  );

/* ---- Overview loading (`op`, `ap.overview`) ---------------------------------------------------------------------- */

/** The build's mock service answers after 300 to 700 ms, can fail (`?err=1`), and reports how many items it scored. */
export function evaluatedItems(days: number) {
  // The build counts items of its sample set inside the range. Only the one-day count is visible there (9, which trips the low-data note);
  // longer ranges always hold more than 20.
  return days <= 1 ? 9 : 30 * days;
}

export function useOverview(days: number, fail: boolean) {
  const [state, setState] = useState<{ data?: { evaluated: number }; error?: string; loading: boolean }>({ loading: true });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ data: s.data, loading: true }));
    const timer = window.setTimeout(() => {
      if (!live) return;
      if (fail) setState({ error: 'The score service did not respond (simulated).', loading: false });
      else setState({ data: { evaluated: evaluatedItems(days) }, loading: false });
    }, 300 + Math.random() * 400);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [days, fail, tries]);
  return { ...state, retry: () => setTries((n) => n + 1) };
}
