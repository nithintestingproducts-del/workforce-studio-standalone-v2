import { Link } from 'react-router-dom';
import { useAssumptions } from '../../../lib/roi/store';
import MetricCards from '../components/MetricCards';
import PerformancePanel from '../components/PerformancePanel';
import RecommendedFixes from '../components/RecommendedFixes';
import HelpResources from '../components/HelpResources';
import LiveActivity from '../components/LiveActivity';
import type { WorkerPage } from './data';
import { overviewWithValue } from './overviewVisual';

function NotStartedOverview({ page }: { page: WorkerPage }) {
  const ns = page.notStarted!;
  return (
    <div className="dsc-worker-not-started dsc-page-intro">
      <p className="dsc-page-kicker is-label">Overview</p>
      <p className="dsc-page-lede dsc-worker-role">{page.roleLine}</p>
      <div className="dsc-worker-estimate">
        <span className="dsc-worker-estimate-label">Projected once live</span>
        <strong>{ns.projectedFte}</strong>
        <p>{ns.projectedNote}</p>
      </div>
      <Link to="/discover/roster" className="dsc-worker-start-cta">
        {ns.startLabel}
      </Link>
    </div>
  );
}

export default function WorkerOverview({ page }: { page: WorkerPage }) {
  const assumptions = useAssumptions();
  const base = page.overviewVisual;
  const visual = base && overviewWithValue(base, page.id, assumptions);

  if (!visual) {
    return page.notStarted ? <NotStartedOverview page={page} /> : null;
  }

  const hypothetical = visual.dataMode === 'hypothetical';

  return (
    <div className="dsc-worker-overview">
      {hypothetical ? (
        <aside className="dsc-overview-hyp-banner" role="status">
          <strong>Illustrative simulation</strong>, {page.name} has not started. Numbers below
          are not measured telemetry.
        </aside>
      ) : null}

      {visual.metrics.length > 0 ? <MetricCards metrics={visual.metrics} /> : null}


      <div className="dsc-overview-split">
        <PerformancePanel data={visual.performance} hypothetical={hypothetical} />
        <RecommendedFixes
          fixes={visual.recommendedFixes}
          total={visual.fixTotal}
          platformNote={visual.platformNote}
        />
      </div>

      <LiveActivity page={page} funnel={visual.performance.funnel} />

      <HelpResources resources={visual.helpResources} />
    </div>
  );
}
