import { Fragment, useMemo, useState } from 'react';
import { EmptyState, Toast } from '../../../../components/ui';
import { useCanViewValue } from '../../../../lib/roi/access';
import { crewEconomics } from '../../../../lib/economics/engine';
import { useToast } from '../../value/useToast';
import { usePeriod, useRangeKey } from '../../value/useValue';
import { EconomicsHeader } from '../EconomicsHeader';
import { ExecSummaryDialog } from '../ExecSummaryDialog';
import { CrewV1 } from '../crew/CrewSpec';
import { DrillModal } from '../drill/DrillModal';
import { HomeLeaderboard } from './HomeParts';
import { AGENT_CONCIERGE_SHARE, CapacityTile } from './CapacityTile';
import { MttrTile } from './MttrTile';
import { ValueScenarioSwitcher } from './ValueScenarioSwitcher';
import '../../value/value.css';
import '../economics.css';

/**
 * Value as the landing page. The Value page as it was, with one change: a Workers table that merges name and status. Live, Quality and Improve are not repeated here.
 */
export default function ValueHome() {
  const [period, setPeriod] = usePeriod();
  const rangeKey = useRangeKey();
  const allowed = useCanViewValue();
  const crew = useMemo(() => crewEconomics(period), [period, rangeKey]);
  const [summary, setSummary] = useState(false);
  const toast = useToast();

  if (!allowed) return <EmptyState title="You don't have access to Value" body="Ask an admin to give you access." />;

  return (
    <div className="val-page eco-page is-home">
      <EconomicsHeader title="Value" sub="How much capacity your Digits created, and where it's coming from."
        period={period} onPeriod={setPeriod} onExport={() => setSummary(true)} />
      <Fragment key={rangeKey}>
        <CrewV1 period={period} requesters={false} capacity={(v) => <CapacityTile v={v} />} mttr={(v) => <MttrTile v={v} />} ambient={{ id: 'mc', name: 'Agent Concierge', share: AGENT_CONCIERGE_SHARE }} leaderboard={(v) => <HomeLeaderboard v={v} period={period} />} />
      </Fragment>
      <ExecSummaryDialog open={summary} onOpenChange={setSummary} crew={crew} worker={null} period={period}
        onExport={() => { setSummary(false); toast.show('Executive summary PDF is being prepared'); }} />
      <DrillModal />
      <Toast message={toast.message} />
      <ValueScenarioSwitcher />
    </div>
  );
}
