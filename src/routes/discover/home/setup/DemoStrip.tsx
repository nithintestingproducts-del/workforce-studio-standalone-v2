import { WorkerMark } from './WorkerMark';
import type { DemoCopy, Worker } from './types';

/** Three bubbles joined by dashed arrows: the ask, the worker's steps, the result. Stacks under 1000px. */
export function DemoStrip({ demo, worker }: { demo: DemoCopy; worker: Worker }) {
  return (
    <div className="ps-demo" role="group" aria-label={demo.ariaLabel}>
      <div className="ps-bub">
        <small>{demo.ask.label}</small>
        {demo.ask.text}
      </div>
      <span className="ps-arrow" aria-hidden="true" />
      <div className="ps-bub ps-bub--worker" style={{ ['--ps-bub-accent' as string]: worker.color }}>
        <b className="ps-bub__who">
          <WorkerMark worker={worker} size="md" />
          {worker.name}
        </b>
        <ol className="ps-bub__steps">
          {demo.worker.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      <span className="ps-arrow" aria-hidden="true" />
      <div className="ps-bub ps-bub--done">
        <small>{demo.done.label}</small>
        <b>{demo.done.title}</b>
        <div className="ps-bub__alt">{demo.done.alt}</div>
      </div>
    </div>
  );
}
