import type { ReactNode } from 'react';

/** One metric: a quiet label, a large tabular value, and an optional note. */
export function StatTile({
  label,
  value,
  note,
  delta,
  tone,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  delta?: ReactNode;
  tone?: 'success' | 'warning' | 'danger';
}) {
  return (
    <div className={`ui-stat${tone ? ` is-${tone}` : ''}`}>
      <span className="ui-stat-label">{label}</span>
      <span className="ui-stat-value num">
        {value}
        {delta ? <em className="ui-stat-delta">{delta}</em> : null}
      </span>
      {note ? <span className="ui-stat-note">{note}</span> : null}
    </div>
  );
}
