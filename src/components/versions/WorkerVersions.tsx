import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';
import { ASKS_DONE, configOf, deployBlocker, deployChanges, deploySelection, diffConfig, dispatchStudio, getStudioState, liveVersion, undoDeployChange, useStudio, workerById, workerPending, WORKER_SLUG, type DeployChange, type WorkerId } from '../../lib/studio';
import { ChangeSummary } from './ChangeSummary';
import WorkerAvatar from '../WorkerAvatar';
import { Confetti } from '../ui/Confetti';
import { useNote } from '../../routes/discover/rollout/useNote';
import { useAdoptLock } from '../../lib/studio/adoption';
import { Locked } from '../../routes/discover/adopt/Locked';
import liveRing from '../../assets/versions/live-ring.svg';
import './versions.css';

/*
  One live worker, in its left navigation (Figma 424:2494). The worker card's status row says "Live", with no version number: there is no
  rollback, so there is nothing to go back to; a worker is live, or it is a draft. While anything is
  not live yet, a card sits at the foot of the navigation, with a slowly moving stroke, and it has one button: Update deployment. It is
  the same update as on the Deploy page, so it pushes everything: workers, channels, settings and setup. It asks once and shows exactly
  what goes live, grouped by area (Knowledge, Settings, Connectors...), each change open to its before and after, and each undoable. There is no list of versions and no "view changes" slider: what changed is what the dialog shows, and nothing else.
*/

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What the worker's sidebar places: the status chip, the docked card, and the dialog that opens from the card. */
export function useWorkerVersions(worker: WorkerId): { chip: ReactNode; card: ReactNode; overlays: ReactNode } {
  const state = useStudio();
  const live = liveVersion(state, worker);
  // Only this worker's own changes. Concierge's unit also holds its channels and which workers are switched on; every other worker's unit is
  // its own settings, jobs, knowledge and connectors. Updating one never pushes another.
  const isFront = worker === 'wc';
  const changes = isFront ? deployChanges(state) : workerPending(state, worker);
  const blocker = isFront ? deployBlocker(state) : null;
  const name = workerById(worker).name;
  const [publishing, setPublishing] = useState(false);
  const { note, toast } = useNote();
  // DW Opt-in / Opt-out: with Workforce Studio off, nothing goes live and no change is pushed: the card's button waits, and says why.
  const lock = useAdoptLock();
  // The card plays its send-off before the work is done, so it can leave on its own terms: about a second, then the change goes through.
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const playOut = (work: () => void) => {
    if (reduced()) { work(); return; }
    setLeaving(true);
    timer.current = window.setTimeout(() => { work(); setLeaving(false); }, 1800);
  };

  // Update deployment is only ever offered for a worker that is live right now. One that is switched off, or has not gone live, has nothing to update:
  // its changes ride along the next time it is switched on (the Deploy page says so), and until then no card, no chip and no button.
  // Before go-live: once the worker is switched on in Deploy, what goes live is kept as it was then. Edits made after that wait here, in the
  // same card and place as a live worker's updates, until they are pushed. Nothing goes live from this button; it updates what Deploy will use.
  // While it is switched off there is nothing to push: what it goes live with follows every change.
  const done = ASKS_DONE.includes(worker) ? state.markedDone?.[worker] : undefined;
  if (done && !state.liveWorkers.includes(worker)) {
    const since = deploySelection(state).includes(worker) ? diffConfig(worker, done.config, configOf(state, worker)) : [];
    const push = () => {
      dispatchStudio({ type: 'markDone', worker });
      note(`${since.length === 1 ? '1 change' : `${since.length} changes`} pushed. ${since.length === 1 ? 'It goes' : 'They go'} live with the next deploy.`);
    };
    const waiting = since.length || leaving ? (
      <WaitingCard
        key="prelive"
        worker={worker}
        name={name}
        title="Changes not pushed"
        line={`${plural(Math.max(since.length, 1), 'change')} won’t go live until you push ${since.length === 1 ? 'it' : 'them'}.`}
        action="Push changes"
        sending="Pushed"
        cheer="happy"
        sent={leaving}
        lockTip={lock.locked ? lock.deployTip : undefined}
        onAction={() => playOut(push)}
      />
    ) : null;
    return { chip: null, card: waiting, overlays: toast };
  }
  if (!live || !state.liveWorkers.includes(worker)) return { chip: null, card: null, overlays: toast };

  const doUpdate = () => {
    setPublishing(false);
    playOut(() => dispatchStudio(isFront ? { type: 'updateDeployment' } : { type: 'publish', worker }));
    note(`${name} updated. ${changes.length === 1 ? '1 change is' : `${changes.length} changes are`} live.`);
  };

  // The version is a plain label now: it opens nothing.
  const chip = (
    <span className={`vs-live-btn${changes.length ? ' has-pending' : ''}`} role="status" aria-label={`Live${changes.length ? `. ${plural(changes.length, 'change')} not live yet` : ''}`}>
      <img src={liveRing} width={12} height={12} alt="" aria-hidden="true" />
      <span>Live</span>
      {changes.length ? <i className="vs-live-pending" aria-hidden="true" /> : null}
    </span>
  );

  // The card: what is waiting, which version employees still get, and the one button that sends it live.
  const card = changes.length || leaving ? (
    <WaitingCard
      key="live"
      worker={worker}
      name={name}
      title="Updates waiting"
      // No count on the card: the dialog behind Update deployment lists every change.
      line="Employees still get what is live."
      action="Update deployment"
      sending="Going live"
      cheer="proud"
      sent={leaving}
      lockTip={lock.locked ? lock.deployTip : undefined}
      onAction={() => setPublishing(true)}
    />
  ) : null;

  const overlays = (
    <>
      {publishing ? (
        <UpdateDialog
          worker={worker}
          name={name}
          items={changes.map((change) => change)}
          onUndo={(change) => {
            undoDeployChange(getStudioState(), change);
            // The last change undone leaves nothing to update: close, and say what is live is unchanged.
            if (changes.length === 1) { setPublishing(false); note(`Change undone. ${name} is as it is live.`); }
            else note(`Undone: ${change.title}.`);
          }}
          note={isFront ? 'Its channels, the workers it hands to and its own settings go out together. Other workers are not affected.' : `Only ${name} changes. Concierge and the other workers are not affected.`}
          blocker={blocker}
          onCancel={() => setPublishing(false)}
          onConfirm={doUpdate}
        />
      ) : null}
      {/* On the page itself, not inside the sidebar, which clips what it holds. */}
      {toast}
    </>
  );

  return { chip, card, overlays };
}

