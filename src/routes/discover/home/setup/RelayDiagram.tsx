import type { CSSProperties } from 'react';
import { Icon } from './icons';
import type { RelayStep, Worker, WorkerKey } from './types';
import { useInViewOnce } from './useInViewOnce';
import { WorkerMark } from './WorkerMark';

export interface RelayDiagramProps {
  steps: RelayStep[];
  workers: Record<WorkerKey, Worker>;
  /** The loop line under the diagram (copy.chapter2.relay.loop). */
  loop: string;
  /** The label on the "you" node (copy.chapter2.relay.youLabel). */
  youLabel: string;
}

/** B: four nodes joined by dashed connectors that draw in once, as the card scrolls into view. */
export function RelayDiagram({ steps, workers, loop, youLabel }: RelayDiagramProps) {
  const [ref, seen] = useInViewOnce<HTMLDivElement>(0.35);

  return (
    <div ref={ref} className={`ps-card ps-relay${seen ? ' is-in' : ''}`}>
      <ol className="ps-relay__list" role="list">
        {steps.map((step, i) => (
          <li key={step.n} className="ps-relay__node" role="listitem" style={{ '--i': i } as CSSProperties}>
            <div className="ps-relay__who">
              {step.actor === 'you' ? (
                <span className="ps-relay__you">{youLabel}</span>
              ) : (
                <WorkerMark worker={workers[step.actor]} size="lg" />
              )}
              <span className="ps-relay__n" aria-hidden="true">
                {step.n}
              </span>
            </div>
            <div className="ps-relay__text">
              <strong>{step.title}</strong>
              <p>{step.body}</p>
            </div>
            {i < steps.length - 1 ? (
              <span className="ps-relay__link" aria-hidden="true">
                <i />
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      <p className="ps-relay__loop">
        <Icon name="loop" />
        {loop}
      </p>
    </div>
  );
}
