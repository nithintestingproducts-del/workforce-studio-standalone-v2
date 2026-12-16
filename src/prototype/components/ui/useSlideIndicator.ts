import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/*
  Positions a single indicator under (or behind) whichever child is active.

  The indicator is one element that moves with transform, so switching tabs
  slides it instead of jumping, and nothing around it reflows. `ready` stays
  false for the first measurement so it appears in place rather than sliding
  in from the left edge on page load.
*/
export function useSlideIndicator(
  container: RefObject<HTMLElement | null>,
  activeKey: string | null,
  selector = '[data-active="true"]',
) {
  const [box, setBox] = useState({ x: 0, w: 0 });
  const [ready, setReady] = useState(false);
  const measured = useRef(false);

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return undefined;

    const measure = () => {
      const el = root.querySelector<HTMLElement>(selector);
      if (!el) return;
      setBox({ x: el.offsetLeft, w: el.offsetWidth });
      if (!measured.current) {
        measured.current = true;
        // Enable the transition only after the first position has been painted.
        requestAnimationFrame(() => setReady(true));
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [container, activeKey, selector]);

  return { box, ready };
}
