/**
 * Live views copied as-is from the Digits_All prototype (/Users/tthomas/Documents/Development/Digits_All/project).
 * Only the Live state uses them; Setup (pre-deploy) keeps this app's own views. To be aligned with Dew later.
 */
// The source app's global layers (tokens, motion, shared UI, shell page styles), scoped to `.proto` by scopeCss.ts.
// Imported first, as in the source (index.css, then the shell), so page CSS still wins over them.
import './styles/system.css';
import './styles/motion.css';
import './components/ui/ui.css';
import './routes/discover/discover.css';
import type { ComponentType, ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { PrototypeProvider } from './routes/discover/DiscoverShell';
import { Guard } from './routes/discover/monitor/performance/screens/Guard';
import { Briefing } from './routes/discover/monitor/performance/screens/Briefing';
import { MonitorHome } from './routes/discover/monitor/performance/screens/MonitorHome';
import { Explore } from './routes/discover/monitor/performance/screens/Explore';
import { LivePulse } from './routes/discover/monitor/performance/live/pulse/LivePulse';
import { Builder } from './routes/discover/monitor/performance/rubric/Builder';
import * as Perf from './routes/discover/monitor/performance/overview/pages';
import StudioOverviewPage from './routes/discover/pages/StudioOverviewPage';
import MonitorPage from './routes/discover/pages/MonitorPage';
import ImprovePage from './routes/discover/pages/ImprovePage';
import { DraftNudge } from './routes/discover/improve/workflows/DraftNudge';
import { ImproveKpis } from './routes/discover/improve/workflows/ImproveKpis';
import InsightDetailPage from './routes/discover/pages/WorkflowInsightPage';
import ValueHome from './routes/discover/economics/home/ValueHome';
import EconomicsPage from './routes/discover/economics/EconomicsPage';
import EconomicsWorkerPage from './routes/discover/economics/workers/WorkerPage';
import EconomicsLegacyRedirect from './routes/discover/economics/LegacyRedirect';

/** Every prototype view renders inside `.proto`, the only place its CSS applies. */
export function ProtoScope({ children }: { children: ReactNode }) {
  return <div className="proto">{children}</div>;
}

function scoped<P extends object>(Page: ComponentType<P>) {
  const Scoped = (props: P) => (
    <ProtoScope>
      <Page {...props} />
    </ProtoScope>
  );
  Scoped.displayName = `Proto(${Page.displayName ?? Page.name})`;
  return Scoped;
}

export const PrototypeOverviewPage = scoped(StudioOverviewPage);
export const PrototypeMonitorPage = scoped(MonitorPage);
export const PrototypeMonitorGuard = Guard;
export const PrototypeMonitorBriefing = Briefing;
export const PrototypeMonitorHome = MonitorHome;
export const PrototypeMonitorExplore = Explore;
export const PrototypeMonitorLivePulse = LivePulse;
export const PrototypeMonitorRubrics = Builder;
export const PrototypeMonitorOverview = Perf;
export { IMPROVE_VERSION_LABEL, isImproveV1, useImproveVersion, type ImproveVersion } from './routes/discover/improve/workflows/version';
export const PrototypeImprovePage = scoped(ImprovePage);
/** Shows on every Studio page while a draft builds, and when it is ready. */
export const PrototypeDraftNudge = scoped(DraftNudge);
/** The Improve cards on the Studio home (V1). */
export const PrototypeImproveKpis = scoped(ImproveKpis);
export const PrototypeInsightDetailPage = scoped(InsightDetailPage);
export const PrototypeEconomicsPage = scoped(EconomicsPage);
export const PrototypeValueHome = scoped(ValueHome);
export const PrototypeEconomicsWorkerPage = scoped(EconomicsWorkerPage);
export const PrototypeWorkerValue = scoped(EconomicsWorkerPage);
export const PrototypeEconomicsLegacyRedirect = EconomicsLegacyRedirect;
/** Pathless layout route: one prototype Overview store shared by every Discover page. */
export function PrototypeLayout() {
  return (
    <PrototypeProvider>
      <Outlet />
    </PrototypeProvider>
  );
}
