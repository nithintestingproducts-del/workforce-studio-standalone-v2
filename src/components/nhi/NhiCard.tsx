import { useEffect, useRef, useState } from 'react';
import { Icon, IconButton, Popover, TextButton } from '@freshworks/dew-components';
import type { Nhi } from '../../lib/studio';
import './nhi.css';

/*
  The identity button: one control you can hover anywhere a worker or a job is named. It answers
  "who does this run as, and what may it touch" without leaving the page, and hands you off to
  Global Settings, which is the only place any of it can be changed.

  Three looks: a labelled "Identity" button for a page header, a small one with the same label for the worker card in the
  left navigation, and the bare fingerprint icon button (kept) for anywhere there is no room for a word.
*/

/** How long the card takes to fade out. Keep in step with `--dur-exit` in motion.css, which `.is-closing` plays. */
const EXIT_MS = 160;

/** One labelled line of the details. Long values wrap under their label rather than stretching the card. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="nhi-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function NhiCard({ nhi, label, variant = 'text' }: { nhi: Nhi; label?: string; variant?: 'text' | 'icon' | 'nav' }) {
  const [open, setOpen] = useState(false);
  // Closing is a short beat of its own, so the card fades out instead of vanishing.
  const [closing, setClosing] = useState(false);
  const [copied, setCopied] = useState(false);
  const name = label ?? `Identity for ${nhi.worker.name}`;

  /*
    Hover is wired here rather than through the Popover's own hover mode, which does not fire once
    the open state is controlled. Leaving closes after a beat so the pointer can travel from the
    button into the card to reach its buttons, and entering the card cancels that.
  */
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const button = useRef<HTMLElement | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = () => { clearTimeout(timer.current); setClosing(false); setOpen(true); };
  const close = () => {
    clearTimeout(timer.current);
    setClosing(false);
    setOpen(false);
  };

  // Dew hands focus back to the button when the card goes away, and a mouse click on a button leaves
  // it focused and lit. That happens after the card unmounts, so this waits a frame and then lets go.
  // Keyboard focus is left alone: that one is meant to stay.
  useEffect(() => {
    if (open) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const el = button.current;
      if (el && document.activeElement === el && !el.matches(':focus-visible')) el.blur();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);
  const hide = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setClosing(true);
      timer.current = setTimeout(close, EXIT_MS);
    }, 160);
  };

  const trigger = {
    'aria-label': name,
    'aria-expanded': open,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => { button.current = event.currentTarget; show(); },
    onPointerLeave: hide,
    // Only a keyboard opens the card on focus. A pointer already opens it on hover, and Dew moves
    // focus back to the button after a click in the card, which must not read as "open it again".
    onFocus: (event: React.FocusEvent<HTMLElement>) => { button.current = event.currentTarget; if (event.currentTarget.matches(':focus-visible')) show(); },
    onBlur: hide,
    onKeyDown: (event: React.KeyboardEvent) => { if (event.key === 'Escape') close(); },
  };

  // The role is the one thing worth carrying to the admin app, so it can be pasted into its search.
  const copy = () => {
    void navigator.clipboard?.writeText(nhi.role).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }, () => undefined);
  };

  // Hidden for now (no Copy role button); kept so it can come back.
  void [copy, copied];

  return (
    <Popover placement={variant === 'text' ? 'bottom-end' : 'right-start'} open={open} onOpenChange={(next) => {
        if (next) { show(); return; }
        // Clicking the button while the pointer is on it would toggle the card shut under the cursor.
        if (button.current?.matches(':hover')) return;
        close();
      }} showArrow={false} mainAxisDistance={8}>
      <Popover.Trigger asChild>
        {variant === 'icon' ? (
          <IconButton size="mini" withBackground iconName="Fingerprint" {...trigger} />
        ) : variant === 'nav' ? (
          <TextButton variant="secondary" size="mini" prefixIcon="Fingerprint" {...trigger}>Identity</TextButton>
        ) : (
          <TextButton variant="secondary" size="default" prefixIcon="Fingerprint" {...trigger}>Identity</TextButton>
        )}
      </Popover.Trigger>
      <Popover.Content className="nhi-pop">
        <div className={`nhi-card is-${variant === 'nav' ? 'icon' : variant}${closing ? ' is-closing' : ''}`} role="group" aria-label={name} onPointerEnter={show} onPointerLeave={hide}>
          <header className="nhi-head">
            <span className="nhi-mark"><Icon name="Fingerprint" size="md" color="currentColor" /></span>
            <span className="nhi-head-text">
              <b>{nhi.name}</b>
              <small>{nhi.subType}{nhi.kind === 'job' ? <> · {nhi.worker.name}</> : null}</small>
            </span>
            {/* The "Active" / "Not live yet" chip is hidden for now. */}
          </header>

          {/* First component: who it is. */}
          <dl className="nhi-rows">
            <Row label="Execution mode">{nhi.mode}<small>Under its own role, never a person&rsquo;s.</small></Row>
            <Row label="Role"><code>{nhi.role}</code></Row>
            <Row label="Workspace">{nhi.groups.length ? `${nhi.workspace} · ${nhi.groups.join(', ')}` : nhi.workspace}</Row>
          </dl>

          {/* Second component: what that lets it touch. */}
          <div className="nhi-reach">
            <b>{nhi.readOnly ? 'Reads only' : 'Reads and acts'}</b>
            <span>{nhi.readOnly ? 'Nothing it does can change a record.' : 'Changes go through your approved workflows.'}</span>
            <small>{nhi.roles.join(' · ')}</small>
          </div>

          <footer className="nhi-foot">
            <TextButton
              variant="primary"
              size="default"
              type="button"
              suffixIcon="ArrowSlantUp"
              onClick={() => window.open(nhi.href, '_blank', 'noopener,noreferrer')}
            >
              Take me there
            </TextButton>
            {/* "Copy role" is hidden for now; `copy` stays so it can come back. */}
          </footer>
          <p className="nhi-note">Set up by the deploy flow. Change roles in Global Settings.</p>
        </div>
      </Popover.Content>
    </Popover>
  );
}
