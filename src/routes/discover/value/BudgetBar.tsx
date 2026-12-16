import { Card, CardHeader } from '../../../components/ui';
import { BUDGET } from '../../../lib/roi/config';
import { money } from '../../../lib/roi/format';
import type { BudgetView } from '../../../lib/roi/value';

/** Spend against the budget. The bar turns amber at 80%. */
export function BudgetBar({ budget }: { budget: BudgetView }) {
  const warnAt = Math.round(BUDGET.warnAt * 100);
  return (
    <Card aria-label="Budget">
      <CardHeader title="Budget" meta="This month" />
      <div
        className={`val-budget is-${budget.level}`}
        role="progressbar"
        aria-label="Spend against budget"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(budget.fillPct)}
        aria-valuetext={`${money(budget.spend)} of ${money(budget.budget)}`}
      >
        <i style={{ transform: `scaleX(${budget.fillPct / 100})` }} />
      </div>
      <p className="val-muted val-budget-note">
        {money(budget.spend)} of {money(budget.budget)} · we warn you at {warnAt}%
      </p>
    </Card>
  );
}
