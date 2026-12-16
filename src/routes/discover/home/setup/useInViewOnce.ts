import { useEffect, useRef, useState, type RefObject } from 'react';
import { useReducedMotion } from '../../../onboarding/motion';

/**
 * True once the element has scrolled into view, and it stays true. Draw-in
 * animations use it so they play once. Reduced motion, or a browser without
 * IntersectionObserver, counts as already seen so nothing is left hidden.
 * (useOnScreen is not used here: it starts true and flips back on scroll-away.)
 */
export function useInViewOnce<T extends Element>(threshold = 0.3): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const reduced = Boolean(useReducedMotion());
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (seen) return undefined;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [seen, threshold]);

  return [ref, seen || reduced];
}
