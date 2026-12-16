import { SliderPanel, TextButton } from '@freshworks/dew-components';
import { dispatchStudio, useStudio, type AppGroup } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';

/** "Add an app": the catalog apps for the group. Only catalog apps can be added; there is no bring-your-own tool. */
export function AddAppSheet({ group, onClose, onNote }: { group: AppGroup; onClose: () => void; onNote: (text: string) => void }) {
  const state = useStudio();
  const added = state.addedApps[group.name] ?? [];
  const catalog = group.catalogExtras.filter((app) => !added.includes(app));

  const add = (app: string) => {
    dispatchStudio({ type: 'addApp', group: group.name, app });
    onNote(`${app} added to ${group.name}. ${group.kind === 'need' ? 'Choose “Use it” to make the skills use it.' : 'Connect it to turn it on.'}`);
    onClose();
  };

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label="Add an app">
        <SliderPanel.Content.Heading customHeader={<div className="tl-sheet-head"><h3>Add an app</h3><p>{group.name} · {group.meaning}</p></div>} />
        <SliderPanel.Content.Body className="tl-sheet-body">
          {catalog.length ? (
            <section aria-labelledby="tl-cat">
              <h4 id="tl-cat">From the catalog</h4>
              <ul className="tl-opts">
                {catalog.map((app) => (
                  <li key={app}>
                    <button type="button" className="tl-opt" onClick={() => add(app)}>
                      <AppMark app={app} />
                      <span><b>{app}</b><small>Connects with a sign-in</small></span>
                      <span className="tl-plus" aria-hidden="true">+</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {catalog.length ? null : <p className="tl-sheet-empty">Every app for {group.name.toLowerCase()} is already here.</p>}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="tl-sheet-foot">
          <TextButton variant="primary" type="button" onClick={onClose}>Done</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
