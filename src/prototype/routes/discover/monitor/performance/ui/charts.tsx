/**
 * The exec digest's sparkline.
 *
 * This module used to carry a second `TrendChart` (720x240, its own margins, its own legend row and
 * two more tooltip mechanisms) and a `TopicChart` bubble plot. Nothing imported either of them, so
 * both are gone: Work handled in `overview/charts.tsx` is the one trend chart, drawn on the shared
 * grid. Keep it that way.
 */

/** One series, no axes, no legend: the row or card around it names what it is. */
export function Sparkline({ data, w = 90, h = 28, color = 'var(--dv-c1, var(--color-fill-brand))' }: {
  data: number[];
  w?: number;
  h?: number;
  /** The entity's own colour, so a sparkline matches its row elsewhere on the page. */
  color?: string;
}) {
  const pts = data.map((v, i) => ({ v, i })).filter((p) => !isNaN(p.v))
  if (pts.length < 2) return <span className="po-muted">–</span>
  const x = (i: number) => (i / (data.length - 1)) * (w - 4) + 2
  const y = (v: number) => h - 3 - ((v - 1) / 4) * (h - 6)
  return (
    <svg width={w} height={h} role="img" aria-label={`Weekly trend, from ${pts[0].v.toFixed(1)} to ${pts[pts.length - 1].v.toFixed(1)}`}>
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')} />
      <circle cx={x(pts[pts.length - 1].i)} cy={y(pts[pts.length - 1].v)} r="2.5" fill={color} />
    </svg>
  )
}
