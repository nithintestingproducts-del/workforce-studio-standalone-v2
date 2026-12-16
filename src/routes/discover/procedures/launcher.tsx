import { useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { workerIdFromSlug } from '../../../lib/studio';
import { useDiscover } from '../DiscoverShell';
import { useDemoVersion } from './demoVersion';
import { SopAssistant } from './assistant/SopAssistant';
import type { Ctx } from './assistant/sopChat';
import { createProcedure } from './store';
import { editProcedurePath } from './paths';
import { step } from './model';
import { Sparkle } from '../try/TryPane';

/*
  The way into the procedure assistant from anywhere in the Studio: one round button at the bottom right, always in view, which opens the
  assistant in the right-hand dock beside whatever page you are on. Inside the editor the assistant is already open, so the button is not drawn.
*/

let open = false;
const listeners = new Set<() => void>();
const set = (next: boolean) => { open = next; listeners.forEach((l) => l()); };
export const closeSop = () => set(false);
export const useSopOpen = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => open, () => open);

export const EDITOR_PATH = /^\/discover\/agents\/[^/]+\/procedures\/(new|[^/]+\/edit)/;

/**
 * Where the Assistant button sits: just left of the Demo pill, on the same line. It follows the pill as it grows or moves, and hides
 * while the demo card is open (the card takes that corner).
 */
function useBesidePill(): number | null {
  const [right, setRight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const update = () => {
      const pill = document.querySelector<HTMLElement>('.dsc-state-pill');
      if (!pill) { setRight(null); return; }
      const r = pill.getBoundingClientRect();
      setRight(Math.round(window.innerWidth - r.left + 8));
    };
    update();
    const host = document.querySelector('.dsc-state');
    const mo = new MutationObserver(update);
    if (host) mo.observe(host, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    const ro = new ResizeObserver(update);
    if (host) ro.observe(host);
    host?.addEventListener('transitionend', update);
    window.addEventListener('resize', update);
    return () => { mo.disconnect(); ro.disconnect(); host?.removeEventListener('transitionend', update); window.removeEventListener('resize', update); };
  }, []);
  return right;
}

/** The one Assistant button, used on every page and, once minimized, in the editor. */
export function AssistantButton({ onClick }: { onClick: () => void }) {
  const right = useBesidePill();
  if (right === null) return null;
  return (
    <span className="pr-fab-wrap" style={{ right }}>
      <button type="button" className="pr-fab" aria-describedby="pr-fab-tip" onClick={onClick}><Sparkle lit />Assistant</button>
      <span id="pr-fab-tip" role="tooltip" className="pr-fab-tip">Okay, it’s an assistant. Ask it to build or change things.</span>
    </span>
  );
}

export function SopLauncher() {
  const [version] = useDemoVersion();
  const { pathname } = useLocation();
  const isOpen = useSopOpen();
  const { closeTry, closeSkill, closeMeet, closeHost, closeAssistant, tryWorker, meetWorker, skillTarget, hostOpen } = useDiscover();
  // Another pane in the right column (Try, Meet, a skill) has the space: the button steps aside rather than sit on its input.
  if (version !== 'postweb' || EDITOR_PATH.test(pathname) || isOpen || tryWorker || meetWorker || skillTarget || hostOpen) return null;
  const openIt = () => {
    closeTry(); closeSkill(); closeMeet(); closeHost(); closeAssistant();
    // It opens beside the page you are on, so "this insight" and "this setting" mean what you are looking at.
    set(true);
  };
  return <AssistantButton onClick={openIt} />;
}

/** The assistant in the dock, not tied to one procedure: it can start a new one and open it. */
export function SopDock() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const worker = useMemo(() => workerIdFromSlug(pathname.split('/')[3]) ?? 'tr', [pathname]);
  const ctx: Ctx = useMemo(() => ({
    worker, doc: null, apply: () => undefined,
    create: (draft) => createProcedure({ worker, ...draft, blocks: draft.blocks.length ? draft.blocks : [step('')] }),
    open: (id) => { closeSop(); navigate(editProcedurePath(worker, id)); },
    go: (path) => navigate(path),
  }), [worker, navigate]);
  return <SopAssistant storeKey="global" ctx={ctx} onClose={closeSop} />;
}
