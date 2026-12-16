import type { WorkerId } from '../../../lib/studio';
import { SkuBanner } from '../../../components/ui/SkuBanner';
import { PrototypeWorkerValue } from '../../../prototype';

/** Value's route ids. Agent Concierge's Overview is the Assist page. */
const ROUTE: Partial<Record<WorkerId, string>> = { wc: 'concierge', tr: 'resolver', kc: 'curator', sh: 'software', hh: 'hardware', mc: 'assist' };

/**
 * A live worker's Overview: that worker's Value, on the same page and chart design as the Value section
 * (hero band, charts, tables), without the crew back link or the worker tabs.
 */
export function WorkerOverviewValue({ worker }: { worker: WorkerId }) {
  const routeId = ROUTE[worker];
  if (!routeId) return <SkuBanner />;
  return <PrototypeWorkerValue workerId={routeId} />;
}
