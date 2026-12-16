import { Link } from 'react-router-dom';
import { Badge, Card, CardHeader, EmptyState } from '../../../../../components/ui';
import type { KcQueueView } from '../kcTypes';
import './kc-overview.css';

export function KcQueue({ queue, base }: { queue: KcQueueView; base: string }) {
  const shown = queue.dismissed.filter((row) => row.count > 0);
  const max = Math.max(1, ...shown.map((row) => row.count));
  return (
    <Card className="ko-card" aria-labelledby="ko-queue">
      <CardHeader title={<span id="ko-queue">Review queue</span>} meta={`Proposals expire after ${queue.slaDays} days`} />
      {queue.waiting > 0 ? (
        <div>
          <p className="ko-big"><span className="ko-big-n num">{queue.waiting}</span><span className="ko-big-u">waiting for you</span></p>
          <Link to={`${base}/logs`} className="ko-cta">Review {queue.waiting} waiting</Link>
        </div>
      ) : (
        <EmptyState compact title="Nothing is waiting for you" body="New proposals show up here when Knowledge Curator has something to review." />
      )}
      <dl className="ko-rows">
        <div>
          <dt>Expire within 7 days</dt>
          <dd className={queue.expiringSoon > 0 ? 'is-warn' : undefined}>
            <span className="num">{queue.expiringSoon}</span>
            {queue.expiringSoon > 0 ? <Badge tone="warning">Review soon</Badge> : null}
          </dd>
        </div>
        <div><dt>Adoption<small>{queue.adoptionLabel}</small></dt><dd className="num">{queue.adoptionPct}%</dd></div>
        <div><dt>Proposal SLA</dt><dd><span className="num">{queue.slaDays}</span> days</dd></div>
      </dl>
      <hr className="ko-hr" />
      <p className="ko-sub" id="ko-dismissed">Why drafts were dismissed</p>
      {shown.length === 0 ? (
        <EmptyState compact title="No drafts dismissed" body="When you dismiss a draft, the reason shows up here." />
      ) : (
        <ul className="ko-bars" aria-labelledby="ko-dismissed">
          {shown.map((row) => (
            <li key={row.reason} className="ko-bar-row">
              <div className="ko-bar-top"><span>{row.reason}</span><span className="num">{row.count}</span></div>
              <div className="ko-track" aria-hidden="true"><i className="ko-c-dismissed" style={{ width: `${(row.count / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
