import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * The one footer for "you have something to save or deploy": Settings, Channels and Hand-off all use it. It sits across the
 * whole middle area and stays at the bottom while the page scrolls, with the buttons on the left, lined up with the page's own
 * content, and what it is about after them. It is only rendered while there is something to act on, so it appears the moment a
 * change is made. Outside the shell (tests, previews) it renders in place.
 */
export function StickyFooter({ label, note, trailing, children }: { label: string; note?: ReactNode; /** Something that sits at the far right, apart from the main action: a destructive button such as Undeploy. */ trailing?: ReactNode; children: ReactNode }) {
  const bar = (
    <div className="sf-bar" role="region" aria-label={label}>
      <div className="sf-in">
        <span className="sf-actions">{children}</span>
        {note ? <span className="sf-note" role="status">{note}</span> : null}
        {trailing ? <span className="sf-trailing">{trailing}</span> : null}
      </div>
    </div>
  );
  const host = typeof document === 'undefined' ? null : document.getElementById('discover-main');
  return host ? createPortal(bar, host) : bar;
}
