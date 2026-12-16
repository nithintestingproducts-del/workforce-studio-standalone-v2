import { useEffect } from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { can } from '../monitor/performance/lib/permissions';
import { FirstRunButton } from '../monitor/performance/overview/runs';
import { TicketPanel } from '../monitor/performance/screens/TicketPanel';
import { TicketDrawer } from '../monitor/performance/overview/TicketDrawer';
import { WhyDrawer } from '../monitor/performance/overview/why';
import { RubricDrawer } from '../monitor/performance/overview/RubricDrawer';
import '../monitor/performance/overview/ov.css';
import { onPreviewDone } from '../monitor/performance/rubric/previewRun';
import { AppProviders, useToast, usePersona } from '../monitor/performance/state/app';
import { MonitorHeader } from '../monitor/performance/screens/MonitorHeader';
import { LiveProvider } from '../monitor/performance/live/state';
import '../monitor/performance/performance.css';

const LEDE: Record<string, string> = {
  exec: 'The digest your team forwarded to you.',
  agent: 'Scores and reasoning for tickets you resolved.',
};

function Frame() {
  const { persona } = usePersona();
  const toast = useToast();
  // A preview can end while the person is on another Performance page; say so wherever they are in Monitor.
  useEffect(() => onPreviewDone((r) => toast(r.status === 'ready' ? 'Your preview is ready. Open Preview on the Rubric page to see the score.' : 'The preview could not be scored. Open Preview to try again.')), [toast]);
  const [sp] = useSearchParams();
  // The Rubric builder brings its own header (a Back button and its title), so Performance's is left out there.
  const { pathname } = useLocation();
  const builder = pathname.endsWith('/rubrics');
  // View, Plan and First run are previews for the Performance pages. Monitor's live view, where /discover/monitor opens, does not show them.
  const onMonitor = pathname === '/discover/monitor' || pathname.startsWith('/discover/monitor/live');
  const panelOpen = Boolean(sp.get('ticket')) && can(persona, 'view_scores');
  return (
    <div className="pf pf-monitor">
      {builder ? null : <MonitorHeader lede={LEDE[persona]} />}
      <div className="pf-body">
        <Outlet />
      </div>
      {panelOpen && persona !== 'exec' && persona !== 'agent' ? <TicketPanel /> : null}
      {sp.get('why') && can(persona, 'tab', 'overview') ? <WhyDrawer /> : null}
      {sp.get('rc') && can(persona, 'tab', 'overview') ? <RubricDrawer key={sp.get('rc')} /> : null}
      {sp.get('tk') && can(persona, 'tab', 'overview') ? <TicketDrawer /> : null}
      {onMonitor ? null : <FirstRunButton />}
    </div>
  );
}

export default function MonitorPage() {
  return (
    <AppProviders>
      <LiveProvider>
        <Frame />
      </LiveProvider>
    </AppProviders>
  );
}
