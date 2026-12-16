import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { NewProcedurePage } from './routes/discover/procedures/NewProcedurePage';
import { ProcedureEditorPage } from './routes/discover/procedures/ProcedureEditorPage';
import { TsAskPage, TsMcShell, TsPage } from './routes/discover/assist/ts/summariser';
import Overview from './routes/Overview';
import V23Root from './routes/onboarding/v23/V23Root';
import SignUpStep from './routes/onboarding/v23/steps/SignUpStep';
import QuestionnaireStep from './routes/onboarding/v23/steps/QuestionnaireStep';
import ZendeskConnectStep from './routes/onboarding/v23/steps/ZendeskConnectStep';
import ZendeskAuthStep from './routes/onboarding/v23/steps/ZendeskAuthStep';
import StudioWelcomeStep from './routes/onboarding/v23/steps/StudioWelcomeStep';
import DigitsSimulationStep from './routes/onboarding/v23/steps/DigitsSimulationStep';
import WorkspaceStep from './routes/onboarding/v23/workspace/WorkspaceStep';
import Freshservice from './routes/freshservice/Freshservice';
import SectionPage from './routes/freshservice/SectionPage';
import AgentStudio from './routes/freshservice/agent-studio/AgentStudio';
import { DEFAULT_SECTION } from './routes/freshservice/sections';
import DiscoverShell from './routes/discover/DiscoverShell';
import AgentPage from './routes/discover/pages/AgentPage';
import StudioOverviewPage from './routes/discover/pages/StudioOverviewPage';
import RosterPage from './routes/discover/pages/RosterPage';
import ConversationTracePage from './routes/discover/pages/ConversationTracePage';
import StubPage, { AgentIndexRedirect } from './routes/discover/pages/StubPage';
import { StudioKnowledgePage } from './routes/discover/knowledge/StudioKnowledgePage';
import { ToolsPage } from './routes/discover/tools/ToolsPage';
import HandoffPage from './routes/discover/handoff/HandoffPage';
import MonitorPage from './routes/discover/pages/MonitorPage';
import ImprovePage, { ImproveGate } from './routes/discover/pages/ImprovePage';
import StudioSettingsPage from './routes/discover/pages/StudioSettingsPage';
import ActivityLog from './routes/discover/settings/ActivityLog';
import ValuePage from './routes/discover/value/ValuePage';
import ValueWorkerPage from './routes/discover/value/ValueWorkerPage';
import ValueItemPage from './routes/discover/value/ValueItemPage';
import AnalysePage from './routes/discover/analyse/AnalysePage';
import AskChatPage from './routes/discover/ask-chat/AskChatPage';
import { LiveGate } from './routes/discover/components/LiveGate';
import {
  PrototypeLayout,
  PrototypeMonitorGuard as Guard,
  PrototypeMonitorBriefing,
  PrototypeMonitorHome,
  PrototypeMonitorExplore,
  PrototypeMonitorLivePulse,
  PrototypeMonitorRubrics,
  PrototypeMonitorOverview as Perf,
  PrototypeInsightDetailPage,
  PrototypeEconomicsWorkerPage,
  PrototypeEconomicsLegacyRedirect,
} from './prototype';
import './routes/discover/proto-dew.css';
import ValueRedirect from './routes/discover/value/ValueRedirect';
import { RoiCalculatorPage } from './routes/roi-calculator/RoiCalculatorPage';
import WorkflowAutomatorHome from './routes/workflow-automator/WorkflowAutomatorHome';
import WorkflowPage from './routes/workflow-automator/WorkflowPage';
import StandaloneApp from './standalone/StandaloneApp';

