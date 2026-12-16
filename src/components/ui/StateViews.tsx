import type { ReactNode } from 'react';

/** Empty, error and loading all share one shape: say what happened, say what to do next. */
export function EmptyState({
  title,
  body,
  action,
  tone = 'neutral',
  compact = false,
}: {
  title: string;
  body?: string;
  /** The next step, as a button or link. */
  action?: ReactNode;
  tone?: 'neutral' | 'danger';
  compact?: boolean;
}) {
  return (
    <div className={`ui-state is-${tone}${compact ? ' is-compact' : ''}`} role={tone === 'danger' ? 'alert' : undefined}>
      <p className="ui-state-title">{title}</p>
      {body ? <p className="ui-state-body">{body}</p> : null}
      {action ? <div className="ui-state-action">{action}</div> : null}
    </div>
  );
}

/** A loading placeholder. It shimmers with transform only (see ui.css). */
export function Skeleton({
  lines = 3,
  height,
  className = '',
}: {
  lines?: number;
  height?: number;
  className?: string;
}) {
  if (height) {
    return <div className={`ui-skeleton ${className}`} style={{ height }} aria-hidden="true" />;
  }
  return (
    <div className={`ui-skeleton-lines ${className}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="ui-skeleton" style={{ width: i === lines - 1 ? '62%' : '100%' }} />
      ))}
    </div>
  );
}
