import type { ReactNode } from 'react';
import WorkerAvatar from '../../../components/WorkerAvatar';
import Picker from './Picker';
import { labelFor } from './select';
import type { Announceable } from './select';
import './lineup.css';

export type LineupWorker = Announceable & { id: string };

export type LineupFlatProps = {
  workers: readonly LineupWorker[];
  selectedId: string;
  onSelect: (id: string) => void;
  onConfirm: (id: string) => void;
  /** GL mode: a canvas that draws the hero character. Without it the hero is a flat avatar. */
  heroCanvas?: ReactNode;
  /** GL mode: a canvas drawn over the picker tiles. Without it each tile holds a flat avatar. */
  rowCanvas?: ReactNode;
  /** Pointer or focus is on this worker (null when it leaves). Lets the picker canvas lift the same head. */
  onHot?: (id: string | null) => void;
};

/**
 * The worker spotlight: one hero character with the selected worker's name and job, and a row of all
 * workers below as the picker. It is also the fallback for the 3D version (Suspense and no WebGL),
 * so everything here works without a canvas.
 */
export default function LineupFlat({
  workers,
  selectedId,
  onSelect,
  onConfirm,
  heroCanvas,
  rowCanvas,
  onHot,
}: LineupFlatProps) {
  const found = workers.findIndex((w) => w.id === selectedId);
  const selectedIndex = found < 0 ? 0 : found;
  const selected = workers[selectedIndex];

  return (
    <div className="onb-spot">
      <div className="onb-spot-stage">
        {heroCanvas ?? (
          <div className="onb-spot-art" key={selected?.id}>
            {selected ? <WorkerAvatar worker={selected.id} size="hero" motion="bob" /> : null}
          </div>
        )}
      </div>
      {selected ? (
        <div className="onb-spot-copy" key={selected.id}>
          <h2 className="onb-spot-name">{selected.name}</h2>
          <p className="onb-spot-job">{selected.description}</p>
        </div>
      ) : null}
      <Picker
        workers={workers}
        selectedIndex={selectedIndex}
        onSelect={onSelect}
        onConfirm={onConfirm}
        canvas={rowCanvas}
        onHot={onHot}
      />
      <div className="onb-spot-live" aria-live="polite">
        {selected ? labelFor(selected) : ''}
      </div>
    </div>
  );
}
