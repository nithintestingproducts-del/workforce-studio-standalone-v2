import { Icon } from '@freshworks/dew-components';
import { StatTile } from '../../../../components/ui';
import { AnimatedNumber } from '../../../onboarding/shell/AnimatedNumber';
import { ProgressRing } from './ProgressRing';
import './after.css';

export type FirstWeekProps = {
  title: string;
  lead: string;
  /** Today's counts. */
  today: readonly { id: string; label: string; value: number }[];
  checklistTitle: string;
  checklist: readonly { id: string; label: string; done?: boolean }[];
};

/** First week after launch: today's counts and a checklist, instead of empty charts. */
export function FirstWeek({ title, lead, today, checklistTitle, checklist }: FirstWeekProps) {
  const done = checklist.filter((item) => item.done).length;
  const pct = checklist.length === 0 ? 0 : Math.round((done / checklist.length) * 100);
  return (
    <section className="ovw-wash ovw-firstweek" aria-label={title}>
      <div className="ovw-firstweek-head">
        <h3>{title}</h3>
        <p>{lead}</p>
      </div>
      <div className="ovw-firstweek-body">
        <div className="ovw-today">
          <h4>Today so far</h4>
          <div className="ovw-today-grid">
            {today.map((item) => (
              <StatTile key={item.id} label={item.label} value={<AnimatedNumber value={item.value} />} />
            ))}
          </div>
        </div>
        <div className="ovw-checklist">
          <div className="ovw-checklist-head">
            <ProgressRing pct={pct} size={44} />
            <h4>{checklistTitle}</h4>
          </div>
          <ul>
            {checklist.map((item) => (
              <li key={item.id} className={item.done ? 'is-done' : undefined}>
                <span className="ovw-tick" aria-hidden="true">
                  {item.done ? <Icon name="Check" size="sm" /> : null}
                </span>
                <span>{item.label}</span>
                <span className="ovw-sr">{item.done ? ' (done)' : ' (to do)'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
