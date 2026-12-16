import { Card, CardHeader } from '../../../components/ui';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { HUMAN_MIN } from '../../../lib/roi/config';
import { money, money2 } from '../../../lib/roi/format';
import type { SpendView } from '../../../lib/roi/value';

/** Where the money went: one stacked bar, one line per charge, and the cost of a request done by hand. */
export function SpendBreakdown({ spend, rate }: { spend: SpendView; rate: number }) {
  return (
    <Card aria-label="Where the spend goes">
      <CardHeader title="Where the spend goes" meta={`${money(spend.total)} in total`} />
      <div className="val-stack" aria-hidden="true">
        {spend.stack.map((seg) => (
          <i key={seg.workerId} className={`is-${seg.workerId}`} style={{ width: `${seg.widthPct}%` }} />
        ))}
      </div>
      <ul className="val-spend-rows">
        {spend.rows.map((row) => (
          <li key={row.id}>
            <WorkerAvatar worker={row.workerId} size="sm" className={`val-spend-icon is-${row.workerId}`} />
            <span className="val-spend-label">
              <b>{row.workerName}</b>
              <small>{row.label}</small>
            </span>
            <b>{money(row.amount)}</b>
          </li>
        ))}
      </ul>
      <div className="val-unit-costs">
        <div>
          <small>Your team, per request</small>
          <b>{money2(spend.teamPerRequest)}</b>
        </div>
        <div>
          <small>Crew, per request handled</small>
          <b className="is-gain">{money2(spend.crewPerRequest)}</b>
        </div>
      </div>
      <p className="val-muted val-small">
        Usage lines appear here if your plan includes them. Your team’s cost is {HUMAN_MIN} minutes at {money(rate)} an hour.
      </p>
    </Card>
  );
}
