import { EmptyState } from '../../../../components/ui/StateViews';
import { workerById, type WorkerId } from '../../../../lib/studio';
import './live.css';

/**
 * A live worker's Performance page. Its metrics are cleared for now: the page is kept so the navigation and the address stay,
 * and the numbers come back here once they are decided.
 */
export function WorkerLivePerformance({ worker }: { worker: WorkerId }) {
  const name = workerById(worker).name;
  return (
    <div className="wlo">
      <EmptyState title="Performance is being rebuilt" body={`The metrics for ${name} will come back to this page. Nothing is lost: they are being decided.`} />
    </div>
  );
}
