import { Badge } from '@/components/ui/Badge';
import type { KcLive } from '../kcTypes';
import './kc-setup.css';

/** A compact preview of the Live Overview, from the example data only. */
export function KcSetupPeek({ kc, open, onToggle }: { kc: KcLive; open: boolean; onToggle: () => void }) {
  return (
    <section className="kcs-peek-wrap">
      <button type="button" className="wp-peek kcs-peek ui-card is-raised pad-none" aria-expanded={open} aria-controls="kcs-peek-panel" onClick={onToggle}>
        <div>
          <b>See what this page becomes after go-live</b>
          <span>The Overview shows what it found and what is waiting for you.</span>
        </div>
        <span className="wp-peek-cta">{open ? 'Hide the preview' : 'Show the preview'}</span>
      </button>
      {open ? (
        <div id="kcs-peek-panel" className="ui-card is-raised pad-none kcs-panel">
          <div className="kcs-panel-head">
            <b>{kc.periodMeta.label}</b>
            <Badge tone="info">{kc.example.label}</Badge>
          </div>
          <ul className="kcs-tiles" aria-label="Pipeline">
            {kc.pipeline.stats.map((stat) => (
              <li key={stat.id} className="kcs-tile"><b>{stat.value}</b><span>{stat.label}</span></li>
            ))}
          </ul>
          <p className="wp-d">You review drafts and findings here. Nothing is published on its own.</p>
        </div>
      ) : null}
    </section>
  );
}
