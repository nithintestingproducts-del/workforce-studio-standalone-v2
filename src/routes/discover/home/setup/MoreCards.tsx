import './setup-more.css';
import { ChapterHeading } from './ChapterHeading';
import type { ChapterCopy, MoreCard, Worker, WorkerKey } from './types';
import { WorkerMark } from './WorkerMark';

export { MoreCardsSkeleton } from './MoreCardsSkeleton';

/** The chapter h2. Chapter 2's heading id is PATH_TITLE_ID (derive.ts). */
export const MORE_TITLE_ID = 'ps-more-title';

const nameId = (key: WorkerKey) => `ps-more-name-${key}`;

export interface MoreCardsProps {
  /** copy.chapter3 */
  copy: ChapterCopy;
  items: MoreCard[];
  workers: Record<WorkerKey, Worker>;
  /** actions.addAfter: shows the "available after Ticket Resolver is live" toast. */
  onAdd: () => void;
}

/** Chapter 3: three more workers to add once Ticket Resolver is live. */
export function MoreCards({ copy, items, workers, onAdd }: MoreCardsProps) {
  return (
    <section className="ps-chapter ps-more" aria-labelledby={MORE_TITLE_ID}>
      <ChapterHeading copy={copy} titleId={MORE_TITLE_ID} />
      <ul className="ps-more__list" role="list">
        {items.map((item) => (
          <li key={item.workerKey} className="ps-card ps-more__card">
            <div className="ps-more__top">
              <WorkerMark worker={workers[item.workerKey]} size="md" />
              <strong id={nameId(item.workerKey)}>{item.name}</strong>
            </div>
            <p className="ps-more__big">{item.headline}</p>
            <p className="ps-more__wait">{item.wait}</p>
            <p className="ps-more__body">{item.body}</p>
            <button type="button" className="ps-btn ps-btn--white ps-more__btn" aria-describedby={nameId(item.workerKey)} onClick={onAdd}>
              {item.action}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
