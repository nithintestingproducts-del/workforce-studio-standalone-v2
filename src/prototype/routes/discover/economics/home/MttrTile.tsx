import { Delta } from '../../../../components/ui';
import { useState } from 'react';
import { DATA_END, PERIODS, dayLabel, parseDay, type PeriodKey } from '../../../../lib/roi/periods';
import { duration } from '../../../../lib/economics/engine';
import type { SpecView } from '../../../../lib/economics/spec';
import type { MttrView } from '../../../../lib/economics/detailKit';
import { InfoPopover } from '../InfoPopover';
import { KpiSpark } from '../workers/Blocks';
import { MTTR_SCENARIO_DATA, timesFaster, useMttrScenario } from './mttrScenario';

/**
 * EXAMPLE DATA. The model has no daily MTTR. The trend follows the period filter (7 and 30 days are daily points, 90 days is
 * weekly) and is shaped so it averages to the figure above it and moves by about its change across the period, down or up.
 */
function trendFor(period: PeriodKey, avg: number, change: number) {
  const days = PERIODS[period].days;
  const weekly = days > 31;
  const n = weekly ? Math.round(days / 7) : days;
  const step = weekly ? 7 : 1;
  const half = Math.min(0.4, Math.abs(change) / 100) / 2;
  // Falls across the period when the change is down, rises when it is up.
  const dir = change > 0 ? -1 : 1;
  const end = parseDay(DATA_END);
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : i / (n - 1);
    const wobble = Math.sin(i * 2.3) * 0.03 + Math.cos(i * 1.1) * 0.02;
    const d = new Date(end); d.setDate(end.getDate() - (n - 1 - i) * step);
    return { label: weekly ? `Week of ${dayLabel(d)}` : dayLabel(d), short: dayLabel(d), min: avg * (1 + dir * (half - 2 * half * t) + wobble) };
  });
}

/**
 * A minimal line for the MTTR card: no axis, no grid, only the first and last date. The axis hugs the data so the direction
 * reads, and the exact value of a day shows only on hover.
 */
