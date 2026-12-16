import type { CSSProperties } from 'react';
import WorkerAvatar from './WorkerAvatar';

/**
 * A worker's icon in the flat style of the worker sidebar's header (Figma 439:15442): no box, no fill, no border, the icon `height` px high
 * (the icons differ in width, not height) with a soft drop shadow that follows its shape. Use it wherever a worker is named and a tile
 * around the icon would only add weight.
 */
export default function WorkerGlyph({ worker, height = 24, label }: { worker: string; height?: number; label?: string }) {
  return (
    <span className="wg" style={{ '--wg-h': `${height}px` } as CSSProperties}>
      <WorkerAvatar worker={worker} size={height} motion="none" label={label} />
    </span>
  );
}
