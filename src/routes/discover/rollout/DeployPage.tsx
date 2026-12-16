import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, TextButton, Toggle } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui/Badge';
import { PageHeader } from '../../../components/ui/PageHeader';
import {
  canDeploy, channelsOn, dispatchStudio, requiredWorkers, useStudio, workerById, workers, workerStatus, waitingJobs, type ChannelId, type WorkerId,
} from '../../../lib/studio';
import './rollout.css';

const CHANNELS: { id: ChannelId; name: string; detail: string }[] = [
  { id: 'slack', name: 'Slack', detail: '#it-help and DMs' },
  { id: 'teams', name: 'Microsoft Teams', detail: 'IT Help app' },
  { id: 'portal', name: 'Portal chat', detail: 'Service portal widget' },
  { id: 'email', name: 'Email', detail: 'it@acme.com' },
];

const DIRECT: { id: WorkerId; title: string; detail: string }[] = [
  { id: 'tr', title: 'Portal and email tickets', detail: 'VPN, password, MFA, account unlock' },
  { id: 'sh', title: 'Software catalog items', detail: 'Licences, installs, app access' },
  { id: 'hh', title: 'Hardware catalog items', detail: 'New devices, repairs, returns' },
];

/** Studio-level Deploy: where employees reach Concierge, what goes live, and one confirmed release. */
export function DeployPage({ onDeployed, embedded = false }: { onDeployed: () => void; embedded?: boolean }) {
  const state = useStudio();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const live = state.deployed;
  const can = canDeploy(state);
  const goesLive = workers.filter((worker) => state.ready[worker.id] && waitingJobs(state, worker.id).length === 0);

  const deploy = () => {
    dispatchStudio({ type: 'deploy' });
    setConfirm(false);
    onDeployed();
    navigate('/discover/overview');
  };

  return (
    <div className="ro-page ro-deploy">
      {embedded ? (
        // Inside Concierge's Deploy > Channels the page already has its title; only the release state is left.
        <p className="ro-embedded-state">{live ? <Badge tone="success" dot>Live · v4.6</Badge> : <Badge>Not deployed</Badge>}</p>
      ) : (
        <PageHeader
          title="Deploy"
          lede="One place for where employees reach your workers, and one release for all of them."
          meta={live ? <Badge tone="success" dot>Live · v4.6</Badge> : <Badge>Not deployed</Badge>}
        />
      )}

      <section className="ro-group" aria-labelledby="ro-d1">
        <h2 id="ro-d1">Front door · Employee Concierge answers here</h2>
        <ul className="ro-list">
          {CHANNELS.map((channel) => (
            <li key={channel.id}>
              <div><b>{channel.name}</b><small>{channel.detail}</small></div>
              <Toggle checked={state.channels[channel.id]} aria-label={channel.name} onChange={(on) => dispatchStudio({ type: 'channel', channel: channel.id, on })} />
            </li>
          ))}
        </ul>
      </section>

      <section className="ro-group" aria-labelledby="ro-d2">
        <h2 id="ro-d2">Straight to a specialist · no chat needed</h2>
        <ul className="ro-list">
          {DIRECT.map((row) => (
            <li key={row.id}>
              <div><b>{row.title}</b><small>{row.detail}</small></div>
              <span className="ro-pill">{workerById(row.id).name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="ro-group" aria-labelledby="ro-d3">
        <h2 id="ro-d3">In the background</h2>
        <ul className="ro-list">
          <li><div><b>Knowledge Curator</b><small>Mondays 09:00 · 3 folders · drafts only</small></div><span className="ro-pill">No channel needed</span></li>
        </ul>
      </section>

      <section className="ro-group" aria-labelledby="ro-d4">
        <h2 id="ro-d4">{live ? 'Live now' : 'What goes live'}</h2>
        <ul className="ro-list">
          {workers.map((worker) => {
            const status = workerStatus(state, worker.id);
            const on = goesLive.some((item) => item.id === worker.id);
            const waiting = waitingJobs(state, worker.id).length;
            return (
              <li key={worker.id}>
                <div><b>{worker.name}</b><small>{live ? 'Live' : waiting ? `${waiting} job${waiting > 1 ? 's' : ''} can’t run · stays off` : status === 'ready' ? 'Ready' : 'Not ready · stays off'}</small></div>
                <Badge tone={live || on ? 'success' : 'neutral'}>{live ? 'Live' : on ? 'Goes live' : 'Off'}</Badge>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="ro-action">
        <div>
          <b>{live ? 'Everything is live' : can ? 'Ready to deploy' : 'Not ready yet'}</b>
          <small>
            {live
              ? 'Edits to any worker will appear here.'
              : can
                ? 'Starts with the IT pilot group (42 people). Widen it from the Overview.'
                : `${requiredWorkers.length} workers must be ready, the connectors chosen, and at least one channel on.`}
          </small>
        </div>
        <TextButton variant="primary" type="button" disabled={live || !can} onClick={() => setConfirm(true)}>Deploy</TextButton>
      </div>

      <Modal open={confirm} onOpenChange={setConfirm}>
        <Modal.Content size="sm">
          <Modal.Header title="Set your workforce live?" />
          <Modal.Body>
            <ul className="ro-confirm">
              <li>{goesLive.length} workers go live together: {goesLive.map((worker) => worker.name).join(', ')}.</li>
              <li>Employees reach Concierge on {channelsOn(state).map((id) => CHANNELS.find((c) => c.id === id)!.name).join(', ')}.</li>
              <li>It starts with the IT pilot group (42 people).</li>
            </ul>
            <p className="ro-confirm-note">You can pause any worker at any time.</p>
          </Modal.Body>
          <Modal.Footer>
            <TextButton variant="secondary" onClick={() => setConfirm(false)}>Not yet</TextButton>
            <TextButton variant="primary" onClick={deploy}>Set it live</TextButton>
          </Modal.Footer>
        </Modal.Content>
      </Modal>
    </div>
  );
}
