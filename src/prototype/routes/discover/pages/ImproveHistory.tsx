import { Link } from 'react-router-dom';
import { Badge } from '../../../../components/ui/Badge';
import { range } from '../improve/workflows/data';
import { fteOf } from '../../../../routes/discover/improve/fte';
import { Pill, type Item } from '../improve/workflows/shared';
import { dateLabel, runs } from '../improve/workflows/store';

/** Every weekly run on a timeline, newest first. Title and state, nothing else. */
export function History({ all }: { all: Item[] }) {
  return (
    <ol className="wfi-timeline" aria-label="Weekly runs">
      {runs().map((run, index) => (
        <li key={run.daysAgo} className={`wfi-run${run.found.length ? '' : ' is-quiet'}`}>
          <span className="wfi-run-dot" aria-hidden="true" />
          <div className="wfi-run-head">
            <b>{dateLabel(run.at)}</b>
            <span className="wfi-muted">
              {run.found.length ? `${run.found.length} found` : 'Nothing new'}
              {index === 0 ? ' · latest' : ''}
            </span>
          </div>
          {run.found.length ? (
            <ul className="wfi-run-list">
              {run.found.map((found) => {
                const item = all.find((entry) => entry.insight.id === found.id)!;
                return (
                  <li key={found.id}>
                    <Link to={`/discover/improve/${found.id}`} className="wfi-run-item">
                      <b>{found.title}</b>
                      <span className="wfi-muted num">{range(fteOf(found), 1)} FTE</span>
                      {item.stage === 'open' ? <Badge tone="neutral" dot>Expired</Badge> : <Pill stage={item.stage} unread={item.unread} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}


