import { useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Icon, Select, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { PageHeader } from '../../../components/ui';
import { fte as fteText, num } from '../../../lib/roi/format';
import { PERIODS, type PeriodKey } from '../../../lib/roi/periods';
import type { WorkerId } from '../../../lib/roi/config';
import type { WorkerValue } from '../../../lib/roi/value';
import { AssumptionsDialog } from './AssumptionsDialog';
import { ItemValueTable } from './ItemValueTable';
import { Columns, HBars, Lines, Split, Treemap } from './ValueCharts';
import { PeriodControl } from './ValueHeader';
import { ValueExportDialog } from './ValueExportDialog';
import {
  CHANNELS, CURATOR_90, DETAIL, HOURS_GAIN_90, PATHS, RESOLVER_90,
  channelShare, overTime, pathHours, pct, scale90, type ChannelId,
} from './liveValue';
import { valuePath } from './paths';
import { usePeriod, useValue, useValueWorker } from './useValue';
import './value-live.css';

const round = (n: number) => Math.round(n);
const sign = (n: number) => (n >= 0 ? '▲' : '▼');
const ONE: Record<WorkerId, 'concierge' | 'resolver' | 'curator'> = { conc: 'concierge', tr: 'resolver', kc: 'curator' };
const UNIT: Record<WorkerId, string> = { conc: 'Conversations', tr: 'Tickets', kc: 'Articles' };
const CONFIRMED: Record<WorkerId, number> = { conc: 93, tr: 92, kc: 85 };

function Controls({ period, onPeriod, children, onExport }: { period: PeriodKey; onPeriod: (p: PeriodKey) => void; children?: ReactNode; onExport: () => void }) {
  return (
    <div className="vl-controls">
      <PeriodControl value={period} onChange={onPeriod} />
      <span className="vl-chip">Workspace: <b>IT</b></span>
      {children}
      <TextButton variant="primary" size="mini" type="button" className="vl-export" onClick={onExport}><Icon name="Export" size="sm" />Export</TextButton>
    </div>
  );
}

function Fold({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <details className="vl-fold">
      <summary><b>{title}</b><span>{hint}</span></summary>
      <div className="vl-foldbody">{children}</div>
    </details>
  );
}

function Panel({ eyebrow, title, hint, children }: { eyebrow?: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="vl-panel">
      {eyebrow ? <p className="vl-eyebrow">{eyebrow}</p> : null}
      <h3>{title}</h3>
      {hint ? <p className="vl-hint">{hint}</p> : null}
      {children}
    </section>
  );
}

/* ---- Value ---------------------------------------------------------------------------------------------------- */

export function ValueLive() {
  const [period, setPeriod] = usePeriod();
  const [channel, setChannel] = useState<ChannelId>('all');
  const [exporting, setExporting] = useState(false);
  const [explain, setExplain] = useState(false);
  const { crew } = useValue(period);
  const share = channelShare(channel);
  const span = PERIODS[period];

  const rows = crew.workers.map((w) => ({ w, hours: w.hours * share, items: w.itemCount * share }));
  const hours = rows.reduce((sum, r) => sum + r.hours, 0);
  const gain = crew.workers.reduce((sum, w) => sum + scale90(HOURS_GAIN_90[w.id], period), 0) * share;
  const gainPct = hours - gain > 0 ? Math.round((gain / (hours - gain)) * 100) : 0;
  const artefacts = rows.reduce((sum, r) => sum + r.items, 0);
  const top = rows.reduce((best, r) => (r.hours > best.hours ? r : best), rows[0]!);
  const paths = pathHours(hours);
  const series = overTime(hours, period);

  const stat = (w: WorkerValue): [string, string][] => {
    if (w.id === 'conc') return [['66%', 'fully automated'], ['1.7 min', 'to resolve vs 4.2 hrs']];
    if (w.id === 'tr') return [[num(scale90(RESOLVER_90.deflection.n, period) * share), 'deflected, no ticket'], [`${(7.5 / 2.1).toFixed(1)}×`, 'faster than a person']];
    return [[num(w.itemCount * share), 'articles'], ['7×', 'faster than a person']];
  };

  return (
    <div className="val-page vl-page">
      <PageHeader title="Value" lede="See what your crew took off your team, how, and how sure we are." />
      <Controls period={period} onPeriod={setPeriod} onExport={() => setExporting(true)}>
        <span className="vl-chip vl-select">Channel
          <Select
            aria-label="Channel"
            options={CHANNELS.map((c) => ({ value: c.id, label: c.label }))}
            value={CHANNELS.map((c) => ({ value: c.id, label: c.label })).find((o) => o.value === channel) ?? null}
            onValueChange={(next) => next && setChannel(next.value as ChannelId)}
          />
        </span>
      </Controls>

      <section className="vl-crew" aria-label="Crew capacity freed">
        <div className="vl-crewmain">
          <p className="vl-eyebrow">Crew capacity freed</p>
          <p className="vl-big"><b>{num(hours)}</b> hrs</p>
        </div>
        <div className="vl-crewbar">
          <div className="vl-stack" role="img" aria-label={rows.map((r) => `${r.w.name} ${num(r.hours)} hours`).join(', ')}>
            {rows.map((r) => <span key={r.w.id} className={`is-${r.w.id}`} style={{ flexGrow: Math.max(r.hours, 0.0001) }} />)}
          </div>
          <p className="vl-up"><span aria-hidden="true">{sign(gain)}</span> {gainPct}% {span.compare} · {num(artefacts)} artefacts · <TextButton variant="link" size="mini" type="button" onClick={() => setExplain(true)}>Freshworks standard minutes</TextButton></p>
        </div>
        <span className="vl-pending">{round(hours * 0.0164)} hrs pending</span>
      </section>

      <div className="vl-cards">
        {rows.map(({ w, hours: h }) => {
          const [a, b] = stat(w);
          return (
            <article key={w.id} className={`vl-worker is-${w.id}${w === top.w ? ' is-top' : ''}`}>
              <header>
                <WorkerAvatar worker={w.id} size="md" motion="none" />
                <div><h3>{w.name}</h3><p>{UNIT[w.id]}</p></div>
                {w === top.w ? <span className="vl-top">Top earner</span> : null}
              </header>
              <p className="vl-big"><b>{num(h)}</b> hrs</p>
              <div className="vl-share"><i><u className={`is-${w.id}`} style={{ width: `${pct(h, hours)}%` }} /></i><span>{pct(h, hours)}% of crew</span></div>
              <div className="vl-stats"><div><b>{a[0]}</b><span>{a[1]}</span></div><div><b>{b[0]}</b><span>{b[1]}</span></div></div>
              <footer><span className="vl-ok">{CONFIRMED[w.id]}% confirmed</span><Link to={valuePath(period, w.routeId)}>Scorecard →</Link></footer>
            </article>
          );
        })}
      </div>

      <Fold title="How the crew earned its hours" hint="Three paths, each with its own check">
        <ul className="vl-paths">
          {PATHS.map((p, i) => (
            <li key={p.id}>
              <header><b>{p.name}</b><span>{num(paths[i]!)} hrs <small>{pct(paths[i]!, Math.round(hours))}%</small></span></header>
              <p>{p.body} Confirmed when: {p.check}.</p>
            </li>
          ))}
        </ul>
      </Fold>
      <Fold title="Hours over time" hint={span.label}>
        <Columns data={series} unit="Hours" />
      </Fold>

      <ValueExportDialog open={exporting} onOpenChange={setExporting} />
      <AssumptionsDialog open={explain} onOpenChange={setExplain} />
    </div>
  );
}

/* ---- Value for one worker ------------------------------------------------------------------------------------- */

function Delta({ n, text }: { n: number; text: string }) {
  return <em className={n >= 0 ? 'is-up' : 'is-down'}><span aria-hidden="true">{sign(n)}</span> {text}</em>;
}

function Kpi({ label, value, gain, gainText, note }: { label: string; value: string; gain?: number; gainText?: string; note?: string }) {
  return (
    <div className="vl-kpi">
      <span>{label}</span><b>{value}</b>
      {gain !== undefined ? <Delta n={gain} text={gainText ?? num(Math.abs(gain))} /> : null}
      {note ? <small>{note}</small> : null}
    </div>
  );
}

export function WorkerLive({ routeId }: { routeId: string }) {
  const [period, setPeriod] = usePeriod();
  const [exporting, setExporting] = useState(false);
  const { crew } = useValue(period);
  const data = useValueWorker(routeId, period);
  if (!data) return <Navigate to={valuePath(period)} replace />;
  const { worker, items } = data;
  const kind = ONE[worker.id];
  const detail = DETAIL[kind];
  const s = (n: number) => round(scale90(n, period));
  const gain = scale90(HOURS_GAIN_90[worker.id], period);
  const fteHours = (data.assumptions.hoursPerMonth * PERIODS[period].days) / 30;
  const labels = overTime(0, period).slice(-3).map((d) => d.label);
  const span = PERIODS[period];

  return (
    <div className="val-page vl-page">
      <Link className="vl-back" to={valuePath(period)}>‹ Back to Value</Link>
      <PageHeader title="Worker value" lede="What each digit worker took off your team, and how." />
      <Controls period={period} onPeriod={setPeriod} onExport={() => setExporting(true)} />

      <nav className="vl-tabs" aria-label="Workers">
        {crew.workers.map((w) => (
          <Link key={w.id} to={valuePath(period, w.routeId)} aria-current={w.id === worker.id ? 'page' : undefined} className={w.id === worker.id ? 'is-on' : ''}>
            <WorkerAvatar worker={w.id} size="xs" motion="none" />{w.routeId === 'concierge' ? 'Employee Concierge' : w.routeId === 'resolver' ? 'Resolver' : 'Curator'}<small>{num(w.hours)} h</small>
          </Link>
        ))}
      </nav>

      <section className={`vl-hero is-${worker.id}`} aria-label="Capacity created">
        <div className="vl-herotop">
          <div>
            <p className="vl-eyebrow">Capacity created · {span.label.toLowerCase()}</p>
            <p className="vl-big"><b>{num(worker.hours)}</b> hrs</p>
            <Delta n={gain} text={`${num(gain)} hrs ${span.compare}`} />
          </div>
          <p className="vl-sentence">
            {worker.id === 'conc' ? <>{worker.name} took <b>{num(worker.hours)} hours</b> of work off your team across <b>{num(worker.itemCount)} conversations</b> with employees.</> : null}
            {worker.id === 'tr' ? <>{worker.name} took <b>{num(worker.hours)} hours</b> off your team, deflected <b>{num(s(RESOLVER_90.deflection.n))} requests</b> before a ticket was needed, and auto-resolved <b>{num(s(RESOLVER_90.auto.n))} incidents</b> on its own.</> : null}
            {worker.id === 'kc' ? <>{worker.name} took <b>{num(worker.hours)} hours</b> off your team. It drafted <b>{num(s(CURATOR_90.drafted.n))} articles</b>, published {num(s(CURATOR_90.published.n))}, and its articles were used in {num(s(CURATOR_90.used.n))} tickets.</> : null}
          </p>
        </div>
        <div className="vl-kpis">
          {worker.id === 'conc' ? <>
            <Kpi label="Digit FTEs" value={fteText(worker.fte)} gain={gain} gainText={(gain / fteHours).toFixed(1)} />
            <Kpi label="Conversations" value={num(worker.itemCount)} gain={s(456)} />
          </> : null}
          {worker.id === 'tr' ? <>
            <Kpi label="Deflection" value={num(s(RESOLVER_90.deflection.n))} gain={s(RESOLVER_90.deflection.gain)} />
            <Kpi label="Auto-resolved" value={num(s(RESOLVER_90.auto.n))} gain={s(RESOLVER_90.auto.gain)} />
            <Kpi label="Incidents" value={num(s(RESOLVER_90.incidents.n))} gain={s(RESOLVER_90.incidents.gain)} />
            <Kpi label="MTTR" value="2.1 hrs" note="Humans: 7.5 hrs" />
          </> : null}
          {worker.id === 'kc' ? <>
            <Kpi label="Drafted" value={num(s(CURATOR_90.drafted.n))} gain={s(CURATOR_90.drafted.gain)} />
            <Kpi label="Published" value={num(s(CURATOR_90.published.n))} gain={s(CURATOR_90.published.gain)} />
            <Kpi label="Used in tickets" value={num(s(CURATOR_90.used.n))} gain={s(CURATOR_90.used.gain)} />
          </> : null}
        </div>
      </section>

      {detail.topics.length ? (
        <Panel title={detail.topicsTitle} hint={`Size = ${detail.noun}`}>
          <Treemap items={detail.topics.map((t) => ({ ...t, n: s(t.n) }))} label={detail.topicsTitle} />
        </Panel>
      ) : null}

      {worker.id === 'tr' ? (
        <Panel title="Requests by flow" hint="How the Resolver’s work ended">
          <Split label="Requests by flow" parts={[
            { id: 'd', name: 'Deflection', n: s(RESOLVER_90.deflection.n) },
            { id: 'a', name: 'Auto-resolved', n: s(RESOLVER_90.auto.n) },
            { id: 'h', name: 'Handed over', n: s(RESOLVER_90.handedOver) },
          ]} />
        </Panel>
      ) : null}

      {worker.id === 'tr' ? (
        <div className="vl-grid3">
          <Panel eyebrow="SPEED" title="MTTR trend" hint="Hours">
            <Lines title="MTTR trend" labels={labels} unit=" hrs" series={[{ id: 'w', name: 'Digit worker', values: RESOLVER_90.mttr.worker }, { id: 'h', name: 'Human equivalent', values: RESOLVER_90.mttr.human }]} />
          </Panel>
          <Panel title="First response (MTTA)" hint="Minutes">
            <p className="vl-metric"><b>3.3</b> min <em className="is-up">{Math.round((1 - 3.3 / 14) * 100)}% faster</em></p>
            <Lines title="First response" labels={labels} unit=" min" series={[{ id: 'w', name: 'Digit worker', values: RESOLVER_90.mtta.worker }, { id: 'h', name: 'Human equivalent', values: RESOLVER_90.mtta.human }]} />
          </Panel>
          <Panel title="SLA breached" hint="% of incidents">
            <p className="vl-metric"><b>3.5%</b> <em className="is-up">▼ {(9.8 - 3.5).toFixed(1)} pts vs humans</em></p>
            <Lines title="SLA breached" labels={labels} unit="%" series={[{ id: 'w', name: 'Digit worker', values: RESOLVER_90.sla.worker }, { id: 'h', name: 'Human equivalent', values: RESOLVER_90.sla.human }]} />
          </Panel>
        </div>
      ) : null}

      {worker.id === 'kc' ? (
        <Panel title="Article quality over time" hint="Articles whose score improved because of the Curator">
          <Lines title="Improved articles" labels={labels} series={[{ id: 'q', name: 'Improved articles', values: CURATOR_90.quality }]} />
        </Panel>
      ) : null}

      <div className="vl-grid2">
        <Panel eyebrow="WORK MIX" title="Jobs usage" hint={`Share of job runs · ${detail.jobs.length} jobs`}>
          <HBars label="Share of job runs" rows={detail.jobs.map((j) => ({ id: j.name, name: j.name, n: j.pct, suffix: '%' }))} />
        </Panel>
        {worker.id === 'tr' ? (
          <Panel eyebrow="WORK MIX" title="Incidents with vs without the Resolver" hint="# and %">
            <Split label="Incidents with and without the Resolver" parts={[
              { id: 'w', name: 'With the Resolver', n: s(RESOLVER_90.withResolver) },
              { id: 'p', name: 'Without (people only)', n: s(RESOLVER_90.incidents.n - RESOLVER_90.withResolver) },
            ]} />
          </Panel>
        ) : null}
        {worker.id === 'kc' ? (
          <Panel title="Curator generated vs manual" hint="New or updated articles">
            <Split label="Curator generated vs manual" parts={[{ id: 'c', name: 'From the Curator', n: s(CURATOR_90.fromCurator) }, { id: 'p', name: 'From people', n: s(CURATOR_90.fromPeople) }]} />
          </Panel>
        ) : null}
        {detail.channels.length ? (
          <Panel eyebrow="DEMAND" title={`${worker.id === 'conc' ? 'Conversations' : 'Incidents'} by channel`}>
            <HBars label="By channel" rows={detail.channels.map((c) => ({ ...c, n: s(c.n) }))} />
          </Panel>
        ) : null}
        {worker.id === 'tr' ? (
          <Panel eyebrow="HAND-OVERS" title="Handed over reasons" hint={`${num(s(RESOLVER_90.handedOver))} incidents passed to a person`}>
            <HBars label="Handed over reasons" rows={RESOLVER_90.handovers.map((h) => ({ ...h, n: s(h.n) }))} />
          </Panel>
        ) : null}
        {worker.id === 'kc' ? (
          <Panel title="Published vs not published" hint="Curator articles only">
            <Split label="Published vs not published" parts={[
              { id: 'p', name: 'Published', n: s(CURATOR_90.published.n) }, { id: 'd', name: 'Draft', n: s(CURATOR_90.draft) }, { id: 'r', name: 'Rejected', n: s(CURATOR_90.rejected) },
            ]} />
          </Panel>
        ) : null}
      </div>

      {worker.id === 'kc' ? (
        <div className="vl-grid2">
          <Panel eyebrow="PERFORMANCE" title="Article views" hint="Views of Curator articles">
            <Lines title="Article views" labels={labels} series={[{ id: 'v', name: 'Views', values: CURATOR_90.views.map((n) => scale90(n, period)) }]} />
          </Panel>
          <Panel title="Helpful marks" hint="Helpful marks">
            <Lines title="Helpful marks" labels={labels} series={[{ id: 'h', name: 'Helpful marks', values: CURATOR_90.helpful.map((n) => scale90(n, period)) }]} />
          </Panel>
        </div>
      ) : null}

      <ItemValueTable routeId={routeId} items={items} period={period} />
      <ValueExportDialog open={exporting} onOpenChange={setExporting} />
    </div>
  );
}
