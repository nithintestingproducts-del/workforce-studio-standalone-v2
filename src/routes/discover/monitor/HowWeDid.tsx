import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  HUMAN_SOURCES, OUTCOME_KEYS, TREND_PER, slaLines, fmtHours, fmtInt, fmtPct, slaNoise, trendSeries, weekSummary,
  type OutcomeKey, type RangeKey, type Scenario, type StreamItem,
} from './pulse';
import { SectionHead, Seg, Tick } from './liveParts';
import { monitorUrl } from './shared';

const OUTCOME_OPTIONS: { k: 'all' | OutcomeKey; lab: string }[] = [{ k: 'all', lab: 'All' }, { k: 'auto', lab: 'Autonomous' }, { k: 'assist', lab: 'Human assisted' }, { k: 'human', lab: 'Human only' }];
const MTTR_FACTOR = { auto: 0.15, assist: 1.1, human: 1.35 };
const ESAT_FACTOR = { auto: 1.03, assist: 1, human: 0.955 };
const PREV_NAME: Record<string, string> = { '1h': 'hour', '1d': 'day', '7d': '7 days', '30d': '30 days' };
const TIPS = {
  defl: 'Work items resolved with no Human involved, including chats the Employee Concierge solved in the conversation. The same as the Autonomous path.',
  res: 'Work items resolved in the period, against the same length of time before it.',
  mttr: 'Mean time to resolve: from when a work item comes in to when it is resolved. Lower is better.',
  mtta: 'Mean time to acknowledge: how long a requester waits for the first response. Lower is better.',
  esat: 'Share of requesters who rated the outcome positively.',
  sla: 'Share of work items that met their SLA: resolved before the resolution due time, and answered before the first response due time.',
  hsrc: 'Where Human only work came from: raised straight in Freshservice, or sent straight to a Human by the Employee Concierge.',
};

/* The Human only split by where it came from, shared as the build's `_f`. */
const MIX: Record<string, number> = { fs: 0.46, wc: 0.33 };
const SOURCES = HUMAN_SOURCES.filter((s) => s.k !== 'dw');
const MIX_TOTAL = SOURCES.reduce((s, x) => s + MIX[x.k]!, 0);
const share = (k: string) => MIX[k]! / MIX_TOTAL;

/** Split a number across the sources, largest remainder first (the build's `eP`). */
function splitBySource(total: number): Record<string, number> {
  const parts = SOURCES.map((s) => ({ k: s.k as string, v: total * share(s.k) }));
  const out: Record<string, number> = Object.fromEntries(parts.map((p) => [p.k, Math.floor(p.v)]));
  let left = total - Object.values(out).reduce((a, b) => a + b, 0);
  for (const p of [...parts].sort((a, b) => (b.v % 1) - (a.v % 1))) {
    if (left-- <= 0) break;
    out[p.k] = out[p.k]! + 1;
  }
  return out;
}

const niceStep = (e: number) => {
  const t = Math.max(1, e) / 4;
  const s = 10 ** Math.max(0, Math.floor(Math.log10(t)));
  const r = t / s;
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * s;
};

function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => setWidth(Math.round(el.clientWidth) || initial));
    observer.observe(el);
    return () => observer.disconnect();
  }, [initial]);
  return [ref, width] as const;
}

interface Line { k: string; lab: string; c: string; v: number[]; w?: number; dash?: string }

