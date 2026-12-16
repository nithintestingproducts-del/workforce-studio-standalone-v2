import { useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { channelsOn, deployingWorkers, dispatchStudio, launchHand, liveChoices, studioTeam, useStudio, workerPath, type UseCaseId, type WorkerId } from '../../../lib/studio';
import { useMeetDock } from '../DiscoverShell';
import { LaunchHome } from './launch/LaunchHome';
import { LaunchLive } from './launch/LaunchLive';
import { LaunchSetup } from './launch/LaunchSetup';
import { useNote } from './useNote';
import './launch/launch.css';

let preconfigured = false;
const NAME: Record<string, string> = { slack: 'Slack', teams: 'Teams', portal: 'the portal', email: 'email' };
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/**
 * The Studio Overview before the first deploy, and the go-live flow inside it: Overview, then Review, test, go live, then You're live.
 * One tab. The screen is in the address (`?view=setup` or `?view=live`), so Back works and each screen can be linked.
 */
export function StudioSetupOverview({ onAskAi }: { onAskAi?: () => void }) {
  const state = useStudio();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { note, toast } = useNote();
  const { openMeet } = useMeetDock();
  const view = params.get('view') === 'setup' ? 'setup' : params.get('view') === 'live' ? 'live' : 'home';
  const hand = launchHand(state);
  const channels = list(channelsOn(state).map((id) => NAME[id] ?? id));

  // Ship it set up: the first time the Overview opens, everything but handover is confirmed.
  useEffect(() => {
    if (preconfigured) return;
    preconfigured = true;
    dispatchStudio({ type: 'preconfigure' });
  }, []);

  const go = useCallback((next: 'home' | 'setup' | 'live') => {
    setParams(next === 'home' ? {} : { view: next });
    window.scrollTo?.(0, 0);
    window.setTimeout(() => document.getElementById(next === 'setup' ? 'lc-setup-h' : next === 'live' ? 'lc-live-h' : 'lc-goal-h')?.focus({ preventScroll: true }), 80);
  }, [setParams]);
  // Choosing what to automate sets the team up for that choice, then opens Review, test, deploy.
  const pick = useCallback((ids: UseCaseId[]) => {
    dispatchStudio({ type: 'useCases', ids });
    go('setup');
  }, [go]);
  // Knowledge Curator goes live on its own, so it is not in the crew's team but can still be met. "Meet" opens the same right-hand dock Try and the assistant use, not a modal over a scrim.
  const onMeet = useCallback((id: WorkerId) => { if (id === 'kc' || studioTeam(state).includes(id)) openMeet(id); }, [openMeet, state]);

  return (
    <div className="lc">
      {view === 'home' ? (
        <LaunchHome hand={hand} live={liveChoices(state)} channels={channels} onPick={pick} onConcierge={() => navigate(workerPath('wc'))} onOpen={(id) => navigate(workerPath(id))} onDeploy={() => navigate('/discover/deploy')} onMeet={onMeet} onNote={note} onAskAi={() => (onAskAi ? onAskAi() : note('Opening the AI assistant'))} />
      ) : view === 'setup' ? (
        <LaunchSetup onBack={() => go('home')} onLive={() => { go('live'); note(deployingWorkers(state).includes('wc') ? `${deployingWorkers(state).length} workers are live in ${channels}.` : 'Knowledge Curator is live. Drafts wait for your approval.'); }} onMeet={onMeet} onNote={note} onAskAi={() => (onAskAi ? onAskAi() : note('Opening the AI assistant'))} />
      ) : (
        <LaunchLive channels={channels} hand={hand ?? 'your team'} workers={deployingWorkers(state)} talks={deployingWorkers(state).includes('wc')} approver={state.approver}
          onBack={() => go('home')} onActivity={() => navigate('/discover/performance')} onMore={() => (deployingWorkers(state).includes('wc') ? navigate('/discover/deploy') : go('home'))} />
      )}
      {toast}
    </div>
  );
}
