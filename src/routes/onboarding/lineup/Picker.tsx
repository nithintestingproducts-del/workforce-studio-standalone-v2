import { useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { nextIndex } from './select';
import type { LineupWorker } from './LineupFlat';

/**
 * The picker row: all seven workers as small tiles, the selected one marked. A roving-tabindex listbox:
 * arrows/Home/End move the selection, Enter or Space confirms it. Names are visually hidden because the
 * spotlight prints the selected name and job exactly once. With `canvas`, the characters are drawn by
 * the GL scene stacked over the tiles; otherwise each tile holds a flat avatar.
 */
export default function Picker({
  workers,
  selectedIndex,
  onSelect,
  onConfirm,
  canvas,
  onHot,
}: {
  workers: readonly LineupWorker[];
  selectedIndex: number;
  onSelect: (id: string) => void;
  onConfirm: (id: string) => void;
  canvas?: ReactNode;
  onHot?: (id: string | null) => void;
}) {
  const refs = useRef<Array<HTMLLIElement | null>>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onConfirm(workers[index].id);
      return;
    }
    const next = nextIndex(index, event.key, workers.length);
    if (next === index && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    onSelect(workers[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div className="onb-spot-pick">
      <ul role="listbox" aria-label="Digital workers" className="onb-spot-row">
        {workers.map((w, i) => {
          const isSelected = i === selectedIndex;
          return (
            <li
              key={w.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="option"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              className={`onb-spot-opt${isSelected ? ' is-selected' : ''}`}
              onClick={() => onSelect(w.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onPointerEnter={onHot && (() => onHot(w.id))}
              onPointerLeave={onHot && (() => onHot(null))}
              onFocus={onHot && (() => onHot(w.id))}
              onBlur={onHot && (() => onHot(null))}
            >
              {canvas ? null : <WorkerAvatar worker={w.id} size="xl" motion={isSelected ? 'bob' : 'hover'} />}
              <span className="onb-spot-sr">{w.name}</span>
            </li>
          );
        })}
      </ul>
      {canvas}
    </div>
  );
}
