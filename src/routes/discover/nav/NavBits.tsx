import { useEnvironment } from '../fs/fsEnv';
import { SHOW_ASSISTANT } from '../assistantFlag';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Icon, Tooltip } from '@freshworks/dew-components';
import { TruncText } from '../../../components/ui/TruncText';
import { Badge, type Tone } from '../../../components/ui/Badge';
import { askAi, studioUser } from '../data';
import { useDiscover } from '../DiscoverShell';
import { useMorphNavigate } from './workerMorph';
import './nav.css';

/** `plain` is a quiet number (1/5); `check` is a tick for Ready; `dot` is a bare status dot (red: needs you, green: live); otherwise a small pill. */
export type NavBadge = { label: string; tone?: Tone; plain?: boolean; check?: boolean; dot?: 'red' | 'green' | 'gray' | 'amber' | 'blue' | 'blue-live' };

/** The status dot: Dew's tooltip names it, but only after the pointer has rested on it for 1.5 seconds, so it never flickers while you move down the list. */
function StatusDot({ dot, label }: { dot: string; label: string }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const dotEl = <span className={`dsc-nav-dot is-${dot}`} role="img" aria-label={label} tabIndex={0} />;
  // Dew's tooltip needs a document, which a server render does not have.
  if (typeof document === 'undefined') return dotEl;
  return (
    <Tooltip
      className="dsc-nav-dot-tip"
      content={label}
      placement="right"
      open={open}
      onOpenChange={(next) => {
        window.clearTimeout(timer.current);
        if (next) timer.current = window.setTimeout(() => setOpen(true), 1500);
        else setOpen(false);
      }}
    >
      {dotEl}
    </Tooltip>
  );
}

/** One sidebar link: icon or mark, label, an optional badge or live dot. The `dsc-nav-*` classes also drive the icon-only rail. */
/** `link` draws a quiet text link in the weight of a group title: no icon, underlined on hover. */
export function NavItem({ to, icon, mark, label, badge, live, end, link, morph, active }: { morph?: string; /** Overrides the router's own active test (the Monitor and Performance items share a path prefix). */ active?: boolean; to: string; icon?: string; mark?: ReactNode; label: string; badge?: NavBadge | null; live?: boolean; end?: boolean; link?: boolean }) {
  const go = useMorphNavigate();
  return (
    <li>
      <NavLink to={to} end={end} viewTransition data-morph={morph} onClick={morph ? (event) => go(event, to, morph) : undefined} className={({ isActive }) => `dsc-nav-link${link ? ' is-link' : ''}${(active ?? isActive) ? ' is-active' : ''}`}>
        {link ? null : mark ?? <Icon name={icon as never} size="md" color="var(--color-icon-secondary)" />}
        <TruncText text={label} className="dsc-nav-link-label" />
        {link ? <Icon name="ArrowRight" size="sm" color="currentColor" className="dsc-nav-link-go" /> : null}
        {badge?.dot ? (
          <StatusDot dot={badge.dot} label={badge.label} />
        ) : badge?.check ? (
          <span className="dsc-nav-check" role="img" aria-label={badge.label}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        ) : badge?.plain ? (
          <span className="dsc-nav-text">{badge.label}</span>
        ) : badge ? (
          <Badge tone={badge.tone ?? 'neutral'} className="dsc-nav-badge">{badge.label}</Badge>
        ) : null}
        {live ? <span className="dsc-nav-live" aria-label="Live" /> : null}
      </NavLink>
    </li>
  );
}

/** A page that is locked for now (DW Opt-in / Opt-out): shown in its place, greyed, with a lock and why on hover. It goes nowhere. */
export function LockedNavItem({ icon, mark, label, tip }: { icon?: string; mark?: ReactNode; label: string; tip: string }) {
  return (
    <li>
      <Tooltip content={tip} placement="right">
        <span className="dsc-nav-link is-locked" role="link" aria-disabled="true" tabIndex={0} aria-label={`${label}. ${tip}`}>
          {mark ?? <Icon name={icon as never} size="md" color="var(--color-icon-secondary)" />}
          <span className="dsc-nav-link-label">{label}</span>
          <Icon name="Lock" size="sm" color="currentColor" className="dsc-nav-link-go" />
        </span>
      </Tooltip>
    </li>
  );
}

/** A thin line between two parts of one list. */
export const NavSep = () => <li className="dsc-nav-sep" role="separator" />;

/** A titled group of links. `quiet` is the Studio sidebar's sentence-case title (it can fold); `caps` is the worker sidebar's. */
export function NavGroup({ label, variant, children, foldable = false }: { label?: string; variant: 'quiet' | 'caps'; children: ReactNode; foldable?: boolean }) {
  const [open, setOpen] = useState(true);
  const id = useRef(`ng-${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <nav className="dsc-nav-group" aria-label={label}>
      {label ? (
        foldable ? (
          <button type="button" className={`dsc-nav-overline is-${variant} is-fold`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
            <span>{label}</span>
            <i className="dsc-nav-fold" aria-hidden="true" />
          </button>
        ) : (
          <p className={`dsc-nav-overline is-${variant}`}>{label}</p>
        )
      ) : null}
      {open ? <ul className="dsc-nav-list" id={id}>{children}</ul> : null}
    </nav>
  );
}


export function SidebarFoot({ showUser = true }: { showUser?: boolean }) {
  const { assistantOpen, toggleAssistant } = useDiscover();
  // Inside Freshservice the signed-in person is already in the top bar, so the foot only keeps the standalone product's user.
  const [env] = useEnvironment();
  return (
    <div className="dsc-sidebar-foot">
      {SHOW_ASSISTANT ? (
        <button type="button" className={`dsc-assistant-cta${assistantOpen ? ' is-on' : ''}`} aria-pressed={assistantOpen} onClick={toggleAssistant} title="AI Assistant">
          <span className="dsc-assistant-cta-inner">
            <img src={askAi} alt="" width={16} height={16} />
            <span>AI Assistant</span>
          </span>
          <span className="dsc-assistant-cta-arrow" aria-hidden="true"><Icon name="ArrowRight" size="sm" /></span>
        </button>
      ) : null}
      {showUser && env !== 'freshservice' ? (
        <div className="dsc-user">
          <span className="dsc-user-avatar" aria-hidden="true">{studioUser.initials}</span>
          <p className="dsc-user-name">{studioUser.name}</p>
        </div>
      ) : null}
    </div>
  );
}
