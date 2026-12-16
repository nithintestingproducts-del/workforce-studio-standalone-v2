import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { Check } from './shared';

/*
  The Solution card. The SOP is a list of small ordered cards. Each one is text you edit in place (it grows to as many
  lines as it needs), and you can add a step, drag a step by its handle, move it with the arrows, or remove it.
  Press Create (in the footer) and the same card builds the workflow: each step turns into an action in turn.
*/

export const STAGES = ['Reading the SOP', 'Turning steps into actions', 'Adding conditions and approvals', 'Connecting Freshservice actions', 'Checking the draft'];
export const stageLabel = (p: number) => `${STAGES[Math.min(STAGES.length - 1, Math.floor(p * STAGES.length))]}…`;

/** What each line will become, read from its wording. */
export type Tone = 'act' | 'msg' | 'cond' | 'appr' | 'wait';
export function kindOf(text: string): { label: string; tone: Tone } {
  const t = text.toLowerCase();
  if (/approv/.test(t)) return { label: 'Approval', tone: 'appr' };
  if (/^(check|read|confirm|verify|decide)|entitle|allowed|stock|warranty|refresh/.test(t)) return { label: 'Check', tone: 'cond' };
  if (/reply|notify|send|tell|resolve|message|ask/.test(t)) return { label: 'Message', tone: 'msg' };
  if (/wait|hold/.test(t)) return { label: 'Wait', tone: 'wait' };
  return { label: 'Action', tone: 'act' };
}

export type SopMode = 'edit' | 'building' | 'done' | 'locked' | 'view';

/** The state of step `i` at this point of the build. */
const stateAt = (mode: SopMode, progress: number, i: number, n: number) => {
  if (mode === 'done') return 'is-done';
  if (mode !== 'building') return '';
  const slot = 0.8 / Math.max(1, n);
  const from = 0.08 + i * slot;
  return progress >= from + slot ? 'is-done' : progress >= from ? 'is-active' : '';
};

type Row = { id: number; text: string };
let nextId = 1;
const toRows = (steps: string[]): Row[] => steps.map((text) => ({ id: nextId++, text }));

