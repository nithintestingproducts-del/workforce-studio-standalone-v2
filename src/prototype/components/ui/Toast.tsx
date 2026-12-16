import { useRef, type ReactNode } from 'react';
import { useExitDelay } from '../../hooks/useExitDelay';

/*
  The one toast: a small, calm confirmation at the bottom of the screen.
  It rises 8px as it fades in, and fades out faster than it arrived. The enter
  and exit are plain CSS (see ui.css), driven by a short delayed unmount.
*/
export function Toast({ message, action }: { message: string | null; action?: ReactNode }) {
  const { mounted, closing } = useExitDelay(Boolean(message), 140);
  // Keep the last message on screen while it fades out.
  const last = useRef(message);
  if (message) last.current = message;

  if (!mounted) return null;

  return (
    <div className={`ui-toast${closing ? ' is-closing' : ''}`} role="status">
      <span>{last.current}</span>
      {action}
    </div>
  );
}
