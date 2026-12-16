import { useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, Popover, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { Badge, Card, CardHeader, Segmented } from '../../../components/ui';
import {
  EMPLOYEES, FLOW_KEYS, isWorse, signedPct, FLOW_LEGEND, PERIOD_META, ROUTE_OF_ENGINE, TREE_TONE, ecoPath, fmt, fmtDuration, fmtHrs, fmtPct, shapeFor, topicTip,
  type Block, type CrewView, type Drill, type EcoPeriod, type PageWorkerId, type WorkerPageData,
} from './ecoData';

/* ---- Drill-down store: any number can open the list of items behind it ------------------------------------------ */

type DrillState = { title: string; drill: Drill } | null;
let drillState: DrillState = null;
const drillListeners = new Set<() => void>();
const emitDrill = () => drillListeners.forEach((l) => l());

export function openDrill(title: string, drill: Drill) {
  drillState = { title, drill };
  emitDrill();
}
export function closeDrill() {
  drillState = null;
  emitDrill();
}
export function useDrill(): DrillState {
  return useSyncExternalStore((cb) => { drillListeners.add(cb); return () => { drillListeners.delete(cb); }; }, () => drillState, () => drillState);
}

/** Props that make an element a button that opens the items behind it. Nothing when there is nothing to open. */
export function drillProps(title: string, drill?: Drill) {
  if (!drill) return {};
  const open = () => openDrill(title, drill);
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `${title}: view items`,
    className: 'eco-drillable',
    onClick: open,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    },
  };
}
const joinClass = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' ');

/* ---- Info tips -------------------------------------------------------------------------------------------------- */

const CAPACITY_HELP = 'https://support.freshservice.com/support/solutions';

export function InfoTip({ label, title, href, children }: { label: string; title: string; href?: string; children: ReactNode }) {
  return (
    <Popover mode="click" placement="bottom-start" showArrow>
      <Popover.Trigger asChild>
        <button type="button" className="eco-info" aria-label={label}>i</button>
      </Popover.Trigger>
      <Popover.Content showArrow>
        <div className="eco-pop">
          <p className="eco-pop-title">{title}</p>
          <div className="eco-pop-body">{children}</div>
          {href ? (
            <a className="eco-pop-link" href={href} target="_blank" rel="noopener noreferrer">
              Learn more<Icon name="ArrowRight" size="sm" color="currentColor" />
            </a>
          ) : null}
        </div>
      </Popover.Content>
    </Popover>
  );
}

export function CapacityInfo() {
  return (
    <InfoTip label="What capacity created means" title="Capacity created" href={CAPACITY_HELP}>
      <p>Human-equivalent hours your digital workers took off your team: the time a person would have spent on the same jobs.</p>
      <ul>
        <li>Counts only jobs that were done, and done right (confirmed by an independent check).</li>
        <li>Uses Freshworks standard minutes per job until there is enough of your own data.</li>
        <li>Never counts test runs, a person&rsquo;s own work, or partly done jobs.</li>
      </ul>
    </InfoTip>
  );
}

function MttrInfo() {
  return (
    <InfoTip label="What MTTR means" title="MTTR">
      <p>Mean time to resolution: how long it takes, on average, to close a request end to end.</p>
      <ul>
        <li>The digital worker&rsquo;s time is measured from the same requests, start to close.</li>
        <li>Humans is the average for the same request types before a digital worker took them on.</li>
        <li>Faster-than-humans compares the two averages on the same scale.</li>
      </ul>
    </InfoTip>
  );
}

/* ---- KPI tile --------------------------------------------------------------------------------------------------- */

export function Kpi({ label, value, unit, note, delta, foot, tone = 'plain', action, children, className }: {
  label: string; value: ReactNode; unit?: string; note?: ReactNode; delta?: ReactNode; foot?: ReactNode; tone?: 'plain' | 'hero' | 'tint';
  action?: ReactNode; children?: ReactNode; className?: string;
}) {
  return (
    <article className={joinClass('eco-kpi', `is-${tone}`, className)}>
      <header className="eco-kpi-head"><span className="eco-kpi-label">{label}</span>{action}</header>
      <p className="eco-kpi-value num">{value}{unit ? <span className="eco-kpi-unit">{unit}</span> : null}</p>
      {delta ? <span className={`eco-kpi-delta${isWorse(delta) ? ' is-down' : ''}`}>{delta}</span> : null}
      {note ? <p className="eco-kpi-note">{note}</p> : null}
      {children}
      {foot ? <footer className="eco-kpi-foot">{foot}</footer> : null}
    </article>
  );
}

