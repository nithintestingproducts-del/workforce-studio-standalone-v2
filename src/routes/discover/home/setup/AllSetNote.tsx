import { useEffect, useState } from 'react';

export interface AllSetNoteProps {
  /** True when every set-up step is done. */
  show: boolean;
  /** copy.chapter2.config.allSet */
  note: { strong: string; body: string };
}

/**
 * The "All set" note. While it is hidden the slot takes no room (the chapter's own 56px is the only
 * gap). When it appears the slot opens from 0 to its height (grid rows 0fr to 1fr) instead of jumping;
 * under reduced motion the CSS makes that instant. The words are put in the live region first and the
 * slot opens a frame later, so the change is announced and then eases open.
 */
export function AllSetNote({ show, note }: AllSetNoteProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!show) {
      setOpen(false);
      return;
    }
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [show]);

  return (
    <div className={open ? 'ps-allset is-open' : 'ps-allset'} aria-live="polite">
      <div className="ps-allset__clip">
        {show ? (
          <p className="ps-allset__note">
            <strong>{note.strong}</strong> {note.body}
          </p>
        ) : null}
      </div>
    </div>
  );
}
