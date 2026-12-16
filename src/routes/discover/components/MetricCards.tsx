import { trendUp } from '../data';
import { formatMetricDisplay, metricTarget, useCountUp } from '../useMotion';
import type { OverviewMetric } from '../worker/overviewVisual';

function MetricCard({
  label,
  labelAccent,
  value,
  unit,
  delta,
  caption,
  spark,
  delay,
}: OverviewMetric & { delay: number }) {
  const target = metricTarget(value);
  const animated = useCountUp(target, 780);
  const display = formatMetricDisplay(value, animated);

  return (
    <article
      className="dsc-metric dsc-reveal"
      role="listitem"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="dsc-metric-label">
        {label}
        {labelAccent ? (
          <>
            {' · '}
            <span className="dsc-metric-label-accent">{labelAccent}</span>
          </>
        ) : null}
      </p>
      {spark ? <img className="dsc-metric-spark" src={spark} alt="" aria-hidden="true" /> : null}
      <div className="dsc-metric-row">
        <p className="dsc-metric-value" aria-label={`${label}: ${value}${unit ? ` ${unit}` : ''}`}>
          <span aria-hidden="true">{display}</span>
          {unit ? (
            <span className="dsc-metric-unit" aria-hidden="true">
              {unit}
            </span>
          ) : null}
        </p>
        {delta ? (
          <span className="dsc-metric-delta" style={{ animationDelay: `${delay + 220}ms` }}>
            <img src={trendUp} alt="" />
            {delta}
          </span>
        ) : null}
      </div>
      {caption ? <p className="dsc-metric-caption">{caption}</p> : null}
    </article>
  );
}

export default function MetricCards({ metrics }: { metrics: OverviewMetric[] }) {
  return (
    <div className="dsc-metrics" role="list" aria-label="Key metrics">
      {metrics.map((m, i) => (
        <MetricCard key={m.id} {...m} delay={i * 70} />
      ))}
    </div>
  );
}
