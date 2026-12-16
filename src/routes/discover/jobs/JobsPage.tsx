import { JobDetail } from './JobDetail';
import { JobsList } from './JobsList';
import { Navigate } from 'react-router-dom';
import { workerById, workerPath, type WorkerId } from '../../../lib/studio';

/** The Jobs route for any worker: the list, or one job when the address carries its number (1, 2, 3...). */
export function JobsPage({ worker, jobNumber }: { worker: WorkerId; jobNumber?: string }) {
  const index = jobNumber ? Number(jobNumber) - 1 : null;
  // Human assist is managed in one place, Freshworker; an add-on job opens there, never as a job of its own.
  // Insights Finder has no skills, so a job has no page of its own.
  if (worker === 'if' && index !== null) return <Navigate to={workerPath('if', 'jobs')} replace />;
  if (index !== null && workerById(worker).jobs[index]?.addon) return <Navigate to={workerPath('mc', 'jobs')} replace />;
  if (index !== null && Number.isInteger(index) && index >= 0) return <JobDetail worker={worker} index={index} />;
  return <JobsList worker={worker} />;
}
