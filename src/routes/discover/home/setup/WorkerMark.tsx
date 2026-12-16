import './worker-mark.css';

export type WorkerMarkSize = 'sm' | 'md' | 'lg';

interface WorkerMarkProps {
  worker: { name: string; initials: string; color: string };
  size?: WorkerMarkSize;
}

/** A worker's rounded-square avatar. Decorative: the name always sits next to it. */
export function WorkerMark({ worker, size = 'md' }: WorkerMarkProps) {
  return (
    <span className={`ps-mark ps-mark--${size}`} style={{ background: worker.color }} aria-hidden="true">
      {worker.initials}
    </span>
  );
}
