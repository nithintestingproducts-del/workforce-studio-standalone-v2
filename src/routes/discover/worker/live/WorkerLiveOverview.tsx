import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { InsightPage } from '../../improve/InsightPage';
import { insightById } from '../../improve/logic';
import { workerById, workerPath, type WorkerId } from '../../../../lib/studio';
import { Badge } from '../../../../components/ui';
import { useScenario } from '../../demo/scenario';
import { periodKeyOf, type EcoPeriod } from '../../value/ecoData';
import { PeriodControl, useEcoPeriod } from '../../value/EcoHeader';
import '../../value/eco.css';
import { clockText, monitorUrl } from '../../monitor/shared';
import { useImproveStore } from '../../improve/store';
import { VALUE_ID, statusNow, valueSummary } from './data';
import { WorkerHelp } from '../../rollout/WorkerSetupOverview';
import { InsightsFinderLive } from './InsightsFinderLive';
import { Overview9 } from './overview9/Overview9';
import { overview9 } from './overview9/data9';
import './live.css';

/**
 * One live worker's Overview: the same four cards for every worker (Time given back, Who did the work, Level up, Where it went),
 * each filled from Value, Monitor and Improve and linking to the full page. Freshworker is not measured by those pages yet, so its
 * numbers are examples.
 */

export function WorkerLiveOverview({ worker }: { worker: WorkerId }) {
  const [period, setPeriod, setRange] = useEcoPeriod();
  const [params, setParams] = useSearchParams();
  const key = periodKeyOf(period);
  const scn = useScenario();
  const { recordOf } = useImproveStore();

  // Monitor reads the same `period` from the URL, and starts at 30 days without it. Writing Value's default keeps both on one period.
  const hasPeriod = params.has('period');
  useEffect(() => { if (!hasPeriod && VALUE_ID[worker]) setPeriod(period); }, [hasPeriod, period, setPeriod, worker]);

  const data = useMemo(
    () => overview9({ worker, period, scn, statusOf: (id) => recordOf(id).status }),
    [worker, period, key, scn], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const value = useMemo(() => valueSummary(worker, period, scn), [worker, period, key, scn]); // eslint-disable-line react-hooks/exhaustive-deps
  const status = statusNow(worker, scn);
  // The numbers run at least 30 minutes behind, so the page says when they were last updated.
  const asOf = clockText(new Date(Math.floor((Date.now() - 30 * 6e4) / 3e5) * 3e5));
  const name = workerById(worker).name;
  const q = period === 'custom' ? '' : `?period=${period}`;
  const performance = worker === 'kc' ? `${monitorUrl.worker('kc')}?kind=knowledge${period === 'custom' ? '' : `&period=${period}`}` : `${workerPath(worker, 'performance')}${q}`;

  // A fix opens on this page, inside the worker: ?insight=<id> swaps the Overview for that one fix, with Back to return.
  const insight = insightById(params.get('insight') ?? '');
  const openInsight = (id: string) => { setParams((p) => { const n = new URLSearchParams(p); n.set('insight', id); return n; }); window.scrollTo({ top: 0 }); };
  const closeInsight = () => setParams((p) => { const n = new URLSearchParams(p); n.delete('insight'); return n; });
  if (insight) {
    return (
      <div className="wlo">
        <InsightPage key={insight.id} insight={insight} back={{ label: 'Back', onClick: closeInsight }} />
      </div>
    );
  }

  // Insights Finder shows no numbers: its Live status and one card that points to where the insights are.
  if (worker === 'if') {
    return (
      <div className="wlo">
        <section className="wlo-strip" aria-label={`${name} status`}>
          <p className="wlo-strip-status">
            <Badge tone={status?.tone === 'bad' ? 'danger' : status?.tone === 'warn' ? 'warning' : 'success'} dot className="wlo-live">Live</Badge>{status || value?.liveSince ? <span>{status ? status.label.toLowerCase() : ''}{value?.liveSince ? `${status ? ' · ' : ''}Since ${value.liveSince}` : ''}</span> : null}
          </p>
        </section>
        <InsightsFinderLive />
      </div>
    );
  }

  return (
    <div className="wlo">
      <section className="wlo-strip" aria-label={`${name} status`}>
        <PeriodControl value={period} onChange={(next: EcoPeriod) => setPeriod(next)} onRange={setRange} />
        <p className="wlo-strip-status">
          <span className="wlo-asof">Last updated at {asOf} · Data is 30 minutes delayed</span>
        </p>
      </section>
      {/* Knowledge Curator has the same overview as every other worker: its own figures (drafted, published, used in tickets, article statistics). */}
      <Overview9 data={data} links={{ performance, monitor: monitorUrl.worker(worker), improve: '/discover/improve' }} onOpenInsight={openInsight} />
      <WorkerHelp worker={worker} />
    </div>
  );
}
