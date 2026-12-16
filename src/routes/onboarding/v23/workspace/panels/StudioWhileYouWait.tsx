import { useEffect, useState } from 'react';
import { Icon } from '@freshworks/dew-components';
import googleDriveLogo from '@/assets/v23/studio-welcome/google-drive.png';
import notionLogo from '@/assets/v23/studio-welcome/notion.png';
import confluenceLogo from '@/assets/v23/studio-welcome/confluence.png';
import { prefersReducedMotionForDemo } from '../motionPreference';

const GOOGLE_DRIVE_APP_ID = 'drive';
const GOOGLE_DRIVE_AUTO_CONNECT_MS = 1600;

const APPS = [
  { id: 'drive', name: 'Google Drive', detail: 'Docs and folders', logo: googleDriveLogo },
  { id: 'notion', name: 'Notion', detail: 'Pages and team wikis', logo: notionLogo },
  { id: 'confluence', name: 'Confluence', detail: 'Another space', logo: confluenceLogo },
] as const;

export function StudioWhileYouWait() {
  const [connectedApps, setConnectedApps] = useState<Set<string>>(() => new Set());
  const [connectAnimatingIds, setConnectAnimatingIds] = useState<Set<string>>(() => new Set());

  const connectApp = (appId: string, animate: boolean) => {
    setConnectedApps((prev) => {
      if (prev.has(appId)) return prev;
      const next = new Set(prev);
      next.add(appId);
      return next;
    });
    if (animate) {
      setConnectAnimatingIds((prev) => new Set(prev).add(appId));
    }
  };

  useEffect(() => {
    if (prefersReducedMotionForDemo()) {
      connectApp(GOOGLE_DRIVE_APP_ID, false);
      return;
    }

    const id = window.setTimeout(() => {
      connectApp(GOOGLE_DRIVE_APP_ID, true);
    }, GOOGLE_DRIVE_AUTO_CONNECT_MS);

    return () => window.clearTimeout(id);
  }, []);

  return (
    <section className="studio-welcome__wait">
      <p className="studio-welcome__wait-kicker">Make the most of the wait</p>
      <h2 className="studio-welcome__wait-title">While your crew works</h2>
      <p className="studio-welcome__wait-copy">
        Take care of a quick setup task. Your workers will keep moving in the background.
      </p>

      <div className="studio-welcome__apps">
        <h3 className="studio-welcome__apps-title">Connect and authenticate your apps</h3>
        <p className="studio-welcome__apps-copy">
          Knowledge manager has found that you already use these apps, connect them to get more context
        </p>
        <div className="studio-welcome__app-row">
          {APPS.map((app) => {
            const connected = connectedApps.has(app.id);
            const connectAnimating = connectAnimatingIds.has(app.id);
            return (
              <article key={app.id} className="studio-welcome__app">
                <div className="studio-welcome__app-identity">
                  <img src={app.logo} alt="" width={40} height={40} />
                  <div>
                    <p className="studio-welcome__app-name">{app.name}</p>
                    <p className="studio-welcome__app-detail">{app.detail}</p>
                  </div>
                </div>
                <div className="studio-welcome__app-action">
                  <button
                    type="button"
                    className={`studio-welcome__app-cta${connected ? ' studio-welcome__app-cta--connected' : ''}${connectAnimating ? ' studio-welcome__app-cta--connecting' : ''}`}
                    disabled={connected}
                    aria-pressed={connected}
                    onAnimationEnd={(event) => {
                      if (event.animationName !== 'studio-welcome-app-cta-connect') return;
                      setConnectAnimatingIds((prev) => {
                        if (!prev.has(app.id)) return prev;
                        const next = new Set(prev);
                        next.delete(app.id);
                        return next;
                      });
                    }}
                    onClick={() => connectApp(app.id, !prefersReducedMotionForDemo())}
                  >
                    {connected ? (
                      <>
                        Connected
                        <Icon
                          name="Tick"
                          strokeColor="var(--color-text-semantic-success, #00795c)"
                          aria-hidden
                        />
                      </>
                    ) : (
                      'Connect'
                    )}
                  </button>
                  {connected && (
                    <span
                      className={`studio-welcome__app-sync-note${connectAnimating ? ' studio-welcome__app-sync-note--enter' : ''}`}
                    >
                      Auto-synced
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
