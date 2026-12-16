import { useNavigate } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import { Card, CardHeader, Delta } from '../../../../components/ui';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { hrs, num, pct } from '../../../../lib/roi/format';
import { PERIODS, type PeriodKey } from '../../../../lib/roi/periods';
import { duration } from '../../../../lib/economics/engine';
import { EMPLOYEES, FLOW_IDS, FLOW_LABEL, type SpecView } from '../../../../lib/economics/spec';
import { LinkRow } from '../../value/LinkRow';
import { economicsPath } from '../paths';
import { RequestersChart } from './CrewCharts';

/** Work handled and how each item ended, in one panel. `compact` is the round 1 flow-only card. */
export function WorkHandled({ v, compact = false }: { v: SpecView; compact?: boolean }) {
  const total = v.workHandled;
  const share = (n: number) => (total ? (n / total) * 100 : 0);
  const flowBar = (
    <div className="eco-fbar" role="img" aria-label={FLOW_IDS.map((f) => `${FLOW_LABEL[f].name} ${num(v.flow[f])}`).join(', ')}>
      {FLOW_IDS.map((f) => (
        <span key={f} className={`is-${f}`} style={{ flexGrow: v.flow[f] }}>{compact ? '' : `${FLOW_LABEL[f].name} ${pct(share(v.flow[f]))}`}</span>
      ))}
    </div>
  );

  if (compact) {
    return (
      <Card className="eco-panel">
        <CardHeader title="Work by flow" meta={`How ${num(total)} items ended`} />
        {flowBar}
        <ul className="eco-frows">
          {FLOW_IDS.map((f) => (
            <li key={f}><i className={`eco-dot is-${f}`} /><span>{FLOW_LABEL[f].name}</span><b className="num">{num(v.flow[f])}</b><span className="val-muted">{pct(share(v.flow[f]))}</span><small>{FLOW_LABEL[f].note}</small></li>
          ))}
        </ul>
      </Card>
    );
  }

  return (
    <Card className="eco-panel eco-work">
      <CardHeader title="Work handled" meta="Items with at least one realized job, and how each one ended" />
      <div className="eco-work-grid">
        <div className="eco-work-total">
          <b className="eco-work-big num">{num(total)}</b>
          <Delta change={v.workDeltaPct} unit="pct" label={PERIODS[v.crew.period].compare} />
          <ul className="eco-work-types">
            {v.byType.map((t) => {
              const w = v.crew.workers.find((x) => x.id === t.workerId);
              return <li key={t.id}><span>{t.type}s</span><b className="num">{num(t.total)}</b><small>{w?.name}</small></li>;
            })}
          </ul>
        </div>
        <div className="eco-work-flow">
          {flowBar}
          <div className="eco-fcols">
            {FLOW_IDS.map((f) => (
              <div key={f}><span className="eco-fk"><i className={`eco-dot is-${f}`} />{FLOW_LABEL[f].name}</span><b className="num">{num(v.flow[f])}</b><small>{FLOW_LABEL[f].note}</small></div>
            ))}
          </div>
          <div className="eco-matrix" aria-label="How each item type ended">
            {v.byType.map((t) => (
              <div key={t.id} className="eco-mrow">
                <span>{t.type}s</span>
                <span className="eco-mbar">{FLOW_IDS.filter((f) => t.flow[f] > 0).map((f) => <i key={f} className={`is-${f}`} style={{ flexGrow: t.flow[f] }} />)}</span>
                <small className="num">{FLOW_IDS.filter((f) => t.flow[f] > 0).map((f) => `${num(t.flow[f])} ${FLOW_LABEL[f].name.toLowerCase()}`).join(' · ')}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

/** One row per worker: capacity, FTEs, work handled, MTTR. A row opens that worker's tab. */
export function Leaderboard({ v, period }: { v: SpecView; period: PeriodKey }) {
  const ranked = [...v.crew.workers].sort((a, b) => b.hours - a.hours);
  const navigate = useNavigate();
  const max = ranked[0].hours;
  return (
    <section className="eco-section" aria-labelledby="eco-lb">
      <div className="eco-row-head">
        <div><h3 id="eco-lb">Worker leaderboard</h3><span className="val-muted val-small">Select a row to open that worker's page</span></div>
        <TextButton variant="secondary" type="button" onClick={() => navigate(economicsPath(ranked[0].routeId, period))}>
          View worker details
          <Icon name="ChevronRight" size="sm" />
        </TextButton>
      </div>
      <Card tone="outline" pad="none" className="val-table-card">
        <div className="val-scroll">
          <table className="val-table eco-table">
            <caption className="ovw-sr">Worker leaderboard</caption>
            <thead><tr><th scope="col">Worker</th><th scope="col" className="n">Capacity created</th><th scope="col" className="n">Digit FTEs</th><th scope="col" className="n">Work handled</th><th scope="col" className="n">Average resolution time (MTTR)</th><th scope="col"><span className="ovw-sr">Open worker page</span></th></tr></thead>
            <tbody>
              {ranked.map((w) => (
                <LinkRow key={w.id} to={economicsPath(w.routeId, period)} label={`${w.name}: open worker page`}>
                  <td><WorkerAvatar worker={w.routeId} size="sm" className="val-avatar" /><b>{w.name}</b></td>
                  <td className="n"><span className="eco-lb-cap">{hrs(w.hours)}<span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${w.hours / max})` }} /></span></span></td>
                  <td className="n">{v.workerFte[w.id].toFixed(1)}</td>
                  <td className="n">{num(w.artefacts)} <span className="val-muted">{w.meta.artefact.many.toLowerCase()}</span></td>
                  <td className="n">{w.meta.resolutionMin ? <>{duration(w.meta.resolutionMin.worker)} <span className="val-muted">vs {duration(w.meta.resolutionMin.human)}</span></> : '–'}</td>
                  <td className="n"><span className="eco-row-cta">View<Icon name="ChevronRight" size="sm" color="currentColor" /></span></td>
                </LinkRow>
              ))}
              <tr className="val-total"><th scope="row">Crew</th><td className="n"><b>{hrs(v.crew.hours)}</b></td><td className="n"><b>{v.fte.toFixed(1)}</b></td><td className="n"><b>{num(v.workHandled)}</b></td><td className="n"><b>{duration(v.mttr.worker)}</b></td><td /></tr>
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}

/** Unique requesters and their usage trend. `grouped` puts the KPI beside the chart in one panel. */
export function Requesters({ v, grouped = true }: { v: SpecView; grouped?: boolean }) {
  const r = v.requesters;
  return (
    <Card className="eco-panel">
      <CardHeader title={grouped ? 'Requesters' : 'Requesters usage trend'} meta={grouped ? 'Who the crew served' : 'Distinct users, auto-grouped for the period'} />
      {grouped ? (
        <div className="eco-req">
          <div className="eco-req-tile">
            <span className="eco-kpi-label">Unique requesters</span>
            <b className="eco-work-big num">{num(r.unique)}</b>
            <small>{pct(r.sharePct)} of {num(EMPLOYEES)} employees</small>
            <Delta change={r.deltaPct} unit="pct" label={PERIODS[v.crew.period].compare} />
          </div>
          <RequestersChart v={v} />
        </div>
      ) : <RequestersChart v={v} />}
    </Card>
  );
}
