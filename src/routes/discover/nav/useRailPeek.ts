import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';

/** How long the pointer rests on the rail before it opens, and how long it may leave before it closes. */
const OPEN_MS = 120;
const CLOSE_MS = 180;

/**
 * Hover-to-peek for the collapsed sidebar (the pattern Atlassian, Linear and Google Cloud use): the rail opens over the page,
 * so nothing behind it moves. It opens after a short rest rather than on touch, so sweeping past the edge does not flash it;
 * keyboard focus opens it straight away; Escape, leaving it, or choosing a link closes it. Touch never peeks: a tap just goes.
 * Only the narrow layout reads `is-peek`; on a wide screen the sidebar is already open.
 */
export function useRailPeek() {
  const [peek, setPeek] = useState(false);
  // Once it has opened, closing animates too; before that, the page loads with the rail simply there.
  const [seen, setSeen] = useState(false);
  useEffect(() => { if (peek) setSeen(true); }, [peek]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const later = useCallback((next: boolean, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPeek(next), ms);
  }, []);

  const props = {
    onPointerEnter: (event: PointerEvent<HTMLElement>) => { if (event.pointerType !== 'touch') later(true, OPEN_MS); },
    onPointerLeave: (event: PointerEvent<HTMLElement>) => { if (event.pointerType !== 'touch') later(false, CLOSE_MS); },
    onFocus: (event: FocusEvent<HTMLElement>) => { if (event.target.matches(':focus-visible')) { clearTimeout(timer.current); setPeek(true); } },
    onBlur: (event: FocusEvent<HTMLElement>) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) later(false, 0); },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => { if (event.key === 'Escape') { clearTimeout(timer.current); setPeek(false); } },
    // Going somewhere closes it, so the next page opens with the rail at rest.
    onClickCapture: (event: React.MouseEvent<HTMLElement>) => { if ((event.target as HTMLElement).closest('a')) { clearTimeout(timer.current); setPeek(false); } },
  };
  return { peek, seen, className: `${peek ? ' is-peek' : ''}${seen ? ' has-peeked' : ''}`, props };
}
