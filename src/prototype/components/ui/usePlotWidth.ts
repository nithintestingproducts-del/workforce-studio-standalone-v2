import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Draw a chart at its real width.
 *
 * An SVG with a fixed viewBox and `width: 100%` scales everything inside it, type included. A 720
 * unit chart in a 1014px panel is drawn at 1.41x, so a 12px label lands at 17px and the plot is
 * half as tall again as it was specified. Different panels scale by different amounts, so no two
 * charts on a page end up with the same type size, which is what made the sizes look arbitrary.
 *
 * Measuring the container and passing its width in as the viewBox width fixes that: one unit is one
 * CSS pixel, `--fs-caption` really is 12px, and every chart in the product matches.
 *
 * Returns the ref to put on the plot wrapper and the width to use. `min` guards the first paint and
 * very narrow screens, where the wrapper scrolls sideways instead.
 */
export function usePlotWidth(min = 320) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(min);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => setWidth(Math.max(min, Math.round(el.clientWidth) || min));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [min]);
  return [ref, width] as const;
}
