import { createPortal } from 'react-dom';
import { IMPROVE_VERSION_LABEL, useImproveVersion, type ImproveVersion } from './version';
import './workflows.css';

/**
 * The V1 / V2 switch, only on the Improve pages and set apart from the product the way the Performance page's switcher is:
 * a small floating control at the bottom right. V1 is the first cut (you build it in Workflow Automator); V2 is the full experience.
 */
export function ImproveVersionSwitcher() {
  const [version, setVersion] = useImproveVersion();
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="proto">
      <div className="wfx-vswitch" role="group" aria-label="Improve version preview" title={version === 'v1' ? 'V1: you build the workflow in Workflow Automator yourself. Nothing is measured afterwards.' : 'V2: Improve drafts the workflow, tracks it and counts the time it gives back.'}>
        <span>Version</span>
        {(Object.keys(IMPROVE_VERSION_LABEL) as ImproveVersion[]).map((id) => (
          <button key={id} type="button" aria-pressed={version === id} onClick={() => setVersion(id)}>
            {IMPROVE_VERSION_LABEL[id]}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
