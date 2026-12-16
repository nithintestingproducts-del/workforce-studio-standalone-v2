import { useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { Icon } from '@freshworks/dew-components';
import { PAGE_LABEL, workerById, workerNavFor, workerNhi, workerPath, workerStatus, WORKER_SLUG, type WorkerId, type WorkerPageId } from '../../../lib/studio';
import { NhiCard } from '../../../components/nhi/NhiCard';
import { useWorkerVersions } from '../../../components/versions/WorkerVersions';
import { LockedNavItem, NavGroup, NavItem, SidebarFoot } from './NavBits';
import { useAdoptLock } from '../../../lib/studio/adoption';
import '../adopt/adopt.css';
import { useNavLive, useNavStudio, useWorkerLive } from './useNavLive';
import { playOpen, useMorphNavigate } from './workerMorph';
import { RocketIcon } from './RocketIcon';
import { useRailPeek } from './useRailPeek';
import { useEnvironment } from '../fs/fsEnv';
import { useDemoVersion } from '../procedures/demoVersion';

const ICON: Record<WorkerPageId, string> = {
  overview: 'Home', 'app-actions': 'Apps', jobs: 'CompanyBreifcase', procedures: 'Tasks', knowledge: 'Solution', tools: 'Apps', settings: 'SettingsGear',
  approvals: 'Verified', handover: 'Handshake', performance: 'Status', improve: 'AiResponse', logs: 'SimilarArticle', channels: 'Send', 'go-live': 'Send', // Deploy draws RocketIcon instead (the mark below)
};

/** Opening a worker swaps the sidebar for this one (SPEC §2): back link, worker card, then the worker's own pages. */
export default function WorkerSidebar({ worker }: { worker: WorkerId }) {
  const go = useMorphNavigate();
  const aside = useRef<HTMLElement>(null);
  // Opened from a Crew row: the row grows into the card below (workerMorph.ts).
  useLayoutEffect(() => { playOpen(worker, aside.current); }, [worker]);
  const studioLive = useNavLive();
  const state = useNavStudio(studioLive);
  // In the Live demo a worker that is set up but not switched on yet (Ticket Resolver, Software Handler) shows as Ready, like its page.
  const live = useWorkerLive(worker);
  const info = workerById(worker);
  // Not shown for now: the badge just says Draft. Bring back `Setting up · ${done} of ${total}` from workerProgress(state, worker) if needed.
  const status = workerStatus(state, worker);
  const statusText = live ? 'Live' : status === 'ready' ? 'Ready' : 'Draft';
  // Once the worker is live: its version beside the status, and a card when edits are waiting to be published.
  const versions = useWorkerVersions(worker);
  // DW Opt-in / Opt-out: until the account may run digital workers, Deploy is shown but locked.
  const lock = useAdoptLock();
  // On the Deploy page the bar at the foot of the page is the way to update the deployment, so the card in the navigation steps aside.
  const onDeploy = /^\/discover\/(deploy|agents\/[^/]+\/(deploy|channels|go-live))(\/|$)/.test(useLocation().pathname);
  const rail = useRailPeek();
  // Inside Freshservice the top breadcrumb is the way back, so the sidebar has no Back link of its own.
  const [env] = useEnvironment();
  const [version] = useDemoVersion();

  return (
    <aside ref={aside} className={`dsc-sidebar dsc-sidebar-worker${rail.className}`} aria-label={`${info.name} navigation`} {...rail.props}>
      <div className="dsc-wnav-top">
        {env === 'freshservice' ? null : (
          <Link to="/discover/overview" onClick={(event) => go(event, '/discover/overview', undefined, worker)} className="dsc-wnav-back">
            <Icon name="ArrowLeft" size="sm" color="var(--color-icon-secondary)" />
            <span className="dsc-wnav-back-label">Back</span>
          </Link>
        )}
        <div className="dsc-wnav-card" title={`${info.name}: ${statusText}`}>
          {/* The card's white face is its own layer: it fades in behind the icon and name while they travel up from the Crew row (workerMorph.ts). */}
          <span className="dsc-wnav-card-bg" aria-hidden="true" />
          {/* A 48px frame with the icon 24px high and a soft drop shadow (Figma 439:15442). */}
          <span className="dsc-wnav-frame"><WorkerAvatar worker={WORKER_SLUG[worker]} size="md" motion="none" /></span>
          <p className="dsc-wnav-name">{info.name}</p>
          {/* Live: the status is a "Live V3" button that opens the versions. Before that, a dot and a word. */}
          <p className="dsc-wnav-status">
            {versions.chip ?? (
              <>
                <span className={`dsc-wnav-dot${live ? ' is-live' : status === 'ready' ? ' is-ready' : ''}`} aria-hidden="true" />
                <span className="dsc-wnav-status-text">{statusText}</span>
              </>
            )}
          </p>
          {/* The worker's own identity: hover for who it runs as, then on to Global Settings. Insights Finder has none: it only reads. */}
          {worker === 'if' ? null : <span className="dsc-wnav-id"><NhiCard nhi={workerNhi(state, worker)} variant="nav" /></span>}
        </div>
      </div>

      <div className="dsc-sidebar-scroll">
        <NavGroup variant="caps">
          <NavItem to={workerPath(worker)} end icon={ICON.overview} label={PAGE_LABEL.overview} />
        </NavGroup>
        {workerNavFor(worker, live, version === 'postweb').map((section) => (
          <NavGroup key={section.id} label={section.label} variant="caps">
            {section.pages.map((page) => (
              (page === 'channels' || page === 'go-live') && lock.locked
                ? <LockedNavItem key={page} mark={<RocketIcon />} label={PAGE_LABEL[page]} tip={lock.deployTip} />
                : <NavItem key={page} to={workerPath(worker, page)} icon={ICON[page]} mark={page === 'channels' || page === 'go-live' ? <RocketIcon /> : undefined} label={PAGE_LABEL[page]} />
            ))}
          </NavGroup>
        ))}
      </div>

      {/* Undeployed changes stay docked at the foot until the deployment is updated or they are thrown away. */}
      {onDeploy ? null : versions.card}
      <SidebarFoot showUser={false} />
      {versions.overlays}
    </aside>
  );
}
