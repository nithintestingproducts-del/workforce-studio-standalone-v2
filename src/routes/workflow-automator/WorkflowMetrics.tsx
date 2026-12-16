import { useMemo, type ReactNode } from 'react';
import { METRICS } from './data';
import './workflow-metrics.css';

const W = 520;
const H = 110;
const MAX = 60;

/** Example daily series, dips on weekends. Replace with real data when wired. */
function dailyHours(n: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    const wobble = Math.sin((i + 2) * 0.9) * 10 + Math.cos((i + 2) * 0.35) * 6;
    const day = (i + 2) % 7;
    return Math.max(2, (36 + wobble) * (day === 5 || day === 6 ? 0.55 : 1));
  });
}

/** `footer` is a full-width row under the cards, so related summaries read as one block. */
export default function WorkflowMetrics({ footer }: { footer?: ReactNode }) {
  const { line, area, last } = useMemo(() => {
    const vals = dailyHours(30);
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - (v / MAX) * H] as const);
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return { line: d, area: `${d} L${W},${H} L0,${H}Z`, last: pts[pts.length - 1] };
  }, []);

  return (
    <div className="wfa-metrics">
      <section className="wfa-kpi wfa-kpi-hero" aria-label="Agent time saved">
        <div className="wfa-kpi-hero-copy">
          <span className="wfa-lab">Agent time saved, last 30 days</span>
          <p className="wfa-big">
            {METRICS.hoursSaved.toLocaleString('en-US')}
            <small> hrs</small>
          </p>
          <p className="wfa-kpi-delta">
            <span className="wfa-pill good">▲ {METRICS.deltaPct}%</span>
            <span className="wfa-basis">vs previous 30 days</span>
          </p>
          <p className="wfa-basis">
            About {METRICS.workingWeeks} working weeks, or ${METRICS.dollars.toLocaleString('en-US')} at ${METRICS.hourlyRate} an hour.
            Based on {METRICS.runs.toLocaleString('en-US')} runs at {METRICS.minPerRun} min each.
          </p>
        </div>
        <div className="wfa-kpi-chart">
          <svg viewBox={`-6 -6 ${W + 12} ${H + 12}`} preserveAspectRatio="none" role="img" aria-label="Hours saved per day over 30 days">
            {[0, 20, 40, 60].map((t) => (
              <line key={t} x1="0" x2={W} y1={H - (t / MAX) * H} y2={H - (t / MAX) * H} className="wfa-grid" />
            ))}
            <path d={area} className="wfa-area" />
            <path d={line} className="wfa-line" vectorEffect="non-scaling-stroke" />
            <circle cx={last[0]} cy={last[1]} r="4" className="wfa-dot" />
          </svg>
          <div className="wfa-axis"><span>30 days ago</span><span>Hours saved per day</span><span>Today</span></div>
        </div>
      </section>

      <section className="wfa-kpi wfa-kpi-stats" aria-label="Workflow activity">
        <div>
          <span className="wfa-lab">Workflow runs</span>
          <b className="wfa-stat">{METRICS.runs.toLocaleString('en-US')}</b>
        </div>
        <div>
          <span className="wfa-lab">Active workflows</span>
          <b className="wfa-stat">
            {METRICS.active} <span className="wfa-basis">of {METRICS.total}</span>
          </b>
        </div>
      </section>

      {footer ? <div className="wfa-metrics-foot">{footer}</div> : null}
    </div>
  );
}
