import { Link } from 'react-router-dom';
import { Card, CardHeader } from '../../../components/ui';
import WorkerLabel from '../../../components/WorkerLabel';
import { money, num } from '../../../lib/roi/format';
import { workerById } from '../../../lib/roi/mock';
import type { PeriodKey } from '../../../lib/roi/periods';
import type { SourceRow } from '../../../lib/roi/value';
import { valuePath } from './paths';

/** The biggest kinds of work across the crew. Each row opens that kind of work. */
export function ValueBySource({ rows, period }: { rows: SourceRow[]; period: PeriodKey }) {
  return (
    <Card aria-label="Where the value came from">
      <CardHeader title="Where the value came from" meta="By kind of work" />
      <ul className="val-rows">
        {rows.map((row) => (
          <li key={`${row.workerId}.${row.id}`}>
            <Link className="val-source" to={valuePath(period, workerById(row.workerId).routeId, row.id)}>
              <span className="val-source-name">
                <b>{row.name}</b>
                <small>
                  <WorkerLabel worker={row.workerId}>{`${row.workerName} ·`}</WorkerLabel>
                  {`${num(row.count)} ${row.unit}`}
                </small>
              </span>
              <span className="val-bar" aria-hidden="true">
                <i style={{ transform: `scaleX(${row.widthPct / 100})` }} />
              </span>
              <span className="val-source-num">
                <b>{num(row.hours)} hrs</b>
                <small>{money(row.saved)}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
