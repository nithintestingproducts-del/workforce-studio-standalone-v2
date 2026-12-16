import { num } from '../../../../lib/roi/format';
import { scaleMonthly } from '../../../../lib/roi/periods';

/** Where a month of conversations ended up. Counts over 30 days; the period scales them by days / 30. */
const OUTCOMES_30 = { solved: 1022, passed: 213, person: 128, left: 57 };

export function outcomesFor(days: number) {
  const scaled = {
    solved: scaleMonthly(OUTCOMES_30.solved, days),
    passed: scaleMonthly(OUTCOMES_30.passed, days),
    person: scaleMonthly(OUTCOMES_30.person, days),
    left: scaleMonthly(OUTCOMES_30.left, days),
  };
  return { ...scaled, conv: scaled.solved + scaled.passed + scaled.person + scaled.left };
}

function bars(days: number) {
  const n = days === 90 ? 13 : days;
  let seed = 7;
  const series = Array.from({ length: n }, (_, index) => {
    seed = (seed * 9301 + 49297) % 233280;
    const r = seed / 233280;
    const weekend = days !== 90 && (index % 7 === 5 || index % 7 === 6);
    const base = (days === 90 ? 330 : 47) * (weekend ? 0.35 : 1) * (0.85 + r * 0.3) * (1 + index / n * 0.12);
    return [base * 0.72, base * 0.15, base * 0.13];
  });
  const max = Math.max(...series.map((bar) => bar[0] + bar[1] + bar[2]));
  const width = 640;
  const height = 150;
  const bw = width / n;
  return { series, max, width, height, bw, n };
}

export function ConversationsChart({ days }: { days: number }) {
  const chart = bars(days);
  const { conv } = outcomesFor(days);
  return (
    <section className="ui-card is-raised pad-none wp-pad wp-section">
      <div className="wp-sh" style={{ marginBottom: 12 }}>
        <h3>{num(conv)} conversations</h3>
        <div className="wp-lgd">
          <span><i className="wp-swatch is-ok" />Solved</span>
          <span><i className="wp-swatch is-blue" />Passed to a worker</span>
          <span><i className="wp-swatch is-warn" />To a person</span>
        </div>
      </div>
      <svg className="wp-chart" viewBox={`0 0 ${chart.width} ${chart.height + 18}`} preserveAspectRatio="none" role="img" aria-label="Conversations over the period. Green is solved, blue is passed on, amber is a person.">
        {chart.series.map((bar, index) => {
          let y = chart.height;
          const x = index * chart.bw + chart.bw * 0.15;
          const w = chart.bw * 0.7;
          return bar.map((part, partIndex) => {
            const h = (part / chart.max) * chart.height;
            y -= h;
            const tone = partIndex === 0 ? 'wp-bar-ok' : partIndex === 1 ? 'wp-bar-blue' : 'wp-bar-warn';
            return <rect key={`${index}-${partIndex}`} className={tone} x={x} y={y} width={w} height={h} rx="1.5" />;
          });
        })}
      </svg>
    </section>
  );
}

export function OutcomeSplit({ days }: { days: number }) {
  const o = outcomesFor(days);
  return (
    <section className="ui-card is-raised pad-none wp-pad">
      <h3>Where conversations end up</h3>
      {[['Solved in chat', o.solved, 'wp-swatch is-ok'], ['Passed to a worker', o.passed, 'wp-swatch is-blue'], ['Handed to a person', o.person, 'wp-swatch is-warn'], ['Left without an answer', o.left, 'wp-swatch is-mute']].map(([label, count, tone]) => {
        const pct = o.conv ? Math.round((Number(count) / o.conv) * 100) : 0;
        return (
          <div className="wp-jrr" key={String(label)}>
            <span>{label}</span>
            <div className="wp-jb"><i className={String(tone)} style={{ width: `${pct}%` }} /></div>
            <b>{num(Number(count))}</b>
            <span className="wp-jp">{pct}%</span>
          </div>
        );
      })}
    </section>
  );
}
