import { useEffect, useRef } from 'react';
import { useMotionValueEvent, useSpring } from 'motion/react';
import { useReducedMotion } from '../motion';

/*
  Counts to a new value instead of snapping, so a change in a total reads as
  the result of what you just did. The spring writes straight to the DOM node,
  so nothing re-renders while it settles.
*/
export function AnimatedNumber({ value, format = (n: number) => Math.round(n).toLocaleString('en-US') }: {
  value: number;
  format?: (n: number) => string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const spring = useSpring(value, { duration: 0.45, bounce: 0 });

  useEffect(() => {
    if (reduce) {
      if (ref.current) ref.current.textContent = format(value);
      return;
    }
    spring.set(value);
  }, [value, spring, reduce, format]);

  useMotionValueEvent(spring, 'change', (v) => {
    if (ref.current) ref.current.textContent = format(v);
  });

  return (
    <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {format(value)}
    </span>
  );
}
