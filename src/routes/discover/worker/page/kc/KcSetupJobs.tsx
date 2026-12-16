import { Badge } from '@/components/ui/Badge';
import { useWorkerPage } from '../context';
import type { KcJobView } from '../kcTypes';
import './kc-setup.css';

export function KcSetupJobs({ jobs }: { jobs: KcJobView[] }) {
  return (
    <section className="kcs-block">
      <h3>What it can do</h3>
      <ul className="ui-card is-raised pad-none kcs-jobs">
        {jobs.map((job) => (
          <li key={job.id} className="kcs-job">
            <div className="kcs-job-t"><b>{job.name}</b><span>{job.plainDescription}</span></div>
            <Badge>{job.mode}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function KcSetupLearn() {
  const { profile, dispatch } = useWorkerPage();
  if (!profile.learn.length) return null;
  return (
    <section className="kcs-block">
      <h3>Learn</h3>
      <div className="wp-lrn">
        {profile.learn.map((item, index) => (
          <button key={item.id} type="button" className="wp-hl ui-card is-raised pad-none" onClick={() => dispatch({ type: 'sheet', sheet: 'learn', learnId: index })}>
            <div className="wp-hli"><span>{item.meta}</span></div>
            <b>{item.title}</b>
            <p>{item.body}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
