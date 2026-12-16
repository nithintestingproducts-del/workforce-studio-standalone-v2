import { useToast } from '@freshworks/dew-components';
import { useEffect, useRef } from 'react';

/**
 * The product's toast is Dew's ToastMessage (the provider is at the app root). The pages hold the message in state, so this shows it
 * when it appears; an `action` (Undo) becomes the toast's link. Timing, motion and look are Dew's.
 */
export function Toast({ message, action }: { message: string | null; action?: { label: string; onClick: () => void } }) {
  const { addSuccessToast, removeToast } = useToast();
  const shown = useRef<string | null>(null);
  const act = useRef(action);
  act.current = action;
  useEffect(() => {
    if (!message) return undefined;
    const id = addSuccessToast({
      message,
      autoClose: true,
      timeout: act.current ? 8000 : 4000,
      showCloseBtn: true,
      ...(act.current ? { linkText: act.current.label, onLinkClick: () => act.current?.onClick() } : null),
    });
    shown.current = id;
    return () => { if (shown.current === id) removeToast(id); };
    // The message itself is the trigger: the same text again is a new note only when the page clears it first.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message]);
  return null;
}
