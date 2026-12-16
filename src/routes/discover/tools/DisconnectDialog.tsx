import { Modal, TextButton } from '@freshworks/dew-components';
import { skillsUsingConnector, workerById } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';

/** Chat apps carry a channel too, which goes with them. */
const CHAT = ['Slack', 'Microsoft Teams'];

/**
 * Disconnecting asks first, and says what it costs: the skills that use the connector, by worker, and that it can be connected
 * again. Cancel, Escape and a click outside all leave it connected. The page offers Undo afterwards.
 */
export function DisconnectDialog({ app, onCancel, onConfirm }: { app: string; onCancel: () => void; onConfirm: () => void }) {
  const uses = skillsUsingConnector(app);
  const count = uses.reduce((sum, item) => sum + item.names.length, 0);
  return (
    <Modal open onOpenChange={(next) => { if (!next) onCancel(); }}>
      <Modal.Content size="sm" placement="center">
        {/* Dew's own header: the logo and name are the title, the sentence is its description, and the close button sits top right in the title's row. */}
        <Modal.Header
          className="tl-dc-head"
          title={<span className="tl-dc-title"><AppMark app={app} /><span>Disconnect {app}</span></span>}
          description="If you disconnect it, any skills that use it will be removed."
        />
        <Modal.Body className="tl-dc">
          {count ? (
            <div className="tl-dc-uses">
              <small>{count} {count === 1 ? 'skill uses' : 'skills use'} {app} today</small>
              <ul>
                {uses.map((item) => <li key={item.worker}><b>{workerById(item.worker).name}</b><span>{item.names.join(', ')}</span></li>)}
              </ul>
            </div>
          ) : <p className="tl-dc-none">No skill uses {app} yet, so nothing else changes.</p>}
          {CHAT.includes(app) ? <p className="tl-dc-none">Employees can no longer reach Employee Concierge in {app}.</p> : null}
          <p className="tl-dc-none">You can connect {app} again at any time.</p>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={onCancel}>Cancel</TextButton>
          <TextButton variant="destructive" type="button" onClick={onConfirm}>Disconnect</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
