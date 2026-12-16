import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useAdoptLock } from '../../../lib/studio/adoption';
import { WorkflowInsightIn } from '../../../prototype/routes/discover/pages/WorkflowInsightPage';
import { Badge } from '../../../components/ui/Badge';
import WorkerAvatar from '../../../components/WorkerAvatar';
import {
  isWorkerPage, legacyRoute, PAGE_LABEL, settingsPath, workerById, workerIdFromSlug, workerPath, WORKER_SLUG, type WorkerPageId,
} from '../../../lib/studio';
import { rosterAgents } from '../data';
import { getWorkerPage } from '../worker/data';
import { JobsPage } from '../jobs/JobsPage';
import WorkerLogs from '../worker/WorkerLogs';
import { LogsTable } from '../logs/LogsTable';
import WorkerStudio from '../worker/page/WorkerStudio';
import WorkerPage, { WorkerMark } from '../worker/WorkerPage';
import { TryButton } from '../try/TryPane';
import { useWorkerLive } from '../nav/useNavLive';
import PhasePlaceholder from './PhasePlaceholder';
import { SkuBanner } from '../../../components/ui/SkuBanner';
import { ToolsPage } from '../tools/ToolsPage';
import { KnowledgePage } from '../knowledge/KnowledgePage';
import { SettingsPage } from '../settings';
import { WorkerSetupOverview } from '../rollout/WorkerSetupOverview';
import { useDiscover } from '../DiscoverShell';
import { KcDeploy } from '../rollout/deploy/KcDeploy';
import { WorkerLiveOverview } from '../worker/live/WorkerLiveOverview';
import { InsightsFinderOverview } from '../worker/live/InsightsFinderOverview';
import { WorkerLivePerformance } from '../worker/live/WorkerLivePerformance';
import { McJobs } from '../assist/mc/McJobs';
import { McAppActions } from '../assist/mc/McAppActions';
import { AaRecommendations, AaRecommendationsEmpty } from '../worker/live/AaRecommendations';

/** The Software and Hardware Handlers, and Freshworker, have no built pages of their own yet. They get the shared header and the new navigation. */
function NewWorkerPage({ slug, page, jobNumber }: { slug: string; page: WorkerPageId; jobNumber?: string }) {
  const id = workerIdFromSlug(slug)!;
  const worker = workerById(id);
  const live = useWorkerLive(id);
  // Review fix opens its full page inside this worker: ?insight=<id> on its Recommendations page.
  const [query] = useSearchParams();
  const insightId = query.get('insight');
  const { openAssistant } = useDiscover();
  return (
    <WorkerPage
      mark={<span className="ui-mark"><WorkerAvatar worker={slug} size="xl" /></span>}
      miniMark={<WorkerAvatar worker={slug} size="sm" />}
      name={worker.name}
      subtitle={worker.about}
      channels={[]}
      hideChannels
      status={live ? <Badge tone="success" dot>Live</Badge> : <Badge>Setting up</Badge>}
      // Freshworker works inside an agent's ticket, not in a chat, so there is nothing to try from here.
      actions={id === 'mc' || id === 'aa' || id === 'if' ? undefined : <TryButton worker={id} />}
      pageKey={page}
      hideHeader={page === 'jobs' || page === 'tools' || (page === 'overview' && !live) || (page === 'improve' && id === 'aa' && Boolean(insightId))}
    >
      {page === 'overview' && !live ? <WorkerSetupOverview worker={id} onAskAi={() => openAssistant('worker')} /> : page === 'overview' && id === 'if' ? <InsightsFinderOverview /> : page === 'overview' ? <WorkerLiveOverview worker={id} /> : page === 'performance' && live ? <WorkerLivePerformance worker={id} /> : page === 'go-live' && (id === 'aa' || id === 'if') ? <KcDeploy worker={id} /> : page === 'improve' && id === 'aa' && live && insightId ? <WorkflowInsightIn id={insightId} back={{ to: workerPath('aa', 'improve'), label: 'Back to Recommendations' }} /> : page === 'improve' && id === 'aa' && live ? <AaRecommendations /> : page === 'improve' && id === 'aa' ? <AaRecommendationsEmpty /> : page === 'performance' || page === 'improve' ? <SkuBanner /> : page === 'logs' && (id === 'sh' || id === 'hh') ? <LogsTable worker={id} agentId={WORKER_SLUG[id]} /> : page === 'app-actions' && id === 'mc' ? <McAppActions /> : page === 'jobs' && id === 'mc' ? <McJobs jobNumber={jobNumber} /> : page === 'jobs' ? <JobsPage worker={id} jobNumber={jobNumber} /> : page === 'tools' ? <ToolsPage worker={id} /> : page === 'knowledge' ? <KnowledgePage worker={id} /> : page === 'settings' ? <SettingsPage worker={id} /> : <PhasePlaceholder title={PAGE_LABEL[page]} page={page} />}
    </WorkerPage>
  );
}
import { ProceduresPage } from '../procedures/ProceduresPage';
import { useDemoVersion } from '../procedures/demoVersion';

