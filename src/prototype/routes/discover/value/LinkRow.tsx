import type { KeyboardEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

/** A table row that acts as a link: Tab to it, Enter or Space to open it, click anywhere. */
export function LinkRow({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  const navigate = useNavigate();
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    navigate(to);
  };
  return (
    <tr className="val-link-row" tabIndex={0} role="link" aria-label={label} onClick={() => navigate(to)} onKeyDown={onKeyDown}>
      {children}
    </tr>
  );
}
