import { Badge, Card, CardHeader } from '../../../../../components/ui';
import { plural } from '../kcDerive';
import type { KcDeflectionView } from '../kcTypes';
import './kc-overview.css';

export function KcDeflection({ deflection }: { deflection: KcDeflectionView }) {
  return (
    <Card className="ko-card" aria-labelledby="ko-deflection">
      <CardHeader title={<span id="ko-deflection">Incidents resolved with Knowledge Curator&apos;s knowledge</span>} />
      <div>
        <p className="ko-big">
          <span className="ko-big-n num">{deflection.incidents}</span>
          <Badge tone="info" variant="outline">{deflection.estimate}</Badge>
          {deflection.changeLabel ? (
            <Badge tone={(deflection.changePct ?? 0) >= 0 ? 'success' : 'warning'}>{deflection.changeLabel}</Badge>
          ) : null}
        </p>
        <p className="ko-foot">Based on tickets where AI agents used curated articles. Where available.</p>
      </div>
      <hr className="ko-hr" />
      <dl className="ko-rows">
        <div>
          <dt>Time to trusted knowledge<small>From the first recurring issue to a published article, median</small></dt>
          <dd className="num">{plural(deflection.medianDays, 'day', 'days')}</dd>
        </div>
      </dl>
    </Card>
  );
}
