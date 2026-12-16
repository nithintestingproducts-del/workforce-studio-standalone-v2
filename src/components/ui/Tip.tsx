import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Tooltip } from '@freshworks/dew-components';

/**
 * Dew's tooltip for icon-only controls and cut-off text. A server render has no document, so it just shows the child.
 * `delay` holds it back for that many milliseconds after the pointer arrives, and it never shows if the pointer leaves first.
 */
export function Tip({ label, children, delay = 0 }: { label: ReactNode; children: ReactNode; delay?: number }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (typeof document === 'undefined') return <>{children}</>;
  if (!delay) return <Tooltip content={label} placement="top">{children}</Tooltip>;
  return (
    <Tooltip
      content={label}
      placement="top"
      open={open}
      onOpenChange={(next) => {
        window.clearTimeout(timer.current);
        if (next) timer.current = window.setTimeout(() => setOpen(true), delay);
        else setOpen(false);
      }}
    >
      {children}
    </Tooltip>
  );
}