const reduced = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Something waits on this worker: changes not in the version Deploy will use, or updates not live yet. The worker itself asks for them:
 * its face on top, alive and expectant, and an amber stretch that keeps running round the card's edge. Pressing the button plays it out
 * (the worker cheers, the edge turns green and runs once, the card drops away), then does the work.
 */
function WaitingCard({ worker, name, title, line, action, sending, sent, onAction, cheer, lockTip }: { worker: WorkerId; name: string; title: string; line: string; action: string; sending: string; /** Playing its send-off. */ sent: boolean; onAction: () => void; /** How the worker feels when it is sent: happy to have its changes in, proud to go live. */ cheer: 'happy' | 'proud'; /** Set while Workforce Studio is off: the button waits and this says why. */ lockTip?: string }) {
  return (
    <section className={`vs-dock is-waiting${sent ? ' is-sent' : ''}`} aria-label={`${name}: ${title.toLowerCase()}`}>
      <div className="vs-card">
        <span className="vs-card-flow" aria-hidden="true" />
        <div className="vs-card-face">
          {/* The send-off: confetti bursts up from the foot of the card, evenly to both sides, as its changes go in (or go live). */}
          {sent ? <Confetti seed={name.length * 7919 + 13} count={24} spread={110} aim="up" /> : null}
          <span className="vs-card-who" aria-hidden="true"><WorkerAvatar worker={WORKER_SLUG[worker]} size={30} expression={sent ? cheer : 'attentive'} /></span>
          <div className="vs-card-text">
            <b>{sent ? sending : title}</b>
            <span>{line}</span>
          </div>
          <div className="vs-card-actions">
            {lockTip
              ? <Locked tip={lockTip}><TextButton variant="primary" size="mini" type="button" disabled>{action}</TextButton></Locked>
              : <TextButton variant="primary" size="mini" type="button" disabled={sent} onClick={onAction}>{action}</TextButton>}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The update dialog, in the same pattern as Disconnect on Connectors: the worker's mark and "Update Ticket Resolver" as the title, one
 * line of description, what goes live in a grey box, a quiet note, then Cancel and the one button.
 */
function UpdateDialog({ worker, name, items, note, blocker, onCancel, onConfirm, onUndo }: {
  worker: WorkerId; name: string; items: DeployChange[]; note: string; /** Why it cannot go yet, if it cannot. */ blocker?: string | null;
  onCancel: () => void; onConfirm: () => void; onUndo: (change: DeployChange) => void;
}) {
  return (
    <Modal open onOpenChange={(next) => { if (!next) onCancel(); }}>
      <Modal.Content size="md" placement="center">
        <Modal.Header
          className="vs-dlg-head"
          title={<span className="vs-dlg-title"><WorkerAvatar worker={WORKER_SLUG[worker]} size={32} motion="none" /><span>Update {name}</span></span>}
          description="Employees get these changes as soon as you update."
        />
        <Modal.Body className="vs-dlg">
          {items.length ? <ChangeSummary changes={items} onUndo={onUndo} /> : null}
          <p className="vs-dlg-sub">{blocker ?? note}</p>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={onCancel}>Cancel</TextButton>
          <TextButton variant="primary" type="button" disabled={Boolean(blocker)} onClick={onConfirm}>Update deployment</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
