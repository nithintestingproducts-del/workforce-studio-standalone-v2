import { Fragment, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { CHANGE_LABEL, CONNECTIONS } from './logic';
import { FlowNode, FullScreen } from './parts';
import type { FixEdit } from './logic';
import type { Change, FlowStep } from './types';

type Step = FixEdit['steps'][number];

const stepChanged = (s: Step, o?: Step) => !o || o.title !== s.title || o.tool !== s.tool;

function Chain({ nodes, big }: { nodes: { title: string; tool?: string; change?: Change; edited?: boolean }[]; big?: boolean }) {
  return (
    <ol className={`imp-chain${big ? ' is-big' : ''}`}>
      {nodes.map((n, i) => <li key={`${n.title}-${i}`}><FlowNode {...n} /></li>)}
    </ol>
  );
}

function Panel({ label, note, locked, nodes }: { label: string; note: string; locked?: boolean; nodes: { title: string; tool?: string; change?: Change; edited?: boolean }[] }) {
  return (
    <section className={`imp-panel${locked ? ' is-locked' : ' is-proposed'}`} aria-label={`${label} workflow`}>
      <header><b>{label}</b><span>{locked ? `${note} · read only` : note}</span></header>
      <Chain nodes={nodes} />
    </section>
  );
}

/** Current beside Proposed, with a button for the full-screen view where the proposed flow can be edited. */
export function FlowCompare({ name, before, steps, original, editable, onChange }: {
  name: string; before: FlowStep[]; steps: Step[]; original: Step[]; editable: boolean; onChange: (steps: Step[]) => void;
}) {
  const [full, setFull] = useState(false);
  const proposed = steps.map((s, i) => ({ title: s.title, tool: s.tool || undefined, change: s.change, edited: !s.change && stepChanged(s, original[i]) }));
  const current = before.map((s) => ({ title: s.title, tool: s.tool, change: s.change === 'removed' ? ('removed' as const) : undefined }));
  return (
    <>
      <div className="imp-split">
        <Panel label="Current" note="live today" locked nodes={current} />
        <Panel label="Proposed" note="with the fix" nodes={proposed} />
      </div>
      <button type="button" className="imp-pill-btn" onClick={() => setFull(true)}>{editable ? 'Open full screen to edit the proposed flow' : 'Open full screen'}</button>
      {full ? <FlowFull name={name} current={current} steps={steps} original={original} editable={editable} onClose={() => setFull(false)} onSave={(s) => { onChange(s); setFull(false); }} /> : null}
    </>
  );
}

function FlowFull({ name, current, steps, original, editable, onClose, onSave }: {
  name: string; current: { title: string; tool?: string; change?: Change }[]; steps: Step[]; original: Step[]; editable: boolean; onClose: () => void; onSave: (s: Step[]) => void;
}) {
  const [draft, setDraft] = useState(steps);
  const [editing, setEditing] = useState<number | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(steps);
  const changedFromSuggestion = JSON.stringify(draft) !== JSON.stringify(original);
  const blank = draft.some((s) => !s.title.trim());
  const edit = (i: number, patch: Partial<Step>) => setDraft((d) => d.map((s, n) => (n === i ? { ...s, ...patch } : s)));
  const add = (at: number) => { setDraft((d) => [...d.slice(0, at), { title: '', tool: '', change: 'new' }, ...d.slice(at)]); setEditing(at); };
  const remove = (at: number) => { setDraft((d) => d.filter((_, n) => n !== at)); setEditing(null); };
  return (
    <FullScreen
      label={`${name}: current and proposed`}
      onClose={onClose}
      bar={(
        <>
          <div>
            <b>{name}</b>
            <span>{editable ? 'The current flow keeps running until you publish. Only the proposed flow can be changed.' : 'Read only'}</span>
          </div>
          <div className="imp-full-tools">
            {editable && changedFromSuggestion ? <TextButton variant="secondary" size="mini" type="button" onClick={() => setDraft(original)}>Reset to suggestion</TextButton> : null}
            <TextButton variant="secondary" size="mini" type="button" onClick={onClose}>{editable && dirty ? 'Discard' : 'Close'}</TextButton>
            {editable ? <TextButton variant="primary" size="mini" type="button" disabled={!dirty || blank} onClick={() => onSave(draft)}>Save changes</TextButton> : null}
          </div>
        </>
      )}
    >
      <section className="imp-pane is-locked" aria-label="Current workflow, read only">
        <p className="imp-pane-label"><b>Current</b><span>Live today</span><em className="imp-lock">Read only</em></p>
        <Chain nodes={current} big />
      </section>
      <section className="imp-pane is-proposed" aria-label="Proposed workflow">
        <p className="imp-pane-label">
          <b>Proposed</b><span>{changedFromSuggestion ? 'Edited by you' : 'Suggested by Automation Architect'}</span>
          {editable ? <em className="imp-edit-hint">Click a step to edit, + to add</em> : null}
        </p>
        <ol className="imp-chain is-big">
          {draft.map((s, i) => (
            <Fragment key={i}>
              {editable ? <li className="imp-add"><button type="button" aria-label={`Add a step before step ${i + 1}`} onClick={() => add(i)}>+</button></li> : null}
              <li>
                {editable && editing === i ? (
                  <div className="imp-editor">
                    <p className="imp-editor-head">Step {i + 1}{s.change ? <span>{CHANGE_LABEL[s.change]}</span> : null}</p>
                    <label><span>What happens</span>
                      <input autoFocus placeholder="For example: Worker grants access" value={s.title} onChange={(e) => edit(i, { title: e.target.value })} />
                    </label>
                    <label><span>Uses connection</span>
                      <select value={s.tool} onChange={(e) => edit(i, { tool: e.target.value })}>
                        <option value="">None</option>
                        {[...new Set([...CONNECTIONS, ...(s.tool ? [s.tool] : [])])].map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </label>
                    <div className="imp-editor-actions">
                      <button type="button" className="imp-delete" onClick={() => remove(i)}>Delete step</button>
                      <TextButton variant="primary" size="mini" type="button" disabled={!s.title.trim()} onClick={() => setEditing(null)}>Done</TextButton>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="imp-node-btn" disabled={!editable} onClick={() => setEditing(i)} aria-label={`Edit step ${i + 1}: ${s.title || 'untitled'}`}>
                    <FlowNode title={s.title} tool={s.tool || undefined} change={s.change} edited={!s.change && stepChanged(s, original[i])} />
                    {editable ? <span className="imp-pencil" aria-hidden="true">Edit</span> : null}
                  </button>
                )}
              </li>
            </Fragment>
          ))}
          {editable ? <li className="imp-add"><button type="button" aria-label="Add a step at the end" onClick={() => add(draft.length)}>+</button></li> : null}
        </ol>
        {blank ? <p className="imp-warn">Every step needs a name before you can save.</p> : null}
      </section>
    </FullScreen>
  );
}
