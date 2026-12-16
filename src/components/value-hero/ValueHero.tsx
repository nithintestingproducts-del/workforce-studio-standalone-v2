import type { ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import type { HeroView } from '../../lib/roi/heroView';
import type { PeriodKey } from '../../lib/roi/periods';
import { ValueFacts } from './ValueFacts';
import { ValueLedger } from './ValueLedger';
import './value-hero.css';

export type ValueHeroProps = {
  view: HeroView;
  period?: PeriodKey;
  /** Small tag in the row above the card, e.g. an "estimate" badge. */
  badge?: ReactNode;
  /** Links in the row above the card, e.g. "See Value". */
  links?: ReactNode;
  /** Shows the "How we calculate this" button. Leave out and the button is not rendered. */
  onExplain?: () => void;
  /** Count the hours up when the figure changes. */
  animate?: boolean;
  /** Goes on the card itself. */
  className?: string;
  /** Id of a heading that already names this card, so it is not announced twice. */
  labelledBy?: string;
};

/** Only the aria-hidden facts block. The ledger is real markup, so repeating it would read twice. */
function summaryOf(facts: HeroView['facts']): string {
  return `${facts.map((f) => `${f.figure}, ${f.caption}`).join('. ')}.`;
}

/**
 * Two facts and the ledger that adds up to what was saved. Presentational: the caller builds the
 * view (`crewHero`, `workerHero`, `calcHero`) and decides what the buttons do. Badge and links
 * sit in a row above the card and the ROI line under it, so the card itself is just the figures.
 */
export function ValueHero({
  view, period, badge, links, onExplain, animate = false, className, labelledBy,
}: ValueHeroProps) {
  const name = labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': view.label };

  return (
    <div className="vh-root">
      {badge || links ? (
        <div className="vh-head">
          {badge ? <div className="vh-badge">{badge}</div> : null}
          {links}
        </div>
      ) : null}
      <section className={className ? `vh ${className}` : 'vh'} data-period={period} {...name}>
        <div className="vh-body">
          <div className="vh-main">
            <ValueFacts facts={view.facts} summary={summaryOf(view.facts)} animate={animate} />
            {onExplain ? (
              <TextButton variant="link" size="default" type="button" className="vh-link" onClick={onExplain}>
                How we calculate this
              </TextButton>
            ) : null}
          </div>
          <ValueLedger rows={view.ledger} />
        </div>
      </section>
      {view.meta ? <p className="vh-meta">{view.meta.roi} · {view.meta.payback}</p> : null}
    </div>
  );
}
