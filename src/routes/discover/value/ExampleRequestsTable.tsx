import { Link } from 'react-router-dom';
import { Card, CardHeader } from '../../../components/ui';
import WorkerLabel, { workerIdByName } from '../../../components/WorkerLabel';
import { money2, num } from '../../../lib/roi/format';
import type { ExampleRequest } from '../../../lib/roi/mock';

/** Conversations and tickets open their record; knowledge-base ids open Knowledge. */
export function recordPath(id: string): string {
  return id.startsWith('KB') ? '/discover/knowledge' : `/discover/conversations/${id.replace(/^#/, '')}`;
}

/** "Concierge → Ticket Resolver": built workers get their icon, everyone else stays text. The arrow stays. */
function Chain({ chain }: { chain: string }) {
  return (
    <span className="val-chain">
      {chain.split(' → ').map((name, i) => {
        const worker = workerIdByName(name);
        return (
          <span key={`${name}.${i}`} className="val-chain-step">
            {i > 0 ? <span aria-hidden="true">→</span> : null}
            {worker ? <WorkerLabel worker={worker}>{name}</WorkerLabel> : name}
          </span>
        );
      })}
    </span>
  );
}

/** A few of the requests behind a number, each with a link to its record. */
export function ExampleRequestsTable({ examples, total }: { examples: ExampleRequest[]; total: number }) {
  return (
    <Card tone="outline" pad="none" className="val-table-card">
      <div className="val-table-head">
        <CardHeader title="Examples" meta={`${examples.length} of ${num(total)}. Each links to the full record.`} />
      </div>
      <div className="val-scroll">
        <table className="val-table">
          <thead>
            <tr>
              <th scope="col">Request</th>
              <th scope="col">Who handled it</th>
              <th scope="col" className="n">Minutes saved</th>
              <th scope="col" className="n">Saved</th>
              <th scope="col"><span className="ovw-sr">Record</span></th>
            </tr>
          </thead>
          <tbody>
            {examples.map((ex) => (
              <tr key={ex.id}>
                <td><span className="val-muted">{ex.id}</span> <b>{ex.title}</b></td>
                <td><Chain chain={ex.chain} /></td>
                <td className="n">{ex.minutes}</td>
                <td className="n">{money2(ex.saved)}</td>
                <td className="n"><Link to={recordPath(ex.id)} aria-label={`Open ${ex.id}: ${ex.title}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