/** The resolution trend: stacked bars per interval, or lines (with a running total in the live hour) against the period before. */
function TrendChart({ cur, prv, series, run, unit, prevName }: { cur: { label: string }[]; prv: number[]; series: { k: string; lab: string; c: string; v: number[] }[]; run: boolean; unit: string; prevName: string }) {
  const [kind, setKind] = useState<'bar' | 'line'>('bar');
  const [hover, setHover] = useState<{ i: number; px: number } | null>(null);
  const [plot, width] = useWidth(640);
  const bar = kind === 'bar';
  const running = run && !bar;
  const accumulate = (list: number[]) => (running ? list.map((_, i) => list.slice(0, i + 1).reduce((a, b) => a + b, 0)) : list);
  const n = cur.length;
  const lines: Line[] = series.map((s) => ({ ...s, v: accumulate(s.v), w: 2 }));
  const totals = cur.map((_, i) => series.reduce((sum, s) => sum + s.v[i]!, 0));
  if (series.length > 1) lines.push({ k: 'tot', lab: 'Total', c: 'var(--text-strong)', v: accumulate(totals), w: 2.5 });
  const prev: Line = { k: 'prev', lab: prevName.charAt(0).toUpperCase() + prevName.slice(1), c: 'var(--text-muted)', v: accumulate(prv), w: 1.5, dash: '5 4' };
  const all = [...lines, prev];
  const peak = Math.max(...(bar ? totals : all.flatMap((l) => l.v)));
  const step = niceStep(peak);
  const top = Math.max(step, Math.ceil(peak / step) * step);
  const W = Math.max(320, width);
  const H = 260;
  const L = 46;
  const R = bar ? 4 : 118;
  const T = 26;
  const B = 28;
  const slot = (W - L - R) / Math.max(1, n);
  const xBar = (i: number) => L + slot * (i + 0.5);
  const x = (i: number) => (bar ? xBar(i) : L + (n < 2 ? 0 : (i * (W - L - R)) / (n - 1)));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (list: number[]) => list.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const skip = Math.max(1, Math.ceil(n / (bar ? 8 : 6)));
  const ends = all.map((l) => ({ k: l.k, lab: l.lab, c: l.c, y: y(l.v[n - 1]!) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i]!.y - ends[i - 1]!.y < 13) ends[i]!.y = ends[i - 1]!.y + 13;

  const move = (event: MouseEvent<SVGRectElement>) => {
    const svg = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const box = event.currentTarget.closest('.lv3-tipbox')!.getBoundingClientRect();
    const px = ((event.clientX - svg.left) / svg.width) * W;
    const i = Math.max(0, Math.min(n - 1, bar ? Math.floor((px - L) / slot) : Math.round(((px - L) / (W - L - R)) * (n - 1))));
    setHover({ i, px: Math.min(event.clientX - box.left + 14, box.width - 230) });
  };
  const h = hover && hover.i < n ? hover : null;
  const title = running ? 'Resolved so far' : `Resolved per ${unit}`;
  const gap = 2;
  const barWidth = Math.max(2, slot * 0.86);
  const stack = (i: number) => {
    let acc = 0;
    return series.map((s, j) => {
      const v = s.v[i]!;
      const bottom = y(acc);
      const topY = y(acc + v);
      acc += v;
      const last = series.slice(j + 1).every((r) => !r.v[i]);
      return v ? <rect key={s.k} x={xBar(i) - barWidth / 2} y={topY} width={barWidth} height={Math.max(0, bottom - topY - (j ? gap : 0))} rx={last ? 3 : 1} fill={s.c} /> : null;
    });
  };

  return (
    <div className="mon-card lv3-tipbox" onMouseLeave={() => setHover(null)}>
      <div className="lp-trend-h">
        <div className="lv3-ch">
          <h4>Resolution trend</h4>
          <p>{running ? 'Running total of work items resolved over the hour' : `Work items resolved per ${unit}`}{bar ? '' : `, against the ${prevName} (dashed)`}</p>
        </div>
        <span className="lp-trend-tools">
          {bar ? null : (
            <span className="lp-legend">
              {all.filter((l) => l.k === 'tot' || l.k === 'prev').map((l) => <span key={l.k}><i className={l.dash ? 'is-dash' : ''} style={{ background: l.dash ? undefined : l.c, color: l.c }} />{l.lab}</span>)}
            </span>
          )}
          <Seg label="Chart" value={kind} options={[{ k: 'bar', lab: 'Bar' }, { k: 'line', lab: 'Line' }]} onChange={setKind} />
        </span>
      </div>
      <div className="lv3-plot" ref={plot}>
        <svg className="lv3-line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, ${cur[0]?.label} to ${cur[n - 1]?.label}. ${series.map((s) => `${s.lab} ${fmtInt(s.v.reduce((a, b) => a + b, 0))}`).join(', ')}`}>
          <text x={L - 8} y={10} className="lp-ax lv3-ytitle">{title}</text>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className={t ? 'lv3-grid' : 'lv3-base'} />
              <text x={L - 8} y={y(t) + 3.5} textAnchor="end" className="lp-ax">{fmtInt(t)}</text>
            </g>
          ))}
          {cur.map((c, i) => ((i % skip === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < skip / 2)
            ? <text key={i} x={x(i)} y={H - 8} textAnchor={bar ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="lp-ax">{c.label}</text> : null))}
          {bar ? (
            <g className="lv3-bars" key={`b${series.map((s) => s.k).join()}`}>
              {cur.map((_, i) => <g key={i} className={h && h.i !== i ? 'is-dim' : ''}>{stack(i)}</g>)}
            </g>
          ) : (
            <>
              {h ? <line x1={x(h.i)} x2={x(h.i)} y1={T} y2={H - B} className="lv3-cross" /> : null}
              {all.map((l) => <path key={l.k} d={path(l.v)} fill="none" stroke={l.c} strokeWidth={l.w} strokeDasharray={l.dash} strokeLinejoin="round" strokeLinecap="round" className="lv3-ln" />)}
              {all.map((l) => <circle key={l.k} cx={x(n - 1)} cy={y(l.v[n - 1]!)} r={l.dash ? 2.5 : 3.5} fill={l.dash ? 'var(--surface-card)' : l.c} stroke={l.c} strokeWidth="1.5" />)}
              {h ? all.map((l) => <circle key={`h${l.k}`} cx={x(h.i)} cy={y(l.v[h.i]!)} r="4.5" fill="var(--surface-card)" stroke={l.c} strokeWidth="2" />) : null}
              {ends.map((l) => <text key={l.k} x={W - R + 8} y={l.y + 3.5} className="lp-ax lv3-end" style={{ fill: l.k === 'prev' ? 'var(--text-muted)' : 'var(--text-strong)' }}>{l.lab}</text>)}
            </>
          )}
          <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" onMouseMove={move} />
        </svg>
      </div>
      {h ? (
        <div className="lv3-tip" style={{ transform: `translate(${h.px}px, 120px)` }} role="status">
          <b>{running ? `Up to ${cur[h.i]!.label}` : unit === 'week' ? `Week of ${cur[h.i]!.label}` : cur[h.i]!.label}</b>
          {lines.map((l) => (
            <span key={l.k} className={l.k === 'tot' ? 'is-tot' : ''}>{l.k === 'tot' ? null : <i style={{ background: l.c }} />}{l.lab}<em>{fmtInt(l.v[h.i]!)}</em></span>
          ))}
          <span className="is-sub">{prev.lab}<em>{fmtInt(prev.v[h.i]!)}</em></span>
        </div>
      ) : null}
    </div>
  );
}

