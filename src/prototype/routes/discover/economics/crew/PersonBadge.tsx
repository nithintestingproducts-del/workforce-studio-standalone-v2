import { Icon } from '@freshworks/dew-components';
import { num } from '../../../../lib/roi/format';

/** One person, filled: a head and shoulders. */
function Person() {
  return (
    <Icon name="LeftNavBar/UserSelected" size="md" color="currentColor" />
  );
}

/**
 * Digit FTEs inside Capacity created: one person icon, the FTE figure beside it, then the same figure
 * in plain words ("About 3 people working full time"). Hover explains the formula.
 */
export function PersonBadge({ fte }: { fte: number }) {
  const people = Math.max(1, Math.round(fte));
  return (
    <div className="eco-badge" title="Capacity created ÷ hours of one full-time person for the period (2,080 hours a year)">
      <span className="eco-badge-ppl" aria-hidden="true">
        <Person />
      </span>
      <span className="eco-badge-text">
        <span className="eco-badge-v"><b className="num">{fte.toFixed(1)}</b> digit FTEs</span>
        <span className="eco-badge-sub">About {num(people)} {people === 1 ? 'person' : 'people'} working full time</span>
      </span>
    </div>
  );
}
