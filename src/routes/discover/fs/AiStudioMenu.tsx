import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import railMore from '../../../assets/fs/rail-more.svg';
import '../adopt/adopt.css';

/**
 * The Freshservice rail's AI icon for an account still on AI Studio: hovering or focusing it opens a small menu with Workforce Studio (new) and
 * AI Studio, the product the account has today. Ported from the optinoptout_v3 build.
 */
export function AiStudioMenu({ on, icon }: { on: boolean; icon: string }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({ left: 0, top: 0 });
  const timer = useRef<number>();
  const wrap = useRef<HTMLDivElement>(null);
  const show = () => {
    window.clearTimeout(timer.current);
    const r = wrap.current?.getBoundingClientRect();
    if (r) setAt({ left: r.right + 4, top: r.top - 14 });
    setOpen(true);
  };
  const hide = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(false), 120); };
  return (
    <div ref={wrap} className="fs-rail-menuwrap" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}>
      <Link className="fs-rail-link" to="/discover/overview" aria-label="Workforce Studio and AI Studio" aria-haspopup="menu" aria-expanded={open} aria-current={on ? 'page' : undefined}>
        <img src={icon} alt="" width={28} height={28} />
      </Link>
      <img className="fs-rail-more" src={railMore} alt="" width={10} height={10} />
      {open ? (
        <ul className="fs-rail-sub" role="menu" aria-label="AI Studio" style={{ left: at.left, top: at.top }}>
          <li role="presentation" className="fs-rail-sub-h">AI Studio</li>
          <li role="none">
            <Link role="menuitem" className={on ? 'is-current' : undefined} aria-current={on ? 'page' : undefined} to="/discover/overview" onClick={() => setOpen(false)}>
              <Icon name="Ai" size="sm" color="currentColor" aria-hidden="true" /><span className="fs-rail-lbl">Workforce Studio</span><span className="fs-rail-new">New</span>
            </Link>
          </li>
          <li role="none">
            <button type="button" role="menuitem" onClick={() => setOpen(false)}>
              <Icon name="Bots" size="sm" color="currentColor" aria-hidden="true" /><span className="fs-rail-lbl">AI Studio</span>
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
