import { TextButton } from '@freshworks/dew-components';
import { CALC } from '../../lib/roi/config';
import { num } from '../../lib/roi/format';
import type { CalcMode } from './calc';

const D = CALC.defaults;

/** Says what kind of number this is, and offers the next step. */
export function CalcNote({ mode, onUseOwnData, onAfterLaunch }: {
  mode: CalcMode;
  onUseOwnData?: () => void;
  /** Absent when the "after launch" step is hidden. */
  onAfterLaunch?: () => void;
}) {
  const estimate = mode === 'estimate';
  return (
    <div className="rc-note" role="note">
      <div>
        <b>{estimate ? 'An estimate' : 'This uses your real requests'}</b>
        <span>
          {estimate
            ? `It uses typical numbers: ${num(D.employees)} employees, ${D.requestsPerEmployee} request each a month, ${D.minutes} minutes a request, and the crew handling ${D.share}%. The crew cost is a placeholder until your plan is set. Connect Freshservice to use your real requests.`
            : 'It counts your team’s time only, before what the crew costs. The crew cost is a placeholder until your plan is set. After you start, Value tracks what actually happened against this number.'}
        </span>
      </div>
      {estimate && onUseOwnData ? (
        <TextButton variant="primary" size="default" type="button" onClick={onUseOwnData}>Use my own data</TextButton>
      ) : null}
      {!estimate && onAfterLaunch ? (
        <TextButton variant="primary" size="default" type="button" onClick={onAfterLaunch}>See it after launch</TextButton>
      ) : null}
    </div>
  );
}
