import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import ValuePage from './ValuePage';
import ValueWorkerPage from './ValueWorkerPage';
import ValueItemPage from './ValueItemPage';
import { isPageWorker } from './ecoData';

/** `/discover/value/:tab` is the build's `/economics/:tab`: a worker id opens that worker's page, anything else the Value page. Query kept. */
function TabRedirect() {
  const { tab } = useParams<{ tab: string }>();
  const { search } = useLocation();
  return <Navigate to={`/discover/value${isPageWorker(tab) ? `/workers/${tab}` : ''}${search}`} replace />;
}

/**
 * Everything under /discover/value, the build's /economics:
 *   /discover/value                         Value (crew)
 *   /discover/value/workers                 goes to the Concierge
 *   /discover/value/workers/:workerId       one worker's value
 *   /discover/value/:tab                    redirects (a worker id goes to workers/:id)
 *   /discover/value/:workerId/:workId       one kind of work (kept from the earlier build)
 */
export default function ValueRoutes() {
  return (
    <Routes>
      <Route index element={<ValuePage />} />
      <Route path="workers" element={<Navigate to="concierge" replace />} />
      <Route path="workers/:workerId" element={<ValueWorkerPage />} />
      <Route path=":tab" element={<TabRedirect />} />
      <Route path=":workerId/:workId" element={<ValueItemPage />} />
      <Route path="*" element={<Navigate to="/discover/value" replace />} />
    </Routes>
  );
}