function MttrTrend({ points }: { points: { label: string; short: string; min: number }[] }) {
  const [hot, setHot] = useState<number | null>(null);
  const hrs = points.map((p) => p.min / 60);
  const lo = Math.min(...hrs), hi = Math.max(...hrs), pad = (hi - lo || 1) * 0.15;
  const n = points.length;
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (h: number) => 100 - ((h - lo + pad) / (hi - lo + 2 * pad)) * 100;
  const line = hrs.map((h, i) => `${x(i).toFixed(2)},${y(h).toFixed(2)}`).join(' ');
  const dot = hot ?? n - 1;
  return (
    <figure className="vh-trend is-min" aria-label={`Average resolution time by ${n > 31 ? 'week' : 'day'}: ${duration(points[0].min)} on ${points[0].short} to ${duration(points[n - 1].min)} on ${points[n - 1].short}`}>
      <div className="vh-trend-area" onMouseLeave={() => setHot(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon className="vh-trend-fill" points={`0,100 ${line} 100,100`} />
          <polyline className="vh-trend-line" points={line} vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="vh-trend-dot" style={{ left: `${x(dot)}%`, top: `${y(hrs[dot])}%` }} />
        {hot !== null ? (
          <span className={`vh-trend-tip${x(hot) > 70 ? ' is-left' : x(hot) < 30 ? ' is-right' : ''}`} style={{ left: `${x(hot)}%`, top: `${y(hrs[hot])}%` }}>
            <b className="num">{duration(points[hot].min)}</b><span>{points[hot].label}</span>
          </span>
        ) : null}
        <div className="vh-trend-hit">{points.map((_, i) => <span key={i} onMouseEnter={() => setHot(i)} />)}</div>
      </div>
      <div className="vh-trend-ends" aria-hidden="true"><span>{points[0].short}</span><span>{points[n - 1].short}</span></div>
    </figure>
  );
}

/**
 * Average resolution time for tickets, as one card: the figure, its change against the previous period, and the two groups it is
 * split into. Resolved by Digits and Assisted by Digits each compare with their own
 * previous period. Deflections and support work have no resolution time, so they are not in it.
 */
export function MttrTile({ v }: { v: SpecView }) {
  const [scenario] = useMttrScenario();
  const sc = MTTR_SCENARIO_DATA[scenario];
  const resolved = sc.resolvedMin ?? v.mttr.worker;
  const [heroNum, ...rest] = duration(resolved).split(' ');
  const compare = PERIODS[v.crew.period].compare.replace('vs the', 'vs prev.').replace(/ before$/, '');
  // How many times faster the Digits are than the average of all your tickets this year. Under 2× it is left out, and the figure stands alone.
  const times = timesFaster(resolved, sc.baselineHrs);

  const rows = [
    { id: 'resolved', title: 'Resolved by Digits', min: resolved, change: sc.resolvedChange },
    { id: 'assisted', title: 'Assisted by Digits', min: sc.assistedMin, change: sc.assistedChange },
  ];

  return (
    <article className="eco-kpi eco-worktile vh-mttr">
      <header className="eco-kpi-head">
        <h3 className="ui-card-title">Average resolution time (MTTR)</h3>
        <InfoPopover label="What MTTR means" title="Average resolution time (MTTR)" mode="hover">
          <p>How long a ticket takes, on average, from the moment it is raised to the moment it is resolved. Only tickets are counted.</p>
          <ul>
            <li><b>Resolved by Digits:</b> tickets a Digit resolved with no person involved.</li>
            <li><b>Assisted by Digits:</b> tickets a person finished with a Digit's help.</li>
          </ul>
          <p>Each is compared with its own previous period. Deflections and support work have no resolution time, so they are left out.</p>
        </InfoPopover>
      </header>

      {/* Two headlines side by side: the Digits' time per ticket, and how it compares with the 2026 average. Labels sit under the numbers. */}
      <div className={`vh-mttr-duo${times ? '' : ' is-single'}`}>
        <div className="vh-mttr-col">
          <div className="vh-mttr-hero">
            <b className="num">{heroNum}</b><span className="vh-cap-unit">{rest.join(' ')}</span>
          </div>
          <p className="vh-mttr-k">Per ticket</p>
          <span className="vh-mttr-pill"><Delta change={sc.resolvedChange} unit="pct" goodWhen="down" signed={false} label={compare} /></span>
        </div>
        {times ? (
          <>
            <div className="vh-mttr-col">
              <div className="vh-mttr-vs"><b className="num">{times}×</b><span>faster</span></div>
              <p className="vh-mttr-k">Than your 2026 average ({sc.baselineHrs} hrs)</p>
            </div>
            <span className="vh-mttr-rule" aria-hidden="true" />
          </>
        ) : null}
      </div>

      <MttrTrend points={trendFor(v.crew.period, resolved, sc.resolvedChange)} />

      <ul className="vh-mttr-rows">
        {rows.map((r) => (
          <li key={r.id}>
            <span className="vh-mttr-name"><span className="vh-full">{r.title}</span><span className="vh-short">{r.title.split(' ')[0]}</span></span>
            <b className="num">{duration(r.min)}</b>
            <Delta change={r.change} unit="pct" goodWhen="down" signed={false} compact />
          </li>
        ))}
      </ul>
    </article>
  );
}

/** One worker's MTTR, in the same card as the Value page: the figure, its change, and the resolved and assisted split. */
export function WorkerMttrTile({ m, compare }: { m: MttrView; compare: string }) {
  const [hero, ...rows] = m.rows;
  const [heroNum, ...rest] = duration(hero.min).split(' ');
  const against = compare.replace('vs the', 'vs previous').replace(/ before$/, '');
  return (
    <article className="eco-kpi eco-worktile vh-mttr">
      <header className="eco-kpi-head">
        <h3 className="ui-card-title">Average resolution time (MTTR)</h3>
        <InfoPopover label="What MTTR means" title="Average resolution time (MTTR)" mode="hover">
          <p>How long an item takes, on average, from the moment it is raised to the moment it is resolved.</p>
          <ul>
            <li><b>Resolved by Digits:</b> resolved with no person involved.</li>
            <li><b>Assisted by Digits:</b> finished by a person with a Digit's help.</li>
          </ul>
          <p>Each is compared with its own previous period. Example data.</p>
        </InfoPopover>
      </header>
      <div className="vh-mttr-hero">
        <b className="num">{heroNum}</b><span className="vh-cap-unit">{rest.join(' ')}</span>
      </div>
      <Delta change={hero.change} unit="pct" goodWhen="down" signed={false} label={against} />
      {m.trend ? <KpiSpark values={m.trend} label="MTTR" /> : null}
      <ul className="vh-mttr-rows">
        {[hero, ...rows].map((r) => (
          <li key={r.id}>
            <span className="vh-mttr-name"><i className={`eco-dot is-${r.tone}`} /><span className="vh-full">{r.title}</span><span className="vh-short">{r.title.split(' ')[0]}</span></span>
            <b className="num">{duration(r.min)}</b>
            <Delta change={r.change} unit="pct" goodWhen="down" signed={false} compact />
          </li>
        ))}
      </ul>
    </article>
  );
}
