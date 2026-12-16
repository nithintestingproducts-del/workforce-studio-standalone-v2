import { Pill } from './Pill';
import { useAdoptLock } from '../../../lib/studio/adoption';
import { Locked } from '../adopt/Locked';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { IconButton, Menu, TextButton } from '@freshworks/dew-components';
import { AppliesSelect } from '../jobs/AppliesTo';
import { workerIdFromSlug, workerById, type WorkerId } from '../../../lib/studio';
import { useNote } from '../rollout/useNote';
import { useTryDock } from '../DiscoverShell';
import { Crumbs } from './Crumbs';
import { useDemoVersion } from './demoVersion';
import { BlockEditor, type EditorApi } from './editor/BlockEditor';
import { Toolbar } from './editor/Toolbar';
import { SopAssistant } from './assistant/SopAssistant';
import { PaneGrip } from './PaneGrip';
import { activeKey, seedOnce, sendUser, type Ctx } from './assistant/sopChat';
import type { DocPatch } from './assistant/planner';
import { createProcedure, deleteProcedure, duplicateProcedure, procedureById, updateProcedure, useProcedureState } from './store';
import { AssistantButton } from './launcher';
import { ProcedureUses } from './ProcedureUses';
import { editProcedurePath, proceduresPath } from './paths';
import { step, type Block, type Procedure } from './model';
import './procedures.css';
import './editor.css';

/** A text box that grows with what is written, so the whole sentence is always in view. */
function GrowText({ value, onChange, readOnly, placeholder, label }: { value: string; onChange: (value: string) => void; readOnly?: boolean; placeholder: string; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; }, [value]);
  return <textarea ref={ref} className="pr-when-box" rows={1} aria-label={label} value={value} readOnly={readOnly} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />;
}

const Folder = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d="M2 4.5c0-.6.4-1 1-1h3l1.5 1.5H13c.6 0 1 .4 1 1V12c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1z" /></svg>;
const Person = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c.6-2.3 2.6-3.5 5-3.5s4.4 1.2 5 3.5" /></svg>;

/** The full-page editor: no sidebar, the trail above it, the document on the left and the assistant always open on the right. */
export function ProcedureEditorPage() {
  const { agentId, procedureId } = useParams();
  const worker = workerIdFromSlug(agentId);
  const [version] = useDemoVersion();
  useProcedureState();
  const proc = procedureId ? procedureById(procedureId) : undefined;
  if (!worker) return <Navigate to="/discover/overview" replace />;
  if (version !== 'postweb') return <Navigate to={`/discover/agents/${agentId}/jobs`} replace />;
  if (!proc) return <Navigate to={proceduresPath(worker)} replace />;
  return <Editor key={proc.id} worker={worker} proc={proc} />;
}

