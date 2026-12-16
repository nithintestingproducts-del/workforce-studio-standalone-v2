import type { CSSProperties } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { Badge, Card } from '../../../../components/ui';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { num } from '../../../../lib/roi/format';
import { CountNumber } from '../../../../components/CountNumber';
import type { WorkerCardView } from './derive';
import type { WorkerId } from './types';
import './after.css';

export type WorkerShare = Pick<WorkerCardView, 'id' | 'name' | 'hours' | 'sharePct'> & {
  /** `limits` reads "Live · with limits". A `notStarted` worker has no hours to show. */
  status: 'live' | 'limits' | 'notStarted';
  /** Stats line: volume and quality, shown as "{volume} · {quality}". */
  volume?: string;
  quality?: string;
};

export type WorkerShareCardsProps = {
  workers: WorkerShare[];
  onOpen: (id: WorkerId) => void;
  /** Cards and bars rise in once. Pass it for the first Home visit only; a period change never replays it. */
  intro?: boolean;
};

const STATUS = {
  live: { label: 'Live', tone: 'success', dot: true },
  limits: { label: 'Live · with limits', tone: 'warning', dot: true },
  notStarted: { label: 'Not started', tone: 'neutral', dot: false },
} as const;

/** "Who saved what": a card per worker with its hours and share of the total. */
export function WorkerShareCards({ workers, onOpen, intro = false }: WorkerShareCardsProps) {
  return (
    <section className="ovw-section">
      <div className="ovw-section-head">
        <div>
          <h3>Who saved what</h3>
          <p>Each worker’s share of the hours.</p>
        </div>
      </div>
      <div className={`ovw-workers${intro ? ' is-intro' : ''}${workers.some((w) => w.status === 'limits') ? ' has-limits' : ''}`}>
        {workers.map((worker, index) => {
          const status = STATUS[worker.status];
          const started = worker.status !== 'notStarted';
          return (
            <Card
              key={worker.id}
              interactive
              className="ovw-worker"
              style={{ '--i': index } as CSSProperties}
            >
              <div className="ovw-worker-head">
                <WorkerAvatar worker={worker.id} size="md" />
                <b>{worker.name}</b>
                <Badge tone={status.tone} dot={status.dot} className="ovw-worker-status">
                  {status.label}
                </Badge>
              </div>
              {started ? (
                <>
                  <p className="ovw-worker-big num">
                    <span>
                      <CountNumber value={worker.hours} format={num} /> hrs
                    </span>
                    <small>
                      <CountNumber value={worker.sharePct} format={num} />% of the total
                    </small>
                  </p>
                  {/* The fill is always full width and slides under the track: transform only, round ends stay round. */}
                  <div className="ovw-share" aria-hidden="true">
                    <i style={{ transform: `translateX(${worker.sharePct - 100}%)` }} />
                  </div>
                </>
              ) : null}
              {worker.volume || worker.quality ? (
                <p className="ovw-worker-stats">
                  {worker.volume ? <span>{worker.volume}</span> : null}
                  {worker.volume && worker.quality ? <span className="ovw-sep"> · </span> : null}
                  {worker.quality ? <span>{worker.quality}</span> : null}
                </p>
              ) : null}
              {/* The whole card is the hit area (stretched ::after), so there is still one focus stop. */}
              <TextButton
                variant="link"
                size="default"
                type="button"
                className="ovw-worker-action"
                suffixIcon="ArrowRight"
                onClick={() => onOpen(worker.id)}
              >
                Open {worker.name}
              </TextButton>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
