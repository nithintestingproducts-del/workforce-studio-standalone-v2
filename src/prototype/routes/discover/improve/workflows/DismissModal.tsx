import { useEffect, useRef, useState } from "react";
import { TextButton } from '@freshworks/dew-components';
import { createPortal } from "react-dom";

/** Asks why before a recommendation is dismissed. Opens over the page; Escape or Go back closes it. */
export const DISMISS_REASONS = [
  "Already have this",
  "Suggested fix is wrong",
  "Not relevant right now",
];

export function DismissModal({
  onConfirm,
  onClose,
}: {
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState(DISMISS_REASONS[2]!);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className="proto">
      <div
        className="wfx-modal-back"
        onMouseDown={(event) =>
          event.target === event.currentTarget && onClose()
        }
      >
        <form
          className="wfx-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wfx-modal-h"
          onSubmit={(event) => {
            event.preventDefault();
            onConfirm(reason);
          }}
        >
          <h2 id="wfx-modal-h">Why are you dismissing this recommendation?</h2>
          <div
            className="wfx-modal-opts"
            role="radiogroup"
            aria-labelledby="wfx-modal-h"
          >
            {DISMISS_REASONS.map((r, i) => (
              <label key={r}>
                <input
                  ref={i === 0 ? first : undefined}
                  type="radio"
                  name="dismiss-reason"
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                />
                {r}
              </label>
            ))}
          </div>
          <p className="wfx-fine">
            It moves to Dismissed and nothing is created or changed. You can
            restore it any time.
          </p>
          <div className="wfx-modal-acts">
            <TextButton variant="destructive" type="submit">
            Dismiss recommendation
          </TextButton>
            <TextButton variant="secondary" type="button" onClick={onClose}>
            Go back
          </TextButton>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
