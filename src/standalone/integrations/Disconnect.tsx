import { Modal, TextButton } from '@freshworks/dew-components';
import { DIGIT_NAME, type DigitKey, type Integration } from './data';

/** Disconnect {App}: what stops working, said before you confirm. You can connect it again at any time. */
export function DisconnectDialog({ app, onCancel, onConfirm }: { app: Integration; onCancel: () => void; onConfirm: () => void }) {
  const entries = Object.entries(app.skills) as [DigitKey, string[]][];
  const count = entries.reduce((n, [, s]) => n + s.length, 0);
  const extra = app.group === 'channels' ? `Employees can no longer reach Employee Concierge in ${app.name}.`
    : app.group === 'helpdesk' ? `Digits stop reading and resolving tickets. Tickets stay in ${app.name}.`
    : app.group === 'knowledge' ? `Digits stop answering from ${app.id === 'helpcenter' ? '100 articles' : app.name}.`
    : null;
  return (
    <Modal open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <Modal.Content size="sm" placement="center">
        <Modal.Header title={`Disconnect ${app.name}`} description="Skills that use it will stop working until you connect it again." onClose={onCancel} />
        <Modal.Body>
          <div className="ia-disconnect">
            <p>{count ? `${count} ${count === 1 ? 'skill uses' : 'skills use'} ${app.name} today · ${entries.map(([d, s]) => `${DIGIT_NAME[d]}: ${s.join(', ')}`).join(' · ')}` : `No skill uses ${app.name} yet, so nothing else changes.`}</p>
            {extra ? <p>{extra}</p> : null}
            <p className="ia-muted">You can connect {app.name} again at any time.</p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={onCancel}>Cancel</TextButton>
          <TextButton variant="destructive" type="button" onClick={onConfirm}>Disconnect</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
