import { useEffect, useState, type RefObject } from 'react';

/**
 * True while the element is actually visible and the tab is in the foreground.
 * Loops and timers that only matter when someone is watching (particle flows,
 * live tickers) use this, so they stop when scrolled away or in a background tab.
 */
export function useOnScreen(ref: RefObject<Element | null>) {
  const [visible, setVisible] = useState(true);
  const [foreground, setForeground] = useState(
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const onChange = () => setForeground(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible && foreground;
}
