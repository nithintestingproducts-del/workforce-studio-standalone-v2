import { Fragment, useMemo, useState } from 'react';
import { EmptyState, Toast } from '../../../components/ui';
import { useCanViewValue } from '../../../lib/roi/access';
import { crewEconomics } from '../../../lib/economics/engine';
import { useToast } from '../value/useToast';
import { usePeriod, useRangeKey } from '../value/useValue';
import { EconomicsHeader } from './EconomicsHeader';
import { ExecSummaryDialog } from './ExecSummaryDialog';
import { CrewV1 } from './crew/CrewSpec';
import { DrillModal } from './drill/DrillModal';
import '../value/value.css';
import './economics.css';

/**
 * Economics crew page (Phase 1): one page, no tabs. Filters sit in the header; each worker opens its
 * own page (/discover/economics/workers/:id) from the leaderboard or the "View worker details" button.
 */
export default function EconomicsPage() {
  const [period, setPeriod] = usePeriod();
  const rangeKey = useRangeKey();
  const allowed = useCanViewValue();
  const crew = useMemo(() => crewEconomics(period), [period, rangeKey]);
  const [summary, setSummary] = useState(false);
  const toast = useToast();

  if (!allowed) {
    return <EmptyState title="You don't have access to Value" body="Ask an admin to give you access." />;
  }

  return (
    <div className="val-page eco-page">
      <EconomicsHeader
        title="Value"
        sub="How much capacity your Digits created, and where it's coming from."
        period={period} onPeriod={setPeriod}
        onExport={() => setSummary(true)}
      />

      <Fragment key={rangeKey}>
        <CrewV1 period={period} />
      </Fragment>

      <ExecSummaryDialog open={summary} onOpenChange={setSummary} crew={crew} worker={null} period={period}
        onExport={() => { setSummary(false); toast.show('Executive summary PDF is being prepared'); }} />
      <DrillModal />
      <Toast message={toast.message} />
    </div>
  );
}
