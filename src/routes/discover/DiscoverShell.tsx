import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type Dispatch } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useExitDelay } from '../../hooks/useExitDelay';
import StateCard from './nav/StateCard';
import { DockHold, type DockMode } from './nav/DockHold';
import './shell-motion.css';
import DiscoverSidebar from './DiscoverSidebar';
import AssistantPanel from './AssistantPanel';
import { SkillDock } from './jobs/SkillDock';
import { TryPane } from './try/TryPane';
import { MeetPane } from './rollout/launch/MeetPane';
import { dispatchStudio, useStudio, type WorkerId } from '../../lib/studio';
import { useAdoptLock } from '../../lib/studio/adoption';
import { StudioSync } from './rollout/StudioSync';
import type { HomeMode, HomeSnapshot, WorkerStatus } from './home/studio';
import { initialOverview, overviewReducer } from './home/overview/store';
import type { OverviewAction, OverviewState } from './home/overview/types';
import { FsRail, FsTopBar } from './fs/FsChrome';
import { SearchProvider } from './search/SearchProvider';
import { useEnvironment } from './fs/fsEnv';
import { useMedia } from './fs/useMedia';
import { SopDock, SopLauncher, EDITOR_PATH, closeSop, useSopOpen } from './procedures/launcher';
import { useDemoVersion } from './procedures/demoVersion';
import { PrototypeDraftNudge } from '../../prototype';
import './discover.css';

export type AssistantContextId = 'default' | 'setup-step-1' | 'home' | 'improve' | 'worker';

export type HomeStudio = HomeSnapshot & {
  setMode: (mode: HomeMode) => void;
  setWorkerStatus: (id: string, status: WorkerStatus) => void;
  shareHr: () => void;
  markFixed: (id: string) => void;
};

export type WorkerStageControl = {
  currentId: string;
  currentLabel: string;
  stages: { id: string; label: string }[];
  select: (id: string) => void;
};

export type SkillTarget = { worker: WorkerId; job: number; skillId: string };

type DiscoverContextValue = {
  /** The worker being tried in the right-hand pane, or null. Shares the right column with the assistant and the skill panel. */
  tryWorker: WorkerId | null;
  openTry: (worker: WorkerId) => void;
  closeTry: () => void;
  /** A free slot in the right-hand dock for a panel the page renders itself (the setup pickers). Shares the column with the rest. */
  dockHost: HTMLElement | null;
  hostOpen: boolean;
  openHost: () => void;
  closeHost: () => void;
  /** "Meet" a worker in the same right-hand dock, instead of a separate modal over a scrim. */
  meetWorker: WorkerId | null;
  openMeet: (worker: WorkerId) => void;
  closeMeet: () => void;
  /** The skill whose details dock on the right, or null. Shares the right column with the assistant. */
  skillTarget: SkillTarget | null;
  openSkill: (target: SkillTarget) => void;
  closeSkill: () => void;
  assistantOpen: boolean;
  assistantContext: AssistantContextId;
  pendingQuestion: string | null;
  askToken: number;
  focusInsight: string | null;
  home: HomeStudio;
  /** Home page state: setup steps, apps, period, nudges and issue. crewState stays in `home.mode`. */
  overview: OverviewState;
  dispatchOverview: Dispatch<OverviewAction>;
  openAssistant: (context?: AssistantContextId, question?: string, focusInsight?: string) => void;
  closeAssistant: () => void;
  toggleAssistant: () => void;
  setFocusInsight: (focus: string | null) => void;
  workerStageControl: WorkerStageControl | null;
  setWorkerStageControl: (control: WorkerStageControl | null) => void;
};

const DiscoverContext = createContext<DiscoverContextValue | null>(null);

/** Like useDiscover, but null outside the shell, for pieces that also render on their own (tests, previews). */
export function useDiscoverMaybe() {
  return useContext(DiscoverContext);
}

export function useDiscover() {
  const ctx = useContext(DiscoverContext);
  if (!ctx) throw new Error('useDiscover must be used inside DiscoverShell');
  return ctx;
}

const NO_DOCK = {
  skillTarget: null, openSkill: () => {}, closeSkill: () => {},
  tryWorker: null, openTry: () => {}, closeTry: () => {},
  meetWorker: null, openMeet: () => {}, closeMeet: () => {},
};

