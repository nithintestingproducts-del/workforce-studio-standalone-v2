import type { ReactNode } from 'react';
import { RailLogo } from '../RailLogo';
import navInsights from '@/assets/v23/workspace-209-26303/nav-insights-freddy.svg';
import navDashboard from '@/assets/v23/workspace-209-26303/nav-dashboard.svg';
import navTickets from '@/assets/v23/workspace-209-26303/nav-tickets.svg';
import navUser from '@/assets/v23/workspace-209-26303/nav-user.svg';
import navForums from '@/assets/v23/workspace-209-26303/nav-forums.svg';
import navAiAgent from '@/assets/v23/workspace-209-26303/nav-ai-agent.svg';
import navKb from '@/assets/v23/workspace-209-26303/nav-kb.svg';
import navAnalytics from '@/assets/v23/workspace-209-26303/nav-analytics.svg';
import navAdmin from '@/assets/v23/workspace-209-26303/nav-admin.svg';
import iconExpandSidebar from '@/assets/v23/workspace-209-26303/icon-expand-sidebar.svg';
import omniswitcher from '@/assets/v23/workspace-209-26303/omniswitcher.svg';
import iconSearch from '@/assets/v23/workspace-209-26303/icon-search.svg';
import iconCommandK from '@/assets/v23/workspace-209-26303/icon-command-k.svg';
import iconCreatePlus from '@/assets/v23/workspace-209-26303/icon-create-plus.svg';
import iconNotification from '@/assets/v23/workspace-209-26303/icon-notification.svg';
import iconHelp from '@/assets/v23/workspace-209-26303/icon-help.svg';
import iconWhatsNew from '@/assets/v23/workspace-209-26303/icon-whats-new.svg';
import avatarUser from '@/assets/v23/workspace-209-26303/avatar-user.png';
import '@/styles/v23/workspace-209-26303.css';

const RAIL_ITEMS: { src: string; alt: string; className?: string }[] = [
  { src: navInsights, alt: '', className: 'ws-intro-rail-item--insights' },
  { src: navDashboard, alt: '' },
  { src: navTickets, alt: '' },
  { src: navUser, alt: '' },
  { src: navForums, alt: '' },
  { src: navAiAgent, alt: '' },
  { src: navKb, alt: '' },
  { src: navAnalytics, alt: '' },
  { src: navAdmin, alt: '' },
];

type WorkspaceChromeProps = {
  children: ReactNode;
  /** Applied to `<main class="ws-intro-canvas">` (crew centering, popout offset, etc.) */
  canvasClassName?: string;
};

export function WorkspaceChrome({ children, canvasClassName }: WorkspaceChromeProps) {
  return (
    <div className="ws-intro">
      <aside className="ws-intro-rail" aria-label="Primary navigation">
        <RailLogo />
        <nav className="ws-intro-rail-menu" aria-label="App sections">
          {RAIL_ITEMS.map((item, index) => (
            <span
              key={index}
              className={`ws-intro-rail-item${item.className ? ` ${item.className}` : ''}`}
              aria-hidden
            >
              <img src={item.src} alt={item.alt} width={20} height={20} />
            </span>
          ))}
        </nav>
        <div className="ws-intro-rail-footer">
          <span className="ws-intro-rail-divider" aria-hidden />
          <span className="ws-intro-rail-item" aria-hidden>
            <img src={iconExpandSidebar} alt="" width={20} height={20} />
          </span>
          <span className="ws-intro-rail-item ws-intro-rail-item--switcher" aria-hidden>
            <img src={omniswitcher} alt="" width={32} height={32} />
          </span>
        </div>
      </aside>

      <div className="ws-intro-shell">
        <header className="ws-intro-topbar">
          <p className="ws-intro-breadcrumb">Getting started</p>
          <div className="ws-intro-topbar-end">
            <div className="ws-intro-topbar-tools">
              <div className="ws-intro-search" role="search">
                <img className="ws-intro-search-icon" src={iconSearch} alt="" width={24} height={24} />
                <span className="ws-intro-search-placeholder">Search</span>
                <span className="ws-intro-search-kbd">
                  <img src={iconCommandK} alt="" width={16} height={16} />
                  <span>K</span>
                </span>
              </div>
              <button type="button" className="ws-intro-create">
                <img src={iconCreatePlus} alt="" width={16} height={16} />
                Create
              </button>
            </div>
            <div className="ws-intro-utility-icons" aria-hidden>
              <img src={iconNotification} alt="" width={20} height={20} />
              <img src={iconHelp} alt="" width={20} height={20} />
              <img src={iconWhatsNew} alt="" width={20} height={20} />
            </div>
            <img className="ws-intro-avatar" src={avatarUser} alt="" width={32} height={32} />
          </div>
        </header>
        <main
          className={`ws-intro-canvas${canvasClassName ? ` ${canvasClassName}` : ''}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
