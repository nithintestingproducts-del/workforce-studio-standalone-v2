import { AppRow } from './AppRow';
import type { AppView } from './derive';
import type { AppId } from './types';
import './before.css';

export type AppsListProps = {
  apps: AppView[];
  onConnect: (id: AppId) => void;
};

/** Apps skipped in set-up, with what each unlocks. Hides the section when none are left. */
export function AppsList({ apps, onConnect }: AppsListProps) {
  const skipped = apps.filter((app) => !app.core && !app.connected);
  if (skipped.length === 0) return null;

  const anyBusy = apps.some((app) => app.busy);

  return (
    <section className="ovw-section" aria-labelledby="ovw-apps-title">
      <div className="ovw-section-head">
        <div>
          <h3 id="ovw-apps-title">Unlock more with your apps</h3>
          <p>Not connected yet. Each unlocks work your crew can’t do today.</p>
        </div>
      </div>
      <div className="ovw-list">
        {skipped.map((app) => (
          <AppRow
            key={app.id}
            name={app.name}
            detail={app.connected || app.core ? app.purpose : app.unlocks}
            logo={app.logo}
            connected={app.connected}
            busy={app.busy}
            disabled={anyBusy}
            onConnect={() => onConnect(app.id)}
          />
        ))}
      </div>
    </section>
  );
}
