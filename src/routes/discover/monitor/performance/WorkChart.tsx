import { useEffect, useRef, useState } from 'react';
import { BAND_INFO, LOW_ITEMS_AT } from './data';
import { chartDay, rangeLabel, type Bucket, type SeriesLine } from './logic';

const W = 1100;
const H = 280;
const TOP = 18;
const BOTTOM = 30;
const LEFT = 44;
const LABEL_W = 170;

/** The build's `Yh`: a monotone cubic path through the points. */
export function smoothPath(e: [number, number][]) {
  if (e.length < 2) return e.length ? `M${e[0][0]},${e[0][1]}` : '';
  const t = e.length;
  const s = e.map((a, l) => (l < t - 1 ? e[l + 1][0] - a[0] : 0));
  const r = e.map((a, l) => (l < t - 1 ? (e[l + 1][1] - a[1]) / s[l] : 0));
  const o = e.map((_a, l) => (l === 0 ? r[0] : l === t - 1 ? r[t - 2] : r[l - 1] * r[l] <= 0 ? 0 : (r[l - 1] + r[l]) / 2));
  let i = `M${e[0][0]},${e[0][1]}`;
  for (let a = 0; a < t - 1; a++) {
    const l = s[a] / 3;
    i += ` C${e[a][0] + l},${e[a][1] + o[a] * l} ${e[a + 1][0] - l},${e[a + 1][1] - o[a + 1] * l} ${e[a + 1][0]},${e[a + 1][1]}`;
  }
  return i;
}

interface Props {
  lines: SeriesLine[];
  buckets: Bucket[];
  cmp: string;
  human: number | null;
  gap: boolean;
  target: number;
  label: string;
  pick: string | null;
  onPick: (id: string | null) => void;
}