function Editor({ worker, proc }: { worker: WorkerId; proc: Procedure }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { openTry, closeTry } = useTryDock();
  const { note, toast } = useNote();
  const locked = false; // procedures are always custom, so always editable
  // DW Opt-in / Opt-out: Preview runs the worker, so it waits until the account may.
  const lock = useAdoptLock();
  const [doc, setDoc] = useState<Procedure>(proc);
  const [dirty, setDirty] = useState(false);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const grid = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const api = useRef<EditorApi>(null);
  const latest = useRef(doc);
  latest.current = doc;

  // Autosave a moment after the last change, and again when leaving, so nothing written is lost.
  useEffect(() => {
    if (locked || !dirty) return undefined;
    const timer = window.setTimeout(() => { updateProcedure(proc.id, latest.current); setDirty(false); }, 700);
    return () => window.clearTimeout(timer);
  }, [doc, dirty, locked, proc.id]);
  useEffect(() => () => { if (!locked) updateProcedure(proc.id, latest.current); }, [locked, proc.id]);

  const change = useCallback((patch: Partial<Procedure>) => { setDoc((d) => ({ ...d, ...patch })); setDirty(true); }, []);
  const markFresh = (ids: string[]) => { setFresh(new Set(ids)); window.setTimeout(() => setFresh(new Set()), 2600); };

  const apply = useCallback((patch: DocPatch) => {
    setDoc((d) => {
      const base = patch.blocks ?? d.blocks;
      const added = patch.append ?? [];
      const emptyLast = !patch.blocks && base.length === 1 && base[0]!.type === 'step' && !base[0]!.html.replace(/<[^>]+>/g, '').trim();
      const blocks = [...(emptyLast ? [] : base), ...added];
      markFresh(patch.blocks ? patch.blocks.map((b) => b.id) : added.map((b) => b.id));
      return { ...d, blocks, name: patch.name ?? d.name, trigger: patch.trigger ?? d.trigger };
    });
    setDirty(true);
  }, []);

  const ctx: Ctx = useMemo(() => ({
    worker, doc,
    apply,
    create: (draft) => createProcedure({ worker, ...draft }),
    open: (id) => navigate(editProcedurePath(worker, id)),
    go: (path) => navigate(path),
  }), [worker, doc, apply, navigate]);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  // A procedure started from the blank page opens with the first message already sent.
  const seed = (location.state as { prompt?: string } | null)?.prompt;
  useEffect(() => { if (seed && !locked) seedOnce(activeKey(proc.id), seed, ctxRef.current); }, [seed, locked, proc.id]);

  // Try and the assistant share the right column: only one is ever there. Entering a procedure closes Try; Preview swaps the assistant for it.
  useEffect(() => { closeTry(); }, [closeTry]);
  const openAssistant = () => { closeTry(); setOpen(true); };
  const preview = () => { setOpen(false); openTry(worker); };
  const askFromMenu = (text: string) => { openAssistant(); void sendUser(activeKey(proc.id), text, ctxRef.current); };
  const blocks: Block[] = doc.blocks.length ? doc.blocks : [step('')];
  const save = () => { updateProcedure(proc.id, doc); setDirty(false); note('Saved.'); };
  const activate = () => { const status = doc.status === 'active' ? 'draft' : 'active'; change({ status }); note(status === 'active' ? `${doc.name} is active. ${workerById(worker).name} follows it for new requests.` : `${doc.name} is back to a draft.`); };
  const duplicate = () => { const id = duplicateProcedure(proc.id); if (id) { note('Duplicated. You are now editing your copy.'); navigate(editProcedurePath(worker, id)); } };
  const remove = () => { deleteProcedure(proc.id); navigate(proceduresPath(worker)); };

  return (
    <div className="pr-edit">
      <Crumbs />
      <div ref={grid} className={`pr-edit-grid${open ? ' has-panel' : ''}`}>
        <section className="pr-doc-card" aria-label="Skill">
          <header className="pr-doc-head">
            <div className="pr-doc-title">
              <input className="pr-title" aria-label="Skill name" value={doc.name} readOnly={locked} placeholder="Untitled skill" onChange={(event) => change({ name: event.target.value })} />
              <Pill kind={doc.status === 'active' ? 'active' : 'draft'} />
              {locked ? null : <span className="pr-saving" role="status">{dirty ? 'Saving…' : 'Saved'}</span>}
            </div>
            <div className="pr-doc-actions">
              <Menu
                aria-label="More actions"
                positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
                options={locked ? [{ value: 'dup', label: 'Duplicate to customize', prefixIcon: 'Copy' as const }] : [{ value: 'dup', label: 'Duplicate', prefixIcon: 'Copy' as const }, { value: 'del', label: 'Delete', prefixIcon: 'Delete' as const }]}
                onClick={(option) => (option.value === 'dup' ? duplicate() : remove())}
                slots={{ trigger: <IconButton size="default" withBackground iconName="MoreVertical" aria-label="More actions" /> }}
              />
              {lock.locked ? <Locked tip={lock.tip}><TextButton variant="secondary" type="button" disabled>Preview</TextButton></Locked> : <TextButton variant="secondary" type="button" onClick={preview}>Preview</TextButton>}
              {locked ? <TextButton variant="primary" type="button" prefixIcon="Copy" onClick={duplicate}>Duplicate to customize</TextButton> : (
                <>
                  <TextButton variant="secondary" type="button" disabled={!dirty} onClick={save}>Save</TextButton>
                  <TextButton variant={doc.status === 'active' ? 'secondary' : 'primary'} type="button" prefixIcon={doc.status === 'active' ? undefined : 'CircleCheck'} onClick={activate}>{doc.status === 'active' ? 'Back to draft' : 'Make it Active'}</TextButton>
                </>
              )}
            </div>
          </header>

          <div className="pr-doc-scroll">
            <div className="pr-doc-col">
              <section className="pr-when" aria-labelledby="pr-when-h">
                <h2 id="pr-when-h">When to use this skill</h2>
                <GrowText label="When to use this skill" value={doc.trigger} readOnly={locked} placeholder="Describe the situation in a sentence. For example: the customer wants to know where their order is." onChange={(trigger) => change({ trigger })} />
                <div className="pr-when-meta">
                  {locked ? <span className="pr-chip-meta"><Folder />{doc.job}</span> : (
                    <span className="pr-scope"><AppliesSelect icon="Merge" worker={worker} label="Applies to" value={doc.job === 'All jobs' ? 'all' : (doc.jobs ?? [doc.job])} onChange={(next) => change(next === 'all' ? { job: 'All jobs', jobs: undefined } : { job: next[0]!, jobs: next })} /></span>
                  )}
                  <span className="pr-chip-meta"><Person />{workerById(worker).name}</span>
                </div>
              </section>
              <ProcedureUses worker={worker} uses={doc.uses ?? []} readOnly={locked} onChange={(uses) => change({ uses })} />
              {locked ? <p className="pr-note is-info" role="note">This is a built-in skill. You can read it, and duplicate it to make changes.</p> : null}
              <BlockEditor ref={api} worker={worker} blocks={blocks} readOnly={locked} fresh={fresh} onChange={(next) => change({ blocks: next })} onAsk={askFromMenu} />
            </div>
          </div>
          {locked ? null : <Toolbar api={api} />}
        </section>

        {open ? (
          <>
            <SopAssistant storeKey={proc.id} ctx={ctx} onClose={() => setOpen(false)} />
            <PaneGrip grid={grid} />
          </>
        ) : (
          <AssistantButton onClick={openAssistant} />
        )}
      </div>
      {toast}
    </div>
  );
}

