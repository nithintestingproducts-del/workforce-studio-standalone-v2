/**
 * How close a worker is to going live: one segment per required step, filled as each is done.
 * Reads "2 of 3 ready" to everyone, and keeps its own label so it is never colour alone.
 */
export function SetupProgress({ done, total, ready }: { done: number; total: number; ready: boolean }) {
  return (
    <div className={`ui-progress${ready ? ' is-ready' : ''}`} role="img" aria-label={ready ? `All ${total} steps ready` : `${done} of ${total} steps ready`}>
      <span className="ui-progress-bar" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'is-on' : ''} />)}
      </span>
      <span className="ui-progress-text" aria-hidden="true">{ready ? 'Ready to go live' : `${done} of ${total} ready`}</span>
    </div>
  );
}
