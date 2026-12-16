import { Card, CardHeader, EmptyState, StatTile } from '../../../../../components/ui';
import { KC_STATUS_LABEL } from '../kcDerive';
import type { KcPeriodMeta, KcPipelineView } from '../kcTypes';
import './kc-overview.css';

/** Where the found proposals ended up. Always adds up to `found`. */
function segments(p: KcPipelineView) {
  return [
    { id: 'published', label: KC_STATUS_LABEL.published, n: p.published },
    { id: 'accepted', label: KC_STATUS_LABEL.accepted, n: p.acceptedWaiting },
    { id: 'waiting', label: KC_STATUS_LABEL.waiting, n: p.waiting },
    { id: 'dismissed', label: KC_STATUS_LABEL.dismissed, n: p.rejected },
  ];
}

export function KcPipelineStrip({ pipeline, period }: { pipeline: KcPipelineView; period: KcPeriodMeta }) {
  const parts = segments(pipeline);
  return (
    <Card className="ko-card" aria-labelledby="ko-pipeline">
      <CardHeader title={<span id="ko-pipeline">From found to published</span>} meta={period.label} />
      <div className="ko-tiles">
        {pipeline.stats.map((stat) => (
          <StatTile
            key={stat.id}
            label={stat.label}
            value={stat.value}
            note={stat.sub}
            tone={stat.id === 'waiting' && stat.value > 0 ? 'warning' : undefined}
          />
        ))}
      </div>
      {pipeline.found > 0 ? (
        <div className="ko-flow" aria-hidden="true">
          <div className="ko-flow-bar">
            {parts.filter((part) => part.n > 0).map((part) => (
              <i key={part.id} className={`ko-c-${part.id}`} style={{ flexGrow: part.n }} />
            ))}
          </div>
          <ul className="ko-flow-legend">
            {parts.map((part) => (
              <li key={part.id}><i className={`ko-c-${part.id}`} />{part.label} <span className="num">{part.n}</span></li>
            ))}
          </ul>
        </div>
      ) : (
        <EmptyState compact title="Nothing found in this period" body="Proposals appear here after Knowledge Curator reads your tickets and articles." />
      )}
    </Card>
  );
}