/** The build's `Rke`: the Work handled line chart, with a hover readout and click-to-focus. */
export function WorkChart({ lines: e, buckets: t, cmp: s, human: r, gap: o, target: i, label: a, pick: l, onPick: d }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [t.length]);
  const m = t.length;
  const showHuman = s === 'human' && !o && r !== null;
  const all = e.flatMap((L) => [...L.ys, ...(L.ws ?? [])]).concat([i], showHuman && r !== null ? [r] : []);
  const lo = Math.floor((Math.min(...all) - 0.15) * 2) / 2;
  const hi = Math.min(5, Math.ceil((Math.max(...all) + 0.15) * 2) / 2);
  const step = (W - LEFT - LABEL_W) / Math.max(1, m - 1);
  const x = (L: number) => (m === 1 ? (LEFT + W - LABEL_W) / 2 : LEFT + L * step);
  const y = (L: number) => TOP + (1 - (L - lo) / (hi - lo)) * (H - TOP - BOTTOM);
  const grid = Array.from({ length: Math.round((hi - lo) * 2) + 1 }, (_L, B) => lo + B / 2);
  const every = Math.ceil(m / 8);
  const labelY = e.map((L) => y(L.ys[m - 1]));
  const order = labelY.map((_L, B) => B).sort((L, B) => labelY[L] - labelY[B]);
  order.forEach((L, B) => {
    if (B) labelY[L] = Math.max(labelY[L], labelY[order[B - 1]] + 15);
  });
  const first = e[0];
  const humanLine = e.find((L) => L.human);
  const gapPath =
    o && first && humanLine && m > 1
      ? (() => {
          const L = first.ys.map((q, z) => [x(z), y(q)] as [number, number]);
          const B = humanLine.ys.map((q, z) => [x(z), y(q)] as [number, number]).reverse();
          return `${smoothPath(L)} L${B[0][0]},${B[0][1]} ${smoothPath(B).replace(/^M[^C]*/, '')} Z`;
        })()
      : null;
  const onMove = (ev: React.MouseEvent<SVGSVGElement>) => {
    const B = ev.currentTarget.getBoundingClientRect();
    const q = ((ev.clientX - B.left) / B.width) * W;
    setHover(m === 1 ? 0 : q < LEFT - step / 2 || q > W - LABEL_W + step / 2 ? null : Math.max(0, Math.min(m - 1, Math.round((q - LEFT) / step))));
  };
  const leftPct = hover === null ? 0 : (x(hover) / W) * 100;
  const few = hover === null ? [] : e.filter((L) => L.vol[hover] < LOW_ITEMS_AT).map((L) => L.n);
  return (
    <div className="po-chart" ref={box} onMouseLeave={() => setHover(null)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        onMouseMove={onMove}
        role="group"
        aria-label={`${a}. ${e.map((L) => `${L.n} ${L.cur.toFixed(1)}${L.was !== null ? `, was ${L.was.toFixed(1)}` : ''}`).join('; ')}.`}
      >
        {grid.map((L) => (
          <g key={L}>
            <line x1={LEFT} x2={W - LABEL_W} y1={y(L)} y2={y(L)} stroke="var(--line)" strokeOpacity={0.7} />
            <text x={LEFT - 8} y={y(L) + 4} fontSize="11" textAnchor="end" fill="var(--text-muted)">
              {L.toFixed(1)}
            </text>
          </g>
        ))}
        {gapPath ? <path d={gapPath} className="po-gap" /> : null}
        <line x1={LEFT} x2={W - LABEL_W} y1={y(i)} y2={y(i)} stroke="var(--color-fill-semantic-success-bold)" strokeWidth={1.5} strokeDasharray="6 4" />
        <text x={LEFT + 6} y={y(i) - 6} className="po-halo" fontSize="11" fontWeight={600} fill="var(--color-fill-semantic-success-bold)">
          {BAND_INFO[2].n} {i.toFixed(1)}
        </text>
        {showHuman && r !== null ? (
          <>
            <line x1={LEFT} x2={W - LABEL_W} y1={y(r)} y2={y(r)} stroke="var(--text-muted)" strokeWidth={1.5} strokeDasharray="2 4" />
            <text x={LEFT + 6} y={y(r) + 14} className="po-halo" fontSize="11" fontWeight={600} fill="var(--text-muted)">
              Human baseline {r.toFixed(1)}
            </text>
          </>
        ) : null}
        {gapPath && first && humanLine ? (
          <text x={x(m - 1) - 8} y={(y(first.ys[m - 1]) + y(humanLine.ys[m - 1])) / 2 + 4} className="po-halo" fontSize="12" fontWeight={700} textAnchor="end" fill="var(--pf-brand-text)">
            {first.cur - humanLine.cur >= 0 ? '+' : ''}
            {(first.cur - humanLine.cur).toFixed(1)} gap
          </text>
        ) : null}
        {t.map((L, B) =>
          (m - 1 - B) % every === 0 ? (
            <text key={B} x={x(B)} y={H - 8} fontSize="11" textAnchor="middle" fill="var(--text-muted)">
              {chartDay(L.from)}
            </text>
          ) : null,
        )}
        {hover !== null ? <line x1={x(hover)} x2={x(hover)} y1={TOP} y2={H - BOTTOM} stroke="var(--line-strong)" /> : null}
        {e.map((L, B) => {
          const on = l === null || l === L.id;
          const pts = L.ys.map((v, k) => [x(k), y(v)] as [number, number]);
          return (
            <g
              key={L.id}
              opacity={on ? 1 : 0.18}
              className="po-ln"
              onClick={() => d(l === L.id ? null : L.id)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  d(l === L.id ? null : L.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-pressed={l === L.id}
              aria-label={`${L.n}, ${L.cur.toFixed(1)}. Focus this line`}
            >
              {L.ws ? <path d={smoothPath(L.ws.map((v, k) => [x(k), y(v)] as [number, number]))} fill="none" stroke={L.c} strokeWidth={2} strokeDasharray="5 4" strokeOpacity={0.5} /> : null}
              <path d={smoothPath(pts)} fill="none" stroke={L.c} strokeWidth={l === L.id ? 3.5 : 2.5} strokeLinecap="round" />
              <path d={smoothPath(pts)} fill="none" stroke="transparent" strokeWidth={14} />
              {pts.map(([cx, cy], k) => (
                <circle key={k} cx={cx} cy={cy} r={hover === k ? 5.5 : 4} fill={L.vol[k] < LOW_ITEMS_AT ? 'var(--surface-card)' : L.c} stroke={L.c} strokeWidth={2} />
              ))}
              <text x={W - LABEL_W + 12} y={labelY[B] + 4} fontSize="12" fontWeight={600} fill="var(--text-strong)">
                {L.n}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null ? (
        <div className={`po-tip${leftPct > 60 ? ' is-left' : ''}`} style={{ left: `${leftPct}%` }} role="status">
          <b>{+t[hover].from === +t[hover].to ? chartDay(t[hover].to) : rangeLabel(t[hover])}</b>
          {e.map((L) => (
            <span key={L.id}>
              <i style={{ background: L.c }} />
              {L.n}
              <b className="num">{L.ys[hover].toFixed(1)}</b>
              {L.ws ? <em className="num">was {L.ws[hover].toFixed(1)}</em> : null}
            </span>
          ))}
          {few.length ? <span className="po-tip-low">Few items for {few.join(', ')}, so read with care.</span> : null}
        </div>
      ) : null}
    </div>
  );
}

