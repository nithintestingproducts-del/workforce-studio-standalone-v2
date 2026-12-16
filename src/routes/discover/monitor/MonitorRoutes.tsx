import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import MonitorPage from '../pages/MonitorPage';
import { LiveGate } from '../components/LiveGate';
import { MonitorDrawers } from './detail/Drawers';
import Explore from './detail/Explore';
import { IntakePage, JobPage, JobsPage, PathPage, QuestionsPage, WorkerPage } from './detail/pages';
import Rubrics from './detail/Rubrics';
import { MonitorUiProvider } from './detail/store';
import './detail/detail.css';

/**
 * Frame for the inner pages: toasts, plus the drawers the URL opens on them (ticket `tk`, why `why`, rubric category `rc`).
 * The Monitor page itself (index and live) is outside it, so it keeps its own drawers.
 */
function InnerLayout() {
  // Like the Monitor page itself, the inner pages have nothing to show until the Studio is live: in Setup they say so.
  return (
    <LiveGate title="Monitor">
      <MonitorUiProvider>
        <div className="mdt mdt-root">
          <Outlet />
        </div>
        <MonitorDrawers />
      </MonitorUiProvider>
    </LiveGate>
  );
}

/**
 * Everything under /discover/monitor: the Monitor page and its inner pages (explore, rubrics, worker, job, path, intake,
 * jobs, questions), ported from the product-full build.
 */
export default function MonitorRoutes() {
  return (
    <Routes>
      <Route index element={<MonitorPage />} />
      <Route path="live" element={<MonitorPage />} />
      <Route path="live/*" element={<Navigate to="/discover/monitor/live" replace />} />
      <Route element={<InnerLayout />}>
        <Route path="explore/:type/:path" element={<Explore />} />
        <Route path="rubrics" element={<Rubrics />} />
        <Route path="worker/:id" element={<WorkerPage />} />
        <Route path="job/:id" element={<JobPage />} />
        <Route path="path/:id" element={<PathPage />} />
        <Route path="intake" element={<IntakePage />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="questions" element={<QuestionsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/discover/monitor" replace />} />
    </Routes>
  );
}
