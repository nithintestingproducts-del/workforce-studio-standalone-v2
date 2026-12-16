import { KcDeploy } from '../../rollout/deploy/KcDeploy';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Badge } from '../../../../components/ui/Badge';
import { Toast } from '../../../../components/ui/Toast';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { useDiscover } from '../../DiscoverShell';
import { rosterAgents } from '../../data';
import WorkerPage, { WorkerMark } from '../WorkerPage';
import { TryButton } from '../../try/TryPane';
import { JobsPage } from '../../jobs/JobsPage';
import LogsTab from './LogsTab';
import { KcInsights, KcLogs } from './kc';
import { WorkerPageProvider } from './context';
import { displayStages } from './derive';
import { sectionFor } from './labels';
import { pageForTab, tabForPage } from './pagemap';
import PhasePlaceholder from '../../pages/PhasePlaceholder';
import { SkuBanner } from '../../../../components/ui/SkuBanner';
import { ToolsPage } from '../../tools/ToolsPage';
import { KnowledgePage } from '../../knowledge/KnowledgePage';
import { SettingsPage } from '../../settings';
import { DeployMaster } from '../../rollout/deploy/DeployMaster';
import { PAGE_LABEL, useStudio, workerLive, workerPath, type WorkerPageId } from '../../../../lib/studio';
import { WorkerSetupOverview } from '../../rollout/WorkerSetupOverview';
import { WorkerLiveOverview } from '../live/WorkerLiveOverview';
import { WorkerLivePerformance } from '../live/WorkerLivePerformance';
import { KcInsightsSetup } from './kc/KcInsightsSetup';
import { profileFor } from './mocks';
import { reduceWorker, type WorkerAction } from './reducer';
import { createSnapshot, type WorkerSnapshot } from './state';
import type { Step, TabId } from './types';
import WorkerSheets, { undoSnapshot } from './WorkerSheets';
import './worker-page.css';

function stageId(state: WorkerSnapshot) {
  if (state.issue) return 'issue';
  return state.stage;
}

