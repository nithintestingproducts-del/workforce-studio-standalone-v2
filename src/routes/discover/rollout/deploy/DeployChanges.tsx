import { SliderPanel, TextButton } from '@freshworks/dew-components';
import { deployChanges, getStudioState, undoAllDeployChanges, undoDeployChange, useStudio } from '../../../../lib/studio';

/**
 * What you changed since the last deploy, one row each. Undo a single change, or all of them. Nothing here touches what is live:
 * undoing only puts the working copy back the way the live deploy has it.
 */
export function DeployChanges({ onClose, onUndone }: { onClose: () => void; onUndone: (text: string) => void }) {
  const state = useStudio();
  const changes = deployChanges(state);
  const undo = (id: string) => {
    const change = changes.find((item) => item.id === id);
    if (!change) return;
    undoDeployChange(getStudioState(), change);
    onUndone(`${change.title} is back to what is live.`);
    if (changes.length <= 1) onClose();
  };
  const undoAll = () => { undoAllDeployChanges(getStudioState); onUndone('Everything is back to what is live.'); onClose(); };

  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label="Changes since the last deploy">
        <SliderPanel.Content.Heading title="Changes since the last deploy" description="These are the things you changed. Do you want to discard them?" />
        <SliderPanel.Content.Body>
          {changes.length ? (
            <ul className="dpc-list">
              {changes.map((change) => (
                <li key={change.id} className="dpc-row">
                  <span className="dpc-t"><b>{change.title}</b><small>{change.line}</small></span>
                  <TextButton variant="secondary" size="mini" type="button" aria-label={`Discard the change to ${change.title}`} onClick={() => undo(change.id)}>Discard</TextButton>
                </li>
              ))}
            </ul>
          ) : <p className="dpc-empty">Nothing has changed. What you see is what is live.</p>}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="dpc-foot">
          <TextButton variant="secondary" type="button" onClick={onClose}>Close</TextButton>
          <TextButton variant="primary" type="button" disabled={!changes.length} onClick={undoAll}>Discard all changes</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
