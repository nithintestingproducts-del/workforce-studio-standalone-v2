import { useCountUp } from '../useMotion';
import type { CSSProperties } from 'react';
import type { TrafficSplitData } from '../worker/overviewVisual';

function parseCount(raw: string) {
  return Number(raw.replace(/,/g, ''));
}

const RING_STROKE = 10;
const RING_GAP = 6;
const VIEW = 220;
const CX = VIEW / 2;
const CY = VIEW / 2;
/** Outer ring radius (centerline of stroke) */
const OUTER_R = 92;

type RingItem = {
  label: string;
  count: number;
  color: string;
  pct: number;
  radius: number;
  circumference: number;
  dash: number;
};

function buildRings(items: TrafficSplitData['items'], total: number): RingItem[] {
  const sorted = [...items]
    .map((item) => ({
      label: item.label,
      count: parseCount(item.count),
      color: item.color,
    }))
    .sort((a, b) => b.count - a.count);

  return sorted.map((item, i) => {
    const radius = OUTER_R - i * (RING_STROKE + RING_GAP);
    const circumference = 2 * Math.PI * radius;
    const pct = total > 0 ? item.count / total : 0;
    /* Leave a small gap so arcs don't read as a closed pie */
    const arcFrac = Math.max(0.04, pct * 0.92);
    return {
      ...item,
      pct,
      radius,
      circumference,
      dash: circumference * arcFrac,
    };
  });
}

function TrafficRow({
  label,
  count,
  color,
  pct,
  delay,
}: {
  label: string;
  count: number;
  color: string;
  pct: number;
  delay: number;
}) {
  const animated = useCountUp(count, 820);
  const pctLabel = `${Math.round(pct * 100)}%`;

  return (
    <li className="dsc-traffic-row dsc-reveal" style={{ animationDelay: `${delay}ms` }}>
      <span className="dsc-traffic-pip" style={{ background: color }} aria-hidden="true" />
      <div className="dsc-traffic-row-main">
        <div className="dsc-traffic-row-top">
          <p className="dsc-traffic-row-label">{label}</p>
          <span className="dsc-traffic-pct">{pctLabel}</span>
        </div>
        <div className="dsc-traffic-track" aria-hidden="true">
          <div className="dsc-traffic-fill" style={{ width: `${pct * 100}%`, background: color }} />
        </div>
      </div>
      <p className="dsc-traffic-row-count" aria-label={count.toLocaleString()}>
        <span aria-hidden="true">{Math.round(animated).toLocaleString()}</span>
      </p>
    </li>
  );
}

export default function TrafficSplit({ data }: { data: TrafficSplitData }) {
  const total = data.items.reduce((sum, item) => sum + parseCount(item.count), 0);
  const centerTarget = parseCount(data.center) || total;
  const center = useCountUp(centerTarget, 900);
  const rings = buildRings(data.items, total);

  const summary = rings
    .map((r) => `${r.label}: ${r.count.toLocaleString()} (${Math.round(r.pct * 100)}%)`)
    .join('; ');

  return (
    <section
      className="ui-card is-raised pad-md dsc-traffic-card dsc-reveal"
      style={{ animationDelay: '40ms' }}
      aria-labelledby="traffic-title"
    >
      <div className="ui-card-head">
        <h2 id="traffic-title" className="ui-card-title">
          Traffic split
        </h2>
        <button type="button" className="dsc-card-link">
          View details ↗
        </button>
      </div>
      <div className="dsc-traffic-body">
        <div
          className="dsc-traffic-rings"
          role="img"
          aria-label={`Arrivals ${centerTarget.toLocaleString()} by job type. ${summary}`}
        >
          <svg className="dsc-traffic-svg" viewBox={`0 0 ${VIEW} ${VIEW}`} aria-hidden="true">
            {rings.map((ring, i) => (
              <g key={ring.label}>
                <circle
                  className="dsc-traffic-ring-track"
                  cx={CX}
                  cy={CY}
                  r={ring.radius}
                  fill="none"
                  strokeWidth={RING_STROKE}
                />
                <circle
                  className="dsc-traffic-ring-arc"
                  cx={CX}
                  cy={CY}
                  r={ring.radius}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth={RING_STROKE}
                  strokeLinecap="round"
                  strokeDasharray={`${ring.dash} ${ring.circumference}`}
                  style={
                    {
                      '--ring-circ': `${ring.circumference}`,
                      '--ring-dash': `${ring.dash}`,
                      animationDelay: `${Math.min(i, 6) * 48}ms`,
                    } as CSSProperties
                  }
                />
              </g>
            ))}
          </svg>
          <div className="dsc-traffic-center">
            <span className="dsc-traffic-center-value">{Math.round(center).toLocaleString()}</span>
            <span className="dsc-traffic-center-label">arrivals</span>
          </div>
        </div>
        <ul className="dsc-traffic-legend">
          {rings.map((ring, i) => (
            <TrafficRow
              key={ring.label}
              label={ring.label}
              count={ring.count}
              color={ring.color}
              pct={ring.pct}
              delay={180 + i * 60}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
