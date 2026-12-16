import { useNavigate, useParams } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../../../components/ui';
import { kcInsights } from './kcInsightItems';
import './kc.css';
import './kc-overview.css';
import { useKc } from './useKc';

/**
 * Knowledge Curator's Overview, once it is live: a short summary of what is waiting, and a button that leads to Recommendations,
 * where the detail lives. The full set of charts is not shown here.
 */
export function KcOverviewSummary() {
  const { kc } = useKc();
  const { agentId = 'curator' } = useParams();
  const navigate = useNavigate();
  const open = kcInsights(kc).filter(({ item }) => !item.done);
  const top = [...open].sort((a, b) => b.item.hours - a.item.hours)[0];
  const hours = open.reduce((sum, { item }) => sum + item.hours, 0);
  return (
    <section className="kc ko" aria-labelledby="kc-sum-h">
      <div className="ko-title">
        <h2 id="kc-sum-h">What is waiting for you</h2>
        <Badge variant="outline">{kc.example.label}</Badge>
      </div>
      <dl className="kc-sum">
        <div><dt>Waiting for you</dt><dd>{kc.queue.waiting}</dd></div>
        <div><dt>Removed within 7 days</dt><dd>{kc.queue.expiringSoon}</dd></div>
        <div><dt>Worth about</dt><dd>{hours} hrs a month</dd></div>
      </dl>
      {top ? <p className="kc-sum-top"><b>Start with:</b> {top.item.cardTitle}</p> : <p className="kc-sum-top">Nothing waiting. Your knowledge base is in good shape.</p>}
      <div className="kc-sum-cta"><TextButton variant="primary" type="button" suffixIcon="ArrowRight" onClick={() => navigate(`/discover/agents/${agentId}/improve`)}>View recommendations</TextButton></div>
    </section>
  );
}
