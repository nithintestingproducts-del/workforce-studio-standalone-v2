import { Link } from 'react-router-dom';
import WorkerLabel from '../../../components/WorkerLabel';
import type { WorkerAvatarId } from '../../../components/WorkerAvatar';

/** `worker` puts that built worker's icon before the label. */
export type Crumb = { label: string; to?: string; worker?: WorkerAvatarId };

/** Value › Worker › Kind of work. The last crumb is the page you are on. */
export function ValueBreadcrumb({ trail }: { trail: Crumb[] }) {
  return (
    <nav className="val-crumb" aria-label="Breadcrumb">
      {trail.map((crumb, i) => {
        const label = crumb.worker ? <WorkerLabel worker={crumb.worker}>{crumb.label}</WorkerLabel> : crumb.label;
        return (
          <span key={crumb.label} className="val-crumb-item">
            {i > 0 ? <span aria-hidden="true">›</span> : null}
            {crumb.to ? <Link to={crumb.to}>{label}</Link> : <span aria-current="page">{label}</span>}
          </span>
        );
      })}
    </nav>
  );
}
