import { useState } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';
import { studioMark } from '../routes/discover/data';
import { AppMark } from '../routes/discover/jobs/AppMark';
import './connect-auth-modal.css';

const SwapIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 5h10M9 2l3 3-3 3M14 11H4M7 8l-3 3 3 3" />
  </svg>
);

/** How long the simulated sign-in takes before the modal closes itself. */
const CONNECT_DELAY_MS = 700;

export type ConnectAuthModalProps = {
  open: boolean;
  /** The app requesting access, e.g. "Google Drive". Also its AppMark lookup key. */
  app: string;
  /** One line on what it's for; shown as the access it's requesting. */
  access: string;
  onOpenChange: (open: boolean) => void;
  /** Called once the simulated sign-in finishes; the modal closes itself right after. */
  onApprove: () => void;
};

/**
 * Stands in for the real OAuth redirect: an app asking for access, shown before anything
 * connects. Approve waits out a short "signing in" beat, then calls `onApprove` and closes;
 * Cancel (or Escape, or the backdrop) leaves the connection untouched.
 */
export function ConnectAuthModal({ open, app, access, onOpenChange, onApprove }: ConnectAuthModalProps) {
  const [connecting, setConnecting] = useState(false);

  const approve = () => {
    setConnecting(true);
    window.setTimeout(() => {
      onApprove();
      setConnecting(false);
      onOpenChange(false);
    }, CONNECT_DELAY_MS);
  };

  return (
    <Modal open={open} onOpenChange={(next) => { if (!connecting) onOpenChange(next); }}>
      <Modal.Content size="sm" containerClassNames="cam-dialog">
        {open ? (
          <>
            <Modal.Header title={`Connect ${app}`} hideCloseBtn={connecting} />
            <Modal.Body className="cam-body">
              <div className="cam-swap">
                <span className="cam-mark"><AppMark app={app} /></span>
                <span className="cam-swap-icon"><SwapIcon /></span>
                <span className="cam-mark is-studio"><img src={studioMark} alt="" /></span>
              </div>
              <h3 className="cam-title"><b>{app}</b> is requesting access</h3>
              <dl className="cam-details">
                <div><dt>Name</dt><dd>{app}</dd></div>
                <div><dt>Access</dt><dd>{access}</dd></div>
              </dl>
              <p className="cam-note">
                If you approve, you’ll be redirected to sign in with your {app} account, then brought back here.
              </p>
            </Modal.Body>
            <Modal.Footer>
              <TextButton variant="secondary" type="button" disabled={connecting} onClick={() => onOpenChange(false)}>
                Cancel
              </TextButton>
              <TextButton variant="primary" type="button" disabled={connecting} onClick={approve}>
                {connecting ? 'Connecting…' : 'Approve'}
              </TextButton>
            </Modal.Footer>
          </>
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
