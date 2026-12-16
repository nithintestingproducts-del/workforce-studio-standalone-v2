/** Pure selection helpers for the worker line-up. No React, no DOM. */

export type Announceable = { name: string; description: string };

/**
 * Index the roving selection moves to for a key press, over `count` options.
 * ArrowRight/ArrowLeft wrap at the ends; Home/End jump. Any other key, or an empty list,
 * returns `current` unchanged.
 */
export function nextIndex(current: number, key: string, count: number): number {
  if (count <= 0) return current;
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return current;
  }
}

/** The screen-reader announcement for a selection: "{name} selected. {description}". */
export function labelFor(worker: Announceable): string {
  return `${worker.name} selected. ${worker.description}`;
}
