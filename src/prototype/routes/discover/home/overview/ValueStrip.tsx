import { Link } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import { Badge, StatTile } from '../../../../components/ui';
import { useCanViewValue } from '../../../../lib/roi/access';
import { fte, money, num, paybackDay, paybackLabel } from '../../../../lib/roi/format';
import { CountNumber } from './CountNumber';
import type { ResultsView } from './derive';
import './after.css';

export type ValueStripProps = {
  /** Measured figures for the selected period (see `resultsView`). */
  results: Pick<ResultsView, 'period' | 'hours' | 'fte' | 'saved' | 'net' | 'roiPct' | 'cost' | 'paybackDays' | 'days'>;
  /** Hourly cost of your team's time, in dollars. */
  rate: number;
  /** Change in hours against the period before, in percent. */
  trendPct?: number;
  /** Opens "How we calculate this". */
  onExplain: () => void;
};

/** After launch: four measured figures on one light wash card. Never the dark strip. */
export function ValueStrip({ results, rate, trendPct = 16, onExplain }: ValueStripProps) {
  const canViewValue = useCanViewValue();
  // The shared rule: null when the crew has not paid for itself inside the period.
  const days = paybackDay(results, results.days);
  const summary = [
    `Human hours saved: ${num(results.hours)} hrs`,
    `Saved: ${money(results.saved)}`,
    `Return on investment: ${num(results.roiPct)}%`,
    paybackLabel(results, results.days),
  ].join('. ');

  return (
    <section className="ovw-wash ovw-value" aria-label="What your crew saved">
      <div className="ovw-value-head">
        <Badge tone="success" dot>
          Measured
        </Badge>
        <span className="ovw-value-links">
          {canViewValue ? (
            <Link className="ovw-link" to={`/discover/economics?period=${results.period}`}>
              See Value
              <Icon name="ArrowRight" size="sm" color="currentColor" className="ovw-link-arrow" />
            </Link>
          ) : null}
          <TextButton variant="link" size="default" type="button" className="ovw-quiet" onClick={onExplain}>
            How we calculate this
          </TextButton>
        </span>
      </div>

      {/* One calm announcement per change; the counting numbers below stay out of the live region. */}
      <p className="ovw-sr" aria-live="polite" aria-atomic="true">
        {summary}
      </p>

      <div className="ovw-strip" aria-hidden="true">
        <StatTile
          label="Human hours saved"
          value={
            <>
              <CountNumber value={results.hours} format={num} /> hrs
            </>
          }
          delta={<>↑ {trendPct}%</>}
          note={`About ${fte(results.fte)} full-time people`}
        />
        <StatTile
          label="Saved"
          value={<CountNumber value={results.saved} format={money} />}
          note={`At ${money(rate)} an hour`}
        />
        <StatTile
          label="Return on investment"
          value={
            /* One child: .ui-stat-value is a flex row with a gap, which would split "339" and "%". */
            <span>
              <CountNumber value={results.roiPct} format={num} />%
            </span>
          }
          note={`${money(results.net)} more than it cost`}
        />
        <StatTile
          label="Paid for itself in"
          value={
            days === null ? (
              <span>Not yet</span>
            ) : (
              <>
                <CountNumber value={days} format={num} /> {days === 1 ? 'day' : 'days'}
              </>
            )
          }
          note={`Crew cost ${money(results.cost)}`}
        />
      </div>
    </section>
  );
}
