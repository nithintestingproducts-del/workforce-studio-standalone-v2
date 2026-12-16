import { useLayoutEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { num } from '../../../../lib/roi/format';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * A figure that counts to its new value (400ms, ease-out) when the period changes. It starts from
 * what is on screen, so a mid-count switch never jumps. First render and reduced motion show the
 * value as is. React renders the span empty; the text is written to the node, so a re-render never
 * flashes the final number before the count starts.
 */
export function CountNumber({ value, format = num }: { value: number; format?: (n: number) => string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const from = shown.current;
    if (reduce || from === null || from === value) {
      shown.current = value;
      el.textContent = format(value);
      return undefined;
    }
    el.textContent = format(from);
    const controls = animate(from, value, {
      duration: 0.4,
      ease: EASE_OUT,
      onUpdate: (v) => {
        shown.current = v;
        el.textContent = format(v);
      },
      onComplete: () => {
        shown.current = value;
        el.textContent = format(value);
      },
    });
    return () => controls.stop();
  }, [value, reduce, format]);

  return <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }} />;
}
