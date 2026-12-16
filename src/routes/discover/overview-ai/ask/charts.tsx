/* Charts for answers. Hand-drawn SVG because Dew ships no chart component; colours are Dew's chart tokens
   (--color-chart-category-01 blue, -03 orange: validated as a pair for colour-vision deficiency).
   Specs: 2px lines, >= 8px end dots with a surface ring, columns <= 24px with a 4px rounded end, hairline solid grid,
   selective direct labels, a legend only for two series, a tooltip on hover, and a table view for every chart. */
import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Table, type ColumnDef } from '@freshworks/dew-components';
import type { ChartSpec, Unit } from './types';

const SERIES = ['var(--color-chart-category-01)', 'var(--color-chart-category-03)'];

export function fmtValue(n: number, unit: Unit): string {
  if (unit === '%') return `${n}%`;
  if (unit === 'hrs') return `${n.toFixed(1)} hrs`;
  return n.toLocaleString('en-US');
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(640);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceTicks(lo: number, hi: number, count = 4): number[] {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(4)));
  return out;
}

/** A column with a 4px rounded data end and a square foot on the baseline. */
function columnPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

function Legend({ labels }: { labels: string[] }) {
  if (labels.length < 2) return null;
  return (
    <ul className="ask-legend" aria-label="Legend">
      {labels.map((label, i) => <li key={label}><span style={{ background: SERIES[i] }} aria-hidden="true" />{label}</li>)}
    </ul>
  );
}

type Tip = { x: number; y: number; title: string; lines: { label: string; value: string; color: string }[] } | null;

function Tooltip({ tip, width }: { tip: Tip; width: number }) {
  if (!tip) return null;
  const left = Math.min(Math.max(tip.x, 70), width - 70);
  return (
    <div className="ask-tip" role="status" style={{ left, top: tip.y }}>
      <b>{tip.title}</b>
      {tip.lines.map((l) => <span key={l.label}><i style={{ background: l.color }} aria-hidden="true" />{l.label}<em>{l.value}</em></span>)}
    </div>
  );
}

const H = 220;
const PAD = { top: 16, right: 56, bottom: 28, left: 44 };

function LineChart({ spec }: { spec: Extract<ChartSpec, { type: 'line' }> }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const all = spec.series.flatMap((s) => s.values).concat(spec.target ? [spec.target.value] : []);
  const [lo, hi] = spec.domain ?? [Math.min(...all), Math.max(...all)];
  const ticks = niceTicks(lo, hi);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const n = spec.x.length;
  const x = (i: number) => PAD.left + (i / (n - 1)) * innerW;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * innerH;
  /* About 44px per label, so 14 days fit in full and 30 days show every other or every third day. */
  const every = Math.max(W < 480 ? 3 : W < 640 ? 2 : 1, Math.ceil((n * 44) / innerW));

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHover(Math.max(0, Math.min(n - 1, Math.round(((px - PAD.left) / innerW) * (n - 1)))));
  };
  const tip: Tip = hover === null ? null : {
    x: x(hover), y: Math.min(...spec.series.map((s) => y(s.values[hover]!))) - 12, title: spec.x[hover]!,
    lines: spec.series.map((s, i) => ({ label: s.label, value: fmtValue(s.values[hover]!, spec.unit), color: SERIES[i]! })),
  };

  return (
    <div className="ask-plot" ref={ref}>
      <Legend labels={spec.series.map((s) => s.label)} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`${spec.title}, ${spec.subtitle}. Hover for each day; the table view lists every value.`}
        onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="ask-grid" />
            <text x={PAD.left - 8} y={y(t)} className="ask-axis" textAnchor="end" dominantBaseline="middle">{fmtValue(t, spec.unit).replace(' hrs', 'h')}</text>
          </g>
        ))}
        {spec.x.map((d, i) => ((i % every === 0 && n - 1 - i >= every) || i === n - 1) && (
          <text key={d} x={x(i)} y={H - 8} className="ask-axis" textAnchor="middle">{d}</text>
        ))}
        {spec.target && (
          <g>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(spec.target.value)} y2={y(spec.target.value)} className="ask-target" />
            <text x={W - PAD.right + 6} y={y(spec.target.value)} className="ask-axis" dominantBaseline="middle">{spec.target.label.replace('Target ', '')}</text>
          </g>
        )}
        {spec.series.map((s, si) => {
          const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
          const area = `${d} L${x(n - 1)},${PAD.top + innerH} L${x(0)},${PAD.top + innerH} Z`;
          const last = s.values[n - 1]!;
          return (
            <g key={s.id} className="ask-series" style={{ color: SERIES[si] }}>
              {spec.series.length === 1 && <path d={area} className="ask-area" />}
              <path d={d} className="ask-line" />
              <circle cx={x(n - 1)} cy={y(last)} r={4.5} className="ask-dot" />
              <text x={x(n - 1) + 9} y={y(last)} className="ask-endlabel" dominantBaseline="middle">{fmtValue(last, spec.unit)}</text>
            </g>
          );
        })}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="ask-cross" />
            {spec.series.map((s, si) => <circle key={s.id} cx={x(hover)} cy={y(s.values[hover]!)} r={4.5} className="ask-dot" style={{ color: SERIES[si] }} />)}
          </g>
        )}
        <rect x={PAD.left} y={PAD.top} width={innerW} height={innerH} fill="transparent" />
      </svg>
      <Tooltip tip={tip} width={W} />
    </div>
  );
}

