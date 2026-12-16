import { Card, CardHeader } from '../ui';
import { ValueHero } from '../value-hero';
import { calcHero } from '../../lib/roi/heroView';
import { hrs, money, money2, num, paybackLabel } from '../../lib/roi/format';
import type { ScenarioRun } from '../../lib/roi/scenarios';
import { perRequest } from './calc';

/** Payback is read over a year here: the calculator asks "how soon", not "inside this month". */
const PAYBACK_WINDOW_DAYS = 365;

export function CalcResults({ run }: { run: ScenarioRun }) {
  const per = perRequest(run);
  const payback = paybackLabel(run, PAYBACK_WINDOW_DAYS);
  const summary = [
    `Hours back a month: ${hrs(run.hours)}`,
    `Time saved a month: ${money(run.saved)}, ${money(run.saved * 12)} a year`,
    `Saved after the crew costs: ${money(run.net)}`,
    `Return on investment: ${num(run.roiPct)}%. ${payback}`,
  ].join('. ');

  /** The run carries no rate, but saved is hours times rate, so it comes back out. */
  const rate = run.hours > 0 ? run.saved / run.hours : 0;

  return (
    <>
      <p className="rc-sr" aria-live="polite" aria-atomic="true">{summary}</p>
      <ValueHero view={calcHero({ run, rate })} />
      <Card tone="raised" aria-label="Cost per request">
        <CardHeader title="Cost per request" />
        <dl className="rc-uc">
          <div><dt>Your team</dt><dd className="num">{money2(per.team)}</dd></div>
          <div><dt>The crew</dt><dd className="num is-good">{money2(per.crew)}</dd></div>
          <div><dt>You save, per request</dt><dd className="num is-good">{money2(per.save)}</dd></div>
        </dl>
      </Card>
    </>
  );
}
