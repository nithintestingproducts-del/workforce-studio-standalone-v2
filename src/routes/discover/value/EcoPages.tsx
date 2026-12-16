import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useScenario } from '../demo/scenario';
import { Icon } from '@freshworks/dew-components';
import { Tabs, Toast } from '../../../components/ui';
import WorkerAvatar from '../../../components/WorkerAvatar';
import {
  PERIOD_META, TAB_SHORT, signedPct, WORKER_PAGE_IDS, crewValue, crewView, ecoPath, fmt, isPageWorker, periodKeyOf, workerPage,
} from './ecoData';
import { EcoHeader, ExecSummary, useEcoPeriod, useEcoToast } from './EcoHeader';
import { DrillDialog } from './EcoDrill';
import { EcoHeroBand, EcoWorkerBody } from './EcoWorkerParts';
import {
  CapacityInfo, FteBadge, CapacityOverTime, Kpi, Leaderboard, MttrTile, Requesters, WorkByChannel, WorkByTopics, WorkHandledTile,
} from './EcoParts';
import './value.css';
import './eco.css';

const EXPORT_MESSAGE = 'Executive summary PDF is being prepared';

/** Value: capacity created, work handled, MTTR, the worker leaderboard, topics, time, channels and requesters. */
export function EcoCrewPage() {
  const [period, setPeriod, setRange] = useEcoPeriod();
  const key = periodKeyOf(period);
  const [exporting, setExporting] = useState(false);
  const toast = useEcoToast();
  const scn = useScenario();
  const v = useMemo(() => crewView(period, scn), [period, key, scn]); // eslint-disable-line react-hooks/exhaustive-deps
  const compare = PERIOD_META[period].compare;
  return (
    <div className="val-page eco-page">
      <EcoHeader title="Value" sub="See what is holding your Digits back, why, and fix it." period={period} onPeriod={setPeriod} onRange={setRange} onExport={() => setExporting(true)} />
      <div className="eco-tab" key={key}>
        <div className="eco-kpis is-v1">
          <Kpi tone="hero" label="Capacity created" value={fmt(v.crew.hours)} unit="hrs" delta={`${signedPct(v.crew.deltaPct)} ${compare}`} action={<CapacityInfo />}>
            <FteBadge fte={v.fte} />
          </Kpi>
          <WorkHandledTile v={v} />
          <MttrTile v={v} />
        </div>
        <Leaderboard v={v} period={period} />
        <WorkByTopics v={v} />
        <div className="eco-cols">
          <CapacityOverTime v={v} period={period} />
          <WorkByChannel v={v} />
        </div>
        <Requesters v={v} />
      </div>
      <ExecSummary
        open={exporting} onOpenChange={setExporting} crew={v.crew} worker={null} period={period}
        onExport={() => { setExporting(false); toast.show(EXPORT_MESSAGE); }}
      />
      <DrillDialog period={period} scn={scn} />
      <Toast message={toast.message} />
    </div>
  );
}

/** One digital worker's value: the hero band, then every block the build shows for that worker. */
export function EcoWorkerPage() {
  const { workerId } = useParams<{ workerId: string }>();
  const [period, setPeriod, setRange] = useEcoPeriod();
  const key = periodKeyOf(period);
  const [exporting, setExporting] = useState(false);
  const toast = useEcoToast();
  const scn = useScenario();
  const crew = useMemo(() => crewValue(period, scn), [period, key, scn]); // eslint-disable-line react-hooks/exhaustive-deps
  const pages = useMemo(() => WORKER_PAGE_IDS.map((id) => workerPage(id, period, scn)), [period, key, scn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!isPageWorker(workerId)) return <Navigate to={ecoPath('concierge', period)} replace />;
  const f = pages.find((p) => p.id === workerId)!;
  const worker = f.engineId ? crew.workers.find((w) => w.id === f.engineId) ?? null : null;

  return (
    <div className="val-page eco-page is-crew1">
      <EcoHeader
        crumb={<Link className="eco-back" to={ecoPath('crew', period)}><Icon name="ArrowLeft" size="sm" color="currentColor" />Back to Value</Link>}
        title="Worker value" sub="What each digital worker took off your team, and how." period={period} onPeriod={setPeriod} onRange={setRange}
        showChannel={false} onExport={worker ? () => setExporting(true) : undefined}
      />
      <Tabs
        label="Digital workers" className="eco-wtabs" value={f.id}
        items={pages.map((p) => ({
          id: p.id, to: ecoPath(p.id, period),
          label: <span className="eco-wtab" title={p.name}><WorkerAvatar worker={p.id} size="sm" motion="none" />{TAB_SHORT[p.id]}{p.hours !== undefined ? <small className="eco-wtab-h">{fmt(p.hours)} h</small> : null}</span>,
        }))}
      />
      <EcoHeroBand f={f} period={period} />
      <EcoWorkerBody f={f} />
      <ExecSummary
        open={exporting} onOpenChange={setExporting} crew={crew} worker={worker} period={period}
        onExport={() => { setExporting(false); toast.show(EXPORT_MESSAGE); }}
      />
      <DrillDialog period={period} scn={scn} />
      <Toast message={toast.message} />
    </div>
  );
}
