import { LiveGate } from '../components/LiveGate';
import { Link, Navigate, useParams } from 'react-router-dom';
import WorkerLabel from '../../../components/WorkerLabel';
import { PERIODS } from '../../../lib/roi/periods';
import { ExampleRequestsTable } from './ExampleRequestsTable';
import { ValueBreadcrumb } from './ValueBreadcrumb';
import { ValueGate } from './ValueGate';
import { ValueHeader } from './ValueHeader';
import { ValueKpis } from './ValueKpis';
import { valuePath } from './paths';
import { usePeriod, useValueItems } from './useValue';
import './value.css';

function ItemContent({ routeId, workId }: { routeId: string; workId: string }) {
  const [period] = usePeriod();
  const data = useValueItems(routeId, workId, period);
  if (!data) return <Navigate to={valuePath(period, routeId)} replace />;
  const { worker, item, examples, assumptions } = data;

  return (
    <div className="val-page">
      <ValueBreadcrumb
        trail={[
          { label: 'Value', to: valuePath(period) },
          { label: worker.name, to: valuePath(period, routeId), worker: worker.id },
          { label: item.name },
        ]}
      />
      <ValueHeader
        title={item.name}
        lede={<><WorkerLabel worker={worker.id}>{worker.name}</WorkerLabel>{` · ${PERIODS[period].label}. The requests behind the number.`}</>}
        actions={
          <Link className="val-back" to={valuePath(period, routeId)}>
            <WorkerLabel worker={worker.id}>{`‹ ${worker.name}`}</WorkerLabel>
          </Link>
        }
      />
      <ValueKpis item={item} rate={assumptions.rate} />
      <ExampleRequestsTable examples={examples} total={item.count} />
    </div>
  );
}

/** The full page, kept for when the SKU brings it back. */
export function ValueItemPageData() {
  const { workerId = '', workId = '' } = useParams<{ workerId: string; workId: string }>();
  return (
    <ValueGate>
      <ItemContent routeId={workerId} workId={workId} />
    </ValueGate>
  );
}

/** Setup says to switch to live; Live shows the page. */
export default function ValueItemPage() {
  return (
    <LiveGate title="Value">
      <ValueItemPageData />
    </LiveGate>
  );
}
