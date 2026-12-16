import { Link } from 'react-router-dom';
import { IconButton, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from './WorkerAvatar';

export type WorkerTileStatus = 'active' | 'configure' | 'how';

export type WorkerTileProps = {
  name: string;
  description: string;
  worker?: string;
  locked?: boolean;
  href?: string;
  status?: WorkerTileStatus;
};

function TileBody({ name, description, worker, locked, status }: WorkerTileProps) {
  return (
    <>
      <div className="dsc-worker-tile-art">
        {locked || !worker ? (
          <div className="dsc-worker-tile-art is-locked">
            <IconButton size="default" withBackground iconName="Lock" aria-label="Locked" tabIndex={-1} />
          </div>
        ) : (
          <WorkerAvatar worker={worker} size="hero" />
        )}
      </div>
      <div className="dsc-worker-tile-copy">
        <span className="dsc-worker-tile-name">{name}</span>
        <p className="dsc-worker-tile-desc">{description}</p>
      </div>
      <div className="dsc-worker-tile-foot">
        {status === 'active' ? (
          <span className="dsc-worker-tile-live">
            <span className="dsc-worker-tile-live-dot" />
            working
          </span>
        ) : (
          <TextButton variant="secondary" size="mini" type="button" tabIndex={-1}>
            {status === 'configure' ? 'Configure' : 'How it works'}
          </TextButton>
        )}
      </div>
    </>
  );
}

export default function WorkerTile(props: WorkerTileProps) {
  const { href } = props;

  if (href) {
    return (
      <Link to={href} viewTransition className="dsc-worker-tile">
        <TileBody {...props} />
      </Link>
    );
  }

  return (
    <article className="dsc-worker-tile">
      <TileBody {...props} />
    </article>
  );
}
