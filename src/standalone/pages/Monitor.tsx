import { useEffect, useRef, type ReactNode } from 'react';
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  UNSAFE_LocationContext,
  UNSAFE_RouteContext,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import MonitorPage from '../../routes/discover/pages/MonitorPage';
import {
  PrototypeLayout,
  PrototypeMonitorGuard as Guard,
  PrototypeMonitorBriefing,
  PrototypeMonitorHome,
  PrototypeMonitorExplore,
  PrototypeMonitorLivePulse,
  PrototypeMonitorRubrics,
  PrototypeMonitorOverview as Perf,
} from '../../prototype';
import '../../routes/discover/proto-dew.css';

/**
 * Monitor is Workforce Studio's own Monitor, unchanged: the same pages and the same route tree as /discover/monitor in App.tsx.
 * Those pages link to /discover/monitor/... by absolute path, so they run in their own in-memory router here,
 * and every move inside it is mirrored to /standalone/monitor/... in the standalone address bar.
 */
const OUTER = '/standalone/monitor';
const INNER = '/discover/monitor';

const toInner = (path: string, search = '') => INNER + path.slice(OUTER.length) + search;
const toOuter = (path: string, search = '') => OUTER + path.slice(INNER.length) + search;

/** Where a link out of Monitor lands in the standalone app (Studio's other pages are not part of it). */
function leave(path: string) {
  if (/^\/discover\/(agents|roster)/.test(path)) return '/standalone/digits';
  if (/^\/discover\/(studio-settings|ai-preferences)/.test(path)) return '/standalone/admin';
  return '/standalone/home';
}

function Bridge({ outerPath, outerSearch, go }: { outerPath: string; outerSearch: string; go: (to: string) => void }) {
  const loc = useLocation();
  const navigate = useNavigate();
  const last = useRef(loc.pathname + loc.search);
  // Inner moves update the standalone address; a link out of Monitor goes to the standalone page that stands for it.
  useEffect(() => {
    const here = loc.pathname + loc.search;
    last.current = here;
    if (!loc.pathname.startsWith(INNER)) return go(leave(loc.pathname));
    const outer = toOuter(loc.pathname, loc.search);
    if (outer !== outerPath + outerSearch) go(outer);
  }, [loc.pathname, loc.search]); // eslint-disable-line react-hooks/exhaustive-deps
  // The standalone nav (or Back) can move Monitor too.
  useEffect(() => {
    const want = toInner(outerPath, outerSearch);
    if (want !== last.current) navigate(want, { replace: true });
  }, [outerPath, outerSearch]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Lets an inner router run inside the standalone one (React Router refuses a router nested in another otherwise). */
function Detached({ children }: { children: ReactNode }) {
  return (
    <UNSAFE_LocationContext.Provider value={null as never}>
      <UNSAFE_RouteContext.Provider value={{ outlet: null, matches: [], isDataRoute: false }}>{children}</UNSAFE_RouteContext.Provider>
    </UNSAFE_LocationContext.Provider>
  );
}

export default function Monitor() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const initial = useRef(toInner(pathname, search)).current;
  return (
    <div className="sa-monitor">
      <Detached>
        <MemoryRouter initialEntries={[initial]}>
          <Bridge outerPath={pathname} outerSearch={search} go={(to) => navigate(to)} />
          <Routes>
            {/* Copied from App.tsx (/discover/monitor), so Monitor here is exactly Studio's. */}
            <Route element={<PrototypeLayout />}>
              <Route path="/discover/monitor" element={<MonitorPage />}>
                <Route index element={<PrototypeMonitorHome />} />
                <Route path="performance" element={<PrototypeMonitorBriefing />} />
                <Route path="explore/:type/:path" element={<Guard tab="overview"><PrototypeMonitorExplore /></Guard>} />
                <Route path="live" element={<PrototypeMonitorLivePulse />} />
                <Route path="live/*" element={<Navigate to="/discover/monitor/live" replace />} />
                <Route path="rubrics" element={<Guard tab="rubrics"><PrototypeMonitorRubrics /></Guard>} />
                <Route path="worker/:id" element={<Guard tab="overview"><Perf.WorkerPage /></Guard>} />
                <Route path="job/:id" element={<Guard tab="overview"><Perf.JobPage /></Guard>} />
                <Route path="path/:id" element={<Guard tab="overview"><Perf.PathPage /></Guard>} />
                <Route path="intake" element={<Guard tab="overview"><Perf.IntakePage /></Guard>} />
                <Route path="jobs" element={<Guard tab="overview"><Perf.JobsPage /></Guard>} />
                <Route path="questions" element={<Guard tab="overview"><Perf.QuestionsPage /></Guard>} />
                <Route path="*" element={<Navigate to="/discover/monitor" replace />} />
              </Route>
            </Route>
            <Route path="*" element={null} />
          </Routes>
        </MemoryRouter>
      </Detached>
    </div>
  );
}
