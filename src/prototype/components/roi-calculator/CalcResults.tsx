import { Card, CardHeader, StatTile } from '../ui';
import { AnimatedNumber } from '../../routes/onboarding/shell/AnimatedNumber';
import { fte, hrs, money, money2, num, paybackLabel } from '../../lib/roi/format';
import type { ScenarioRun } from '../../lib/roi/scenarios';
import { perRequest } from './calc';

/** Payback is read over a year here: the calculator asks "how soon", not "inside this month". */
const PAYBACK_WINDOW_DAYS = 365;

export function CalcResults({ run }: { run: ScenarioRun }) {
  const per = perRequest(run);
  const payback = paybackLabel(run, PAYBACK_WINDOW_DAYS);
  const summary = [
    `Hours back a month: ${hrs(run.hours)}`,
    `Saved a month: ${money(run.saved)}`,
    `Net after the crew costs: ${money(run.net)}`,
    `Return on investment: ${num(run.roiPct)}%. ${payback}`,
  ].join('. ');

  return (
    <>
      <section className="rc-strip" aria-label="Results">
        <p className="rc-sr" aria-live="polite" aria-atomic="true">{summary}</p>
        <div className="rc-cells" aria-hidden="true">
          <StatTile
            label="Hours back a month"
            value={<><AnimatedNumber value={run.hours} format={num} /> hrs</>}
            note={`About ${fte(run.fte)} full-time people`}
          />
          <StatTile label="Saved a month" value={<AnimatedNumber value={run.saved} format={money} />} note={`${money(run.saved * 12)} a year`} />
          <StatTile label="Net after the crew costs" value={<AnimatedNumber value={run.net} format={money} />} note={`${money(run.net * 12)} a year`} />
          <StatTile
            label="Return on investment"
            value={<span><AnimatedNumber value={run.roiPct} format={num} />%</span>}
            note={payback}
          />
        </div>
      </section>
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
