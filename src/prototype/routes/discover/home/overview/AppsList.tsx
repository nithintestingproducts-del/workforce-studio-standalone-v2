import { AppRow } from './AppRow';
import type { AppView } from './derive';
import type { AppId } from './types';
import './before.css';

export type AppsListProps = {
  apps: AppView[];
  /** `all` before launch; `skipped` after, which hides the section when none are left. */
  mode: 'all' | 'skipped';
  onConnect: (id: AppId) => void;
};

/** Apps with what each unlocks. Core apps are always connected; the rest are the ones skipped in set-up. */
export function AppsList({ apps, mode, onConnect }: AppsListProps) {
  const skipped = apps.filter((app) => !app.core && !app.connected);
  if (mode === 'skipped' && skipped.length === 0) return null;

  const rows = mode === 'all' ? apps : skipped;
  const anyBusy = apps.some((app) => app.busy);
  const title = mode === 'all' ? 'Connect more apps' : 'Unlock more with your apps';
  const sub =
    mode === 'all'
      ? skipped.length > 0
        ? `${skipped.length} you skipped during set-up. Each one unlocks workflows that are waiting.`
        : 'Everything is connected.'
      : 'Not connected yet. Each unlocks work your crew can’t do today.';

  return (
    <section className="ovw-section" aria-labelledby="ovw-apps-title">
      <div className="ovw-section-head">
        <div>
          <h3 id="ovw-apps-title">{title}</h3>
          <p>{sub}</p>
        </div>
      </div>
      <div className="ovw-list">
        {rows.map((app) => (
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
