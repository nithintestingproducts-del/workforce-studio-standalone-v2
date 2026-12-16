import { Icon } from '@freshworks/dew-components';
import { useStudio, workerNhi, type WorkerId } from '../../../lib/studio';

/**
 * The worker's identity, as one quiet read-only card under its setup steps. It is not a step: nothing here can be edited,
 * because roles live in the admin app. It says who the worker runs as and what that lets it touch, and links there.
 */
export function IdentityRow({ worker }: { worker: WorkerId }) {
  const state = useStudio();
  const nhi = workerNhi(state, worker);
  return (
    <section className="wo-identity r4" aria-labelledby="wo-identity-h">
      <span className="wo-identity-ic" aria-hidden="true"><Icon name="Fingerprint" size="md" color="currentColor" /></span>
      <div className="wo-identity-body">
        <h2 id="wo-identity-h">Identity</h2>
        <p>Created for you. {nhi.worker.name} runs under its own role, never a person’s.</p>
        <ul className="wo-identity-chips" aria-label="Identity details">
          <li><small>Execution mode</small>{nhi.mode}</li>
          <li><small>Role</small><code>{nhi.role}</code></li>
          <li><small>Workspace</small>{nhi.workspace}</li>
          <li><small>Access</small>{nhi.readOnly ? 'Reads only' : 'Reads and acts'}</li>
        </ul>
      </div>
      <a className="wo-identity-link" href={nhi.href} target="_blank" rel="noopener noreferrer">Manage in admin ↗</a>
    </section>
  );
}
