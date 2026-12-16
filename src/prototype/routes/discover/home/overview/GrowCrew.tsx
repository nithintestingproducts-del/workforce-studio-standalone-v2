import { TextButton } from '@freshworks/dew-components';
import { Card, CardHeader } from '../../../../components/ui';
import './after.css';

export type GrowItem = { id: string; title: string; body: string; cta: string };

export type GrowCrewProps = {
  items: readonly GrowItem[];
  onAct: (id: string) => void;
};

/** "Grow your crew": add HR, add Facilities, start another worker. */
export function GrowCrew({ items, onAct }: GrowCrewProps) {
  return (
    <Card>
      <CardHeader title="Grow your crew" />
      <div className="ovw-card-rows">
        {items.map((item) => (
          <div key={item.id} className="ovw-row">
            <div className="ovw-row-copy">
              <b>{item.title}</b>
              <span>{item.body}</span>
            </div>
            <TextButton variant="secondary" size="mini" type="button" onClick={() => onAct(item.id)}>
              {item.cta}
            </TextButton>
          </div>
        ))}
      </div>
    </Card>
  );
}
