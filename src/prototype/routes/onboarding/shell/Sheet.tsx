import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, useReducedMotion } from '../motion';

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/*
  A side sheet that slides in over a fading backdrop.

  The old one appeared with no motion, ignored Escape, let Tab wander into the
  page behind it, and dropped focus when it closed. This one:
  - closes on Escape, on a backdrop click, and on the Close button
  - keeps Tab inside the sheet while it is open
  - returns focus to whatever opened it
*/
export function Sheet({
  open,
  onClose,
  label,
  children,
  modal = false,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  /** Centered dialog that fades and scales in, instead of sliding in from the right. */
  modal?: boolean;
}) {
  const reduce = useReducedMotion();
  const sheetRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sheetRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !sheetRef.current) return;

      const items = Array.from(sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener.current?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="sheet-back"
          className={`onb-sheet-back${modal ? ' is-modal' : ''}`}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
        >
          <motion.div
            ref={sheetRef}
            className={`onb-sheet${modal ? ' is-modal' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onClick={(event) => event.stopPropagation()}
            initial={reduce ? { opacity: 0 } : { transform: modal ? 'scale(0.97)' : 'translateX(32px)', opacity: 0 }}
            animate={
              reduce
                ? { opacity: 1, transition: { duration: 0.15 } }
                : { transform: modal ? 'scale(1)' : 'translateX(0px)', opacity: 1, transition: { duration: 0.3, ease: EASE_OUT } }
            }
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { transform: modal ? 'scale(0.98)' : 'translateX(24px)', opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }
            }
          >
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