/** The skill dock, or inert defaults when rendered outside the shell (tests, previews). */
export function useSkillDock(): Pick<DiscoverContextValue, 'skillTarget' | 'openSkill' | 'closeSkill'> {
  return useContext(DiscoverContext) ?? NO_DOCK;
}

/** Opens the AI assistant, or does nothing outside the shell (tests, previews). */
export function useOpenAssistant(): DiscoverContextValue['openAssistant'] {
  return useContext(DiscoverContext)?.openAssistant ?? (() => {});
}

export function useTryDock(): Pick<DiscoverContextValue, 'tryWorker' | 'openTry' | 'closeTry'> {
  return useContext(DiscoverContext) ?? NO_DOCK;
}

/** The dock's free slot. `inShell` is false outside the shell (tests, previews), where a page falls back to its own panel. */
export function useHostDock() {
  const ctx = useContext(DiscoverContext);
  return ctx
    ? { inShell: true, hostEl: ctx.dockHost, hostOpen: ctx.hostOpen, openHost: ctx.openHost, closeHost: ctx.closeHost }
    : { inShell: false, hostEl: null, hostOpen: false, openHost: () => {}, closeHost: () => {} };
}

/** "Meet a worker" in the shared right-hand dock: what it does, what it won't, what it reads, when it hands over. */
export function useMeetDock(): Pick<DiscoverContextValue, 'meetWorker' | 'openMeet' | 'closeMeet'> {
  return useContext(DiscoverContext) ?? NO_DOCK;
}

const emptyHome = { mode: 'pre' as HomeMode, status: {}, fixed: {}, hrShared: false };

/*
  Page and worker switching. A quick fade and 8px rise in, a faster fade out.
  Moving between tabs of one worker does not remount the page, so only switching
  workers or screens animates here; the tabs animate their own content.
*/
function pageKey(pathname: string) {
  return pathname.replace(/^(\/discover\/agents\/[^/]+)\/.*$/, '$1');
}

function PageTransition() {
  const { pathname } = useLocation();
  const key = pageKey(pathname);

  useEffect(() => {
    document.getElementById('discover-main')?.scrollTo(0, 0);
  }, [key]);

  // A keyed wrapper remounts when the screen or worker changes and plays the
  // shared entrance (8px rise + fade). The old page leaves immediately, so the
  // exit is always faster than the enter. Under reduced motion the entrance
  // becomes a plain 120ms fade (see styles/motion.css).
  return (
    <div key={key} className="m-enter">
      <Outlet />
    </div>
  );
}

