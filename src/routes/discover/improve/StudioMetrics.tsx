import { useEffect, useMemo, useRef, useState } from 'react';
import { useScenario } from '../demo/scenario';
import { useImproveStore } from './store';
import { overview9 } from '../worker/live/overview9/data9';
import './studio-metrics.css';

const fte = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

/** Area chart for hours given back per day, drawn at its real pixel size. Hover or focus a day to see its value. */
function Trend({ series, label }: { series: { label: string; value: number }[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(480);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(240, Math.round(el.clientWidth))));
    ro.observe(el);
    setW(Math.max(240, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);
  const H = 132;
  const L = 28;
  const R = w - 10;
  const T = 10;
  const B = 106;
  const top = Math.max(10, Math.ceil(Math.max(...series.map((p) => p.value), 1) / 10) * 10);
  const ticks = [0, top / 2, top];
  const x = (i: number) => L + (i / Math.max(1, series.length - 1)) * (R - L);
  const y = (v: number) => B - (v / top) * (B - T);
  const line = series.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const cur = at ?? series.length - 1;
  const pt = series[cur]!;
  const move = (clientX: number) => {
    const box = ref.current!.getBoundingClientRect();
    const f = (clientX - box.left - L) / Math.max(1, R - L);
    setAt(Math.min(series.length - 1, Math.max(0, Math.round(f * (series.length - 1)))));
  };
  return (
    <div
      className="lm-trendwrap"
      ref={ref}
      onPointerMove={(e) => move(e.clientX)}
      onPointerLeave={() => setAt(null)}
      onFocus={() => setAt(series.length - 1)}
      onBlur={() => setAt(null)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setAt(Math.max(0, cur - 1));
        if (e.key === 'ArrowRight') setAt(Math.min(series.length - 1, cur + 1));
      }}
      tabIndex={0}
      role="group"
      aria-label={label}
    >
      <svg className="lm-trend" width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={R} y1={y(t)} y2={y(t)} className="lm-grid" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">{Math.round(t)}</text>
          </g>
        ))}
        <path d={`${line} L${x(series.length - 1)},${B} L${x(0)},${B}Z`} className="lm-area" />
        <path d={line} className="lm-line" />
        {at !== null ? <line x1={x(cur)} x2={x(cur)} y1={T} y2={B} className="lm-cross" /> : null}
        <circle cx={x(cur)} cy={y(pt.value)} r={at !== null ? 5 : 4.5} className="lm-dot" />
        {series.map((p, i) => (i === 0 || i === series.length - 1 || at === i) ? <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'}>{p.label}</text> : null)}
      </svg>
      {at !== null ? (
        <div className="lm-tip num" style={{ left: Math.min(Math.max(x(cur), 50), w - 50), top: Math.max(0, y(pt.value) - 46) }} role="status">
          <b>{Math.round(pt.value)} hrs</b>
          <span>{pt.label}</span>
        </div>
      ) : null}
    </div>
  );
}

function Spark({ values, tone = 'saved' }: { values: number[]; tone?: 'saved' | 'open' }) {
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 88 + 1},${27 - (v / max) * 24}`).join(' ');
  return <svg className={`lm-spark is-${tone}`} viewBox="0 0 90 30" aria-hidden="true"><polyline points={pts} /></svg>;
}

/**
 * The common row on top of Improve. It covers the whole workforce for the last 7 days: hours given back with the daily trend,
 * and the capacity saved, still possible and ideas to review beside it.
 */
export default function StudioMetrics({ review }: { review: number }) {
  const scn = useScenario();
  const { recordOf } = useImproveStore();
  const d = useMemo(
    () => overview9({ worker: 'crew', period: '7', scn, statusOf: (fix) => recordOf(fix).status }),
    [scn], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const steps = d.level.steps;
  const possible = steps.reduce((s, x) => s + x.fte, 0);
  const change = d.hoursChange.split(' ').slice(0, 3).join(' ');

  return (
    <section className="lm" aria-label="What your workforce gave back, last 7 days">
      <div className="lm-hero">
        <span className="lm-label">Time given back, last 7 days</span>
        <p className="lm-big num">
          {Math.round(d.hours).toLocaleString('en-US')}<small> hrs</small>
          <span className={`lm-pill ${d.hoursDown ? 'is-bad' : 'is-good'}`}>{change} vs the 7 days before</span>
        </p>
        <Trend series={d.series} label="Hours given back per day, last 7 days" />
      </div>
      <dl className="lm-side">
        <div>
          <dt className="lm-label">Saved by live workers</dt>
          <dd className="num">{fte(d.people)} <small>FTE</small></dd>
          <Spark values={d.series.map((p) => p.value)} />
        </div>
        <div>
          <dt className="lm-label">Still possible</dt>
          <dd className="num">{possible > 0 ? fte(possible) : 0} <small>FTE</small></dd>
          <Spark values={steps.map((s) => s.fte)} tone="open" />
        </div>
        <div>
          <dt className="lm-label">Ideas to review</dt>
          <dd className="num">{review} <small>open</small></dd>
        </div>
      </dl>
    </section>
  );
}
