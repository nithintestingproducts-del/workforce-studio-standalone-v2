import { Card, CardHeader } from '../../../../components/ui';
import './after.css';

export type OutcomeRow = {
  id: string;
  label: string;
  /** Whole percent of requests. */
  pct: number;
  /** Bar colour: success, brand (`info`), warning or neutral. */
  tone: 'success' | 'info' | 'warning' | 'neutral';
};

export type OutcomesBarsProps = {
  rows: readonly OutcomeRow[];
  /** The trend in your team's share. */
  note: string;
  /** The period, e.g. "Last 30 days". */
  periodLabel: string;
};

/** "Where requests ended up": solved, passed to a worker, to a person, no answer. */
export function OutcomesBars({ rows, note, periodLabel }: OutcomesBarsProps) {
  return (
    <Card>
      <CardHeader title="Where requests ended up" meta={periodLabel} />
      <div className="ovw-outcomes">
        {rows.map((row) => (
          <div key={row.id} className="ovw-outcome">
            <span>{row.label}</span>
            <div className={`ovw-bar is-${row.tone}`} aria-hidden="true">
              <i style={{ width: `${row.pct}%` }} />
            </div>
            <b className="num">{row.pct}%</b>
          </div>
        ))}
      </div>
      <p className="ovw-outcomes-note">{note}</p>
    </Card>
  );
}
