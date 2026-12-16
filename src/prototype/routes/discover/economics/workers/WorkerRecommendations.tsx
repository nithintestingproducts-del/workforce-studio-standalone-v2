import { Icon } from '@freshworks/dew-components';
import { Link } from 'react-router-dom';
import { Card, CardHeader } from '../../../../components/ui';
import { InsightRow, suppliedBy } from '../../improve/insights/InsightRow';
import { fte } from '../../improve/insights/data';
import { FixIcon } from '../../improve/insights/FixIcon';
import { FIX_LABEL, METAS, opportunity, restore, useImprove } from '../../improve/insights/prd';
import '../../../onboarding/shell/shell.css';
import '../../improve/insights/insights.css';
import '../../improve/insights/prd.css';

/** A worker's page id, as the Improve cards name their worker. */
const KEY: Record<string, string> = { concierge: 'conc', resolver: 'tr', curator: 'kc', software: 'software', hardware: 'hardware', assist: 'assist' };
const SHOWN = 2;

/**
 * The top Improve fixes for one worker, in a card of their own: the same rows as the Improve page, cut down to the icon, the fix
 * and what it saves, and at most two. Nothing is shown when the worker has no new fix waiting.
 */
export function WorkerRecommendations({ workerId, variant = 'card' }: { workerId: string; variant?: 'card' | 'list' }) {
  const { recordOf } = useImprove();
  const mine = METAS
    .filter((m) => m.insight.worker === 'aa' && recordOf(m.insight.id).status === 'new' && suppliedBy(m.insight.id) === KEY[workerId])
    .sort((a, b) => b.ice - a.ice);
  if (!mine.length) return null;
  if (variant === 'list') {
    return (
      <Card className="wcv-recs" aria-label="Recommendations">
        <div className="wcv-recs-head">
          <h3>Recommendations<span className="wcv-recs-count">{mine.length}</span></h3>
          <Link to="/discover/improve" className="wcv-recs-link">{mine.length > SHOWN ? `View all ${mine.length} in Improve` : 'View in Improve'} ↗</Link>
        </div>
        <ul>
          {mine.slice(0, SHOWN).map(({ insight, fixType }) => {
            const gain = opportunity(insight);
            return (
              <li key={insight.id}>
                <Link to={`/discover/improve/${insight.id}`} className="wcv-rec">
                  <span className="wcv-rec-tile" title={FIX_LABEL[fixType]}><FixIcon type={fixType} /></span>
                  <span className="wcv-rec-title">{insight.fix}</span>
                  <span className="wcv-rec-pill"><b>{fte(gain.fte)} FTE saved</b> · {gain.agentHours.toLocaleString('en-US')} hrs a month</span>
                  <span className="wcv-rec-chev" aria-hidden="true"><Icon name="ChevronRight" size="sm" color="currentColor" /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
    );
  }
  return (
    <Card className="eco-panel is-wide eco-recs-card dsc-im4" aria-label="Recommendations">
      <CardHeader title="Recommendations"
        actions={<Link to="/discover/improve" className="eco-recs-link">{mine.length > SHOWN ? `View all ${mine.length} in Improve` : 'View in Improve'} ↗</Link>} />
      <ul className="dsc-im4-list">
        {mine.slice(0, SHOWN).map((meta) => (
          <InsightRow key={meta.insight.id} meta={meta} acted={recordOf(meta.insight.id)} onRestore={() => restore(meta.insight.id)} compact />
        ))}
      </ul>
    </Card>
  );
}
