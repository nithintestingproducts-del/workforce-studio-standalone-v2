import { useLayoutEffect, useRef } from 'react';
import { useAdoption } from '../../../lib/studio/adoption';
import { useLocation } from 'react-router-dom';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { useCanViewValue } from '../../../lib/roi/access';
import {
  needsToChoose, workerById, workerPath, workerStatus, workers, WORKER_SLUG, type StudioState, type WorkerId,
} from '../../../lib/studio';
import { studioMark, studioUser } from '../data';
import { NavGroup, NavItem, NavSep, SidebarFoot, type NavBadge } from './NavBits';
import { useNavLive, useNavStudio } from './useNavLive';
import { playReturn } from './workerMorph';
import { useRailPeek } from './useRailPeek';
import { previewBadge, usePreviewRun } from '../../../prototype/routes/discover/monitor/performance/rubric/previewRun';
import { useEnvironment } from '../fs/fsEnv';

function workerBadgeFor(state: StudioState, id: (typeof workers)[number]['id']): NavBadge | null {
  // One small dot says where each Digit is: green when live, grey when it is still being set up or is not live. The 0/3 counts are gone.
  const status = workerStatus(state, id);
  if (status === 'live') return { label: 'Live', dot: 'green' };
  return { label: status === 'ready' ? 'Set up, ready to go live' : 'Still being set up', dot: 'gray' };
}

/** Studio-level Knowledge and Tools are not built yet, so the Shared group is hidden. Flip this to bring it back; the pages and routes are untouched. */
const SHOW_SHARED = false;

/** Monitor, Improve and Value normally appear once the crew is live. While this is on they show before go-live too, so the landing shows the whole product. Flip it off to hide them again until live. */
const SHOW_POST_LIVE_NAV = true;

/** Freshworker and Knowledge Curator go live on their own: neither is part of the Crew's Deploy. */
const SEPARATE: WorkerId[] = ['mc', 'kc', 'aa', 'if'];

const SHOW_IMPROVE = true;

/** The Studio sidebar (SPEC §2): Overview (with Value, Monitor, Performance, Improve once live), Crew (Freshworker is one of them), Shared. */
export default function StudioSidebar() {
  const live = useNavLive();
  const rail = useRailPeek();
  const [env] = useEnvironment();
  const inFs = env === 'freshservice';
  const state = useNavStudio(live);
  const canViewValue = useCanViewValue();
  const { pathname } = useLocation();
  const onMonitorLive = pathname === '/discover/monitor' || pathname.startsWith('/discover/monitor/live');
  const onPerformance = pathname.startsWith('/discover/monitor') && !onMonitorLive;
  const toChoose = needsToChoose(state).length;
  // A rubric preview keeps scoring after its sheet is closed. One blue dot says there is something to look at: it pulses while the preview runs and stays still once it is ready or has failed.
  const previewState = previewBadge(usePreviewRun().run);
  const previewMark: NavBadge | null = previewState === 'running' ? { label: 'Preview running', dot: 'blue-live' } : previewState === 'ready' ? { label: 'Preview ready', dot: 'blue' } : previewState === 'failed' ? { label: 'Preview failed', dot: 'blue' } : null;
  const aside = useRef<HTMLElement>(null);
  // DW Opt-in / Opt-out: before the account moves to Workforce Studio, its first page is the "Meet Workforce Studio" overview.
  const adoption = useAdoption();
  const crewItem = (id: WorkerId) => (
    <NavItem key={id} morph={id} to={workerPath(id)} mark={<WorkerAvatar worker={WORKER_SLUG[id]} size="xs" motion="none" />} label={id === 'wc' ? workerById(id).name : workerById(id).name} badge={workerBadgeFor(state, id)} />
  );
  // Back from a worker: the Crew list settles in and the row you came from glows once (workerMorph.ts).
  useLayoutEffect(() => { playReturn(aside.current); }, []);

  return (
    <aside ref={aside} className={`dsc-sidebar${rail.className}`} aria-label="Workforce Studio" {...rail.props}>
      <div className={`dsc-sidebar-brand${inFs ? ' is-fs' : ''}`}>
        <img src={studioMark} alt="" width={inFs ? 32 : 40} height={inFs ? 32 : 40} />
        <div className="dsc-sidebar-brand-copy">
          <p className="dsc-sidebar-brand-title">Workforce Studio</p>
          {/* Inside Freshservice the account is already on screen, so the org line is for the standalone product only. */}
          {inFs ? null : <p className="dsc-sidebar-brand-sub">{studioUser.org}</p>}
        </div>
      </div>
      <hr className="dsc-sidebar-divider" />

      <div className="dsc-sidebar-scroll">
        <NavGroup variant="quiet">
          {/* Setup stays once the Studio is live: it opens the Studio's landing page (Regular or Metric), where the workers still to go live are. */}
          <NavItem to="/discover/overview" icon="SettingWrench" label={adoption.on && adoption.landing === 'overview' ? 'Overview' : 'Setup'} />
          {live || SHOW_POST_LIVE_NAV ? (
            <>
              {/* Value, Monitor, Performance, Improve: the order and icons of the Deploy Genie build. Performance is its own item; Monitor owns the live page only. */}
              {canViewValue ? <NavItem to="/discover/value" icon="Time" label="Value" /> : null}
              <NavItem to="/discover/monitor" icon="Status" label="Monitor" active={onMonitorLive} />
              <NavItem to="/discover/monitor/performance" icon="Reports" label="Service Quality" active={onPerformance} badge={previewMark} />
              {SHOW_IMPROVE ? <NavItem to="/discover/improve" icon="AiResponse" label="Improve" /> : null}
            </>
          ) : null}
        </NavGroup>

        {/* One group of Digits, on one line: the four that deploy together, a line, then the two that go live on their own. */}
        <NavGroup label="Digits" variant="quiet">
          {(['wc', 'tr', 'sh', 'hh'] as const).map((id) => crewItem(id))}
          <NavSep />
          {/* Six Digits at most; the rest are one click away under View all Digits. */}
          {SEPARATE.slice(0, 2).map((id) => crewItem(id))}
          <NavItem to="/discover/roster" label="View all Digits" link />
        </NavGroup>

        {SHOW_SHARED ? (
          <NavGroup label="Shared" variant="quiet" foldable>
            <NavItem to="/discover/knowledge" icon="Solution" label="Knowledge" />
            <NavItem to="/discover/tools" icon="Apps" label="Connectors" badge={!live && toChoose > 0 ? { label: `${toChoose} to choose`, dot: 'red' } : null} />
          </NavGroup>
        ) : null}

        {/* Settings is last and sits at the bottom, inside the same padded list as every other item. */}
        <div className="dsc-nav-last">
          <NavGroup variant="quiet">
            <NavItem to="/discover/studio-settings" icon="SettingsGear" label="Settings" />
          </NavGroup>
        </div>
      </div>

      <SidebarFoot />
    </aside>
  );
}

