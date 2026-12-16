import { useMemo, type ReactNode } from 'react';
import { Card, CardHeader } from '../../../../components/ui';
import { TREND } from '../../../../lib/economics/data';
import { duration } from '../../../../lib/economics/engine';
import { workerDist, type Flow, type WorkerKey } from '../../../../lib/economics/records';
import type { Block, WorkerDetail } from '../../../../lib/economics/workers';
import type { PeriodKey } from '../../../../lib/roi/periods';
import { WorkerRecommendations } from './WorkerRecommendations';
import './rail.css';

/*
  A worker's Overview as one trend with a live rail beside it: the four headline figures, capacity per day against the
  previous period, how work ended, where it came from, and when the work happened. The rail keeps what is happening now
  and the worker's Improve recommendations. Used by Employee Concierge and Ticket Resolver.
  Capacity, FTEs, totals, MTTR, outcomes and channels come from the same engine as the Value page. The hour-by-hour
  heatmap and the Right now panel are EXAMPLE DATA.
*/

type Kpi = Extract<Block, { kind: 'kpi' }>;
const WORKER_KEY: Record<string, WorkerKey> = { concierge: 'concierge', resolver: 'resolver' };
const OUTCOME: Record<Flow, { label: string; tone: string }> = {
  deflected: { label: 'Solved in chat', tone: 'var(--rv-c1)' },
  auto: { label: 'Resolved on its own', tone: 'var(--rv-c1)' },
  handover: { label: 'Handed to a person', tone: 'var(--rv-rest)' },
};
const NOW: Record<string, { counts: [string, string][]; feed: [string, string, boolean][] }> = {
  concierge: {
    counts: [['2', 'in chat now'], ['3', 'waiting'], ['0', 'past SLA']],
    feed: [['07:04', 'Reset VPN password', false], ['07:02', 'Where is the leave policy?', false], ['06:58', 'Laptop will not charge', true], ['06:51', 'Install Figma licence', false], ['06:47', 'Payroll question', true]],
  },
  resolver: {
    counts: [['9', 'in progress'], ['4', 'waiting'], ['1', 'past SLA']],
    feed: [['07:05', 'Access to finance share', false], ['07:01', 'VPN keeps disconnecting', true], ['06:56', 'New hire laptop setup', false], ['06:49', 'Printer offline, floor 3', false], ['06:40', 'Licence true-up request', true]],
  },
};
const HOURS = [0.05, 0.04, 0.1, 0.45, 0.9, 1, 0.95, 0.8, 0.7, 0.45, 0.2, 0.1];
const DAYS = [1, 1.05, 0.95, 1.1, 0.85, 0.25, 0.2];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const pct = (v: number, t: number) => (t ? Math.round((v / t) * 100) : 0);

function Metric({ label, value, unit, delta }: { label: string; value: string; unit?: string; delta?: string }) {
  return (
    <div className="rv-metric">
      <span className="rv-eyebrow">{label}</span>
      <b>{value}{unit ? <small> {unit}</small> : null}</b>
      {delta ? <span className="rv-delta">{delta}</span> : null}
    </div>
  );
}

