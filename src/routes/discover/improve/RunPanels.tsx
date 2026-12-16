import { Tag } from '@freshworks/dew-components';
import { WATCH_REQUESTS, liveRun, midFte, type ShadowRun } from './logic';
import type { InsightRow } from './types';

const short = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function Meter({ share, tone }: { share: number; tone?: 'low' | 'watch' }) {
  return <span className={`imp-meter${tone ? ` is-${tone}` : ''}`} aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(share, 1))})` }} /></span>;
}

function Trend({ points, target, label, caption }: { points: number[]; target?: number; label: string; caption: string }) {
  const max = Math.max(...points, target ?? 0) * 1.1 || 1;
  const min = target === undefined ? Math.min(...points) * 0.8 : 0;
  const y = (v: number) => 100 - ((v - min) / (max - min || 1)) * 100;
  const line = points.length > 1 ? points.map((v, i) => `${(i / (points.length - 1)) * 100},${y(v)}`).join(' ') : '';
  if (!line) return null;
  return (
    <figure className="imp-trend">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={label}>
        {target !== undefined ? <line x1="0" x2="100" y1={y(target)} y2={y(target)} className="is-target" /> : null}
        <polyline points={line} vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** A fix that has been published: how it is doing against what was predicted (example numbers). */
export function LivePanel({ row }: { row: InsightRow }) {
  const t = liveRun(row);
  const pct = Math.round(t.ratio * 100);
  const mid = midFte(t.predicted.fte);
  const items = [
    { name: 'FTE freed', actual: t.actual.fte.toFixed(2), predicted: mid.toFixed(2), share: t.actual.fte / mid },
    { name: 'Agent time', actual: `${t.actual.agentHours} h`, predicted: `${t.predicted.agentHours} h`, share: t.actual.agentHours / t.predicted.agentHours },
    { name: 'Tickets automated', actual: t.actual.tickets.toLocaleString('en-US'), predicted: t.predicted.tickets.toLocaleString('en-US'), share: t.actual.tickets / t.predicted.tickets },
  ];
  return (
    <section className="imp-run is-live" aria-labelledby="imp-live">
      <div className="imp-run-head">
        <h2 id="imp-live">Since it went live</h2>
        <Tag variant={t.low ? 'yellow' : 'green'}>{t.low ? 'Below expectation' : 'On track'} {'·'} {pct}%</Tag>
      </div>
      {t.low ? <p className="imp-warn" role="alert">Only {pct}% of what we predicted. Check the live fix, or turn it off.</p> : null}
      <p className="imp-watch">
        {t.low
          ? `Its first ${WATCH_REQUESTS} requests did worse than the test, so it paused itself once and alerted the approver. It is back on after a check.`
          : `Passed its first ${WATCH_REQUESTS} requests. It is still watched, and pauses itself and alerts you if results drop.`}
      </p>
      <ul className="imp-perf">
        {items.map((i) => (
          <li key={i.name}>
            <span className="imp-muted">{i.name}</span>
            <b className="num">{i.actual}</b>
            <Meter share={i.share} tone={t.low ? 'low' : undefined} />
            <small className="imp-muted num">of {i.predicted} predicted a month</small>
          </li>
        ))}
      </ul>
      <Trend
        points={t.trend}
        target={t.predicted.tickets}
        label={`Tickets automated per week, last ${t.trend.length} weeks, against the prediction`}
        caption={`Tickets per week over the last ${t.trend.length} weeks. Dashed line: predicted. Example data.`}
      />
    </section>
  );
}

/** A fix in shadow mode: what it would have done beside your agents so far (example numbers). */
export function ShadowPanel({ run }: { run: ShadowRun }) {
  const mid = midFte(run.predicted.fte);
  const items = [
    { name: 'Matched your agents', actual: `${Math.round(run.share * 100)}%`, sub: `${run.agreed} of ${run.seen} requests`, share: run.share },
    { name: 'Would have freed', actual: `${run.wouldFree.toFixed(2)} FTE`, sub: `of ${mid.toFixed(2)} predicted`, share: run.wouldFree / mid },
    { name: 'Agent time it would save', actual: `${run.wouldSave} h`, sub: `of ${run.predicted.agentHours} h predicted a month`, share: run.wouldSave / run.predicted.agentHours },
  ];
  return (
    <section className="imp-run is-shadow" aria-labelledby="imp-shadow">
      <div className="imp-run-head">
        <h2 id="imp-shadow">Since it went live in shadow mode</h2>
        <Tag variant={run.ready ? 'green' : 'blue'}>{run.ready ? 'Ready to publish' : `Watching · ${run.seen} of ${WATCH_REQUESTS}`}</Tag>
      </div>
      <p className="imp-watch">Running for {run.days} {run.days === 1 ? 'day' : 'days'} beside your agents. It only records what it would have done, so requesters see no change.</p>
      {run.ready ? null : (
        <div className="imp-watchbar">
          <Meter share={run.seen / WATCH_REQUESTS} tone="watch" />
          <small className="imp-muted num">{run.seen} of {WATCH_REQUESTS} requests watched before the full check</small>
        </div>
      )}
      <ul className="imp-perf">
        {items.map((i) => (
          <li key={i.name}>
            <span className="imp-muted">{i.name}</span>
            <b className="num">{i.actual}</b>
            <Meter share={i.share} />
            <small className="imp-muted num">{i.sub}</small>
          </li>
        ))}
      </ul>
      <Trend points={run.daily} label={`Requests seen in shadow mode per day, last ${run.daily.length} days`} caption={`Requests it ran on each day, last ${run.daily.length} days. Example data.`} />
    </section>
  );
}

export { short as shortDate };
