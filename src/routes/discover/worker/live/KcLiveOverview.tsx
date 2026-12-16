import { workerPath } from '../../../../lib/studio';
import { scaleMonthly } from '../../../../lib/roi/periods';
import { useKnowledgeCuratorLive } from '../page/useKnowledgeCuratorLive';
import type { KcPeriod } from '../page/kcTypes';
import { Link } from 'react-router-dom';
import { Delta, Roll } from './overview9/Overview9';
import { KcPicks } from './KcPicks';
import './kc-live.css';

/**
 * Knowledge Curator's Overview once it is live: how the period went, then what it recommends (most tickets first).
 * It only suggests, so there is no capacity figure here: nothing it does saves time until someone acts on it.
 * Numbers are the Curator's example data; "Tickets analysed" and each change against the period before are examples too.
 */

/** Tickets read in a 30-day month, in the example, and how each Activity number changed over the 7 days before (scaled for longer periods). */
const ANALYSED_PER_MONTH = 1766;
const CHANGE_PER_WEEK = { drafted: 1, analysed: 36, published: 1, accepted: 2, dismissed: 0 };

export function kcPeriodOf(period: string): KcPeriod {
  return period === '7' || period === '90' ? period : '30';
}

function Tile({ label, value, sub, change, down = false, tone = 'plain', size = 'small' }: {
  label: string; value: string | number; sub?: React.ReactNode; change?: string; down?: boolean;
  /** Blue and green tints, as on the other workers' Overviews. */
  tone?: 'plain' | 'blue' | 'info' | 'green'; size?: 'big' | 'small' | 'text';
}) {
  return (
    <li className={`kl-tile is-${tone} is-${size}`}>
      <span className="kl-tile-l">{label}</span>
      <p className="kl-tile-v num"><b>{typeof value === 'number' ? <Roll value={value.toLocaleString('en-US')} /> : value}</b>{change ? <Delta text={change} down={down} /> : null}</p>
      {sub ? <em className="kl-tile-s">{sub}</em> : null}
    </li>
  );
}

export function KcLiveOverview({ period }: { period: KcPeriod }) {
  const kc = useKnowledgeCuratorLive(period);
  // Needs your attention is about right now, so it never follows the period.
  const now = useKnowledgeCuratorLive('30');
  const days = kc.periodMeta.days;
  const p = kc.pipeline;
  const weeks = days / 7;
  // The PM's mock compares every period with the one before it, so the Activity tiles do too (example changes), even though the rest of the Curator's data only has that for 30 days.
  const change = (perWeek: number) => (perWeek === 0 ? 'No change' : `▲ ${Math.round(perWeek * weeks)}`);

  const improve = workerPath('kc', 'improve');

  return (
    <div className="o9">
      {/* One blue card, like Capacity created on the other workers: the period's activity. The period switch lives in the status line above, outside the card. */}
      <section className="o9-card o9-hero2 kl-hero" aria-label="Knowledge Curator at a glance">
        <div className="kl-part" role="group" aria-labelledby="kl-act">
          <header className="kl-head">
            <div><h2 id="kl-act">Activity</h2><p>{kc.periodMeta.label}, compared with {kc.periodMeta.compare.replace(/^vs\.?\s*/i, '')}</p></div>
          </header>
          <ul className="kl-tiles is-6">
            <Tile label="Tickets analysed" value={Math.round(scaleMonthly(ANALYSED_PER_MONTH, days))} change={change(CHANGE_PER_WEEK.analysed)} tone="blue" size="big" />
            <Tile label="Articles drafted" value={p.found} change={change(CHANGE_PER_WEEK.drafted)} tone="info" size="big" />
            <Tile label="Articles published" value={p.published} change={change(CHANGE_PER_WEEK.published)} tone="green" />
            <Tile label="Recommendations accepted" value={p.accepted} change={change(CHANGE_PER_WEEK.accepted)} tone="plain" />
            <Tile label="Recommendations dismissed" value={p.rejected} change={change(CHANGE_PER_WEEK.dismissed)} tone="plain" />
          </ul>
        </div>
      </section>

      {/* The same cards as Knowledge Curator's Recommendations page, so a recommendation looks and works the same wherever it is found. */}
      <section className="o9-glass" aria-label="Recommendations">
        <div className="o9-glass-in">
          <header className="o9-head">
            <div><h2>Recommendations</h2><p>The three to act on first. Review one to see why; nothing changes until you do.</p></div>
            <Link className="o9-link" to={improve}>See all {now.queue.waiting} →</Link>
          </header>
          <KcPicks />
        </div>
      </section>
    </div>
  );
}
