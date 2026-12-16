import { useEffect, useRef, useState } from 'react';
import { SliderPanel, TextButton } from '@freshworks/dew-components';
import { AppMark } from '../routes/discover/jobs/AppMark';
import type { ConnectAuthModalProps } from './ConnectAuthModal';
import './connect-presentation.css';

/** The two lines every connector shows first, in Connectors and in Knowledge alike. */
export const PRESENTATION_TITLE = 'This is just a presentation.';
export const PRESENTATION_BODY = 'We will be leveraging the current Marketplace experience for our connections.';

/** How long the simulated connect takes before the app is connected. */
const CONNECT_BEAT_MS = 700;

/**
 * Connecting an app from Knowledge, the same as from Connectors: one slider with a big statement at the top and a single Connect button.
 * No steps and no permission screens. When it connects, `onApprove` runs and the slider closes, so the next thing the person sees is
 * the app's own content to choose from. A drop-in for ConnectFlow, with the same props.
 */
export function ConnectPresentation({ open, app, onOpenChange, onApprove }: ConnectAuthModalProps) {
  const [connecting, setConnecting] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const close = () => { if (!connecting) onOpenChange(false); };
  const connect = () => {
    setConnecting(true);
    timer.current = window.setTimeout(() => { onApprove(); setConnecting(false); onOpenChange(false); }, CONNECT_BEAT_MS);
  };
  return (
    <SliderPanel open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={close} aria-label={`Connect ${app}`}>
        <SliderPanel.Content.Heading
          customHeader={<div className="tl-sheet-head"><div className="tl-sheet-head-row"><AppMark app={app} /><h3>{app}</h3></div></div>}
        />
        <SliderPanel.Content.Body className="tl-sheet-body cp-body">
          <p className="cp-present" role="status">
            <b>{PRESENTATION_TITLE}</b>
            <span>{PRESENTATION_BODY}</span>
          </p>
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="tl-sheet-foot">
          <TextButton variant="primary" type="button" disabled={connecting} onClick={connect}>{connecting ? 'Connecting…' : 'Connect'}</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
