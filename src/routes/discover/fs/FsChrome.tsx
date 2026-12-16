import { Breadcrumb, Icon, IconButton, TextButton } from '@freshworks/dew-components';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { crumbsFor } from './breadcrumb';
import { AiStudioMenu } from './AiStudioMenu';
import { useAdoption } from '../../../lib/studio/adoption';
import { useSearch } from '../search/SearchProvider';
import logo from '../../../assets/fs/logo.svg';
import omni from '../../../assets/fs/omniswitcher.svg';
import moreDots from '../../../assets/fs/more-dots.svg';
import chevron from '../../../assets/fs/chevron-right.svg';
import railBot from '../../../assets/fs/rail-bot.svg';
import railBotOff from '../../../assets/fs/rail-bot-off.svg';
import analyze from '../../../assets/fs/analyze.svg';
import analyzeOn from '../../../assets/fs/analyze-selected.svg';
import railMore from '../../../assets/fs/rail-more.svg';
import search from '../../../assets/fs/search.svg';
import myWork from '../../../assets/fs/mywork.svg';
import help from '../../../assets/fs/help.svg';
import marketplace from '../../../assets/fs/marketplace.svg';
import avatar from '../../../assets/fs/avatar.png';
import r03 from '../../../assets/fs/rail-03.svg';
import r04 from '../../../assets/fs/rail-04.svg';
import r05 from '../../../assets/fs/rail-05.svg';
import r06 from '../../../assets/fs/rail-06.svg';
import r07 from '../../../assets/fs/rail-07.svg';
import r08 from '../../../assets/fs/rail-08.svg';
import r09 from '../../../assets/fs/rail-09.svg';
import r10 from '../../../assets/fs/rail-10.svg';
import r11 from '../../../assets/fs/rail-11.svg';
import './fs.css';

/** The Freshservice product rail, in the order the Figma frame has it. `more` marks an item that opens a sub-menu. */
const RAIL: { icon: string; more?: boolean }[] = [
  { icon: r03 }, { icon: r04, more: true }, { icon: r05 }, { icon: r06 }, { icon: r07 },
  { icon: r08 }, { icon: r09, more: true }, { icon: r10, more: true }, { icon: r11, more: true },
];

// The frame is a picture of the host, not a working shell: nothing in it is focusable or announced.
const still = { 'aria-hidden': true, inert: '' } as Record<string, unknown>;

/** Freshservice's own left rail: a drawing, so the prototype can show it lives inside Freshservice. */
export function FsRail() {
  const { pathname } = useLocation();
  const onAnalyse = pathname.startsWith('/discover/analyse');
  const onAuto = pathname.startsWith('/workflow-automator');
  const studioOn = !onAnalyse && !onAuto;
  const adoption = useAdoption();
  return (
    <div className="fs-rail">
      <div className="fs-rail-logo" {...still}><img src={logo} alt="" width={32} height={32} /></div>
      <ul className="fs-rail-menu">
        {/* Two live items in the rail: Reports and Insights, and the way back to Workforce Studio. The rest of the frame is a picture. */}
        <li className={`fs-rail-item${onAnalyse ? ' is-on' : ''}`}>
          <Link className="fs-rail-link" to="/discover/analyse" aria-label="Reports and Insights" aria-current={onAnalyse ? 'page' : undefined}>
            <img src={onAnalyse ? analyzeOn : analyze} alt="" width={20} height={20} />
          </Link>
        </li>
        {RAIL.map((item, index) => (
          <li key={index} className="fs-rail-item" {...still}>
            <img src={item.icon} alt="" width={20} height={20} />
            {item.more ? <img className="fs-rail-more" src={moreDots} alt="" width={10} height={10} /> : null}
          </li>
        ))}
        <li className={`fs-rail-item${studioOn ? ' is-on' : ''}`}>
          {/* DW Opt-in / Opt-out: before the account moves to Workforce Studio, the same icon opens a small menu with AI Studio beside it. */}
          {adoption.on && adoption.aiStudio ? <AiStudioMenu on={studioOn} icon={studioOn ? railBot : railBotOff} /> : (
            <Link className="fs-rail-link" to="/discover/overview" aria-label="Workforce Studio" aria-current={studioOn ? 'page' : undefined}>
              <img src={studioOn ? railBot : railBotOff} alt="" width={28} height={28} />
            </Link>
          )}
        </li>
        {/* The gear is live: it opens Workflow Automator in a new tab. */}
        <li className={`fs-rail-item${onAuto ? ' is-on' : ''}`}>
          <Link className="fs-rail-link" to="/workflow-automator" {...(onAuto ? { 'aria-current': 'page' as const } : { target: '_blank', rel: 'noopener noreferrer' })} aria-label={onAuto ? 'Workflow Automator' : 'Workflow Automator (opens in a new tab)'} title="Workflow Automator">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={onAuto ? 'var(--color-fill-brand)' : 'var(--color-icon-secondary)'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5h0a1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
            </svg>
          </Link>
        </li>
        <li className="fs-rail-item" {...still}><img src={railMore} alt="" width={20} height={20} /></li>
      </ul>
      <div className="fs-rail-foot" {...still}>
        <i className="fs-rail-rule" />
        <span className="fs-rail-item"><img src={omni} alt="" width={32} height={32} /></span>
      </div>
      <span className="fs-rail-toggle" {...still}><img src={chevron} alt="" width={16} height={16} /></span>
    </div>
  );
}

/** Freshservice's top bar. The breadcrumb is live: it follows the page you are on, and every level above it is a link. */
export function FsTopBar() {
  const { pathname, search: query } = useLocation();
  const navigate = useNavigate();
  const { openSearch } = useSearch();
  const { items } = crumbsFor(pathname, query);
  const last = items.length - 1;
  return (
    <header className="fs-top">
      <div className="fs-top-left">
        <span className="fs-still" {...still}>
          <IconButton size="default" withBackground={false} iconName="Menu" aria-label="Menu" tabIndex={-1} />
        </span>
        <div className="fs-top-crumbs">
          {/* The design system's breadcrumb: the levels above are links, the last is the current page. Each is a real address, so it also opens in a new tab. */}
          <Breadcrumb
            ariaLabel="Where you are"
            items={items.map((item, index) => ({
              label: item.label,
              ...(index === last ? null : {
                href: item.to,
                onClick: (event: React.MouseEvent) => {
                  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  navigate(item.to);
                },
              }),
            }))}
          />
        </div>
      </div>
      <div className="fs-top-right">
        {/* The one live control on this side: it opens the AI Assistant search. */}
        <button type="button" className="fs-top-search" onClick={() => openSearch()} aria-keyshortcuts="/" aria-label="Search or ask the AI Assistant">
          <img src={search} alt="" width={24} height={24} /><span>Search</span><kbd>/</kbd>
        </button>
        <span className="fs-still" {...still}>
          <TextButton variant="secondary" size="default" prefixIcon="CirclePlus" tabIndex={-1}>Create</TextButton>
          <div className="fs-top-icons">
            <img src={myWork} alt="" width={20} height={20} />
            <img src={help} alt="" width={20} height={20} />
            <span className="fs-top-bell"><Icon name="Notification" /><i /></span>
            <img src={marketplace} alt="" width={20} height={20} />
          </div>
          <img className="fs-top-avatar" src={avatar} alt="" width={32} height={32} />
        </span>
      </div>
    </header>
  );
}
