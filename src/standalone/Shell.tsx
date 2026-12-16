import { useCallback, useEffect, useMemo, useState, Fragment, type MouseEvent } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Icon, IconButton, TextButton } from '@freshworks/dew-components';
import { studioMark } from '../routes/discover/data';
import { NavGroup, NavItem } from '../routes/discover/nav/NavBits';
import { TryPane } from '../routes/discover/try/TryPane';
import { MeetPane } from '../routes/discover/rollout/launch/MeetPane';
import WorkerAvatar from '../components/WorkerAvatar';
import { SPECIALISTS, deploySelection, dispatchStudio, getStudioState, type WorkerId } from '../lib/studio';
import '../routes/discover/discover.css';
import '../routes/discover/rollout/launch/launch.css';
import { ChatDock, type Dock } from './chat';
import { navItems, user } from './data';
import { PLAN, USED } from './analytics/data';
import './analytics/analytics.css';
import { SettingsDialog } from './SettingsDialog';
import { seedExampleCrew } from './seed';
import './standalone.css';
import './skin-v2.css';

function useMedia(query: string) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [on, setOn] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(query);
    const fn = () => setOn(m.matches);
    m.addEventListener('change', fn);
    return () => m.removeEventListener('change', fn);
  }, [query]);
  return on;
}

/**
 * The standalone Workforce Studio. It is the Studio's own shell (the same sidebar card, brand, nav items, page card and
 * right-hand chat column), without the Freshservice top bar and rail. Settings sits at the bottom, as it does in Studio.
 */
export default function Shell() {
  const [dock, setDock] = useState<Dock>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const navigate = useNavigate();
  // The same rule as the Studio: icons only between 641 and 1099px, and while the chat is open on a smaller screen.
  const narrow = useMedia('(min-width: 641px) and (max-width: 1099px)');
  const roomy = useMedia('(min-width: 1416px)');
  const rail = narrow || (dock !== null && !roomy);
  const open = useCallback((worker: WorkerId) => {
    // Employee Concierge hands each request to another Digit, so its chat needs them linked. In the demo, link the example crew.
    if (worker === 'wc' && deploySelection(getStudioState()).filter((id) => SPECIALISTS.includes(id)).length === 0) seedExampleCrew();
    if (worker === 'wc' && deploySelection(getStudioState()).filter((id) => SPECIALISTS.includes(id)).length === 0) dispatchStudio({ type: 'loadLive' });
    setDock({ kind: 'try', worker });
  }, []);
  const meet = useCallback((worker: WorkerId) => setDock({ kind: 'meet', worker }), []);
  const value = useMemo(() => ({ open, meet }), [open, meet]);
  const close = () => setDock(null);
  // The Meet pane's own button opens the worker's Studio page. Standalone has none yet, so it leads to Home's setup instead.
  const onMeetClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target as HTMLElement).closest('.lc-meet-foot button')) return;
    event.preventDefault();
    event.stopPropagation();
    close();
    navigate('/standalone/home');
  };
  // Chat is not a place in the list: a New chat button starts one, as eesel and Claude do.
  const { pathname: navPath } = useLocation();
  const onMonitor = navPath.startsWith('/standalone/monitor');
  // Same split as Studio's sidebar: the performance pages (and their drill-ins) belong to Service Quality.
  const onPerformance = onMonitor && !/^\/standalone\/monitor\/?(live.*)?$/.test(navPath);
  const main = navItems.filter((n) => n.id !== 'settings' && n.id !== 'chat' && n.id !== 'admin');
  const admin = navItems.find((n) => n.id === 'admin')!;
  const settings = navItems.find((n) => n.id === 'settings')!;
  return (
    <ChatDock.Provider value={value}>
      <div className={`dsc sa${rail ? ' is-rail' : ''}`}>
        <div className={`dsc-shell${dock ? ' is-assistant-open' : ''}`}>
          <aside className="dsc-sidebar" aria-label="Workforce Studio">
            <div className="dsc-sidebar-brand">
              <img src={studioMark} alt="" width={40} height={40} />
              <div className="dsc-sidebar-brand-copy">
                <p className="dsc-sidebar-brand-title">Workforce Studio</p>
                <p className="dsc-sidebar-brand-sub">{user.org}</p>
              </div>
            </div>
            <hr className="dsc-sidebar-divider" />
            <div className="dsc-sidebar-scroll">
              <div className="sa-newchat">
                {rail
                  ? <IconButton iconName="Plus" aria-label="New chat" onClick={() => navigate('/standalone/chat')} />
                  : <TextButton variant="secondary" type="button" prefixIcon="Plus" onClick={() => navigate('/standalone/chat')}>New chat</TextButton>}
              </div>
              <NavGroup variant="quiet">
                {/* Digits wears a Digit's own face, as Digits do everywhere in Studio, not a generic icon. */}
                {main.map((n) =>
                  n.id === 'monitor' ? (
                    // Studio's two Monitor items, as in its own sidebar: Monitor owns the live page, Service Quality the performance pages.
                    <Fragment key={n.id}>
                      <NavItem to="/standalone/monitor" icon={n.icon} label={n.label} active={onMonitor && !onPerformance} />
                      <NavItem to="/standalone/monitor/performance" icon="Reports" label="Service Quality" active={onPerformance} />
                    </Fragment>
                  ) : (
                    <NavItem key={n.id} to={`/standalone/${n.id}`} icon={n.icon} mark={n.id === 'digits' ? <WorkerAvatar worker="concierge" size="xs" motion="none" /> : undefined} label={n.label} />
                  ),
                )}
              </NavGroup>
              <div className="dsc-nav-last">
                {/* Usage sits where the account's limits are watched, at the foot: one glance, one click to the Usage page. */}
                <button type="button" className="sa-usage" onClick={() => navigate('/standalone/usage')} aria-label={`Usage: ${USED.toLocaleString('en-GB')} of ${PLAN.included.toLocaleString('en-GB')} work units used. Open Usage`}>
                  <span className="sa-usage-t"><b>Usage</b><span>{Math.round((USED / PLAN.included) * 100)}%</span></span>
                  <span className="sa-usage-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.round((USED / PLAN.included) * 100))}%` }} /></span>
                  <span className="sa-usage-t"><span>{USED.toLocaleString('en-GB')} of {PLAN.included.toLocaleString('en-GB')} work units</span></span>
                </button>
                {/* Settings opens a dialog over the page, as Claude's and Cursor's do, rather than a page of its own. */}
                <NavGroup variant="quiet">
                  <NavItem to={`/standalone/${admin.id}`} icon={admin.icon} label={admin.label} />
                  <li>
                    <button type="button" className={`dsc-nav-link sa-nav-btn${settingsOpen ? ' is-active' : ''}`} aria-haspopup="dialog" onClick={() => setSettingsOpen(true)}>
                      <Icon name={settings.icon as never} size="md" color="var(--color-icon-secondary)" />
                      <span className="dsc-nav-link-label">{settings.label}</span>
                    </button>
                  </li>
                </NavGroup>
              </div>
            </div>
          </aside>
          <main className="dsc-center" id="standalone-main">
            <div className="dsc-center-inner">
              <Outlet />
            </div>
          </main>
          {dock?.kind === 'try' ? <TryPane worker={dock.worker} onClose={close} /> : null}
          {dock?.kind === 'meet' ? <div className="sa-dock" onClickCapture={onMeetClick}><MeetPane key={dock.worker} worker={dock.worker} onClose={close} /></div> : null}
        </div>
      </div>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </ChatDock.Provider>
  );
}