function ColumnChart({ spec }: { spec: Extract<ChartSpec, { type: 'column' }> }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const hi = Math.max(...spec.series.flatMap((s) => s.values));
  const ticks = niceTicks(0, hi * 1.08);
  const top = ticks[ticks.length - 1]!;
  const innerW = W - PAD.left - 16;
  const innerH = H - PAD.top - PAD.bottom;
  const n = spec.x.length;
  const band = innerW / n;
  const k = spec.series.length;
  const barW = Math.min(24, (band * 0.7 - (k - 1) * 2) / k);
  const y = (v: number) => PAD.top + (1 - v / top) * innerH;
  const every = W < 480 && n > 6 ? 3 : W < 640 && n > 6 ? 2 : 1;
  /* Label sparingly: for one series the peak and the latest; two series rely on the legend, axis and tooltip. */
  const single = spec.series[0]!.values;
  const peak = single.indexOf(Math.max(...single));
  const labelled = k === 1 ? new Set([peak, n - 1]) : new Set<number>();

  const tip: Tip = hover === null ? null : {
    x: PAD.left + band * hover + band / 2, y: y(Math.max(...spec.series.map((s) => s.values[hover]!))) - 12, title: spec.x[hover]!,
    lines: spec.series.map((s, i) => ({ label: s.label, value: fmtValue(s.values[hover]!, spec.unit), color: SERIES[i]! })),
  };

  return (
    <div className="ask-plot" ref={ref}>
      <Legend labels={spec.series.map((s) => s.label)} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`${spec.title}, ${spec.subtitle}. The table view lists every value.`}
        onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - 16} y1={y(t)} y2={y(t)} className="ask-grid" />
            <text x={PAD.left - 8} y={y(t)} className="ask-axis" textAnchor="end" dominantBaseline="middle">{fmtValue(t, spec.unit).replace(' hrs', 'h')}</text>
          </g>
        ))}
        {spec.x.map((label, i) => {
          const groupW = k * barW + (k - 1) * 2;
          const x0 = PAD.left + band * i + (band - groupW) / 2;
          return (
            <g key={label} onPointerEnter={() => setHover(i)} className={hover !== null && hover !== i ? 'is-dim' : undefined}>
              <rect x={PAD.left + band * i} y={PAD.top} width={band} height={innerH} fill="transparent" />
              {spec.series.map((s, si) => {
                const v = s.values[i]!;
                const bx = x0 + si * (barW + 2);
                return <path key={s.id} d={columnPath(bx, y(v), barW, PAD.top + innerH - y(v))} fill={SERIES[si]} className="ask-col" />;
              })}
              {labelled.has(i) && <text x={x0 + barW / 2} y={y(single[i]!) - 6} className="ask-caplabel" textAnchor="middle">{fmtValue(single[i]!, spec.unit)}</text>}
              {(i % every === 0 || i === n - 1) && <text x={PAD.left + band * i + band / 2} y={H - 8} className="ask-axis" textAnchor="middle">{label}</text>}
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} width={W} />
    </div>
  );
}

function BarList({ spec }: { spec: Extract<ChartSpec, { type: 'bar' }> }) {
  const max = Math.max(...spec.rows.map((r) => r.value));
  return (
    <ol className="ask-bars" aria-label={`${spec.title}, ${spec.subtitle}`}>
      {spec.rows.map((r) => (
        <li key={r.label} title={r.note ? `${r.label}: ${fmtValue(r.value, spec.unit)}, ${r.note}` : undefined}>
          <span className="ask-bar-label">{r.label}{r.note && <small>{r.note}</small>}</span>
          <span className="ask-bar-track"><span className="ask-bar" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} /></span>
          <b className="ask-bar-value">{fmtValue(r.value, spec.unit)}</b>
        </li>
      ))}
    </ol>
  );
}

type Row = { id: string; [col: string]: string };

/** The same numbers as a Dew table: the accessible view, and the one to copy from. */
export function chartRows(spec: ChartSpec): { columns: { id: string; header: string }[]; rows: Row[] } {
  if (spec.type === 'bar') {
    return {
      columns: [{ id: 'label', header: 'Name' }, { id: 'value', header: spec.title }, ...(spec.rows.some((r) => r.note) ? [{ id: 'note', header: 'Note' }] : [])],
      rows: spec.rows.map((r) => ({ id: r.label, label: r.label, value: fmtValue(r.value, spec.unit), note: r.note ?? '' })),
    };
  }
  return {
    columns: [{ id: 'x', header: spec.type === 'line' ? 'Day' : 'Name' }, ...spec.series.map((s) => ({ id: s.id, header: s.label }))],
    rows: spec.x.map((x, i) => ({ id: x, x, ...Object.fromEntries(spec.series.map((s) => [s.id, fmtValue(s.values[i]!, spec.unit)])) })),
  };
}

export function ChartTable({ spec }: { spec: ChartSpec }) {
  const { columns, rows } = useMemo(() => chartRows(spec), [spec]);
  const defs = useMemo<ColumnDef<Row>[]>(() => columns.map((c) => ({ accessorKey: c.id, header: c.header })), [columns]);
  return <div className="ask-tablewrap"><Table data={rows} columns={defs} skipPagination enableSorting={false} rowDensity="compact" /></div>;
}

export function ChartView({ spec }: { spec: ChartSpec }) {
  if (spec.type === 'line') return <LineChart spec={spec} />;
  if (spec.type === 'column') return <ColumnChart spec={spec} />;
  return <BarList spec={spec} />;
}

export function toCsv(spec: ChartSpec): string {
  const { columns, rows } = chartRows(spec);
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [columns.map((c) => esc(c.header)).join(','), ...rows.map((r) => columns.map((c) => esc(r[c.id] ?? '')).join(','))].join('\n');
}