const Grip = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
    <circle cx="5.5" cy="3.5" r="1.2" /><circle cx="10.5" cy="3.5" r="1.2" />
    <circle cx="5.5" cy="8" r="1.2" /><circle cx="10.5" cy="8" r="1.2" />
    <circle cx="5.5" cy="12.5" r="1.2" /><circle cx="10.5" cy="12.5" r="1.2" />
  </svg>
);
const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** A text box that looks like text, and grows to fit as many lines as the step needs. */
function StepText({ value, label, onChange, onKeyDown, onBlur, refFor }: { value: string; label: string; onChange: (text: string) => void; onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void; onBlur: () => void; refFor: (el: HTMLTextAreaElement | null) => void }) {
  const el = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    if (!el.current) return;
    el.current.style.height = 'auto';
    el.current.style.height = `${el.current.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={(node) => {
        el.current = node;
        refFor(node);
      }}
      className="wfx-ta"
      rows={1}
      value={value}
      aria-label={label}
      placeholder="Describe what happens in this step"
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    />
  );
}

export function SopCard({
  mode,
  steps,
  original,
  onSave,
  progress,
  article,
  lead,
  footer,
  copyable,
}: {
  mode: SopMode;
  steps: string[];
  original: string[];
  onSave: (steps: string[]) => void;
  /** 0 to 1 while building. */
  progress: number;
  article: boolean;
  lead: string;
  /** The action area under the steps: create, building, drafted. */
  footer: ReactNode;
  /** V1: show a Copy button so the steps can be pasted into Workflow Automator. */
  copyable?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copySteps = async () => {
    const text = steps.filter((item) => item.trim()).map((item, i) => `${i + 1}. ${item}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* the clipboard can be refused; the steps are on screen to select */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  const noun = article ? 'section' : 'step';
  const [rows, setRows] = useState<Row[]>(() => toRows(steps));
  const [focusId, setFocusId] = useState<number | null>(null);
  const [mark, setMark] = useState<number | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const [drop, setDrop] = useState<number | null>(null);
  const fields = useRef(new Map<number, HTMLTextAreaElement>());
  const edited = JSON.stringify(steps) !== JSON.stringify(original);

  // If the steps change from outside (Reset, or another view of the same record), take them as they are.
  useEffect(() => {
    if (JSON.stringify(rows.map((row) => row.text)) !== JSON.stringify(steps)) setRows(toRows(steps));
  }, [steps]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (focusId === null) return;
    const field = fields.current.get(focusId);
    if (field) {
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    }
    setFocusId(null);
  }, [focusId, rows]);

  useEffect(() => {
    if (mark === null) return;
    const timer = window.setTimeout(() => setMark(null), 1500);
    return () => window.clearTimeout(timer);
  }, [mark]);

  const commit = (next: Row[]) => {
    setRows(next);
    onSave(next.map((row) => row.text));
  };
  const change = (id: number, text: string) => commit(rows.map((row) => (row.id === id ? { ...row, text } : row)));
  const addAfter = (index: number) => {
    const row = { id: nextId++, text: '' };
    const next = [...rows.slice(0, index + 1), row, ...rows.slice(index + 1)];
    commit(next);
    setFocusId(row.id);
  };
  const remove = (index: number, focusNeighbour = false) => {
    if (rows.length <= 1) return;
    const next = rows.filter((_, i) => i !== index);
    commit(next);
    if (focusNeighbour) setFocusId(next[Math.max(0, index - 1)]!.id);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= rows.length || to === from) return;
    const next = [...rows];
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row!);
    commit(next);
    setMark(row!.id);
  };

  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>, index: number) => {
    const row = rows[index]!;
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      addAfter(index);
    } else if (event.key === 'Backspace' && row.text === '' && rows.length > 1) {
      event.preventDefault();
      remove(index, true);
    } else if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      move(index, index + (event.key === 'ArrowUp' ? -1 : 1));
      setFocusId(row.id);
    }
  };
  // A step left empty is dropped, as long as one remains.
  const onBlurRow = (index: number) => {
    if (rows[index] && rows[index]!.text.trim() === '' && rows.length > 1) remove(index);
  };

  const onDragOver = (event: DragEvent<HTMLLIElement>, index: number) => {
    if (dragId === null) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    setDrop(event.clientY < box.top + box.height / 2 ? index : index + 1);
  };
  const onDrop = (event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    if (dragId !== null && drop !== null) {
      const from = rows.findIndex((row) => row.id === dragId);
      const to = drop > from ? drop - 1 : drop;
      move(from, to);
    }
    setDragId(null);
    setDrop(null);
  };

  const editing = mode === 'edit';

  return (
    <div className={`wfx-card wfx-sol is-${mode}`}>
      <p className="wfx-lead">{lead}</p>
      <div className="wfx-subrow">
        <h3 className="wfx-subhead">{article ? 'What the article will cover' : 'Steps it will run'}</h3>
        {copyable ? (
          <TextButton variant="secondary" size="mini" type="button" onClick={copySteps}>
            {copied ? 'Copied' : article ? 'Copy sections' : 'Copy steps'}
          </TextButton>
        ) : null}
      </div>

      <ol className="wfx-steps">
        {editing
          ? rows.map((row, i) => {
              const kind = article ? { label: 'Section', tone: 'msg' as Tone } : kindOf(row.text);
              const cls = `wfx-step is-edit${mark === row.id ? ' is-changed' : ''}${dragId === row.id ? ' is-dragging' : ''}${drop === i && dragId !== null ? ' is-drop-before' : ''}${drop === rows.length && i === rows.length - 1 && dragId !== null ? ' is-drop-after' : ''}`;
              return (
                <li key={row.id} className={cls} onDragOver={(event) => onDragOver(event, i)} onDrop={onDrop}>
                  <span
                    className="wfx-grip"
                    draggable
                    title="Drag to reorder"
                    aria-hidden="true"
                    onDragStart={(event) => {
                      setDragId(row.id);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', String(row.id));
                      const li = event.currentTarget.closest('li');
                      if (li) event.dataTransfer.setDragImage(li, 24, 20);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setDrop(null);
                    }}
                  >
                    <Grip />
                  </span>
                  <span className="wfx-no" aria-hidden="true">
                    {i + 1}
                  </span>
                  <StepText
                    value={row.text}
                    label={`${noun[0]!.toUpperCase()}${noun.slice(1)} ${i + 1}`}
                    onChange={(text) => change(row.id, text)}
                    onKeyDown={(event) => onKey(event, i)}
                    onBlur={() => onBlurRow(i)}
                    refFor={(node) => (node ? fields.current.set(row.id, node) : fields.current.delete(row.id))}
                  />
                  <span className={`wfx-tag is-${kind.tone}`}>{kind.label}</span>
                  <span className="wfx-step-acts">
                    <button type="button" aria-label={`Move ${noun} ${i + 1} up`} title="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>
                      <Ico d="M8 13V3M4 7l4-4 4 4" />
                    </button>
                    <button type="button" aria-label={`Move ${noun} ${i + 1} down`} title="Move down" disabled={i === rows.length - 1} onClick={() => move(i, i + 1)}>
                      <Ico d="M8 3v10M4 9l4 4 4-4" />
                    </button>
                    <button type="button" aria-label={`Add a ${noun} after ${i + 1}`} title="Add below" onClick={() => addAfter(i)}>
                      <Ico d="M8 3v10M3 8h10" />
                    </button>
                    <button type="button" aria-label={`Remove ${noun} ${i + 1}`} title="Remove" disabled={rows.length <= 1} onClick={() => remove(i)}>
                      <Ico d="M3.5 4.5h9M6.5 4.5V3h3v1.5M5 4.5l.5 8h5l.5-8" />
                    </button>
                  </span>
                </li>
              );
            })
          : steps.map((step, i) => {
              const kind = article ? { label: 'Section', tone: 'msg' as Tone } : kindOf(step);
              const state = stateAt(mode, progress, i, steps.length);
              return (
                <li key={`${i}-${step}`} className={`wfx-step ${state}`}>
                  <span className="wfx-no" aria-hidden="true">
                    {state === 'is-done' ? <Check /> : i + 1}
                  </span>
                  <span className="wfx-tx">{step}</span>
                  <span className={`wfx-tag is-${kind.tone}`}>{kind.label}</span>
                </li>
              );
            })}
        {editing ? (
          <li className="wfx-step is-add">
            <button type="button" className="wfx-addstep" onClick={() => addAfter(rows.length - 1)}>
              <Ico d="M8 3v10M3 8h10" /> Add {article ? 'a section' : 'a step'}
            </button>
          </li>
        ) : null}
        <li className={`wfx-step is-end${mode === 'done' ? ' is-done' : ''}`} aria-hidden="true">
          <span className="wfx-no">
            <Check />
          </span>
          <span className="wfx-tx">{article ? 'Article published' : 'Ticket resolved'}</span>
        </li>
      </ol>

      {editing ? (
        <p className="wfx-edithint">
          Click any {noun} to edit it. Enter adds one, Shift+Enter starts a new line, drag the dots to reorder.
          {edited ? (
            <>
              {' '}
              <button type="button" className="wfi-link" onClick={() => commit(toRows(original))}>
                Reset to the original
              </button>
            </>
          ) : null}
        </p>
      ) : null}

      <div className="wfx-foot">{footer}</div>
    </div>
  );
}