/** The old /discover/deploy address lands on Concierge's Deploy page and keeps what was asked of it, such as which worker you came from. */
function DeployRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/discover/agents/concierge/channels${search}`} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* The Studio is the first thing that loads. The component gallery is a developer page, kept off the front door. */}
      <Route path="/" element={<Navigate to={import.meta.env.VITE_HASH_ROUTER ? "/standalone/home" : "/discover/overview"} replace />} />
      <Route path="/components" element={<Overview />} />
      {/* The onboarding tour is hidden: its old addresses go to the Studio. The code stays in routes/onboarding. */}
      <Route path="/studio" element={<Navigate to="/discover/overview" replace />} />
      <Route path="/studio/:step" element={<Navigate to="/discover/overview" replace />} />
      <Route path="/start" element={<Navigate to="/onboarding/zendesk-connect" replace />} />
      <Route path="/onboarding" element={<V23Root />}>
        <Route index element={<Navigate to="zendesk-connect" replace />} />
        <Route path="sign-up" element={<SignUpStep />} />
        <Route path="questionnaire" element={<QuestionnaireStep />} />
        <Route path="zendesk-connect" element={<ZendeskConnectStep />} />
        <Route path="zendesk-auth" element={<ZendeskAuthStep />} />
        <Route path="studio" element={<StudioWelcomeStep />} />
        <Route path="meet-digits" element={<DigitsSimulationStep />} />
        <Route path="workspace" element={<WorkspaceStep />} />
        <Route path="digits-simulation" element={<Navigate to="../meet-digits" replace />} />
        <Route path="trial-signup" element={<Navigate to="../sign-up" replace />} />
        <Route path="complete" element={<Navigate to="../workspace" replace />} />
      </Route>
      {/* The standalone Workforce Studio: its own navigation, none of the Freshservice or /discover shell. */}
      <Route path="/standalone/*" element={<StandaloneApp />} />
      <Route path="/workflow-automator" element={<WorkflowAutomatorHome />} />
      <Route path="/workflow-automator/:id" element={<WorkflowPage mode="view" />} />
      <Route path="/workflow-automator/:id/edit" element={<WorkflowPage mode="edit" />} />
      <Route path="/roi-calculator" element={<RoiCalculatorPage />} />
      <Route path="/discover" element={<DiscoverShell />}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<StudioOverviewPage />} />
        {/* Value, Monitor, Performance and Improve come from the designer's source (src/prototype), one prototype store shared by all four. */}
        <Route element={<PrototypeLayout />}>
          <Route path="monitor" element={<MonitorPage />}>
            <Route index element={<PrototypeMonitorHome />} />
            <Route path="performance" element={<PrototypeMonitorBriefing />} />
            <Route path="explore/:type/:path" element={<Guard tab="overview"><PrototypeMonitorExplore /></Guard>} />
            <Route path="live" element={<PrototypeMonitorLivePulse />} />
            <Route path="live/*" element={<Navigate to="/discover/monitor/live" replace />} />
            <Route path="rubrics" element={<Guard tab="rubrics"><PrototypeMonitorRubrics /></Guard>} />
            <Route path="worker/:id" element={<Guard tab="overview"><Perf.WorkerPage /></Guard>} />
            <Route path="job/:id" element={<Guard tab="overview"><Perf.JobPage /></Guard>} />
            <Route path="path/:id" element={<Guard tab="overview"><Perf.PathPage /></Guard>} />
            <Route path="intake" element={<Guard tab="overview"><Perf.IntakePage /></Guard>} />
            <Route path="jobs" element={<Guard tab="overview"><Perf.JobsPage /></Guard>} />
            <Route path="questions" element={<Guard tab="overview"><Perf.QuestionsPage /></Guard>} />
            <Route path="*" element={<Navigate to="/discover/monitor" replace />} />
          </Route>
          <Route path="roster" element={<RosterPage />} />
          <Route path="improve" element={<ImprovePage />} />
          <Route path="improve/:id" element={<ImproveGate><PrototypeInsightDetailPage /></ImproveGate>} />
          <Route path="economics" element={<Navigate to="/discover/value" replace />} />
          <Route path="economics/workers" element={<Navigate to="concierge" replace />} />
          <Route path="economics/workers/:workerId" element={<LiveGate title="Value"><PrototypeEconomicsWorkerPage /></LiveGate>} />
          <Route path="economics/:tab" element={<PrototypeEconomicsLegacyRedirect />} />
          <Route path="studio-settings" element={<StudioSettingsPage />} />
          <Route path="studio-settings/activity-log" element={<ActivityLog />} />
          {/* The optinoptout build kept AI preferences at their own address: it lands on Settings now. */}
          <Route path="ai-preferences" element={<Navigate to="/discover/studio-settings" replace />} />
          <Route path="ai-preferences/activity-log" element={<Navigate to="/discover/studio-settings/activity-log" replace />} />
          <Route path="value" element={<ValuePage />} />
          <Route path="value/:workerId" element={<ValueWorkerPage />} />
          <Route path="value/:workerId/:workId" element={<ValueItemPage />} />
        </Route>
        <Route path="analyse" element={<AnalysePage />} />
        <Route path="ask" element={<AskChatPage />} />
        <Route path="ask/:chatId" element={<AskChatPage />} />
        <Route path="conversations/:conversationId" element={<ConversationTracePage />} />
        {/* Freshworker's skill configuration (Ticket summariser, Ask AI), brought in from the Concierge designer's build. */}
        <Route path="agents/my-concierge/jobs/1/skills/ticket-summariser/configure" element={<TsMcShell><TsPage /></TsMcShell>} />
        <Route path="agents/my-concierge/jobs/1/skills/ask-ai/configure" element={<TsMcShell><TsAskPage /></TsMcShell>} />
        {/* A log opened from a worker stays inside that worker: its own sidebar, with Logs still selected. */}
        <Route path="agents/:agentId/logs/:conversationId" element={<ConversationTracePage />} />
        <Route path="agents/:agentId/procedures/new" element={<NewProcedurePage />} />
        <Route path="agents/:agentId/procedures/:procedureId/edit" element={<ProcedureEditorPage />} />
        <Route path="agents/:agentId/jobs/:jobNumber" element={<AgentPage />} />
        <Route path="agents/:agentId/:tab" element={<AgentPage />} />
        <Route path="agents/:agentId" element={<AgentIndexRedirect />} />
        <Route path="knowledge" element={<StudioKnowledgePage />} />
        <Route path="sops" element={<StubPage />} />
        <Route path="apps" element={<StubPage />} />
        <Route path="tools" element={<ToolsPage />} />
        <Route path="deploy" element={<DeployRedirect />} />
        <Route path="settings" element={<Navigate to="/discover/agents/my-concierge/jobs" replace />} />
        <Route path="human-assist" element={<Navigate to="/discover/agents/my-concierge/jobs" replace />} />
        <Route path="channels" element={<StubPage />} />
        <Route path="escalation" element={<HandoffPage />} />
        <Route path="policies" element={<StubPage />} />
      </Route>
      <Route path="/value/*" element={<ValueRedirect />} />
      <Route path="/freshservice" element={<Freshservice />}>
        <Route index element={<Navigate to={DEFAULT_SECTION} replace />} />
        <Route path="agent-studio" element={<AgentStudio />} />
        <Route path=":section" element={<SectionPage />} />
      </Route>
    </Routes>
  );
}
