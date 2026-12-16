import { Icon } from '@freshworks/dew-components';
import { Card } from '../../../components/ui';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { money, money2, num } from '../../../lib/roi/format';
import type { PeriodKey } from '../../../lib/roi/periods';
import type { CrewValue } from '../../../lib/roi/value';
import { LinkRow } from './LinkRow';
import { valuePath } from './paths';

const pct = (n: number) => `${num(n)}%`;

/** Who saved what and what each cost. Each row opens that worker; the last row is the crew total. */
export function WorkerValueTable({ crew, period }: { crew: CrewValue; period: PeriodKey }) {
  return (
    <Card tone="outline" pad="none" className="val-table-card">
      <div className="val-scroll">
        <table className="val-table">
          <caption className="ovw-sr">By worker</caption>
          <thead>
            <tr>
              <th scope="col">Worker</th>
              <th scope="col" className="n">Hours</th>
              <th scope="col" className="n">Saved</th>
              <th scope="col" className="n col-spend">Spend</th>
              <th scope="col" className="n col-net">Net</th>
              <th scope="col" className="n">ROI</th>
              <th scope="col" className="n">Cost per item</th>
              <th scope="col"><span className="ovw-sr">Open</span></th>
            </tr>
          </thead>
          <tbody>
            {crew.workers.map((w) => (
              <LinkRow key={w.id} to={valuePath(period, w.routeId)} label={`${w.name}: open details`}>
                <td>
                  <WorkerAvatar worker={w.id} size="sm" className="val-avatar" />
                  <b>{w.name}</b>
                </td>
                <td className="n">{num(w.hours)}</td>
                <td className="n">{money(w.saved)}</td>
                <td className="n col-spend">{money(w.cost)}</td>
                <td className="n col-net is-gain">{money(w.net)}</td>
                <td className="n">{pct(w.roiPct)}</td>
                <td className="n">{money2(w.costPerItem)} <span className="val-muted">per {w.unit}</span></td>
                <td className="n"><Icon name="ChevronRight" size="sm" color="var(--color-icon-secondary)" /></td>
              </LinkRow>
            ))}
            <tr className="val-total">
              <th scope="row">Crew</th>
              <td className="n"><b>{num(crew.hours)}</b></td>
              <td className="n"><b>{money(crew.saved)}</b></td>
              <td className="n col-spend"><b>{money(crew.cost)}</b></td>
              <td className="n col-net is-gain"><b>{money(crew.net)}</b></td>
              <td className="n"><b>{pct(crew.roiPct)}</b></td>
              <td />
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}
