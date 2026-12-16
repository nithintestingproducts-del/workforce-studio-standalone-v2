import { Card } from '../../../components/ui';
import { money, num } from '../../../lib/roi/format';
import type { ItemRow } from '../../../lib/roi/value';

/** Four numbers behind one kind of work. */
export function ValueKpis({ item, rate }: { item: ItemRow; rate: number }) {
  return (
    <div className="val-kpis">
      <Card pad="sm"><b>{num(item.count)}</b><span>{item.unit}</span></Card>
      <Card pad="sm"><b>{item.minutes} min</b><span>saved each</span></Card>
      <Card pad="sm"><b>{num(item.hours)} hrs</b><span>saved</span></Card>
      <Card pad="sm"><b>{money(item.saved)}</b><span>at {money(rate)} an hour</span></Card>
    </div>
  );
}