export default function AgentPage() {
  const { agentId = 'resolver', tab = 'jobs', jobNumber } = useParams<{ agentId: string; tab: string; jobNumber: string }>();
  const id = workerIdFromSlug(agentId);
  const live = useWorkerLive(id ?? 'tr');
  const lock = useAdoptLock();
  const { openAssistant } = useDiscover();
  const [version] = useDemoVersion();
  const postWeb = version === 'postweb';

  if (!id) return <Navigate to={workerPath('tr')} replace />;

  // Future state: Procedures stands where Jobs does. In Development the address still goes to the Jobs page.
  if (tab === 'procedures') return postWeb ? <ProceduresPage worker={id} /> : <Navigate to={workerPath(id, 'jobs')} replace />;

  // Old tab names (know, flow, sim, deploy...) still work: they land on the page that holds that content now.
  if (!isWorkerPage(tab)) {
    // Approvals and Handover are tabs of Settings now, so /approvals and /handover land on the matching tab.
    const moved = legacyRoute(id, tab);
    if (moved?.page === 'deploy') return <Navigate to={workerPath('wc', 'channels')} replace />;
    if (moved?.page === 'settings') return <Navigate to={settingsPath(id, moved.tab)} replace />;
    return <Navigate to={workerPath(id, moved?.page ?? 'overview')} replace />;
  }

  // DW Opt-in / Opt-out: a locked account cannot open Deploy; the address lands on the worker's Overview.
  if (lock.locked && (tab === 'channels' || tab === 'go-live')) return <Navigate to={workerPath(id)} replace />;
  // Channels (Deploy) belongs to Concierge only.
  if (tab === 'channels' && id !== 'wc') return <Navigate to={workerPath(id)} replace />;
  // Knowledge Curator has no Performance tab.
  if (tab === 'performance') return <Navigate to={workerPath(id, 'logs')} replace />;
  // Freshworker has no Performance or Logs: those addresses land on its Jobs.
  if (id === 'mc' && (tab === 'logs' || tab === 'improve')) return <Navigate to={workerPath('mc', 'jobs')} replace />;
  // Knowledge Curator's own Deploy belongs to it alone.
  if (tab === 'go-live' && id !== 'kc' && id !== 'aa' && id !== 'if') return <Navigate to={workerPath(id)} replace />;

  if (id === 'wc' || id === 'kc') return <WorkerStudio agentId={agentId} page={tab} jobNumber={jobNumber} />;
  // Freshworker has no Tools and no Settings for now: Overview, Knowledge, Jobs and App actions are all of it.
  if ((id === 'mc' || id === 'aa' || id === 'if') && (tab === 'tools' || (id !== 'mc' && tab === 'knowledge') || ((id === 'mc' || id === 'if') && tab === 'settings'))) return <Navigate to={workerPath(id, 'jobs')} replace />;
  if (id === 'sh' || id === 'hh' || id === 'mc' || id === 'aa' || id === 'if') return <NewWorkerPage slug={WORKER_SLUG[id]} page={tab} jobNumber={jobNumber} />;

  // Ticket Resolver still runs on its own page stack.
  const agent = rosterAgents.find((a) => a.id === agentId);
  const page = getWorkerPage(agentId);
  if (!agent || !page) return <Navigate to={workerPath('tr')} replace />;

  return (
    <WorkerPage
      mark={<WorkerMark agent={agent} />}
      miniMark={<WorkerAvatar worker={agent.id} size="sm" />}
      name={page.name}
      subtitle={page.subtitle}
      channels={page.channels}
      status={live ? <Badge tone="success" dot>Live</Badge> : <Badge>Setting up</Badge>}
      actions={
        <>
          <TryButton worker={id} />
        </>
      }
      pageKey={tab}
      hideHeader={tab === 'jobs' || tab === 'tools' || (tab === 'overview' && !live)}
    >
      {/* Live, the Overview and Performance are built from Value, Monitor and Improve (worker/live). Improve is not in its nav: the banner. */}
      {tab === 'overview' ? (live ? <WorkerLiveOverview worker={id} /> : <WorkerSetupOverview worker={id} onAskAi={() => openAssistant('worker')} />) : null}
      {tab === 'jobs' ? <JobsPage worker="tr" jobNumber={jobNumber} /> : null}
      {tab === 'knowledge' ? <KnowledgePage worker={id} /> : null}
      {tab === 'logs' ? <WorkerLogs page={page} /> : null}
      {tab === 'tools' ? <ToolsPage worker="tr" /> : null}
      {tab === 'settings' ? <SettingsPage worker={id} /> : null}
      {tab === 'improve' ? (agentId === 'architect' && live ? <AaRecommendations /> : <SkuBanner />) : null}
    </WorkerPage>
  );
}
