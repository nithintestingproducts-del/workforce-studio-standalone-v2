import { Modal, TextButton } from '@freshworks/dew-components';
import { doneCount, onWorkflows, ready, stepDone } from './derive';
import { selectedTotal } from './kc/scopeTree';
import { useWorkerPage } from './context';
import type { WorkerSnapshot } from './state';

export default function WorkerSheets({ onGoLive }: { onGoLive: () => void }) {
  const { profile, state, dispatch } = useWorkerPage();
  const close = () => dispatch({ type: 'sheet', sheet: null });
  const learn = profile.learn[state.learnId];
  const curator = profile.kind === 'curator';

  return (
    <>
      <Modal open={state.sheet === 'golive'} onOpenChange={(open) => { if (!open) close(); }}>
        <Modal.Content size="sm">
          {curator ? (
            <>
              <Modal.Header title="Set Knowledge Curator live?" />
              <Modal.Body>
                {ready(profile, state) ? (
                  <ul className="kc-live-list">
                    <li>It starts reading the {selectedTotal(state.kcSel).toLocaleString('en-US')} items you chose.</li>
                    <li>It drafts articles and fixes. You approve each one.</li>
                    <li>It never publishes, edits or deletes on its own.</li>
                  </ul>
                ) : (
                  <>
                    <p>Finish these first:</p>
                    <ul className="kc-live-list">
                      {profile.steps.filter((step) => step.required && !stepDone(profile, state, step)).map((step) => <li key={step.id}>{step.title}</li>)}
                    </ul>
                  </>
                )}
                <p className="kc-live-note">You can pause it any time.</p>
              </Modal.Body>
            </>
          ) : (
            <>
              <Modal.Header title="Go live" description={`${doneCount(profile, state)} steps done. ${onWorkflows(profile, state).length} workflows on.`} />
              <Modal.Body>
                <p>It will answer for {state.audience === 'it' ? 'your IT team' : 'everyone'}. You can pause it any time.</p>
              </Modal.Body>
            </>
          )}
          <Modal.Footer>
            <TextButton variant="secondary" onClick={close}>Not yet</TextButton>
            <TextButton variant="primary" disabled={curator && !ready(profile, state)} onClick={onGoLive}>{curator ? 'Set it live' : 'Go live'}</TextButton>
          </Modal.Footer>
        </Modal.Content>
      </Modal>

      <Modal open={state.sheet === 'learn'} onOpenChange={(open) => { if (!open) close(); }}>
        <Modal.Content size="sm">
          <Modal.Header title={learn?.title ?? 'Learn'} description={learn?.meta} />
          <Modal.Body><p>{learn?.body}</p></Modal.Body>
        </Modal.Content>
      </Modal>
    </>
  );
}

export function undoSnapshot(state: WorkerSnapshot): WorkerSnapshot {
  return { ...state, sheet: null, toast: null };
}
