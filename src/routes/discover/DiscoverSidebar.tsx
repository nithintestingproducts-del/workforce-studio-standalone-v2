import { useLocation } from 'react-router-dom';
import { workerIdFromSlug } from '../../lib/studio';
import StudioSidebar from './nav/StudioSidebar';
import WorkerSidebar from './nav/WorkerSidebar';
import './home/overview/overview.css';

/**
 * The sidebar swaps with the page: the Studio's own, or, inside a worker, that worker's.
 */
export default function DiscoverSidebar() {
  const path = useLocation().pathname;
  const match = /^\/discover\/agents\/([^/]+)/.exec(path);
  const worker = match ? workerIdFromSlug(match[1]) : null;
  if (worker) return <WorkerSidebar worker={worker} />;
  return <StudioSidebar />;
}
