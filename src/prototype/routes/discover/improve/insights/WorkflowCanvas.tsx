import { TextButton } from '@freshworks/dew-components'
import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FlowNode } from './data';
import type { DraftStep } from './prd';

/*
  The workflow fix as two separate flows on dotted canvases: the current one (read only, it
  is what runs today) and the proposed one. The preview shows both, split. Clicking it opens
  them full screen, still split; only the proposed flow can be edited there.
*/

const TAG: Record<NonNullable<DraftStep['change']>, string> = { new: 'Automated', removed: 'Removed', kept: 'Human stays' };
const CONNECTIONS = ['Figma', 'Analytics SSP', 'Power BI', 'Microsoft Entra ID', 'Workday'];

type View = { title: string; tool?: string; change?: DraftStep['change']; edited?: boolean };

function Node({ title, tool, change, edited }: View) {
  return (
    <div className={`dsc-wf-node${change ? ` is-${change}` : ''}${edited ? ' is-edited' : ''}`}>
      <span className="dsc-wf-node-title">{title || 'Untitled step'}</span>
      {tool ? <span className="dsc-wf-node-tool">{tool}</span> : null}
      {change ? <span className="dsc-wf-node-tag">{TAG[change]}</span> : edited ? <span className="dsc-wf-node-tag">Edited</span> : null}
    </div>
  );
}

function Panel({ label, note, locked, nodes }: { label: string; note: string; locked?: boolean; nodes: View[] }) {
  return (
    <section className={`dsc-wf-panel${locked ? ' is-locked' : ' is-proposed'}`} aria-label={`${label} workflow`}>
      <header>
        <b>{label}</b>
        <span>{locked ? `${note} · read only` : note}</span>
      </header>
      <ol className="dsc-wf-chain">
        {nodes.map((node, at) => (
          <li key={`${node.title}-${at}`}>
            <Node {...node} />
          </li>
        ))}
      </ol>
    </section>
  );
}

const isEdited = (step: DraftStep, original?: DraftStep) => !original || original.title !== step.title || original.tool !== step.tool;

