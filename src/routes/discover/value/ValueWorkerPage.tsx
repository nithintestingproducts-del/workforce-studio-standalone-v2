import { LiveGate } from '../components/LiveGate';
import { useParams } from 'react-router-dom';
import { ValueGate } from './ValueGate';
import { WorkerLive } from './ValueLive';

/** One worker's Value, rebuilt from the deployed prototype. */
export function ValueWorkerPageData() {
  const { workerId = '' } = useParams<{ workerId: string }>();
  return (
    <ValueGate>
      <WorkerLive routeId={workerId} />
    </ValueGate>
  );
}

/** Setup says to switch to live; Live shows the page. */
export default function ValueWorkerPage() {
  return (
    <LiveGate title="Value">
      <ValueWorkerPageData />
    </LiveGate>
  );
}
