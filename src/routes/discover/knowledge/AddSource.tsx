import { useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { SOURCE_APPS, SOURCE_CATALOG, dispatchStudio, getStudioState, type WorkerId } from '../../../lib/studio';
import { ConnectPresentation } from '../../../components/ConnectPresentation';
import { AppMark } from '../jobs/AppMark';

/** "Read its Docs, PDFs, Sheets and Slides", from the catalog's own content types. */
function accessLine(app: string): string {
  const types = SOURCE_CATALOG[app]?.types ?? [];
  return `Read its ${types.length < 2 ? types.join('') : `${types.slice(0, -1).join(', ')} and ${types[types.length - 1]}`}`;
}

/** One line on what each source holds, for Knowledge Curator's connector cards. */
const ABOUT: Record<string, string> = {
  Confluence: 'Spaces and pages your teams write and keep.',
  'Google Drive': 'Docs, Sheets and PDFs in shared drives.',
  SharePoint: 'Sites and document libraries across your company.',
};

export const markName = (app: string) => (app === 'Freshservice' ? 'Freshservice knowledge base' : app);

/**
 * The source types a worker can still add. Freshservice is already included; every other source needs a sign-in first.
 * `skillId` switches the new source on for that skill from the start. `onAdded` gets the new source's place in the list.
 */
export function AddSource({ worker, skillId, children, onAdded, variant = 'list', only }: { worker: WorkerId; skillId?: string; children?: React.ReactNode; onAdded: (index: number, app: string) => void; variant?: 'list' | 'cards' | 'tiles'; only?: readonly string[] }) {
  const [authApp, setAuthApp] = useState<string | null>(null);
  const have = getStudioState().sources[worker].map((source) => source.app);

  const add = (app: string) => {
    const index = getStudioState().sources[worker].length;
    dispatchStudio({ type: 'srcAdd', worker, app });
    if (skillId) dispatchStudio({ type: 'srcSkill', worker, index, skill: skillId });
    onAdded(index, app);
  };
  const request = (app: string) => (app === 'Freshservice' ? add(app) : setAuthApp(app));

  const rest = SOURCE_APPS.filter((app) => !have.includes(app) && (!only || only.includes(app)));
  const modal = authApp ? (
    <ConnectPresentation open app={authApp} access={accessLine(authApp)} onOpenChange={(next) => { if (!next) setAuthApp(null); }} onApprove={() => add(authApp)} />
  ) : null;

  // Knowledge Curator's "Connect more": the same cards as Connectors, with Connect at the foot. Once connected, a source leaves this grid and joins the list above.
  if (variant === 'tiles') {
    return (
      <>
        <ul className="tl-grid kn-tiles" aria-label="Sources you can connect">
          {rest.map((app) => (
            <li key={app} className="tl-card is-waiting">
              <span className="tl-card-body">
                <span className="tl-card-top"><span className="tl-card-mark"><AppMark app={markName(app)} /></span></span>
                <span className="tl-card-name"><b>{SOURCE_CATALOG[app]!.name}</b></span>
                <small className="tl-card-about">{ABOUT[app] ?? accessLine(app)}</small>
              </span>
              <span className="tl-card-end">
                <span className="tl-card-cta">
                  <TextButton variant="secondary" size="mini" type="button" aria-label={`Connect ${SOURCE_CATALOG[app]!.name}`} onClick={() => request(app)}>Connect</TextButton>
                </span>
              </span>
            </li>
          ))}
        </ul>
        {rest.length === 0 ? <p className="kn-empty">Every source is connected.</p> : null}
        {modal}
      </>
    );
  }

  // The skill pane's "Add another source": one card per source, and only its Connect button is a control.
  if (variant === 'cards') {
    return (
      <>
        <ul className="jb-srccards" aria-label="Sources you can add">
          {rest.map((app) => (
            <li key={app} className="jb-srccard">
              <AppMark app={markName(app)} />
              <span><b>{SOURCE_CATALOG[app]!.name}</b><small>{app === 'Freshservice' ? 'Included' : 'Connect with a sign-in'}</small></span>
              <TextButton variant="secondary" size="mini" type="button" prefixIcon="CirclePlus" aria-label={`Connect ${SOURCE_CATALOG[app]!.name}`} onClick={() => request(app)}>Connect</TextButton>
            </li>
          ))}
        </ul>
        {rest.length === 0 ? <p className="jb-dock-none">Every source is already connected.</p> : null}
        {modal}
      </>
    );
  }

  return (
    <>
      <div className="kn-add">
        {SOURCE_APPS.filter((app) => !have.includes(app)).map((app) => (
          <button key={app} type="button" onClick={() => request(app)}>
            <AppMark app={markName(app)} />
            <span><b>{SOURCE_CATALOG[app]!.name}</b><small>{app === 'Freshservice' ? 'Included' : 'Connect with a sign-in'}</small></span>
          </button>
        ))}
        {children}
      </div>
      {modal}
    </>
  );
}