/** Capacity per day against the previous period: the line, a soft fill, the previous period dashed, and the peak called out. */
function Trend({ labels, now, before }: { labels: string[]; now: number[]; before: number[] }) {
  const w = 720, h = 250, l = 30, r = 10, t = 26, b = 26;
  const max = Math.max(4, Math.ceil(Math.max(...now, ...before) / 4) * 4);
  const X = (i: number) => l + (labels.length > 1 ? (i * (w - l - r)) / (labels.length - 1) : 0);
  const Y = (v: number) => t + (1 - v / max) * (h - t - b);
  const smooth = (a: number[]) => a.map((v, i) => {
    if (!i) return `M${X(0)} ${Y(v)}`;
    const m = (X(i - 1) + X(i)) / 2;
    return `C${m} ${Y(a[i - 1])},${m} ${Y(v)},${X(i)} ${Y(v)}`;
  }).join('');
  const peak = now.indexOf(Math.max(...now));
  const px = Math.min(Math.max(X(peak), 60), w - 60);
  return (
    <svg className="rv-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Capacity created per day">
      <defs>
        <linearGradient id="rv-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-fill-brand)" stopOpacity=".3" />
          <stop offset="1" stopColor="var(--color-fill-brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3].map((k) => {
        const v = (max / 3) * k;
        return <g key={k}><line x1={l} x2={w - r} y1={Y(v)} y2={Y(v)} className="rv-grid" /><text x="0" y={Y(v) + 4}>{Math.round(v)}h</text></g>;
      })}
      <path d={`${smooth(now)}L${X(now.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill="url(#rv-fill)" />
      <path d={smooth(before)} className="rv-prev" />
      <path d={smooth(now)} className="rv-line" />
      {now.map((v, i) => (
        <circle key={i} className="rv-pt" cx={X(i)} cy={Y(v)} r={i === peak ? 6 : 4}>
          <title>{`${labels[i]}: ${v.toFixed(1)} hrs (previous ${before[i].toFixed(1)})`}</title>
        </circle>
      ))}
      <rect x={px - 56} y={Y(now[peak]) - 40} width="112" height="24" rx="8" className="rv-tip" />
      <text x={px} y={Y(now[peak]) - 24} textAnchor="middle" className="rv-tiptx">{`Peak ${labels[peak]} · ${now[peak].toFixed(1)} hrs`}</text>
      {labels.map((n, i) => <text key={n + i} x={X(i)} y={h - 6} textAnchor="middle">{n}</text>)}
    </svg>
  );
}

function Heat({ hours }: { hours: number }) {
  const cols = HOURS.length, w = 720, lx = 34, cw = (w - lx) / cols, rh = 26;
  const cells = WEEK.flatMap((d, i) => HOURS.map((p, j) => ({ d, i, j, v: p * DAYS[i] })));
  const sum = cells.reduce((s, c) => s + c.v, 0);
  return (
    <svg className="rv-svg" viewBox={`0 0 ${w} ${rh * 7 + 22}`} role="img" aria-label="Capacity created by day and hour">
      {WEEK.map((d, i) => <text key={d} x="0" y={i * rh + 17}>{d}</text>)}
      {cells.map((c) => (
        <rect key={`${c.i}-${c.j}`} className="rv-cell" x={lx + c.j * cw + 1.5} y={c.i * rh + 2} width={cw - 3} height={rh - 4} rx="5"
          style={{ fill: `color-mix(in srgb, var(--color-fill-brand) ${Math.round(10 + Math.min(1, c.v) * 90)}%, var(--surface-card))` }}>
          <title>{`${c.d} ${String(c.j * 2).padStart(2, '0')}:00 to ${String(c.j * 2 + 2).padStart(2, '0')}:00 · ${((c.v / sum) * hours).toFixed(1)} hrs`}</title>
        </rect>
      ))}
      {HOURS.map((_, j) => (j % 2 ? null : <text key={j} x={lx + j * cw} y={rh * 7 + 16}>{`${String(j * 2).padStart(2, '0')}:00`}</text>))}
    </svg>
  );
}

export function RailOverview({ d, workerId, period }: { d: WorkerDetail; workerId: string; period: PeriodKey }) {
  const key = WORKER_KEY[workerId];
  const dist = useMemo(() => workerDist(key, period), [key, period]);
  const trend = TREND[period];

  const kpis = d.headline.filter((b): b is Kpi => b.kind === 'kpi');
  const hero = kpis.find((k) => k.hero);
  const total = kpis.find((k) => k.label.startsWith('Total'));
  const fte: { value: string; delta?: string } | null = d.capacity
    ? { value: d.capacity.fte.toFixed(1), delta: `▲ ${d.capacity.deltaPct}%` }
    : (() => { const k = kpis.find((x) => x.label === 'Digit FTEs'); return k ? { value: k.value, delta: k.delta } : null; })();
  const first = d.mttr?.rows[0];
  const lift = d.capacity?.deltaPct ?? trend.deltaPct;

  const hours = d.hours ?? 0;
  const shape = trend.shape.length ? trend.shape : [1];
  const shapeSum = shape.reduce((s, v) => s + v, 0) || 1;
  const now = shape.map((s) => (hours * s) / shapeSum);
  const before = now.map((v, i) => (v / (1 + lift / 100)) * (0.94 + ((i * 7) % 5) * 0.025));
  const prevTotal = hours / (1 + lift / 100);

  const outcomes = (['deflected', 'auto', 'handover'] as Flow[]).filter((f) => (dist.flow[f] ?? 0) > 0);
  const flowTotal = outcomes.reduce((s, f) => s + (dist.flow[f] ?? 0), 0);
  const chans = Object.entries(dist.channels).sort((a, b) => b[1] - a[1]);
  const chMax = Math.max(1, ...chans.map((c) => c[1]));
  const live = NOW[workerId];
  const unit = workerId === 'concierge' ? 'conversations' : 'incidents';

  const body: ReactNode = (
    <div className="rv">
      <div className="rv-main">
        <Card className="rv-card" aria-label="Capacity trend">
          <div className="rv-metrics">
            {hero ? <Metric label={hero.label} value={hero.value} unit={hero.unit} delta={hero.delta} /> : null}
            {fte ? <Metric label="Digit FTEs" value={fte.value} delta={fte.delta} /> : null}
            {total ? <Metric label={total.label.replace(/^Total /, '').replace(' from DW', '')} value={total.value} delta={total.delta} /> : null}
            {first ? <Metric label="MTTR" value={duration(first.min)} delta={`${first.change <= 0 ? '▼' : '▲'} ${Math.abs(first.change)}% ${first.change <= 0 ? 'faster' : 'slower'}`} /> : null}
          </div>
          <Trend labels={trend.labels} now={now} before={before} />
          <div className="rv-legend">
            <span><i className="rv-key" />This period</span>
            <span><i className="rv-key is-prev" />Previous period ({prevTotal.toFixed(1)} hrs)</span>
          </div>
        </Card>

        <div className="rv-pair">
          <Card className="rv-card" aria-label="How it ended">
            <CardHeader title="How it ended" meta={`${flowTotal.toLocaleString('en-US')} ${unit}`} />
            <div className="rv-stack">
              {outcomes.map((f) => <div key={f} style={{ flex: dist.flow[f], background: OUTCOME[f].tone }} title={`${OUTCOME[f].label}: ${dist.flow[f]}`} />)}
            </div>
            <ul className="rv-leg">
              {outcomes.map((f) => (
                <li key={f}><i style={{ background: OUTCOME[f].tone }} />{OUTCOME[f].label}<b>{(dist.flow[f] ?? 0).toLocaleString('en-US')}</b><span>{pct(dist.flow[f] ?? 0, flowTotal)}%</span></li>
              ))}
            </ul>
          </Card>
          <Card className="rv-card" aria-label="Channels">
            <CardHeader title={workerId === 'concierge' ? 'Where requests came in' : 'Where incidents came from'} />
            <ul className="rv-bars">
              {chans.map(([name, v]) => (
                <li key={name}><span>{name}</span><div className="rv-track"><i style={{ width: `${(v / chMax) * 100}%` }} /></div><b>{v.toLocaleString('en-US')}</b></li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="rv-card" aria-label="Busiest hours">
          <CardHeader title="Busiest hours" meta="Capacity created by day and time · example pattern" />
          <Heat hours={hours} />
        </Card>
      </div>

      <aside className="rv-rail" aria-label="Right now">
        <Card className="rv-card" aria-label="Right now">
          <CardHeader title={<span className="rv-now"><i className="rv-dot" />Right now</span>} meta="Example data" />
          <div className="rv-counts">
            {live.counts.map(([n, label], i) => <div key={label}><b className={i === 2 && n !== '0' ? 'is-bad' : ''}>{n}</b><span>{label}</span></div>)}
          </div>
          <ul className="rv-feed">
            {live.feed.map(([time, text, person]) => (
              <li key={time}><time>{time}</time><span>{text}</span><em className={person ? 'is-person' : ''}>{person ? 'Needs a person' : 'Handled'}</em></li>
            ))}
          </ul>
        </Card>
        <WorkerRecommendations workerId={d.id} />
      </aside>
    </div>
  );
  return body;
}
