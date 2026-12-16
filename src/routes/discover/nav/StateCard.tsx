import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { useDiscover } from '../DiscoverShell';
import { useExperienceControl } from '../home/overview/devStages';
import { useImproveLayout } from '../improve/improveLayout';
import { FIRST_RUN_REPLAY_EVENT } from '../monitor/shared';
import { AdoptionControls } from './AdoptionControls';
import { useAdoption } from '../../../lib/studio/adoption';
import { useLogView } from '../logs/logView';
import { CONNECTED_VIEW_LABEL, useConnectedView, type ConnectedView } from '../knowledge/connectedView';
import { KB_STATE_LABEL, useKbState, type KbState } from '../worker/page/kc/kbState';
import { useDemoVersion } from '../procedures/demoVersion';
import { PROCEDURE_LAYOUT_LABEL, useProcedureLayout, type ProcedureLayout } from '../procedures/procedureLayout';
import './state-card.css';

const KEY = 'studio.stateCard';
const NOTE: Record<string, string> = {
  setup: 'Before go-live. The workers are still being set up.',
  notStarted: 'Before go-live. The workers are still being set up.',
  live: 'The workers are live and handling requests.',
  issue: 'Live, with something that needs attention.',
  firstWeek: 'Live, in the first week.',
};

const read = (): boolean => { try { return window.localStorage.getItem(KEY) === 'open'; } catch { return false; } };
const write = (open: boolean) => { try { window.localStorage.setItem(KEY, open ? 'open' : 'closed'); } catch { /* the card still works without it */ } };

/**
 * A floating card, apart from the product: it sets the state the whole prototype shows (Setup, Live or Issue).
 * One card for every screen. Inside a worker that has its own stages it drives those; everywhere else it drives the Studio.
 */