/** SLA compliance: the share of work items that met the resolution and the first response SLA, over the range. */
function SlaChart({ per, scenario }: { per: '1h' | '1d' | '7d'; scenario: Scenario }) {
  const series = trendSeries(per, Date.now(), scenario);
  const buckets = series.items.slice(-series.inP);
  const n = buckets.length;
  const seed = per.length * 7 + per.charCodeAt(0);
  const lines = slaLines(scenario).map((l) => ({ ...l, v: buckets.map((_, i) => Math.min(0.995, l.base + l.amp * (slaNoise(seed + i * 3 + (l.k === 'fr' ? 101 : 0)) * 2 - 1))) }));
  const [hover, setHover] = useState<{ i: number; px: number } | null>(null);
  const [plot, width] = useWidth(420);
  const floor = Math.floor(Math.min(...lines.flatMap((l) => l.v)) * 10) / 10;
  const ceil = 1;
  const grid = Array.from({ length: Math.round((ceil - floor) * 10) + 1 }, (_, i) => floor + i / 10);
  const W = Math.max(300, width);
  const H = 236;
  const L = 40;
  const R = 12;
  const T = 12;
  const B = 28;
  const x = (i: number) => L + (n < 2 ? 0 : (i * (W - L - R)) / (n - 1));
  const y = (v: number) => T + (1 - (v - floor) / (ceil - floor)) * (H - T - B);
  const skip = Math.max(1, Math.ceil(n / Math.max(3, Math.floor((W - L - R) / 72))));
  const move = (event: MouseEvent<SVGRectElement>) => {
    const svg = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const box = event.currentTarget.closest('.lv3-tipbox')!.getBoundingClientRect();
    const i = Math.max(0, Math.min(n - 1, Math.round(((((event.clientX - svg.left) / svg.width) * W - L) / (W - L - R)) * (n - 1))));
    setHover({ i, px: Math.min(event.clientX - box.left + 14, box.width - 250) });
  };
  const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
  return (
    <div className="mon-card lv3-tipbox lp-sla-card" onMouseLeave={() => setHover(null)}>
      <div className="lv3-ch"><h4 title={TIPS.sla}>SLA compliance</h4></div>
      <span className="lp-legend">{lines.map((l) => <span key={l.k}><i style={{ background: l.c }} />{l.lab}</span>)}</span>
      <div className="lv3-plot" ref={plot}>
        <svg className="lv3-line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`SLA compliance per ${series.unit}. ${lines.map((l) => `${l.lab} latest ${pc(l.v[n - 1]!)}`).join(', ')}`}>
          {grid.map((g) => (
            <g key={g}>
              <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className={g === floor ? 'lv3-base' : 'lv3-grid'} />
              <text x={L - 8} y={y(g) + 3.5} textAnchor="end" className="lp-ax">{Math.round(g * 100)}%</text>
            </g>
          ))}
          {buckets.map((b, i) => ((i % skip === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < skip)
            ? <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="lp-ax">{b.label}</text> : null))}
          {hover ? <line x1={x(hover.i)} x2={x(hover.i)} y1={T} y2={H - B} className="lv3-cross" /> : null}
          {lines.map((l) => <path key={l.k} d={l.v.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={l.c} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="lv3-ln" />)}
          {n <= 31 ? lines.map((l) => l.v.map((v, i) => <circle key={`${l.k}${i}`} cx={x(i)} cy={y(v)} r={hover?.i === i ? 4.5 : 3} fill={hover?.i === i ? 'var(--surface-card)' : l.c} stroke={l.c} strokeWidth="1.5" />)) : null}
          <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="transparent" onMouseMove={move} />
        </svg>
      </div>
      {hover ? (
        <div className="lv3-tip" style={{ transform: `translate(${hover.px}px, 90px)` }} role="status">
          <b>{buckets[hover.i]!.label}</b>
          {lines.map((l) => <span key={l.k}><i style={{ background: l.c }} />{l.lab}<em>{pc(l.v[hover.i]!)}</em></span>)}
        </div>
      ) : null}
    </div>
  );
}

/** How we did: resolved, how fast, how satisfied, and the trend, filtered by who resolved it. */
export function HowWeDid({ per, items, scenario = 'live' }: { per: RangeKey; items: StreamItem[]; scenario?: Scenario }) {
  const [outcome, setOutcome] = useState<'all' | OutcomeKey>('all');
  const [tip, setTip] = useState<{ x: number; y: number; t: ReactNode } | null>(null);
  const trendPer = TREND_PER[per];
  const sum = weekSummary(1, scenario);
  const series = trendSeries(trendPer, Date.now(), scenario);
  const cur = series.items.slice(-series.inP);
  const before = series.items.slice(-2 * series.inP, -series.inP);
  const keys: OutcomeKey[] = outcome === 'all' ? ['auto', 'assist', 'human'] : [outcome];
  const rows = OUTCOME_KEYS.filter((o) => keys.includes(o.k));
  const totals = (list: typeof cur) => ({ auto: list.reduce((a, b) => a + b.auto, 0), assist: list.reduce((a, b) => a + b.assist, 0), human: list.reduce((a, b) => a + b.human, 0) });
  const g = totals(cur);
  const p = totals(before);
  const all = g.auto + g.assist + g.human;
  const sumOf = (o: Record<OutcomeKey, number>, list: OutcomeKey[]) => list.reduce((a, k) => a + o[k], 0);
  /** Re-weight a whole-desk average to the paths picked. */
  const reweigh = (value: number, mix: Record<OutcomeKey, number>, factor: Record<OutcomeKey, number>) => {
    const f = (list: OutcomeKey[]) => list.reduce((a, k) => a + mix[k] * factor[k], 0) / Math.max(1, sumOf(mix, list));
    // No work in the period (the quiet hours) means nothing to re-weigh: keep the desk's own average, not 0 / 0.
    const whole = f(['auto', 'assist', 'human']);
    return whole > 0 ? (value / whole) * f(keys) : value;
  };
  // A period before with nothing in it has no percentage to compare to: say so, not NaN (it happens in the quiet hours).
  const delta = (a: number, b: number) => (b > 0 ? `${Math.abs(((a - b) / b) * 100).toFixed(1)}%` : a > 0 ? 'new' : '0%');
  const done = sumOf(g, keys);
  const donePrev = sumOf(p, keys);
  const mttr = reweigh(sum.res, g, MTTR_FACTOR);
  const mttrPrev = reweigh(sum.resPrev, p, MTTR_FACTOR);
  const idx = OUTCOME_KEYS.findIndex((o) => o.k === outcome);
  const mtta = outcome === 'all' ? sum.fr : sum.frPath[idx]!;
  const mttaPrev = outcome === 'all' ? sum.frPrev : sum.prev.reduce((a, w) => a + w.fr[outcome as OutcomeKey], 0) / sum.prev.length;
  const esat = Math.min(0.99, reweigh(sum.csat, g, ESAT_FACTOR));
  const esatPrev = Math.min(0.99, reweigh(sum.csatPrev, p, ESAT_FACTOR));
  const hasAuto = keys.includes('auto');
  const types = ['Incident', 'Service request', 'Conversation'].map((t) => {
    const mine = items.filter((i) => (i.route === 'chat' ? 'Conversation' : i.type) === t);
    return { t, v: { auto: mine.filter((i) => i.end === 'auto').length, assist: mine.filter((i) => i.end === 'assist').length, human: mine.filter((i) => i.end === 'human').length } as Record<OutcomeKey, number> };
  });
  const tiles = [
    { l: 'Deflection', s: 'No Human involved', v: hasAuto ? fmtInt(g.auto) : '–', up: g.auto >= p.auto, good: g.auto >= p.auto, d: hasAuto ? delta(g.auto, p.auto) : '', sub: hasAuto ? `${fmtPct(g.auto / Math.max(1, all))} of all resolved` : 'Only Autonomous work counts', tip: TIPS.defl, met: undefined as boolean | undefined },
    { l: 'Resolved', s: 'Work items closed', v: fmtInt(done), up: done >= donePrev, good: done >= donePrev, d: delta(done, donePrev), sub: 'vs previous period', tip: TIPS.res, met: undefined },
    { l: 'MTTR', s: 'Time to resolve', v: fmtHours(mttr), up: mttr > mttrPrev, good: mttr <= mttrPrev, d: delta(mttr, mttrPrev), sub: 'Target 6h', met: mttr <= 6, tip: TIPS.mttr },
    { l: 'MTTA', s: 'Time to first reply', v: fmtHours(mtta), up: mtta > mttaPrev, good: mtta <= mttaPrev, d: `${Math.abs(Math.round((mtta - mttaPrev) * 60))}m`, sub: 'Target 15m', met: mtta <= 0.25, tip: TIPS.mtta },
    { l: 'ESAT', s: 'Requester satisfaction', v: `${(esat * 100).toFixed(1)}%`, up: esat >= esatPrev, good: esat >= esatPrev, d: `${Math.abs((esat - esatPrev) * 100).toFixed(1)} pts`, sub: 'Target 90%', met: Math.round(esat * 1e3) >= 900, tip: TIPS.esat },
  ];

  const humanSeries = outcome === 'human';
  const lines = humanSeries
    ? SOURCES.map((s) => ({ k: s.k as string, lab: s.lab as string, c: s.c as string, v: cur.map((b) => splitBySource(b.human)[s.k]!) }))
    : rows.map((o) => ({ k: o.k as string, lab: o.lab as string, c: o.c as string, v: cur.map((b) => b[o.k]) }));
  const prior = before;
  const legend = <span className="lp-legend">{lines.map((l) => <span key={l.k}><i style={{ background: l.c }} />{l.lab}</span>)}</span>;
  const showTip = (event: MouseEvent, t: ReactNode) => {
    const box = event.currentTarget.closest('.lv3-tipbox')!.getBoundingClientRect();
    setTip({ x: Math.min(event.clientX - box.left, box.width - 230), y: Math.min(event.clientY - box.top, box.height - 130), t });
  };

  return (
    <section className="lp-sec2" aria-labelledby="lp-how-h">
      <SectionHead id="lp-how-h" title="How we did" />
      <div className="lp-how-card">
        <div className="lp-tbar">
          <span className="lp-how-tools"><Seg label="Resolved by" value={outcome} options={OUTCOME_OPTIONS} onChange={setOutcome} /></span>
          <span className="lp-tbar-sp" />
          {legend}
        </div>
        <div className="mon-card lv3-ks">
          {tiles.map((t) => (
            <div key={t.l} className="lv3-k" title={t.tip}>
              <span className="lv3-kh">
                <span className="lp-kl">{t.l}</span>
                {t.met === undefined ? null : <span className={`lv3-met${t.met ? '' : ' is-miss'}`}>{t.met ? '✓ Met' : '✕ Missed'}</span>}
              </span>
              <span className="lp-ksub">{t.s}</span>
              <Tick v={t.v} className="lp-kn" />
              <span className="lv3-kd">
                {t.d ? <b className={t.good ? 'is-good' : 'is-bad'}>{t.up ? '▲' : '▼'} {t.d}</b> : null}
                <span>{t.sub}</span>
              </span>
            </div>
          ))}
        </div>
        {keys.includes('human') ? (
          <div className="mon-card lp-hstrip">
            <span className="lp-hstrip-h" title={TIPS.hsrc}>Human only by source</span>
            <span className="lp-hsplit-bar" role="img" aria-label={SOURCES.map((s) => `${s.lab} ${Math.round(share(s.k) * 100)}%`).join(', ')}>
              {SOURCES.map((s) => <i key={s.k} style={{ flexGrow: share(s.k), background: s.c }} />)}
            </span>
            <ul>
              {SOURCES.map((s) => (
                <li key={s.k} title={s.long}><i style={{ background: s.c }} aria-hidden="true" /><span>{s.lab}</span><b className="num">{fmtInt(splitBySource(g.human)[s.k]!)}</b><em>{Math.round(share(s.k) * 100)}%</em></li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="lp-hstack">
          <TrendChart cur={cur} prv={prior.map((b) => keys.reduce((a, k) => a + b[k], 0))} series={lines} run={trendPer === '1h'} unit={series.unit} prevName={`previous ${PREV_NAME[trendPer]}`} />
          <div className="lp-pair">
            <div className="mon-card lv3-tipbox" onMouseLeave={() => setTip(null)}>
              <div className="lv3-ch"><h4>By request type</h4></div>
              <div className="lv3-rts">
                {types.map((t) => {
                  const parts = OUTCOME_KEYS.map((o) => (keys.includes(o.k) ? t.v[o.k] : 0));
                  const total = parts.reduce((a, b) => a + b, 0);
                  if (!total) return null;
                  return (
                    <div key={t.t} className="lv3-rt">
                      <span className="lv3-rtn">{t.t}</span>
                      <b className="num">{fmtInt(total)}</b>
                      <span className="lv3-rtb">
                        {parts.map((v, j) => {
                          const o = OUTCOME_KEYS[j]!;
                          const f = v / Math.max(1, total);
                          return v ? (
                            <i
                              key={o.k}
                              style={{ flexGrow: v, background: o.c, color: o.k === 'human' ? 'var(--text-strong)' : 'var(--color-text-inverse)' }}
                              onMouseMove={(event) => showTip(event, <><b>{t.t}</b><span><i style={{ background: o.c }} />{o.lab}<em>{fmtInt(v)} {'·'} {fmtPct(f)}</em></span></>)}
                            >
                              {f >= 0.14 ? fmtPct(f) : ''}
                            </i>
                          ) : null;
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
              {tip ? <div className="lv3-tip" style={{ transform: `translate(${tip.x}px, ${tip.y}px)` }} role="status">{tip.t}</div> : null}
            </div>
            <SlaChart per={trendPer} scenario={scenario} />
          </div>
        </div>
        <p className="po-note lv2-more">Quality scores and longer trends are in <Link to={monitorUrl.performance}>Performance {'→'}</Link></p>
      </div>
    </section>
  );
}
