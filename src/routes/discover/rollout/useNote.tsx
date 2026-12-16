import { useEffect, useState } from 'react';
import { Toast } from '../../../components/ui/Toast';

/**
 * A short message at the bottom of the screen. It clears itself after a few seconds. Give it an `undo` and it carries an Undo
 * button, and stays a little longer so there is time to use it.
 */
export function useNote() {
  const [state, setState] = useState<{ message: string; undo?: () => void } | null>(null);
  useEffect(() => {
    if (!state) return undefined;
    const timer = window.setTimeout(() => setState(null), state.undo ? 8000 : 4000);
    return () => window.clearTimeout(timer);
  }, [state]);
  const action = state?.undo ? { label: 'Undo', onClick: () => { state.undo?.(); setState(null); } } : undefined;
  return { note: (message: string | null, undo?: () => void) => setState(message ? { message, undo } : null), toast: <Toast message={state?.message ?? null} action={action} /> };
}
