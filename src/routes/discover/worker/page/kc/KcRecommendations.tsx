import { Link } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import { Card, EmptyState } from '../../../../../components/ui';
import { money } from '../../../../../lib/roi/format';
import { workerPath } from '../../../../../lib/studio';
import { RANK_SPARK, suggestionAreaIcon, suggestionLead } from '../suggestionsVisual';
import type { KcRecommendationKind, KcRecommendationView } from '../kcTypes';
import './kc-overview.css';

const KIND_LABEL: Record<KcRecommendationView['kind'], string> = {
  Edit: 'Update an article', Create: 'Write a new article', Conflict: 'Resolve a conflict',
};

function actionLabel(action?: KcRecommendationKind) {
  return `${action ?? 'Do it'} in Recommendations`;
}

/** Top three fixes, fed from Knowledge Curator data. */
export function KcRecommendations({
  items, rate, improveOpen, onOpenImprove,
}: { items: KcRecommendationView[]; rate: number; improveOpen: number; onOpenImprove: () => void }) {
  const hours = items.reduce((sum, item) => sum + (item.impactHrsPerMonth ?? 0), 0);
  return (
    <section className="ko-recs" aria-labelledby="ko-recs">
      <div className="wp-fix-head">
        <div>
          <h3 id="ko-recs">Recommended fixes</h3>
          <p className="wp-d">{items.length > 0 ? suggestionLead(items.length, hours) : 'Nothing to fix right now.'}</p>
        </div>
        <Link to={workerPath('kc', 'improve')} className="wp-fix-link">
          {improveOpen > 0 ? `View in Recommendations (${improveOpen}) ↗` : 'View in Recommendations ↗'}
        </Link>
      </div>
      {items.length === 0 ? (
        <EmptyState title="No recommendations yet" body="Recommendations appear when Knowledge Curator spots a recurring issue with no good article." />
      ) : (
        <div className="wp-helps">
          {items.map((item, index) => (
            <Card key={item.id} pad="none" className="wp-hp">
              <div className="wp-hp-mark" aria-hidden="true">
                <img src={RANK_SPARK[Math.min(index, RANK_SPARK.length - 1)]} alt="" width={20} height={20} />
                <span className="wp-hp-rank">{index + 1}</span>
              </div>
              <div className="l">
                <div className="wp-eyebrow wp-eyebrow-icon">
                  <Icon name={suggestionAreaIcon('Knowledge')} size="sm" color="var(--color-icon-secondary)" />
                  {KIND_LABEL[item.kind]}
                </div>
                <b>{item.title}</b>
                <p>{item.reason}</p>
                <div className="wp-hpf">
                  {item.impactHrsPerMonth !== undefined ? (
                    <span className="wp-gn">+{item.impactHrsPerMonth} hrs a month · {money(item.impactHrsPerMonth * rate)}</span>
                  ) : null}
                  <span className="wp-d">Seen in {item.citationsLabel}</span>
                </div>
              </div>
              <TextButton variant="primary" size="default" type="button" onClick={onOpenImprove}>{actionLabel(item.action)}</TextButton>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
