import { Link } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import type { WorkerTileStatus } from './WorkerTile';
import WorkerAvatar from './WorkerAvatar';

/*
  A worker you could add, as a compact row. The workers that are already
  working get the large illustrated tile; everything else sits quietly in a
  list, so the page says what matters before it says what is possible.
*/
export default function WorkerRow({
  name,
  description,
  worker,
  locked,
  href,
  status,
}: {
  name: string;
  description: string;
  worker?: string;
  locked?: boolean;
  href?: string;
  status?: WorkerTileStatus;
}) {
  const body = (
    <>
      <span className="ui-mark is-sm" aria-hidden="true">
        {locked || !worker ? (
          <Icon name="Lock" size="sm" color="var(--color-icon-secondary)" />
        ) : (
          <WorkerAvatar worker={worker} size={40} motion="hover" />
        )}
      </span>
      <span className="ui-row-copy">
        <span className="ui-row-name">{name}</span>
        <span className="ui-row-desc">{description}</span>
      </span>
      <span className="ui-row-action">
        {locked ? (
          <span className="ui-row-note">On Enterprise</span>
        ) : (
          <TextButton variant="secondary" size="mini" type="button" tabIndex={-1}>
            {status === 'configure' ? 'Configure' : 'How it works'}
          </TextButton>
        )}
      </span>
    </>
  );

  return href ? (
    <Link to={href} viewTransition className="ui-row">
      {body}
    </Link>
  ) : (
    <div className="ui-row">{body}</div>
  );
}
