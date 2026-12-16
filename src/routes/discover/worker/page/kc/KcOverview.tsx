import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge, Segmented } from '../../../../../components/ui';
import { ValueHero } from '../../../../../components/value-hero/ValueHero';
import { useCanViewValue } from '../../../../../lib/roi/access';
import { workerHero } from '../../../../../lib/roi/heroView';
import { PERIOD_KEYS, type PeriodKey } from '../../../../../lib/roi/periods';
import { useAssumptions } from '../../../../../lib/roi/store';
import { improveWorkerKey, openImproveForWorker } from '../../../home/improve';
import { useDiscover } from '../../../DiscoverShell';
import { AssumptionsDialog } from '../../../value/AssumptionsDialog';
import { valuePath } from '../../../value/paths';
import { useValueWorker } from '../../../value/useValue';
import { KcDeflection } from './KcDeflection';
import { KcJobCards } from './KcJobCards';
import { KcPipelineStrip } from './KcPipelineStrip';
import { KcQueue } from './KcQueue';
import { KcRecommendations } from './KcRecommendations';
import { KcTrend } from './KcTrend';
import { useWorkerPage } from '../context';
import { useKc } from './useKc';
import '../../../value/value.css';
import './kc.css';
import './kc-overview.css';

export function KcOverview() {
  const { home } = useDiscover();
  const { state } = useWorkerPage();
  const { kc, dispatch, profile } = useKc(state.period);
  const navigate = useNavigate();
  const { agentId = 'curator' } = useParams();
  const base = `/discover/agents/${agentId}`;
  const canViewValue = useCanViewValue();
  const [explain, setExplain] = useState(false);
  const data = useValueWorker(profile.kind, state.period);
  const { rate } = useAssumptions();
  const improveOpen = openImproveForWorker(home, improveWorkerKey(profile.kind)).length;
  const { periodMeta: meta } = kc;

  return (
    <section className="kc ko" aria-label="Knowledge Curator overview">
      <div className="wp-dbar">
        <div>
          <div className="ko-title">
            <h2>How the knowledge base is doing</h2>
            <Badge variant="outline">{kc.example.label}</Badge>
          </div>
          <p className="wp-d">{meta.label}{meta.comparisonAvailable ? ` · ${meta.compare}` : ''}. {meta.snapshotNote}</p>
        </div>
        <div className="wp-dbar-end">
          {canViewValue ? <Link to={valuePath(state.period, profile.kind)} className="wp-fix-link">See in Value ↗</Link> : null}
          <Segmented
            label="Period"
            value={state.period}
            onChange={(value) => dispatch({ type: 'period', value: value as PeriodKey })}
            options={PERIOD_KEYS.map((period) => ({ id: period, label: `${period} days` }))}
          />
        </div>
      </div>

      <KcPipelineStrip pipeline={kc.pipeline} period={meta} />
      <KcJobCards jobs={kc.jobs} base={base} />
      <KcQueue queue={kc.queue} base={base} />
      <div className="ko-cols">
        <KcDeflection deflection={kc.deflection} />
        <KcTrend trend={kc.trend} windowLabel={meta.ledgerLabel} />
      </div>

      {data ? (
        <ValueHero view={workerHero(data.worker, data.assumptions, data.spendRows)} period={state.period} onExplain={() => setExplain(true)} animate />
      ) : null}
      <AssumptionsDialog open={explain} onOpenChange={setExplain} onSaved={(text) => dispatch({ type: 'toast', text })} />

      <KcRecommendations items={kc.recommendations} rate={rate} improveOpen={improveOpen} onOpenImprove={() => navigate('/discover/improve')} />
    </section>
  );
}
