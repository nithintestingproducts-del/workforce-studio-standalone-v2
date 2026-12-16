import { Icon } from '@freshworks/dew-components';
import { Card, CardHeader } from '../../../components/ui';
import { money, num } from '../../../lib/roi/format';
import type { PeriodKey } from '../../../lib/roi/periods';
import type { ItemRow } from '../../../lib/roi/value';
import { LinkRow } from './LinkRow';
import { valuePath } from './paths';

/** What one worker did, by kind of work. Each row opens that kind of work. */
export function ItemValueTable({ routeId, items, period }: { routeId: string; items: ItemRow[]; period: PeriodKey }) {
  return (
    <Card tone="outline" pad="none" className="val-table-card">
      <div className="val-table-head">
        <CardHeader title="What it did" meta="Hours = how many × minutes your team would have spent" />
      </div>
      <div className="val-scroll">
        <table className="val-table">
          <thead>
            <tr>
              <th scope="col">Kind of work</th>
              <th scope="col" className="n">How many</th>
              <th scope="col" className="n">Minutes saved each</th>
              <th scope="col" className="n">Hours</th>
              <th scope="col" className="n">Saved</th>
              <th scope="col"><span className="ovw-sr">Open</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <LinkRow key={item.id} to={valuePath(period, routeId, item.id)} label={`${item.name}: open requests`}>
                <td><b>{item.name}</b></td>
                <td className="n">{num(item.count)} <span className="val-muted">{item.unit}</span></td>
                <td className="n">{item.minutes}</td>
                <td className="n">{num(item.hours)}</td>
                <td className="n">{money(item.saved)}</td>
                <td className="n"><Icon name="ChevronRight" size="sm" color="var(--color-icon-secondary)" /></td>
              </LinkRow>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
