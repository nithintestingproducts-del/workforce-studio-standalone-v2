/* The AI Overview's chart: one smooth line of tickets raised per day, on a dashed grid, with a hover readout.
   Hand-drawn SVG because Dew ships no chart. The curve is monotone, so it never dips below zero or overshoots a peak. */
import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

const H = 230;
const PAD = { top: 12, right: 24, bottom: 30, left: 44 };

/** Fritsch-Carlson monotone cubic through the points: smooth, and true to every value. */
function monotonePath(pts: [number, number][]): string {
  const n = pts.length;
  if (n < 2) return '';
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) m.push((pts[i + 1]![1] - pts[i]![1]) / (pts[i + 1]![0] - pts[i]![0]));
  const t = pts.map((_, i) => (i === 0 ? m[0]! : i === n - 1 ? m[n - 2]! : m[i - 1]! * m[i]! <= 0 ? 0 : (m[i - 1]! + m[i]!) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i]! / m[i]!;
    const b = t[i + 1]! / m[i]!;
    const s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]!; t[i + 1] = k * b * m[i]!; }
  }
  let d = `M${pts[0]![0].toFixed(1)},${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const dx = (x1 - x0) / 3;
    d += ` C${(x0 + dx).toFixed(1)},${(y0 + t[i]! * dx).toFixed(1)} ${(x1 - dx).toFixed(1)},${(y1 - t[i + 1]! * dx).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export default function SmoothChart({ labels, values, label }: { labels: string[]; values: number[]; label: string }) {
  const [ref, W] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const n = values.length;
  const step = Math.max(5, Math.ceil(Math.max(...values, 1) / 4 / 5) * 5);
  const ticks = [0, 1, 2, 3, 4].map((k) => k * step);
  const top = ticks[4]!;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n > 1 ? (i / (n - 1)) * innerW : innerW / 2);
  const y = (v: number) => PAD.top + (1 - v / top) * innerH;
  /* Every other day on a wide card, fewer on a narrow one. The last day is always labelled, and the one before it gives way. */
  const every = Math.max(1, Math.ceil((n * 46) / innerW));
  const shown = labels.map((_, i) => i === n - 1 || (i % every === 0 && n - 1 - i >= every));
  const d = monotonePath(values.map((v, i) => [x(i), y(v)]));

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHover(Math.max(0, Math.min(n - 1, Math.round(((px - PAD.left) / innerW) * (n - 1)))));
  };
  const total = values.reduce((a, b) => a + b, 0);
  const peak = values.indexOf(Math.max(...values));

  return (
    <div className="srch-plot" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img"
        aria-label={`${label}. ${total} in all, the most on ${labels[peak]} with ${values[peak]}, and ${values[n - 1]} on ${labels[n - 1]}.`}
        onPointerMove={move} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="srch-grid" />
            <text x={PAD.left - 12} y={y(t)} className="srch-axis" textAnchor="end" dominantBaseline="middle">{t}</text>
          </g>
        ))}
        {labels.map((l, i) => shown[i] && (
          <g key={l}>
            <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={PAD.top + innerH} className="srch-grid" />
            <text x={x(i)} y={H - 8} className="srch-axis" textAnchor="middle">{l}</text>
          </g>
        ))}
        <path d={d} className="srch-line" />
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} className="srch-cross" />
            <circle cx={x(hover)} cy={y(values[hover]!)} r={4.5} className="srch-dot" />
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="ask-tip" role="status" style={{ left: Math.min(Math.max(x(hover), 70), W - 70), top: y(values[hover]!) - 12 }}>
          <b>{labels[hover]}</b>
          <span><i style={{ background: 'var(--srch-line)' }} aria-hidden="true" />Tickets raised<em>{values[hover]}</em></span>
        </div>
      )}
    </div>
  );
}
