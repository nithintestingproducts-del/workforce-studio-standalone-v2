import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';
import { Tip } from './Tip';

/**
 * Text that may be cut off by its box. Only when it really is cut off, hovering shows the whole text in Dew's tooltip; when it fits, nothing
 * is added, so the page never carries a tooltip that says what is already on screen. The box needs its own truncation CSS (ellipsis or a line clamp).
 */
export function TruncText({ text, as: Tag = 'span', className, children }: { text: string; as?: ElementType; className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // Read the element at the time of measuring: wrapping it in the tooltip replaces it, and a stale one would measure as empty and undo the tooltip.
    const measure = () => { const now = ref.current; if (now) setCut(now.scrollWidth > now.clientWidth + 1 || now.scrollHeight > now.clientHeight + 1); };
    measure();
    // The first measure can run before the page's styles and fonts have settled, so it is repeated once they have.
    const frame = window.requestAnimationFrame(() => window.requestAnimationFrame(measure));
    void document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(el);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('resize', measure); observer?.disconnect(); };
  }, [text, cut]);
  const node = <Tag ref={ref} className={className} data-trunc="">{children ?? text}</Tag>;
  return cut ? <Tip label={text} delay={1000}>{node}</Tip> : node;
}
