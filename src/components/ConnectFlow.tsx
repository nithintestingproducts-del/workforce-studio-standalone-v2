import { useState } from 'react';
import { Icon, SliderPanel, TextButton, type IconName } from '@freshworks/dew-components';
import { studioMark } from '../routes/discover/data';
import { AppMark } from '../routes/discover/jobs/AppMark';
import type { ConnectAuthModalProps } from './ConnectAuthModal';
import { permissionsFor, type Permission } from './connectPermissions';
import './connect-flow.css';

/** How long the simulated sign-in takes before the panel closes itself. */
const CONNECT_DELAY_MS = 700;
const STUDIO = 'Freshworks Workforce Studio';

const Chevron = () => <svg className="cf-chev" viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M6 3.5 11 8l-5 4.5z" /></svg>;

/** One thing it can view or do. Opens to show the specifics. */
function Row({ icon, item }: { icon: IconName; item: Permission }) {
  return (
    <details className="cf-perm">
      <summary>
        <span className="cf-perm-ic" aria-hidden="true"><Icon name={icon} size="md" color="currentColor" /></span>
        <span className="cf-perm-t">{item.title}</span>
        <Chevron />
      </summary>
      <ul>{item.details.map((line) => <li key={line}>{line}</li>)}</ul>
    </details>
  );
}

/**
 * Connecting an app, for every app, in two steps in the slider: what Workforce Studio is asking to view and do (the permission
 * screen the app itself shows), then the data privacy notice. Just connect waits out a short beat, calls `onApprove` and closes.
 */
export function ConnectFlow({ open, app, access, onOpenChange, onApprove }: ConnectAuthModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [connecting, setConnecting] = useState(false);
  const perms = permissionsFor(app, access);
  const close = () => { if (!connecting) { onOpenChange(false); setStep(1); } };
  const approve = () => {
    setConnecting(true);
    window.setTimeout(() => { onApprove(); setConnecting(false); setStep(1); onOpenChange(false); }, CONNECT_DELAY_MS);
  };

  return (
    <SliderPanel open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={close} aria-label={`Connect ${app}`}>
        <SliderPanel.Content.Heading
          customHeader={
            <div className="cf-head">
              {step === 2 ? <button type="button" className="cf-back" aria-label="Back" disabled={connecting} onClick={() => setStep(1)}><Icon name="ArrowLeft" size="md" color="currentColor" /></button> : null}
              <b className="cf-head-t">{step === 1 ? `Connect ${app}` : 'Before you connect'}</b>
            </div>
          }
        />
        <SliderPanel.Content.Body className="cf-body">
          <div className="cf-swap" aria-hidden="true">
            <span className="cf-mark is-studio"><img src={studioMark} alt="" /></span>
            <span className="cf-arrows"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 5h10M9 2l3 3-3 3M14 11H4M7 8l-3 3 3 3" /></svg></span>
            <span className="cf-mark"><AppMark app={app} /></span>
          </div>

          {step === 1 ? (
            <section aria-labelledby="cf-t1" className="cf-step">
              <h3 id="cf-t1" className="cf-title">{STUDIO} is requesting permission to access your {app} account</h3>
              <h4>What will {STUDIO} be able to view?</h4>
              <Row icon="Files" item={perms.view} />
              <h4>What will {STUDIO} be able to do?</h4>
              <Row icon="Admin/CustomObjects" item={perms.act} />
            </section>
          ) : (
            <section aria-labelledby="cf-t2" className="cf-step">
              <h3 id="cf-t2" className="cf-title">Connect {app}</h3>
              <p className="cf-lead">Make sure the account you are connecting is <b>{app} Admin account</b>.</p>
              <div className="cf-notice">
                <b>Notice of Data Privacy</b>
                <p>{STUDIO} reads {app} only to do the jobs you turn on, and keeps what it reads inside your Freshworks account.</p>
                {perms.google ? <p>Our use and transfer of information received from Google APIs to any other app will adhere to the Google API Services User Data Policy, including the Limited Use requirements.</p> : null}
                <p>You can disconnect {app} at any time. Every worker that used it stops using it straight away.</p>
                <p>Review our full data processing agreement in your account settings.</p>
              </div>
              <p className="cf-stuck">Stuck? Ask your admin for the steps with screenshots.</p>
            </section>
          )}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="cf-foot">
          {step === 1 ? (
            <>
              {/* A note for reviewers, not part of the product: the real connect step follows the marketplace's own. */}
              <p className="cf-note" role="note">We will be leveraging the current marketplace way of connection. This is just a representation.</p>
              <div className="cf-actions">
                <TextButton variant="secondary" type="button" onClick={close}>Cancel</TextButton>
                <TextButton variant="primary" type="button" onClick={() => setStep(2)}>Next</TextButton>
              </div>
              <p className="cf-powered">This integration is powered by Merge.</p>
            </>
          ) : (
            <TextButton variant="primary" type="button" disabled={connecting} onClick={approve}>{connecting ? 'Connecting…' : 'Just connect'}</TextButton>
          )}
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
