import { Icon } from '@freshworks/dew-components';
import { Card } from '../../../../components/ui';
import WorkerAvatar from '../../../../../components/WorkerAvatar';
import { hrs, num } from '../../../../lib/roi/format';
import { duration } from '../../../../lib/economics/engine';
import type { SpecView } from '../../../../lib/economics/spec';
import { type WorkerId as LiveId } from '../../monitor/performance/overview/data';
import { LinkRow } from '../../value/LinkRow';
import { workerPath, WORKER_SLUG, type WorkerId as StudioId } from '../../../../../lib/studio';
import type { PeriodKey } from '../../../../lib/roi/periods';
import { InfoPopover } from '../InfoPopover';
import './home.css';

/** Value's five workers, named as Live and Quality name them. */
const LIVE_ID: Record<string, LiveId> = { conc: 'wc', tr: 'tr', sh: 'sh', hh: 'hh', kc: 'kc' };
/** A worker's own Overview: the one place its performance lives, so a row here goes there rather than to a copy of it. */
const overview = (id: string) => workerPath(LIVE_ID[id] as StudioId, 'overview');

/** What each worker's Work handled is called in this table. Anything not listed keeps its own artefact name. */
const HANDLED_UNIT: Partial<Record<string, string>> = { conc: 'requests', sh: 'service requests', hh: 'service requests' };
/** Workers that do not resolve tickets, so they have no MTTR. */
const NO_MTTR = new Set(['conc', 'kc']);

/** Workers that are not switched on yet: they have no figures, so the row says so. */
const NOT_ENABLED: { id: StudioId; name: string }[] = [{ id: 'aa', name: 'Automation Architect' }, { id: 'if', name: 'Insights Finder' }];

/** Agent Concierge's share of the crew's capacity and work, until the engine has its own figures. */
const AC_SHARE = 0.05;

/** Value's leaderboard with the other two questions added as columns: is it running, how well, what is open. One table instead of three. */
export function HomeLeaderboard({ v }: { v: SpecView; period?: PeriodKey }) {
  const ranked = [...v.crew.workers].sort((a, b) => b.hours - a.hours);
  const max = ranked[0].hours;
  // Agent Concierge is an ambient agent like Knowledge Curator: its own row, last, and part of the crew totals. EXAMPLE DATA, a share of the crew's figures.
  const acHours = v.crew.hours * AC_SHARE;
  const acFte = (v.fte / v.crew.hours) * acHours;
  const acRequests = Math.round(v.workHandled * AC_SHARE);
  const totalHours = v.crew.hours + acHours;
  return (
    <section className="eco-section vh-lb" aria-labelledby="vh-lb">
      <div className="eco-row-head">
        <div><h3 id="vh-lb">Digit Workers</h3><span className="val-muted val-small">Select a row to open that worker's Overview</span></div>
      </div>
      <Card tone="outline" pad="none" className="val-table-card">
        <div className="val-scroll">
          <table className="val-table eco-table">
            <caption className="ovw-sr">Digit Workers</caption>
            <thead><tr>
              <th scope="col">Worker</th>
              <th scope="col" className="n">Capacity created</th><th scope="col" className="n">Digit FTEs</th>
              <th scope="col" className="n"><span className="vh-th">Work handled<InfoPopover mode="hover" label="What work handled counts" title="Work handled">Requests are conversations and tickets. Knowledge Curator counts articles instead.</InfoPopover></span></th><th scope="col" className="n">Average resolution time (MTTR)</th>
              
              <th scope="col"><span className="ovw-sr">Open worker page</span></th>
            </tr></thead>
            <tbody>
              {ranked.map((w) => {
                return (
                  <LinkRow key={w.id} to={overview(w.id)} label={`${w.name}: open overview`}>
                    <td><span className="vh-who"><WorkerAvatar worker={WORKER_SLUG[LIVE_ID[w.id] as StudioId]} size="sm" motion="none" className="val-avatar" /><span><b>{w.name}</b></span></span></td>
                    <td className="n"><span className="eco-lb-cap">{hrs(w.hours)}<span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${w.hours / max})` }} /></span></span></td>
                    <td className="n">{v.workerFte[w.id].toFixed(1)}</td>
                    <td className="n">{num(w.artefacts)} <span className="val-muted">{HANDLED_UNIT[w.id] ?? w.meta.artefact.many.toLowerCase()}</span></td>
                    <td className="n">{w.meta.resolutionMin && !NO_MTTR.has(w.id) ? duration(w.meta.resolutionMin.worker) : '–'}</td>
                    <td className="n"><span className="eco-row-cta is-icon" aria-hidden="true"><Icon name="ArrowRight" size="sm" color="currentColor" /></span></td>
                  </LinkRow>
                );
              })}
              <LinkRow to={workerPath('mc', 'overview')} label="Agent Concierge: open overview">
                <td><span className="vh-who"><WorkerAvatar worker={WORKER_SLUG.mc} size="sm" motion="none" className="val-avatar" /><span><b>Agent Concierge</b></span></span></td>
                <td className="n"><span className="eco-lb-cap">{hrs(acHours)}<span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${acHours / max})` }} /></span></span></td>
                <td className="n">{acFte.toFixed(1)}</td>
                <td className="n">{num(acRequests)} <span className="val-muted">requests</span></td>
                <td className="n">–</td>
                <td className="n"><span className="eco-row-cta is-icon" aria-hidden="true"><Icon name="ArrowRight" size="sm" color="currentColor" /></span></td>
              </LinkRow>
              {NOT_ENABLED.map((w) => (
                <LinkRow key={w.id} to={workerPath(w.id, 'overview')} label={`${w.name}: open overview`}>
                  <td><span className="vh-who"><WorkerAvatar worker={WORKER_SLUG[w.id]} size="sm" motion="none" className="val-avatar" /><span><b>{w.name}</b><span className="vh-st is-muted"><i aria-hidden="true" />Not enabled</span></span></span></td>
                  <td className="n">–</td><td className="n">–</td><td className="n">–</td><td className="n">–</td>
                  <td className="n"><span className="eco-row-cta is-icon" aria-hidden="true"><Icon name="ArrowRight" size="sm" color="currentColor" /></span></td>
                </LinkRow>
              ))}
              <tr className="val-total"><th scope="row">Crew</th><td className="n"><b>{hrs(totalHours)}</b></td><td className="n"><b>{(v.fte + acFte).toFixed(1)}</b></td><td className="n"><b>{num(v.workHandled + acRequests)}</b> <span className="val-muted">requests</span></td><td className="n">–</td><td /></tr>
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
