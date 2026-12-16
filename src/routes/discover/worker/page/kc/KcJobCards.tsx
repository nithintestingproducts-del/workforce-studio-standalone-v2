import { Link } from 'react-router-dom';
import { Badge, EmptyState } from '../../../../../components/ui';
import type { KcJobView } from '../kcTypes';
import './kc-overview.css';

/** One card per job. The whole card opens the Jobs tab. */
export function KcJobCards({ jobs, base }: { jobs: KcJobView[]; base: string }) {
  return (
    <section aria-labelledby="ko-jobs" className="ko-card">
      <h3 id="ko-jobs" className="ui-card-title">What each job found</h3>
      {jobs.length === 0 ? (
        <EmptyState title="No jobs yet" body="Jobs appear here once Knowledge Curator is set up." />
      ) : (
        <ul className="ko-jobs">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link to={`${base}/jobs`} className="ui-card is-raised pad-md ko-job">
                <span className="ko-job-name">{job.name}</span>
                <span className="ko-job-out">
                  <span className="ko-count num">{job.count}</span>
                  <span className="ko-noun">{job.count === 1 ? job.outputNoun.one : job.outputNoun.many}</span>
                </span>
                {job.note ? <span className="ko-job-note">{job.note}</span> : null}
                <dl className="ko-dl">
                  <div><dt>Last run</dt><dd>{job.lastRun}</dd></div>
                  <div><dt>Next run</dt><dd>{job.nextRun}</dd></div>
                </dl>
                <Badge variant="outline">{job.mode}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
