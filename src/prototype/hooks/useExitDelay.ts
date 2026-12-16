import { useEffect, useState } from 'react';

/**
 * Keeps something mounted for `ms` after it closes, so it can play a CSS exit.
 * `mounted` says whether to render it; `closing` says it is in its exit phase.
 * Reopening during the exit cancels it, so rapid toggling stays smooth.
 */
export function useExitDelay(open: boolean, ms = 140) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setMounted(false), ms);
    return () => window.clearTimeout(timer);
  }, [open, ms]);

  return { mounted: open || mounted, closing: !open && mounted };
}