export default function DiscoverShell() {
  // Workforce Studio switched off (or not opted in): every live digital worker comes down, whatever way the switch was flipped. Switched back
  // on, what was live comes back as it was. Nothing is deleted: settings, jobs and versions stay.
  const studioLock = useAdoptLock();
  const liveCount = useStudio().liveWorkers.length;
  useEffect(() => { dispatchStudio({ type: studioLock.locked ? 'pause' : 'resume' }); }, [studioLock.locked, liveCount]);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantContext, setAssistantContext] = useState<AssistantContextId>('default');
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [askToken, setAskToken] = useState(0);
  const [focusInsight, setFocusInsightState] = useState<string | null>(null);
  const [skillTarget, setSkillTarget] = useState<SkillTarget | null>(null);
  const [tryWorker, setTryWorker] = useState<WorkerId | null>(null);
  const [hostOpen, setHostOpen] = useState(false);
  const [dockHost, setDockHost] = useState<HTMLElement | null>(null);
  const [meetWorker, setMeetWorker] = useState<WorkerId | null>(null);
  const [homeState, setHomeState] = useState(emptyHome);
  const [workerStageControl, setWorkerStageControl] = useState<WorkerStageControl | null>(null);
  const [overview, dispatchOverview] = useReducer(overviewReducer, initialOverview);

  const openAssistant = useCallback(
    (context: AssistantContextId = 'default', question?: string, focus?: string) => {
      setAssistantContext(context);
      setPendingQuestion(question?.trim() ? question : null);
      setFocusInsightState(focus ?? null);
      setAskToken((token) => token + (question ? 1 : 0));
      setSkillTarget(null);
      setTryWorker(null);
      setHostOpen(false);
      setMeetWorker(null);
      setAssistantOpen(true);
    },
    [],
  );

  const closeAssistant = useCallback(() => {
    setAssistantOpen(false);
    setAssistantContext('default');
    setPendingQuestion(null);
    setFocusInsightState(null);
  }, []);

  const setFocusInsight = useCallback((focus: string | null) => {
    setFocusInsightState(focus);
  }, []);

  const toggleAssistant = useCallback(() => {
    setAssistantOpen((open) => {
      if (open) {
        setAssistantContext('default');
        setPendingQuestion(null);
        setFocusInsightState(null);
        return false;
      }
      setAssistantContext('default');
      setSkillTarget(null);
      setTryWorker(null);
      setHostOpen(false);
      setMeetWorker(null);
      return true;
    });
  }, []);

  const openSkill = useCallback((target: SkillTarget) => {
    setAssistantOpen(false);
    setTryWorker(null);
    setHostOpen(false);
    setMeetWorker(null);
    setSkillTarget(target);
  }, []);
  const openTry = useCallback((worker: WorkerId) => {
    setAssistantOpen(false);
    setSkillTarget(null);
    setMeetWorker(null);
    setHostOpen(false);
    setTryWorker(worker);
  }, []);
  const openMeet = useCallback((worker: WorkerId) => {
    setAssistantOpen(false);
    setSkillTarget(null);
    setTryWorker(null);
    setHostOpen(false);
    setMeetWorker(worker);
  }, []);
  const closeTry = useCallback(() => setTryWorker(null), []);
  // The test panel belongs to the screen it was opened on: moving between one worker's own pages keeps it, leaving that worker (Home, another
  // worker, another module) closes it, so it never follows you somewhere it has nothing to do with.
  const here = pageKey(useLocation().pathname);
  const tryScope = useRef<string | null>(null);
  useEffect(() => {
    if (!tryWorker) { tryScope.current = null; return; }
    if (tryScope.current === null) tryScope.current = here;
    else if (tryScope.current !== here) { tryScope.current = null; setTryWorker(null); }
  }, [tryWorker, here]);
  const openHost = useCallback(() => {
    setAssistantOpen(false);
    setSkillTarget(null);
    setTryWorker(null);
    setMeetWorker(null);
    setHostOpen(true);
  }, []);
  const closeHost = useCallback(() => setHostOpen(false), []);
  const closeSkill = useCallback(() => setSkillTarget(null), []);
  const closeMeet = useCallback(() => setMeetWorker(null), []);

  const setMode = useCallback((mode: HomeMode) => {
    setHomeState({ mode, status: {}, fixed: {}, hrShared: false });
  }, []);

  const setWorkerStatus = useCallback((id: string, status: WorkerStatus) => {
    setHomeState((prev) => ({ ...prev, status: { ...prev.status, [id]: status } }));
  }, []);

  const shareHr = useCallback(() => {
    setHomeState((prev) => ({ ...prev, hrShared: true }));
  }, []);

  const markFixed = useCallback((id: string) => {
    setHomeState((prev) => ({ ...prev, fixed: { ...prev.fixed, [id]: true } }));
  }, []);

  const home = useMemo<HomeStudio>(
    () => ({ ...homeState, setMode, setWorkerStatus, shareHr, markFixed }),
    [homeState, setMode, setWorkerStatus, shareHr, markFixed],
  );

  const value = useMemo(
    () => ({
      tryWorker,
      openTry,
      closeTry,
      dockHost,
      hostOpen,
      openHost,
      closeHost,
      meetWorker,
      openMeet,
      closeMeet,
      skillTarget,
      openSkill,
      closeSkill,
      assistantOpen,
      assistantContext,
      pendingQuestion,
      askToken,
      focusInsight,
      home,
      overview,
      dispatchOverview,
      openAssistant,
      closeAssistant,
      toggleAssistant,
      setFocusInsight,
      workerStageControl,
      setWorkerStageControl,
    }),
    [
      tryWorker,
      openTry,
      closeTry,
      dockHost,
      hostOpen,
      openHost,
      closeHost,
      meetWorker,
      openMeet,
      closeMeet,
      skillTarget,
      openSkill,
      closeSkill,
      assistantOpen,
      assistantContext,
      pendingQuestion,
      askToken,
      focusInsight,
      home,
      overview,
      openAssistant,
      closeAssistant,
      toggleAssistant,
      setFocusInsight,
      workerStageControl,
    ],
  );

  const assistant = useExitDelay(assistantOpen, 140);
  const [demoVersion] = useDemoVersion();
  const pathHere = useLocation().pathname;
  const inEditor = demoVersion === 'postweb' && EDITOR_PATH.test(pathHere);
  // The editor carries its own assistant, so the dock one never shows beside it.
  const sopOn = useSopOpen() && demoVersion === 'postweb' && !inEditor;
  useEffect(() => { if (inEditor) closeSop(); }, [inEditor]);
  const docked = hostOpen || assistantOpen || skillTarget !== null || tryWorker !== null || meetWorker !== null || sopOn;
  // The procedure assistant shares the right column: whatever opens in it after closes it.
  useEffect(() => { if (hostOpen || assistantOpen || skillTarget || tryWorker || meetWorker) closeSop(); }, [hostOpen, assistantOpen, skillTarget, tryWorker, meetWorker]);
  const [env] = useEnvironment();
  const fs = env === 'freshservice';
  // Switching between Standalone and Freshservice moves the whole page at once (the frame appears, the columns change width). The shell's column and
  // margin transitions are for the assistant docking, not for this, so for the frame of the switch they are held still: nothing drifts into place.
  const [switching, setSwitching] = useState(false);
  const lastEnv = useRef(env);
  useLayoutEffect(() => {
    if (lastEnv.current === env) return undefined;
    lastEnv.current = env;
    setSwitching(true);
    const timer = window.setTimeout(() => setSwitching(false), 80);
    return () => window.clearTimeout(timer);
  }, [env]);
  // The navigation is icons only when the window is narrow (641 to 1099px).
  const railNarrow = useMedia('(min-width: 641px) and (max-width: 1099px)');
  // A wider right panel takes the navigation down to its icons too (only where the panel is a column, 1416px and up).
  const wideScreen = useMedia(fs ? '(min-width: 1280px)' : '(min-width: 1416px)');
  const [dockMode, setDockMode] = useState<DockMode>('default');
  const dockWide = dockMode !== 'default' && wideScreen;
  const rail = railNarrow || dockWide;
  // Reports and Insights (the rail's own item) is a Freshservice page: no Studio sidebar.
  // The SOP editor is a full page like Reports: no sidebar, only the trail above it.
  const analyse = pathHere.startsWith('/discover/analyse') || inEditor;

  return (
    <DiscoverContext.Provider value={value}>
      <SearchProvider>
      <div className={`dsc${fs ? ' is-fs' : ''}${rail ? ' is-rail' : ''}${switching ? ' is-switching' : ''}`}>
        {fs ? <><FsRail /><FsTopBar /></> : null}
        <StudioSync />
        <StateCard />
        <SopLauncher />
        <PrototypeDraftNudge />
        <div className={`dsc-shell${docked ? ' is-assistant-open' : ''}${analyse ? ' is-analyse' : ''}${inEditor ? ' is-sop' : ''}`}>
          {analyse ? null : <DiscoverSidebar />}
          <main className="dsc-center" id="discover-main">
            <div className="dsc-center-inner">
              <PageTransition />
            </div>
          </main>
          <DockHold onMode={setDockMode}>
            {sopOn ? <SopDock /> : hostOpen ? <div className="dsc-assistant dsc-host" ref={setDockHost} /> : tryWorker ? <TryPane worker={tryWorker} onClose={closeTry} /> : meetWorker ? <MeetPane worker={meetWorker} onClose={closeMeet} /> : skillTarget ? <SkillDock target={skillTarget} onClose={closeSkill} /> : assistant.mounted ? <AssistantPanel closing={assistant.closing} /> : null}
          </DockHold>
        </div>
      </div>
      </SearchProvider>
    </DiscoverContext.Provider>
  );
}
