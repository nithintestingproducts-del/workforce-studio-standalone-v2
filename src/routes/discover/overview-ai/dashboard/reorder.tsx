/* Drag to reorder, with a handle that shows on hover. Native drag and drop (mouse and pen), plus the arrow keys on the handle,
   so it also works without a pointer. Order is kept per list in localStorage. */
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = list.slice();
  const [picked] = next.splice(from, 1);
  next.splice(to, 0, picked!);
  return next;
}

/** One drag session for one list. `item(i)` goes on each row, `handle(i, label)` on its grip.
 *  While a grip is being dragged, the drop lands on the item nearest the pointer, wherever the pointer is: over the item itself,
 *  in the gap between two, or above the first one. So dropping at the very top works. */
export function useReorder(onMove: (from: number, to: number) => void) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const live = useRef<{ onMove: typeof onMove; drag: number | null; over: number | null }>({ onMove, drag: null, over: null });
  live.current.onMove = onMove;
  const stop = useRef<(() => void) | null>(null);

  const end = () => {
    stop.current?.();
    stop.current = null;
    live.current.drag = null;
    live.current.over = null;
    setDrag(null);
    setOver(null);
  };
  useEffect(() => () => stop.current?.(), []);

  const nearest = (x: number, y: number) => {
    let best = -1;
    let bestD = Infinity;
    els.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    });
    return best < 0 ? null : best;
  };

  const item = (i: number) => ({
    ref: (el: HTMLElement | null) => { els.current[i] = el; },
    'data-reorder': '',
    'data-dragging': drag === i ? '' : undefined,
    'data-drop': over === i && drag !== null && drag !== i ? (drag < i ? 'after' : 'before') : undefined,
  });

  const handle = (i: number, label: string) => ({
    role: 'button' as const,
    tabIndex: 0,
    draggable: true,
    title: 'Drag to reorder',
    'aria-label': `Reorder ${label}. Drag, or use the arrow keys.`,
    onDragStart: (e: DragEvent<HTMLElement>) => {
      e.stopPropagation();
      stop.current?.();
      live.current.drag = i;
      live.current.over = i;
      setDrag(i);
      setOver(i);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', label);
      const row = e.currentTarget.closest('[data-reorder]');
      if (row) e.dataTransfer.setDragImage(row, 16, 16);
      const onOver = (ev: globalThis.DragEvent) => {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        const n = nearest(ev.clientX, ev.clientY);
        if (n !== null && n !== live.current.over) { live.current.over = n; setOver(n); }
      };
      const onDrop = (ev: globalThis.DragEvent) => {
        ev.preventDefault();
        const { drag: from, over: to } = live.current;
        end();
        if (from !== null && to !== null && from !== to) live.current.onMove(from, to);
      };
      document.addEventListener('dragover', onOver);
      document.addEventListener('drop', onDrop);
      stop.current = () => { document.removeEventListener('dragover', onOver); document.removeEventListener('drop', onDrop); };
    },
    onDragEnd: end,
    onKeyDown: (e: KeyboardEvent) => {
      const back = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
      const fwd = e.key === 'ArrowDown' || e.key === 'ArrowRight';
      if (!back && !fwd) return;
      e.preventDefault();
      onMove(i, i + (back ? -1 : 1));
    },
  });

  return { item, handle, dragging: drag !== null };
}

/** The grip: six dots, shown when its row is hovered or the grip has focus. */
export function DragHandle(props: ReturnType<ReturnType<typeof useReorder>['handle']>) {
  return (
    <span className="ovl-grip" {...props}>
      <svg viewBox="0 0 12 18" width="12" height="18" fill="currentColor" aria-hidden="true">
        {[3, 9, 15].flatMap((y) => [3, 9].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />))}
      </svg>
    </span>
  );
}

function read(key: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

/** The ids in the order the person left them. New ids go last, ids that are gone drop out. */
export function usePersistedOrder(key: string, ids: string[]) {
  const [saved, setSaved] = useState<string[]>(() => read(key));
  const sig = ids.join('|');
  const order = useMemo(() => [...saved.filter((id) => ids.includes(id)), ...ids.filter((id) => !saved.includes(id))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saved, sig]);
  const move = (from: number, to: number) => {
    const next = moveItem(order, from, to);
    if (next === order) return;
    setSaved(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage blocked: the order lasts for this visit */ }
  };
  return [order, move] as const;
}