export default function WorkerStudio({ agentId, page, jobNumber }: { agentId: string; page: WorkerPageId; jobNumber?: string }) {
  const profile = profileFor(agentId);
  const navigate = useNavigate();
  const { assistantContext, setFocusInsight, setWorkerStageControl, openAssistant, home } = useDiscover();
  const studio = useStudio();
  const [state, setState] = useState<WorkerSnapshot | null>(() => (profile ? createSnapshot(profile, 'setup', false) : null));
  const [undo, setUndo] = useState<WorkerSnapshot | null>(null);

  useEffect(() => {
    if (!profile) return;
    setState(createSnapshot(profile, 'setup', false));
    setUndo(null);
  }, [profile]);

  // Deploying at the Studio takes this worker live, and only this worker when it was one of those deployed.
  const live = Boolean(profile) && workerLive(studio, profile!.kind === 'curator' ? 'kc' : 'wc');
  useEffect(() => {
    if (!profile || !live) return;
    setState((current) => (current && current.stage === 'setup' ? reduceWorker(current, { type: 'stage', stage: 'live', issue: false, profile }) : current));
  }, [profile, live]);

  useEffect(() => {
    if (!state || assistantContext !== 'worker') return;
    setFocusInsight(state.stage === 'setup' ? 'setup' : 'live');
  }, [assistantContext, setFocusInsight, state]);

  useEffect(() => {
    if (!state || state.simProgress == null) return undefined;
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450;
    const timer = window.setTimeout(() => setState((current) => (current ? reduceWorker(current, { type: 'sim-tick' }) : current)), delay);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    if (!profile || !state) {
      setWorkerStageControl(null);
      return undefined;
    }
    const current = stageId(state);
    const stages = displayStages(profile);
    const currentLabel = stages.find((item) => item.id === current)?.label ?? current;
    setWorkerStageControl({
      currentId: current,
      currentLabel,
      stages: stages.map(({ id, label }) => ({ id, label })),
      select: (id) => {
        const item = stages.find((stage) => stage.id === id);
        if (!item) return;
        setState((currentState) => {
          if (!currentState) return currentState;
          return reduceWorker(currentState, {
            type: 'stage',
            stage: item.id === 'issue' ? 'live' : item.id,
            issue: item.issue,
            profile,
          });
        });
      },
    });
    return () => setWorkerStageControl(null);
  }, [profile, state?.stage, state?.issue, setWorkerStageControl]);

  useEffect(() => {
    if (!state?.focus) return undefined;
    document.getElementById(state.focus)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'center',
    });
    const timer = window.setTimeout(() => setState((current) => (current ? reduceWorker(current, { type: 'focus', id: null }) : current)), 1600);
    return () => window.clearTimeout(timer);
  }, [state?.focus]);

  if (!profile || !state) return <Navigate to="/discover/agents/resolver/overview" replace />;

  const content = tabForPage(page);

  const dispatch = (action: WorkerAction) => setState((current) => (current ? reduceWorker(current, action) : current));
  const withUndo = (action: WorkerAction) => {
    setUndo(undoSnapshot(state));
    dispatch(action);
  };
  const show = (next: TabId, section: string) => {
    dispatch({ type: 'focus', id: section });
    const target = pageForTab(next);
    navigate(target === 'deploy' ? '/discover/deploy' : workerPath(profile.kind === 'curator' ? 'kc' : 'wc', target));
  };
  const goto = (step: Step) => show(step.tab, sectionFor(step.id));
  const roster = rosterAgents.find((agent) => agent.id === agentId);
  const channels = Object.keys(state.chan);
  const curator = profile.kind === 'curator';
  const broken = state.issue && !state.entraFixed;

  const workerId = curator ? 'kc' : 'wc';
  // The badge just says Draft; the count lives on the Overview. workerProgress(studio, workerId) gives it back.

  return (
    <WorkerPageProvider value={{ profile, state, dispatch, goto, show, withUndo }}>
      <article className="wp">
        <WorkerPage
          mark={roster ? <WorkerMark agent={roster} /> : <WorkerAvatar worker={profile.kind} size="lg" label={profile.name} />}
          miniMark={<WorkerAvatar worker={roster?.id ?? profile.kind} size="sm" />}
          name={profile.name}
          subtitle={profile.role}
          channels={channels}
          hideChannels={curator}
          status={
            state.stage === 'setup' ? (
              <Badge>Draft</Badge>
            ) : broken ? (
              <Badge tone="warning" dot>Live · with limits</Badge>
            ) : (
              <Badge tone="success" dot>Live</Badge>
            )
          }
          actions={
            <div className="ui-actions-stack">
              <div className="ui-actions-row">
                <TryButton worker={workerId} />
              </div>
            </div>
          }
          pageKey={page}
          hideHeader={page === 'jobs' || page === 'tools' || (content === 'overview' && state.stage === 'setup')}
          overlays={
            <>
              <Toast
                message={state.toast}
                action={undo ? { label: 'Undo', onClick: () => { setState(undo); setUndo(null); } } : { label: 'Dismiss', onClick: () => dispatch({ type: 'toast', text: null }) }}
              />
              <WorkerSheets onGoLive={() => { setUndo(undoSnapshot(state)); dispatch({ type: 'go-live' }); }} />
            </>
          }
        >
          {content === 'overview' ? (state.stage === 'setup' ? <WorkerSetupOverview worker={workerId} onAskAi={() => openAssistant('worker')} /> : <WorkerLiveOverview worker={workerId} />) : null}
          {/* Live, the Overview, Performance and the Curator's Recommendations are built from Value, Monitor and Improve (worker/live). */}
          {page === 'improve' && curator ? (state.stage === 'setup' ? <KcInsightsSetup /> : <KcInsights />) : null}
          {page === 'performance' && state.stage !== 'setup' ? <WorkerLivePerformance worker={workerId} /> : null}
          {(page === 'performance' && state.stage === 'setup') || (page === 'improve' && !curator) ? <SkuBanner /> : null}
          {content === 'jobs' ? <JobsPage worker={workerId} jobNumber={jobNumber} /> : null}
          {page === 'knowledge' ? <KnowledgePage worker={workerId} /> : null}
          {page === 'settings' ? <SettingsPage worker={workerId} /> : null}
          {page === 'channels' ? <DeployMaster onDeployed={() => home.setMode('live')} /> : null}
          {page === 'go-live' && curator ? <KcDeploy /> : null}
          {content === 'logs' ? (curator ? <KcLogs /> : <LogsTab />) : null}
          {page === 'tools' ? <ToolsPage worker={workerId} /> : null}
          {content === null && page !== 'tools' && page !== 'settings' && page !== 'channels' && page !== 'go-live' && page !== 'performance' && page !== 'improve' ? <PhasePlaceholder title={PAGE_LABEL[page]} page={page} /> : null}
        </WorkerPage>
      </article>
    </WorkerPageProvider>
  );
}