export default function StateCard() {
  const shell = useDiscover();
  const { workerStageControl, tryWorker, skillTarget, assistantOpen } = shell;
  // The Meet panel docks in the same column; read it loosely so the card works with or without it.
  const meetWorker = (shell as { meetWorker?: unknown }).meetWorker;
  const studio = useExperienceControl();
  const path = useLocation().pathname;
  const control = /^\/discover\/agents\/[^/]+/.test(path) && workerStageControl ? workerStageControl : studio;
  const adoption = useAdoption();
  const [version] = useDemoVersion();
  const [procLayout, setProcLayout] = useProcedureLayout();
  // The way it asks to be marked done only means something on Ticket Resolver's Overview.
  // Improve's layout switch shows only on the Improve page itself.
  const [improveLayout, setImproveLayout] = useImproveLayout();
  const onImprove = /^\/discover\/improve\/?$/.test(path);
  const [logView, setLogView] = useLogView();
  const [kbState, setKbState] = useKbState();
  const [connectedView, setConnectedView] = useConnectedView();
  // How Connected apps is shown only means something on a worker's Knowledge page.
  const onKnowledge = /^\/discover\/agents\/[^/]+\/knowledge(\/|$)/.test(path);
  // The knowledge base state only means something on Knowledge Curator's Recommendations.
  const onKcRecs = /^\/discover\/agents\/curator\/improve(\/|$)/.test(path);
  // The log view only means something on one conversation log.
  const onLog = /\/logs\/[^/]+$/.test(path) || /^\/discover\/conversations\//.test(path);
  // The Performance tab's first-run welcome is a demo control too, so it lives here with the rest.
  const onMonitor = path === '/discover/monitor' || path === '/discover/monitor/';
  const [open, setOpen] = useState(read);
  const toggle = useRef<HTMLButtonElement>(null);
  const docked = Boolean(tryWorker || meetWorker || skillTarget || assistantOpen);

  useEffect(() => write(open), [open]);
  useEffect(() => {
    if (!open) return undefined;
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <aside className={`dsc-state${open ? ' is-open' : ''}${docked ? ' is-docked' : ''}`} aria-label="Demo state">
      {open ? (
        <div className="dsc-state-card">
          <header>
            <span className="dsc-state-tag">Demo</span>
            <b>Prototype state</b>
            <button ref={toggle} type="button" className="dsc-state-x" aria-expanded="true" aria-label="Collapse the demo state card" onClick={() => setOpen(false)}>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 8h8" /></svg>
            </button>
          </header>
          <AdoptionControls />
          {/* While the opt-in scenario runs, it decides the state: the usual stages step aside. */}
          {adoption.on ? null : (
            <>
              <p className="dsc-state-label" id="dsc-stage">Stage</p>
              <div role="radiogroup" aria-labelledby="dsc-stage" className="dsc-state-opts">
                {control.stages.map((stage) => (
                  <button key={stage.id} type="button" role="radio" aria-checked={stage.id === control.currentId} className={stage.id === control.currentId ? 'is-on' : ''} onClick={() => control.select(stage.id)}>{stage.label}</button>
                ))}
              </div>
              <p>{NOTE[control.currentId] ?? ''}</p>
            </>
          )}
          {/* Environment and Version are fixed now: always inside Freshservice, always the Development studio. */}
          {version === 'postweb' && /\/procedures(\/|$)/.test(path) ? (
            <>
              <p className="dsc-state-label" id="dsc-prl">Skills layout</p>
              <div role="radiogroup" aria-labelledby="dsc-prl" className="dsc-state-opts">
                {(Object.keys(PROCEDURE_LAYOUT_LABEL) as ProcedureLayout[]).map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={procLayout === id} className={procLayout === id ? 'is-on' : ''} onClick={() => setProcLayout(id)}>{PROCEDURE_LAYOUT_LABEL[id]}</button>
                ))}
              </div>
            </>
          ) : null}
          {onKnowledge ? (
            <>
              <p className="dsc-state-label" id="dsc-cav">Connected apps</p>
              <div role="radiogroup" aria-labelledby="dsc-cav" className="dsc-state-opts">
                {(Object.keys(CONNECTED_VIEW_LABEL) as ConnectedView[]).map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={connectedView === id} className={connectedView === id ? 'is-on' : ''} onClick={() => setConnectedView(id)}>{CONNECTED_VIEW_LABEL[id]}</button>
                ))}
              </div>
            </>
          ) : null}
          {onKcRecs ? (
            <>
              <p className="dsc-state-label" id="dsc-kb">Knowledge base</p>
              <div role="radiogroup" aria-labelledby="dsc-kb" className="dsc-state-opts">
                {(Object.keys(KB_STATE_LABEL) as KbState[]).map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={kbState === id} className={kbState === id ? 'is-on' : ''} onClick={() => setKbState(id)}>{KB_STATE_LABEL[id]}</button>
                ))}
              </div>
              <p>Good KB recommends fixes to a good library. Bootstrapping proposes a whole structure for a low or empty one.</p>
            </>
          ) : null}
          {onLog ? (
            <>
              <p className="dsc-state-label" id="dsc-logv">Log view</p>
              <div role="radiogroup" aria-labelledby="dsc-logv" className="dsc-state-opts">
                {([['timeline', 'Timeline'], ['chat', 'Chat']] as const).map(([id, label]) => (
                  <button key={id} type="button" role="radio" aria-checked={logView === id} className={logView === id ? 'is-on' : ''} onClick={() => setLogView(id)}>{label}</button>
                ))}
              </div>
            </>
          ) : null}
          {onMonitor ? (
            <>
              <p className="dsc-state-label" id="dsc-perf">Performance tab</p>
              <div role="group" aria-labelledby="dsc-perf" className="dsc-state-opts">
                <button type="button" onClick={() => window.dispatchEvent(new Event(FIRST_RUN_REPLAY_EVENT))}>Replay first run</button>
              </div>
            </>
          ) : null}
          {onImprove ? (
            <>
              <p className="dsc-state-label" id="dsc-improve">Improve layout</p>
              <div role="radiogroup" aria-labelledby="dsc-improve" className="dsc-state-opts">
                {([['v1', 'V1'], ['v2', 'V2']] as const).map(([id, label]) => (
                  <button key={id} type="button" role="radio" aria-checked={improveLayout === id} className={improveLayout === id ? 'is-on' : ''} onClick={() => setImproveLayout(id)}>{label}</button>
                ))}
              </div>
              <p>V1 is one card per insight. V2 is a compact list: star To do, dismiss from the row, Knowledge Curator included.</p>
            </>
          ) : null}
        </div>
      ) : (
        <button ref={toggle} type="button" className="dsc-state-pill" aria-expanded="false" aria-label={`Demo state: ${control.currentLabel}. Expand`} onClick={() => setOpen(true)}>
          <i aria-hidden="true" className={`dot is-${control.currentId}`} />
          <span>Demo</span>
          <b>{control.currentLabel}</b>
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10l4-4l4 4" /></svg>
        </button>
      )}
    </aside>,
    document.body,
  );
}