export function WorkflowCanvas({
  name,
  before,
  steps,
  original,
  editable,
  onChange,
}: {
  name: string;
  before: FlowNode[];
  steps: DraftStep[];
  original: DraftStep[];
  editable: boolean;
  onChange: (steps: DraftStep[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const proposed = steps.map((step, at) => ({ title: step.title, tool: step.tool || undefined, change: step.change, edited: !step.change && isEdited(step, original[at]) }));
  const current = before.map((node) => ({ title: node.title, tool: node.tool, change: node.change === 'removed' ? ('removed' as const) : undefined }));

  return (
    <>
      <div className="dsc-wf-split">
        <Panel label="Current" note="live today" locked nodes={current} />
        <Panel label="Proposed" note="with the fix" nodes={proposed} />
      </div>
      <button type="button" className="dsc-wf-open" onClick={() => setOpen(true)}>
        {editable ? 'Open full screen to edit the proposed flow' : 'Open full screen'}
      </button>
      {open ? (
        <FullScreen
          name={name}
          current={current}
          steps={steps}
          original={original}
          editable={editable}
          onClose={() => setOpen(false)}
          onSave={(next) => {
            onChange(next);
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function FullScreen({
  name,
  current,
  steps,
  original,
  editable,
  onClose,
  onSave,
}: {
  name: string;
  current: View[];
  steps: DraftStep[];
  original: DraftStep[];
  editable: boolean;
  onClose: () => void;
  onSave: (steps: DraftStep[]) => void;
}) {
  const [work, setWork] = useState<DraftStep[]>(steps);
  const [focus, setFocus] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const dirty = JSON.stringify(work) !== JSON.stringify(steps);
  const differs = JSON.stringify(work) !== JSON.stringify(original);
  const empty = work.some((step) => !step.title.trim());

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, [onClose]);

  const patch = (at: number, next: Partial<DraftStep>) => setWork((list) => list.map((step, index) => (index === at ? { ...step, ...next } : step)));
  const insert = (at: number) => {
    setWork((list) => [...list.slice(0, at), { title: '', tool: '', change: 'new' }, ...list.slice(at)]);
    setFocus(at);
  };
  const remove = (at: number) => {
    setWork((list) => list.filter((_, index) => index !== at));
    setFocus(null);
  };

  return createPortal(
    <div className="proto"><div className="dsc-wf-full" role="dialog" aria-modal="true" aria-label={`${name}: current and proposed`} ref={box} tabIndex={-1}>
      <header className="dsc-wf-full-bar">
        <div>
          <b>{name}</b>
          <span>{editable ? 'The current flow keeps running until you publish. Only the proposed flow can be changed.' : 'Read only'}</span>
        </div>
        <div className="dsc-wf-full-tools">
          {editable && differs ? (
            <TextButton variant="secondary" type="button" onClick={() => setWork(original)}>
              Reset to suggestion
            </TextButton>
          ) : null}
          <TextButton variant="secondary" type="button" onClick={onClose}>
            {editable && dirty ? 'Discard' : 'Close'}
          </TextButton>
          {editable ? (
            <TextButton variant="primary" type="button" disabled={!dirty || empty} onClick={() => onSave(work)}>
              Save changes
            </TextButton>
          ) : null}
        </div>
      </header>

      <div className="dsc-wf-full-split">
        <section className="dsc-wf-pane is-locked" aria-label="Current workflow, read only">
          <p className="dsc-wf-pane-label">
            <b>Current</b>
            <span>Live today</span>
            <em className="dsc-wf-lock">Read only</em>
          </p>
          <ol className="dsc-wf-chain is-big">
            {current.map((node, at) => (
              <li key={`${node.title}-${at}`}>
                <Node {...node} />
              </li>
            ))}
          </ol>
        </section>

        <section className="dsc-wf-pane is-proposed" aria-label="Proposed workflow">
          <p className="dsc-wf-pane-label">
            <b>Proposed</b>
            <span>{differs ? 'Edited by you' : 'Suggested by Automation Architect'}</span>
            {editable ? <em className="dsc-wf-edit-hint">Click a step to edit · + to add</em> : null}
          </p>
          <ol className="dsc-wf-chain is-big">
            {work.map((step, at) => (
              <Fragment key={at}>
                {editable ? (
                  <li className="dsc-wf-add">
                    <button type="button" aria-label={`Add a step before step ${at + 1}`} onClick={() => insert(at)}>
                      +
                    </button>
                  </li>
                ) : null}
                <li>
                  {editable && focus === at ? (
                    <div className="dsc-wf-editor">
                      <p className="dsc-wf-editor-head">
                        Step {at + 1}
                        {step.change ? <span>{TAG[step.change]}</span> : null}
                      </p>
                      <label>
                        <span>What happens</span>
                        <input autoFocus placeholder="For example: Worker grants access" value={step.title} onChange={(event) => patch(at, { title: event.target.value })} />
                      </label>
                      <label>
                        <span>Uses connection</span>
                        <select value={step.tool} onChange={(event) => patch(at, { tool: event.target.value })}>
                          <option value="">None</option>
                          {[...new Set([...CONNECTIONS, ...(step.tool ? [step.tool] : [])])].map((tool) => (
                            <option key={tool}>{tool}</option>
                          ))}
                        </select>
                      </label>
                      <div className="dsc-wf-editor-actions">
                        <button type="button" className="dsc-wf-delete" onClick={() => remove(at)}>
                          Delete step
                        </button>
                        <TextButton variant="primary" type="button" disabled={!step.title.trim()} onClick={() => setFocus(null)}>
                          Done
                        </TextButton>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="dsc-wf-node-btn" disabled={!editable} onClick={() => setFocus(at)} aria-label={`Edit step ${at + 1}: ${step.title || 'untitled'}`}>
                      <Node title={step.title} tool={step.tool || undefined} change={step.change} edited={!step.change && isEdited(step, original[at])} />
                      {editable ? (
                        <span className="dsc-wf-pencil" aria-hidden="true">
                          ✎
                        </span>
                      ) : null}
                    </button>
                  )}
                </li>
              </Fragment>
            ))}
            {editable ? (
              <li className="dsc-wf-add">
                <button type="button" aria-label="Add a step at the end" onClick={() => insert(work.length)}>
                  +
                </button>
              </li>
            ) : null}
          </ol>
          {empty ? <p className="dsc-prd-warn">Every step needs a name before you can save.</p> : null}
        </section>
      </div>
    </div></div>,
    document.body,
  );
}
