import { TextButton } from '@freshworks/dew-components'
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** A small centred confirmation. Escape and the backdrop close it; focus starts inside. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('textarea, input, button')?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div className="proto"><div className="dsc-prd-scrim" onClick={onClose}>
      <div ref={box} className="dsc-prd-dialog" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div></div>,
    document.body,
  );
}

export function DismissDialog({ title, onConfirm, onClose }: { title: string; onConfirm: (reason: string) => void; onClose: () => void }) {
  const reason = useRef<HTMLTextAreaElement>(null);
  return (
    <Dialog title="Dismiss this insight?" onClose={onClose}>
      <p className="dsc-in-muted">{title}</p>
      <label className="dsc-prd-field">
        <span>Reason (optional)</span>
        <textarea ref={reason} rows={3} placeholder="For example: we are replacing this tool soon" />
      </label>
      <p className="dsc-in-muted">You can restore it later from the Dismissed tab.</p>
      <div className="dsc-prd-dialog-bar">
        <TextButton variant="secondary" type="button" onClick={onClose}>
          Cancel
        </TextButton>
        <TextButton variant="primary" type="button" onClick={() => onConfirm(reason.current?.value ?? '')}>
          Dismiss
        </TextButton>
      </div>
    </Dialog>
  );
}
