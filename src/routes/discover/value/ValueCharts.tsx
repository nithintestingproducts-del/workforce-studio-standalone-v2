import { num } from '../../../lib/roi/format';

/* Small hand-drawn charts for the Live Value pages. No chart library: SVG and CSS, on the page's tokens. */

type Rect = { x: number; y: number; w: number; h: number };
type Item = { id: string; name: string; n: number };

/** Largest first, then split what is left across the other axis, so the biggest block always reads first. */
function layout(items: Item[], box: Rect, ratio: number, out: Map<string, Rect>) {
  if (!items.length) return;
  if (items.length === 1) { out.set(items[0]!.id, box); return; }
  const total = items.reduce((sum, item) => sum + item.n, 0);
  const first = items[0]!;
  const f = total ? first.n / total : 1 / items.length;
  if (box.w * ratio >= box.h) {
    out.set(first.id, { x: box.x, y: box.y, w: box.w * f, h: box.h });
    layout(items.slice(1), { x: box.x + box.w * f, y: box.y, w: box.w * (1 - f), h: box.h }, ratio, out);
  } else {
    out.set(first.id, { x: box.x, y: box.y, w: box.w, h: box.h * f });
    layout(items.slice(1), { x: box.x, y: box.y + box.h * f, w: box.w, h: box.h * (1 - f) }, ratio, out);
  }
}

/** Blocks sized by count. */
export function Treemap({ items, label }: { items: Item[]; label: string }) {
  const sorted = [...items].sort((a, b) => b.n - a.n);
  const rects = new Map<string, Rect>();
  layout(sorted, { x: 0, y: 0, w: 100, h: 100 }, 2.6, rects);
  return (
    <ul className="vl-tree" aria-label={label}>
      {sorted.map((item, i) => {
        const r = rects.get(item.id)!;
        return (
          <li key={item.id} style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`, ['--tint' as string]: `${30 - Math.min(i, 5) * 4}%` }}>
            <span><b>{item.name}</b><em>{num(item.n)}</em></span>
          </li>
        );
      })}
    </ul>
  );
}

/** One bar split into labelled pieces. */
export function Split({ parts, label }: { parts: { id: string; name: string; n: number }[]; label: string }) {
  const total = parts.reduce((sum, p) => sum + p.n, 0);
  return (
    <div className="vl-split">
      <div className="vl-splitbar" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${num(p.n)}`).join(', ')}`}>
        {parts.map((p, i) => <span key={p.id} className={`is-${i}`} style={{ flexGrow: Math.max(p.n, 0.0001) }} />)}
      </div>
      <ul>
        {parts.map((p, i) => <li key={p.id} className={`is-${i}`}>{p.name} <b>{num(p.n)}</b>{total ? <small> {Math.round((p.n / total) * 100)}%</small> : null}</li>)}
      </ul>
    </div>
  );
}

/** Horizontal bars, one per row, against the biggest. */
export function HBars({ rows, label }: { rows: { id: string; name: string; n: number; suffix?: string }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="vl-hbars" aria-label={label}>
      {rows.map((r) => (
        <li key={r.id}><span>{r.name}</span><i><u style={{ width: `${(r.n / max) * 100}%` }} /></i><b>{num(r.n)}{r.suffix ?? ''}</b></li>
      ))}
    </ul>
  );
}

const W = 560;
const H = 180;
const PAD = { l: 34, r: 10, t: 12, b: 24 };

function frame(max: number) {
  const top = max <= 0 ? 1 : max;
  const y = (n: number) => PAD.t + (1 - n / top) * (H - PAD.t - PAD.b);
  const x = (i: number, count: number) => PAD.l + (count === 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (count - 1));
  return { top, y, x };
}

const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** One or two lines across the same labels (a worker and its human equivalent). */
export function Lines({ labels, series, title, unit = '' }: { labels: string[]; series: { id: string; name: string; values: number[] }[]; title: string; unit?: string }) {
  const max = Math.max(...series.flatMap((s) => s.values));
  const { top, y, x } = frame(max * 1.1);
  return (
    <figure className="vl-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${series.map((s) => `${s.name}: ${s.values.map(trim).join(', ')}${unit}`).join('. ')}`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}><line x1={PAD.l} x2={W - PAD.r} y1={y(top * f)} y2={y(top * f)} className="vl-grid" /><text x={PAD.l - 6} y={y(top * f) + 3} textAnchor="end">{trim(Math.round(top * f * 10) / 10)}</text></g>
        ))}
        {series.map((s, si) => (
          <g key={s.id} className={`vl-series is-${si}`}>
            <polyline points={s.values.map((v, i) => `${x(i, labels.length)},${y(v)}`).join(' ')} />
            {s.values.map((v, i) => <circle key={i} cx={x(i, labels.length)} cy={y(v)} r="3" />)}
          </g>
        ))}
        {labels.map((l, i) => <text key={l + i} x={x(i, labels.length)} y={H - 6} textAnchor="middle">{l}</text>)}
      </svg>
      {series.length > 1 ? <figcaption>{series.map((s, si) => <span key={s.id} className={`is-${si}`}>{s.name}</span>)}</figcaption> : null}
    </figure>
  );
}

/** Hours across the period as columns, with the biggest one named. */
export function Columns({ data, unit }: { data: { label: string; hours: number }[]; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.hours));
  const { top, y } = frame(Math.ceil(max / 100) * 100);
  const step = (W - PAD.l - PAD.r) / data.length;
  const peak = data.reduce((best, d) => (d.hours > best.hours ? d : best), data[0]!);
  return (
    <figure className="vl-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${unit} over time. Highest: ${peak.label}, ${num(peak.hours)} hrs.`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}><line x1={PAD.l} x2={W - PAD.r} y1={y(top * f)} y2={y(top * f)} className="vl-grid" /><text x={PAD.l - 6} y={y(top * f) + 3} textAnchor="end">{Math.round(top * f)}</text></g>
        ))}
        {data.map((d, i) => (
          <g key={d.label + i}>
            <rect x={PAD.l + step * i + step * 0.22} width={step * 0.56} y={y(d.hours)} height={Math.max(1, H - PAD.b - y(d.hours))} rx="4" className={d === peak ? 'vl-col is-peak' : 'vl-col'} />
            <text x={PAD.l + step * i + step / 2} y={H - 6} textAnchor="middle">{d.label}</text>
          </g>
        ))}
        <text className="vl-peak" x={PAD.l + step * data.indexOf(peak) + step / 2} y={y(peak.hours) - 5} textAnchor="middle">{num(peak.hours)} hrs</text>
      </svg>
    </figure>
  );
}
