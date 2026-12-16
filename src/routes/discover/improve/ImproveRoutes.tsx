import { Navigate, Route, Routes } from 'react-router-dom';
import { LiveGate } from '../components/LiveGate';
import ImproveHome from './ImproveHome';
import InsightRoute from './InsightPage';

/**
 * Everything under /discover/improve: the list of fixes and one page per fix (/discover/improve/:id), ported from the product-full build.
 * Like Monitor and Value, it has nothing to show until the Studio is live: in Setup it says so.
 */
export default function ImproveRoutes() {
  return (
    <LiveGate title="Improve">
      <Routes>
        <Route index element={<ImproveHome />} />
        <Route path=":id" element={<InsightRoute />} />
        <Route path="*" element={<Navigate to="/discover/improve" replace />} />
      </Routes>
    </LiveGate>
  );
}
