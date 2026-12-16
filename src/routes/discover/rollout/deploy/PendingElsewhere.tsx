import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { pendingElsewhere, useStudio, workerPath, type WorkerId } from '../../../../lib/studio';

/*
  Other workers that are live have changes waiting. On Concierge's Deploy page this is one quiet grey line each, in the same style as
  "goes live on update" under the workers you picked: it informs, it never blocks, and nothing here pushes another worker.
  The link goes to that worker, where it updates itself.
*/
/**
 * The one way the Deploy page says a live worker has updates waiting, in the closed workers card and on the worker's own row when the card
 * is open: the same sentence, and the same link to the worker, where it updates itself.
 */
export const waitingText = (name: string, count: number) =>
  `${name} has ${count} ${count === 1 ? 'update' : 'updates'} waiting. Employees still get what is live.`;

export function UpdateWorkerLink({ worker, name }: { worker: WorkerId; name: string }) {
  const navigate = useNavigate();
  return <TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(worker))}>{`Update ${name}`}</TextButton>;
}

export function PendingElsewhere() {
  const state = useStudio();
  const list = pendingElsewhere(state);
  if (!list.length) return null;
  return (
    <>
      {list.map((item) => (
        <p key={item.worker} className="dp-rest dp-pending is-changed dp-waiting">
          <i aria-hidden="true" />
          <span>{waitingText(item.name, item.count)}</span>
          <UpdateWorkerLink worker={item.worker} name={item.name} />
        </p>
      ))}
    </>
  );
}