export function FteBadge({ fte }: { fte: number }) {
  const people = Math.max(1, Math.round(fte));
  return (
    <div className="eco-badge" title="Capacity created ÷ hours of one full-time person for the period (2,080 hours a year)">
      <span className="eco-badge-k">Equal to</span>
      <span className="eco-badge-main">
        <span className="eco-badge-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 14c2.6 0 4.5 1.7 4.5 4.5" />
          </svg>
        </span>
        <span className="eco-badge-v"><b className="num">{fte.toFixed(1)}</b> digital FTEs</span>
      </span>
      <span className="eco-badge-sub">About {fmt(people)} {people === 1 ? 'person' : 'people'} working full time</span>
    </div>
  );
}

function MttrCompare({ rows }: { rows: { id: string; label: string; value: string; ratio: number }[] }) {
  return (
    <div className="eco-cmp" role="img" aria-label={rows.map((r) => `${r.label} ${r.value}`).join(', ')}>
      {rows.map((r) => (
        <div key={r.id} className="eco-cmp-row">
          <i className={`eco-cmp-ico is-${r.id}`} aria-hidden="true" />
          <span className="eco-cmp-label">{r.label}</span>
          <span className="eco-cmp-track"><i className={`is-${r.id}`} style={{ width: `${Math.min(100, Math.max(r.ratio * 100, 3))}%` }} /></span>
          <span className="eco-cmp-amt num">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

export function MttrTile({ v }: { v: CrewView }) {
  const { worker, human } = v.mttr;
  return (
    <Kpi label="MTTR" value={fmtDuration(worker)} action={<MttrInfo />} className="eco-kpi-mttr" delta={`▼ ${fmtPct((1 - worker / human) * 100)} faster than humans`}>
      <MttrCompare rows={[
        { id: 'dw', label: 'Digital worker', value: fmtDuration(worker), ratio: worker / human },
        { id: 'human', label: 'Humans', value: fmtDuration(human), ratio: 1 },
      ]} />
    </Kpi>
  );
}

/* ---- Work handled: donut by flow or by item type ---------------------------------------------------------------- */

const RING = 54;
const RING_LEN = 2 * Math.PI * RING;
const GAP = 3;

export function WorkHandledTile({ v }: { v: CrewView }) {
  const [by, setBy] = useState<'flow' | 'type'>('flow');
  const [hot, setHot] = useState<string | null>(null);
  const total = v.workHandled;
  const pct = (n: number) => (total ? (n / total) * 100 : 0);
  const rows = by === 'flow'
    ? FLOW_KEYS.map((k) => ({ id: k as string, tone: k as string, label: FLOW_LEGEND[k].name, value: v.flow[k], drill: { flow: k } as Drill }))
    : v.byType.map((row, i, all) => {
      const first = all.slice(0, i).filter((r) => r.workerId === row.workerId).length === 0;
      return { id: row.id, tone: first ? TREE_TONE[row.workerId] : `${TREE_TONE[row.workerId]}b`, label: `${row.type}s`, value: row.total, drill: { type: row.type } as Drill };
    });
  let offset = 0;
  const arcs = rows.map((row) => {
    const len = Math.max(1.5, (row.value / total) * RING_LEN - GAP);
    const arc = { ...row, len, offset };
    offset += (row.value / total) * RING_LEN;
    return arc;
  });
  const state = (id: string) => (hot ? (hot === id ? ' is-hot' : ' is-dim') : '');
  return (
    <article className="eco-kpi eco-worktile">
      <header className="eco-kpi-head">
        <span className="eco-kpi-label">Work handled</span>
        <Segmented label="Split work handled" className="eco-worktile-seg" value={by} onChange={(id) => setBy(id as 'flow' | 'type')} options={[{ id: 'flow', label: 'By flow' }, { id: 'type', label: 'By item type' }]} />
      </header>
      <div className="eco-donut-row">
        <div className="eco-donut" role="img" aria-label={`${fmt(total)} items: ${rows.map((r) => `${r.label} ${fmt(r.value)}`).join(', ')}`}>
          <svg viewBox="0 0 150 150" aria-hidden="true">
            <circle className="eco-donut-track" cx="75" cy="75" r={RING} />
            {arcs.map((a) => (
              <circle
                key={a.id}
                className={`eco-donut-seg is-${a.tone} eco-drillable${state(a.id)}`}
                onClick={() => openDrill(`Work handled: ${a.label}`, a.drill)}
                onMouseEnter={() => setHot(a.id)}
                onMouseLeave={() => setHot(null)}
                cx="75" cy="75" r={RING}
                strokeDasharray={`${a.len.toFixed(1)} ${(RING_LEN - a.len).toFixed(1)}`}
                strokeDashoffset={(-a.offset).toFixed(1)}
              />
            ))}
          </svg>
          <div className="eco-donut-center"><b className="num">{fmt(total)}</b><span>items</span></div>
        </div>
        <ul className="eco-donut-legend">
          {rows.map((row) => {
            const props = drillProps(`Work handled: ${row.label}`, row.drill);
            return (
              <li key={row.id} {...props} className={joinClass(props.className, state(row.id).trim())} onMouseEnter={() => setHot(row.id)} onMouseLeave={() => setHot(null)}>
                <i className={`eco-dot is-${row.tone}`} /><span>{row.label}</span><b className="num">{fmt(row.value)}</b><span className="eco-donut-pct">{fmtPct(pct(row.value))}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <span className={`eco-kpi-delta${v.workDeltaPct < 0 ? ' is-down' : ''}`}>{signedPct(v.workDeltaPct)} {PERIOD_META[v.crew.period].compare}</span>
    </article>
  );
}

/* ---- Leaderboard ------------------------------------------------------------------------------------------------ */

export function Leaderboard({ v, period }: { v: CrewView; period: EcoPeriod }) {
  const navigate = useNavigate();
  const rows = [...v.crew.workers].sort((a, b) => b.hours - a.hours);
  const top = rows[0]!.hours;
  const go = (id: string) => navigate(ecoPath(id, period));
  return (
    <section className="eco-section" aria-labelledby="eco-lb">
      <div className="eco-row-head">
        <div>
          <h3 id="eco-lb">Worker leaderboard</h3>
          <span className="val-muted val-small">Select a row to open that worker&rsquo;s page</span>
        </div>
        <TextButton variant="secondary" type="button" suffixIcon="ChevronRight" onClick={() => go(rows[0]!.routeId)}>View worker details</TextButton>
      </div>
      <Card tone="outline" pad="none" className="val-table-card">
        <div className="val-scroll">
          <table className="val-table eco-table">
            <caption className="eco-sr">Worker leaderboard</caption>
            <thead>
              <tr>
                <th scope="col">Worker</th>
                <th scope="col" className="n">Capacity created</th>
                <th scope="col" className="n">Digital FTEs</th>
                <th scope="col" className="n">Work handled</th>
                <th scope="col" className="n">MTTR</th>
                <th scope="col"><span className="eco-sr">Open worker page</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => {
                const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(w.routeId); } };
                return (
                  <tr key={w.id} className="val-link-row" tabIndex={0} role="link" aria-label={`${w.name}: open worker page`} onClick={() => go(w.routeId)} onKeyDown={onKey}>
                    <td><WorkerAvatar worker={w.id} size="sm" motion="none" className="val-avatar" /><b>{w.name}</b></td>
                    <td className="n"><span className="eco-lb-cap">{fmtHrs(w.hours)}<span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${w.hours / top})` }} /></span></span></td>
                    <td className="n">{v.workerFte[w.id].toFixed(1)}</td>
                    <td className="n">{fmt(w.artefacts)} <span className="val-muted">{w.meta.artefact.many.toLowerCase()}</span></td>
                    <td className="n">
                      {w.meta.resolutionMin ? <>{fmtDuration(w.meta.resolutionMin.worker)} <span className="val-muted">vs {fmtDuration(w.meta.resolutionMin.human)}</span></> : '–'}
                    </td>
                    <td className="n"><span className="eco-row-cta">View<Icon name="ChevronRight" size="sm" color="currentColor" /></span></td>
                  </tr>
                );
              })}
              <tr className="val-total">
                <th scope="row">Crew</th>
                <td className="n"><b>{fmtHrs(v.crew.hours)}</b></td>
                <td className="n"><b>{v.fte.toFixed(1)}</b></td>
                <td className="n"><b>{fmt(v.workHandled)}</b></td>
                <td className="n"><b>{fmtDuration(v.mttr.worker)}</b></td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}

/* ---- Charts ----------------------------------------------------------------------------------------------------- */

/** A tick step of 1, 2, 5 or 10 times a power of ten that gives about three gridlines. */
function niceStep(max: number) {
  const raw = max / 3;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const r = raw / pow;
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * pow;
}

export function CapacityOverTime({ v, period }: { v: CrewView; period: EcoPeriod }) {
  const series = v.capacitySeries;
  const max = Math.max(...series.map((s) => s.total));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const y = (n: number) => 26 + (1 - n / top) * 174;
  const slot = 510 / series.length;
  const barW = Math.min(74, slot * 0.6);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const unit = shapeFor(period).unit;
  const alt = `Capacity created per ${unit}: ${series.map((s) => `${s.label} ${fmt(s.total)} hrs`).join(', ')}.`;
  return (
    <Card className="eco-panel">
      <CardHeader title="Capacity created over time" meta={`By ${unit} · auto-grouped for ${PERIOD_META[period].days} days`} />
      <svg className="eco-trend" viewBox="0 0 560 230" role="img" aria-label={alt}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="eco-trend-grid" x1={40} x2={550} y1={y(t)} y2={y(t)} />
            <text className="eco-trend-axis" x={32} y={y(t) + 4} textAnchor="end">{fmt(t)}</text>
          </g>
        ))}
        {series.map((s, i) => {
          const x = 40 + i * slot + (slot - barW) / 2;
          let acc = 0;
          return (
            <g key={s.label}>
              {v.crew.workers.map((w) => {
                const h = s.byWorker[w.id];
                const rect = (
                  <rect
                    key={w.id}
                    className={`eco-bar-seg is-${TREE_TONE[w.id]} eco-drillable`}
                    onClick={() => openDrill(`${w.name}: work handled`, { worker: ROUTE_OF_ENGINE[w.id] })}
                    x={x} width={barW} y={y(acc + h) + 1} height={Math.max(0, y(acc) - y(acc + h) - 1)} rx={3}
                  />
                );
                acc += h;
                return rect;
              })}
              <text className="eco-trend-callout" x={x + barW / 2} y={y(s.total) - 6} textAnchor="middle">{fmt(s.total)}</text>
              <text className="eco-trend-axis" x={x + barW / 2} y={222} textAnchor="middle">{s.label}</text>
            </g>
          );
        })}
      </svg>
      <p className="eco-legend">
        {v.crew.workers.map((w) => {
          const props = drillProps(`${w.name}: work handled`, { worker: ROUTE_OF_ENGINE[w.id] });
          return <span key={w.id} {...props}><i className={`eco-dot is-${TREE_TONE[w.id]}`} />{w.name}</span>;
        })}
      </p>
    </Card>
  );
}

export function WorkByChannel({ v }: { v: CrewView }) {
  const max = Math.max(...v.channels.map((c) => c.items));
  const lead = v.channels[0]!;
  return (
    <Card className="eco-panel">
      <CardHeader title="Work by channel" meta="Items per channel" />
      <ul className="eco-chan">
        {v.channels.map((c) => (
          <li key={c.id} {...drillProps(`Channel: ${c.name}`, { channel: c.name })}>
            <span>{c.name}</span>
            <span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${c.items / max})` }} /></span>
            <b className="num">{fmt(c.items)}</b>
            <span className={`eco-chan-delta${c.deltaPct < 0 ? ' is-down' : ''}`}>{c.deltaPct >= 0 ? '▲' : '▼'} {fmtPct(Math.abs(c.deltaPct))}</span>
          </li>
        ))}
      </ul>
      <p className="val-muted val-small eco-push">{lead.name} carries {fmtPct((lead.items / v.workHandled) * 100)} of the crew&rsquo;s work.</p>
    </Card>
  );
}

export function WorkByTopics({ v }: { v: CrewView }) {
  const topics = [...v.topics].sort((a, b) => b.hours - a.hours);
  const cols = [topics.slice(0, 2), topics.slice(2, 4), topics.slice(4)];
  const alt = `Hours saved by topic: ${topics.map((t) => `${t.name} ${fmt(t.hours)} hrs`).join(', ')}.`;
  return (
    <Card className="eco-panel">
      <CardHeader title="Work by topics" meta="Size = hours saved · hover for items and MTTR, select for items" />
      <div className="eco-tree" role="img" aria-label={alt}>
        {cols.map((col, i) => (
          <div key={i} className="eco-tree-col" style={{ flexGrow: col.reduce((s, t) => s + t.hours, 0) }}>
            {col.map((t, j) => {
              const props = drillProps(`Topic: ${t.name}`, { topic: t.name });
              return (
                <div key={t.id} {...props} className={`eco-tree-tile is-t${((i * 2 + j) % 7) + 1} eco-drillable`} style={{ flexGrow: t.hours }}>
                  <b>{t.name}</b>
                  <span className="num">{fmt(t.hours)} hrs saved</span>
                  <span className="eco-tree-tip">{topicTip(t)}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}

function RequesterBars({ v }: { v: CrewView }) {
  const data = v.requesters.series;
  const W = 900, H = 170, left = 36, bottom = 22, topPad = 12;
  const max = Math.max(...data.map((d) => d.value));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const y = (n: number) => topPad + (1 - n / top) * (H - topPad - bottom);
  const slot = (W - left) / data.length;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const every = Math.ceil(data.length / 6);
  return (
    <svg className="eco-trend" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Distinct requesters: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}.`}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="eco-trend-grid" x1={left} x2={W} y1={y(t)} y2={y(t)} />
          <text className="eco-trend-axis" x={left - 8} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      {data.map((d, i) => (
        <g key={d.label}>
          <rect className={`eco-bar-seg ${d.quiet ? 'is-rest' : 'is-w1'}`} x={left + i * slot + 2} width={Math.max(1, slot - 4)} y={y(d.value)} height={y(0) - y(d.value)} rx={3}>
            <title>{`${d.label}: ${d.value} requesters`}</title>
          </rect>
          {i % every === 0 ? <text className="eco-trend-axis" x={left + i * slot + slot / 2} y={H - 4} textAnchor="middle">{d.label}</text> : null}
        </g>
      ))}
    </svg>
  );
}

export function Requesters({ v }: { v: CrewView }) {
  const r = v.requesters;
  return (
    <Card className="eco-panel">
      <CardHeader title="Requesters" meta="Who the crew served" />
      <div className="eco-req">
        <div className="eco-req-tile">
          <span className="eco-kpi-label">Unique requesters</span>
          <b className="eco-work-big num">{fmt(r.unique)}</b>
          <small>{fmtPct(r.sharePct)} of {fmt(EMPLOYEES)} employees</small>
          <span className={`eco-kpi-delta${r.deltaPct < 0 ? ' is-down' : ''}`}>{signedPct(r.deltaPct)} {PERIOD_META[v.crew.period].compare}</span>
        </div>
        <RequesterBars v={v} />
      </div>
    </Card>
  );
}

/* ---- Worker page blocks ----------------------------------------------------------------------------------------- */

const DONUT_TONES = ['w1', 'w2', 'w3', 'deflected', 'warn'];

function FlowBlock({ b }: { b: Extract<Block, { kind: 'flow' }> }) {
  const total = b.parts.reduce((s, p) => s + p.value, 0);
  return (
    <Card className="eco-panel is-wide">
      <CardHeader title={b.title} meta={b.meta} />
      <div className="eco-fbar is-tile" role="img" aria-label={b.parts.map((p) => `${p.label} ${fmt(p.value)}`).join(', ')}>
        {b.parts.map((p) => {
          const props = drillProps(`${b.title}: ${p.label}`, p.drill);
          return <span key={p.label} {...props} className={joinClass(`is-${p.tone}`, props.className)} style={{ flexGrow: p.value }}>{fmtPct((p.value / total) * 100)}</span>;
        })}
      </div>
      <p className="eco-legend">
        {b.parts.map((p) => (
          <span key={p.label} {...drillProps(`${b.title}: ${p.label}`, p.drill)}><i className={`eco-dot is-${p.tone}`} />{p.label} <b className="num">{fmt(p.value)}</b></span>
        ))}
        {b.extra ? <span>{b.extra}</span> : null}
      </p>
    </Card>
  );
}

function DonutBlock({ b }: { b: Extract<Block, { kind: 'donut' }> }) {
  const r = 44;
  const len = 2 * Math.PI * r;
  const total = b.parts.reduce((s, p) => s + p.value, 0);
  let offset = 0;
  const show = (n: number) => (b.percent ? fmtPct(n) : fmt(n));
  return (
    <Card className="eco-panel">
      <CardHeader title={<>{b.title}{b.flag ? <Badge tone="warning" className="eco-flag">{b.flag}</Badge> : null}</>} meta={b.meta} />
      <div className="eco-donut-row is-sm">
        <div className="eco-donut is-sm" role="img" aria-label={`${b.title}: ${b.parts.map((p) => `${p.label} ${show(p.value)}`).join(', ')}`}>
          <svg viewBox="0 0 116 116" aria-hidden="true">
            <circle className="eco-donut-track" cx="58" cy="58" r={r} />
            {b.parts.map((p, i) => {
              const seg = Math.max(1.5, (p.value / total) * len - 2.5);
              const el = (
                <circle key={p.label} className={`eco-donut-seg is-${p.tone ?? DONUT_TONES[i % DONUT_TONES.length]}`} cx="58" cy="58" r={r} strokeDasharray={`${seg.toFixed(1)} ${(len - seg).toFixed(1)}`} strokeDashoffset={(-offset).toFixed(1)} />
              );
              offset += (p.value / total) * len;
              return el;
            })}
          </svg>
          <div className="eco-donut-center">
            {b.percent ? <><b className="num">{b.parts.length}</b><span>jobs</span></> : <><b className="num">{fmt(total)}</b><span>total</span></>}
          </div>
        </div>
        <ul className="eco-donut-legend">
          {b.parts.map((p, i) => (
            <li key={p.label}>
              <i className={`eco-dot is-${p.tone ?? DONUT_TONES[i % DONUT_TONES.length]}`} /><span>{p.label}</span><b className="num">{show(p.value)}</b>
              <span className="eco-donut-pct">{b.percent ? '' : fmtPct((p.value / total) * 100)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function BarsBlock({ b }: { b: Extract<Block, { kind: 'bars' }> }) {
  const max = Math.max(...b.items.map((s) => s.value));
  return (
    <Card className="eco-panel">
      <CardHeader title={b.title} meta={b.meta} />
      <ul className="eco-chan">
        {b.items.map((s) => (
          <li key={s.label} {...drillProps(`${b.title}: ${s.label}`, s.drill)}>
            <span>{s.label}</span>
            <span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${s.value / max})` }} /></span>
            <b className="num">{fmt(s.value)}</b>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TreeBlock({ b }: { b: Extract<Block, { kind: 'tree' }> }) {
  const cols = b.items.length <= 5 ? [b.items.slice(0, 2), b.items.slice(2)] : [b.items.slice(0, 2), b.items.slice(2, 4), b.items.slice(4)];
  let n = 0;
  return (
    <Card className={`eco-panel${b.wide ? ' is-wide' : ''}`}>
      <CardHeader title={b.title} meta={b.meta} />
      <div className={`eco-tree ${b.wide ? 'is-wide' : 'is-sm'}`} role="img" aria-label={`${b.title}: ${b.items.map((i) => `${i.label} ${fmt(i.value)}`).join(', ')}`}>
        {cols.map((col, i) => (
          <div key={i} className="eco-tree-col" style={{ flexGrow: col.reduce((s, t) => s + t.value, 0) }}>
            {col.map((item) => {
              const props = drillProps(`${b.title}: ${item.label}`, item.drill);
              const tile = (
                <div key={item.label} {...props} className={`eco-tree-tile is-t${(n % 7) + 1} ${props.className ?? ''}`} style={{ flexGrow: item.value }}>
                  <b>{item.label}</b><span className="num">{fmt(item.value)}</span>
                </div>
              );
              n += 1;
              return tile;
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}

function TrendBlock({ b }: { b: Extract<Block, { kind: 'trend' }> }) {
  const W = b.wide ? 760 : 380, H = 150, left = 34, right = 10, topPad = 10, bottom = 22;
  const n = b.labels.length;
  const max = Math.max(...b.series.flatMap((s) => s.values)) * 1.15;
  const x = (i: number) => left + (i * (W - left - right)) / Math.max(1, n - 1);
  const y = (val: number) => topPad + (1 - val / max) * (H - topPad - bottom);
  const label = (val: number) => (val < 10 ? val.toFixed(1) : String(Math.round(val))) + (b.suffix ?? '');
  const every = Math.ceil(n / 7);
  return (
    <Card className={`eco-panel${b.wide ? ' is-wide' : ''}`}>
      <CardHeader title={b.title} meta={b.meta} />
      {b.value ? (
        <p className="eco-wtrend-head">
          <span className="num">{b.value}{b.unit ? <small>{b.unit}</small> : null}</span>
          {b.delta ? <span className="eco-kpi-delta">{b.delta}</span> : null}
          {b.note ? <span className="val-muted val-small">{b.note}</span> : null}
        </p>
      ) : null}
      <svg className="eco-trend" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${b.title}: ${b.series.map((s) => `${s.label} from ${label(s.values[0]!)} to ${label(s.values[n - 1]!)}`).join('; ')}`}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line className="eco-trend-grid" x1={left} x2={W - right} y1={y(max * t)} y2={y(max * t)} />
            <text className="eco-trend-axis" x={left - 6} y={y(max * t) + 4} textAnchor="end">{label(max * t)}</text>
          </g>
        ))}
        {b.series.map((s) => (
          <g key={s.label} className={`eco-wline${s.human ? ' is-human' : ''} is-${s.tone ?? 'w1'}`}>
            <path d={s.values.map((val, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(val).toFixed(1)}`).join(' ')} />
            <circle cx={x(n - 1)} cy={y(s.values[n - 1]!)} r={3.5} />
          </g>
        ))}
        {b.labels.map((l, i) => (i % every === 0 || i === n - 1 ? (
          <text key={l} className="eco-trend-axis" x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{l}</text>
        ) : null))}
      </svg>
      <p className="eco-legend">
        {b.series.map((s) => <span key={s.label}><i className={`eco-dot ${s.human ? 'is-human' : `is-${s.tone ?? 'w1'}`}`} />{s.label}</span>)}
      </p>
    </Card>
  );
}

export function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case 'kpi':
      return (
        <Kpi
          tone={b.hero ? 'hero' : 'plain'} label={b.label} value={b.value} unit={b.unit} delta={b.delta} note={b.note}
          action={b.hero ? <CapacityInfo /> : b.info ? <InfoTip label={`What ${b.label.toLowerCase()} means`} title={b.label}><p>{b.info}</p></InfoTip> : undefined}
        />
      );
    case 'flow': return <FlowBlock b={b} />;
    case 'donut': return <DonutBlock b={b} />;
    case 'bars': return <BarsBlock b={b} />;
    case 'tree': return <TreeBlock b={b} />;
    case 'trend': return <TrendBlock b={b} />;
  }
}

/** `**bold**` markers in a sentence become bold text. */
export function Sentence({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</>;
}

export function WorkerMark({ d, size = 'sm' }: { d: Pick<WorkerPageData, 'id' | 'engineId'>; size?: 'sm' | 'lg' }) {
  return <WorkerAvatar worker={d.id as PageWorkerId} size={size} motion="none" />;
}

