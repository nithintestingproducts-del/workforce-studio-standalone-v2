import type { ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { fte, hrs, money, num } from '../../../../lib/roi/format';
import { StatusPill } from '../../../onboarding/shell/pieces';
import './before.css';

export type SavingsEstimateBannerProps = {
  /** Unrounded estimate. Rounded here, at display. */
  estimate: { hours: number; fte: number; yearly: number };
  /** IT requests last month that the estimate ran over. */
  requestCount: number;
  /** Hourly cost of your team's time, in dollars. */
  rate: number;
  /** Opens the savings breakdown. */
  onExplain: () => void;
  /** Optional art on the right. Hidden at 980px and below. */
  art?: ReactNode;
};

/** Before launch: what the crew would have saved. Always labelled as an estimate (spec §4). */
export function SavingsEstimateBanner({ estimate, requestCount, rate, onExplain, art }: SavingsEstimateBannerProps) {
  return (
    <section className="ovw-wash ovw-est" aria-labelledby="ovw-est-title">
      <div className="ovw-est-copy">
        <StatusPill tone="success">What you could save</StatusPill>
        <h2 id="ovw-est-title" className="ovw-est-title">
          You can save significant time and money by putting your workers on IT.
        </h2>
        <p className="ovw-est-body">
          We ran last month’s {num(requestCount)} IT requests through the crew you picked. This is what it would
          have handled.
        </p>

        <dl className="ovw-est-stats">
          <div>
            <dt>Hours back a month</dt>
            <dd className="num">{hrs(estimate.hours)}</dd>
          </div>
          <div>
            <dt>Equal to</dt>
            <dd className="num">{fte(estimate.fte)} people</dd>
          </div>
          <div>
            <dt>Saved a year</dt>
            <dd className="num">{money(estimate.yearly)}</dd>
          </div>
        </dl>

        <div className="ovw-est-foot">
          <p>
            An estimate from your own requests. It counts your team’s time at ${rate} an hour, before what the crew
            costs.
          </p>
          <TextButton variant="secondary" size="mini" type="button" onClick={onExplain}>
            How we calculate this
          </TextButton>
        </div>
      </div>
      {art ? (
        <div className="ovw-est-art" aria-hidden="true">
          {art}
        </div>
      ) : null}
    </section>
  );
}
