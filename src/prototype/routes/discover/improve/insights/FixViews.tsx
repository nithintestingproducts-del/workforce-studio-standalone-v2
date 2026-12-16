import { TextButton } from '@freshworks/dew-components'
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ConnectionSpec, SkillSpec } from './solutions';
import type { Draft } from './prd';

/*
  The solution, shown for what it is. A skill: the worker, when it starts, what it is told,
  what it reads, the limits it keeps, and one example answer. A connection: the app, its
  status, the permissions it holds now and with the fix, and what that unlocks.
*/

type SkillDraft = NonNullable<Draft['skill']>;

/** The skill in the Solution card: what it is in three lines, one example answer, and a way to read it all. */
export function SkillView({
  spec,
  value,
  original,
  editable,
  onChange,
}: {
  spec: SkillSpec;
  value: SkillDraft;
  original: SkillDraft;
  editable: boolean;
  onChange: (next: SkillDraft) => void;
}) {
  const [open, setOpen] = useState(false);
  const example = spec.examples[0];
  const sources = spec.sources.filter((source) => value.sources.includes(source.id));
  const changed = JSON.stringify(value) !== JSON.stringify(original);

  return (
    <>
      <div className="dsc-sk">
        <div className="dsc-sk-card">
          <header className="dsc-fx-head">
            <span className="dsc-fx-icon is-skill" aria-hidden="true">
              ✦
            </span>
            <div>
              <b>{spec.name}</b>
              <span>
                New skill for {spec.worker}
                {changed ? ' · edited' : ''}
              </span>
            </div>
          </header>
          <dl className="dsc-sk-facts">
            <div>
              <dt>Starts when</dt>
              <dd>Questions like “{spec.asks[0]}”</dd>
            </div>
            <div>
              <dt>Reads</dt>
              <dd>{sources.map((source) => source.name).join(' and ') || 'Nothing yet'}</dd>
            </div>
            <div>
              <dt>Limits</dt>
              <dd>
                {spec.guardrails[0].text}
                {spec.guardrails.length > 1 ? ` · ${spec.guardrails.length - 1} more` : ''}
              </dd>
            </div>
          </dl>
        </div>

        <div className="dsc-sk-sample" aria-label="Example answer">
          <p className="dsc-fx-bubble is-ask">{example.ask}</p>
          <p className="dsc-fx-bubble is-reply">
            {example.reply}
            <small>{example.cite}</small>
          </p>
        </div>
      </div>
      <button type="button" className="dsc-wf-open" onClick={() => setOpen(true)}>
        {editable ? 'Read and edit the skill' : 'Read the skill'}
      </button>
      {open ? (
        <SkillReader
          spec={spec}
          value={value}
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

/** The whole skill, full screen: the skill as a document on the left, try it on the right. */
function SkillReader({
  spec,
  value,
  original,
  editable,
  onClose,
  onSave,
}: {
  spec: SkillSpec;
  value: SkillDraft;
  original: SkillDraft;
  editable: boolean;
  onClose: () => void;
  onSave: (next: SkillDraft) => void;
}) {
  const [work, setWork] = useState<SkillDraft>(value);
  const [editing, setEditing] = useState(false);
  const [asked, setAsked] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const dirty = JSON.stringify(work) !== JSON.stringify(value);
  const differs = JSON.stringify(work) !== JSON.stringify(original);
  const invalid = !work.instructions.trim() || !work.sources.length;
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  const example = spec.examples[asked];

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

  return createPortal(
    <div className="proto"><div className="dsc-wf-full" role="dialog" aria-modal="true" aria-label={`${spec.name}: read the skill`} ref={box} tabIndex={-1}>
      <header className="dsc-wf-full-bar">
        <div>
          <b>{spec.name}</b>
          <span>New skill for {spec.worker}. Read it, try it on the right, and edit it if something is off.</span>
        </div>
        <div className="dsc-wf-full-tools">
          {editable && differs ? (
            <TextButton variant="secondary" type="button" onClick={() => setWork(original)}>
              Reset to suggestion
            </TextButton>
          ) : null}
          {editable ? (
            <TextButton variant="secondary" type="button" aria-pressed={editing} onClick={() => setEditing((on) => !on)}>
              {editing ? 'Stop editing' : 'Edit'}
            </TextButton>
          ) : null}
          <TextButton variant="secondary" type="button" onClick={onClose}>
            {editable && dirty ? 'Discard' : 'Close'}
          </TextButton>
          {editable ? (
            <TextButton variant="primary" type="button" disabled={!dirty || invalid} onClick={() => onSave(work)}>
              Save changes
            </TextButton>
          ) : null}
        </div>
      </header>

      <div className="dsc-wf-full-split">
        <article className="dsc-sk-doc" aria-label="The skill">
          <div className="dsc-sk-doc-inner">
            <section>
              <h3>When it starts</h3>
              <p>When an employee asks {spec.worker} things like:</p>
              <ul className="dsc-sk-asks">
                {spec.asks.map((ask) => (
                  <li key={ask}>“{ask}”</li>
                ))}
              </ul>
            </section>

            <section>
              <h3>What it does</h3>
              {editing ? (
                <textarea
                  className={`dsc-fx-text${work.instructions !== original.instructions ? ' is-changed' : ''}`}
                  rows={6}
                  aria-label="What the skill does"
                  value={work.instructions}
                  onChange={(event) => setWork({ ...work, instructions: event.target.value })}
                />
              ) : (
                <p className="dsc-sk-prose">{work.instructions}</p>
              )}
            </section>

            <section>
              <h3>What it reads</h3>
              <ul className="dsc-sk-list">
                {spec.sources.map((source) => {
                  const on = work.sources.includes(source.id);
                  return (
                    <li key={source.id} className={on ? undefined : 'is-off'}>
                      {editing ? <input type="checkbox" aria-label={source.name} checked={on} onChange={() => setWork({ ...work, sources: toggle(work.sources, source.id) })} /> : null}
                      <span>
                        <b>{source.name}</b>
                        <small>
                          {source.kind} · {source.note}
                        </small>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section>
              <h3>Limits it keeps</h3>
              <ul className="dsc-sk-list is-limits">
                {spec.guardrails.map((guard) => {
                  const on = work.guardrails.includes(guard.id);
                  return (
                    <li key={guard.id} className={on ? undefined : 'is-off'}>
                      {editing ? <input type="checkbox" aria-label={guard.text} checked={on} onChange={() => setWork({ ...work, guardrails: toggle(work.guardrails, guard.id) })} /> : null}
                      <span>{guard.text}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
            {invalid ? <p className="dsc-prd-warn">The skill needs instructions and at least one source before you can save.</p> : null}
          </div>
        </article>

        <section className="dsc-wf-pane dsc-sk-try" aria-label="Try it">
          <p className="dsc-wf-pane-label">
            <b>Try it</b>
            <span>Pick a question to see the answer</span>
          </p>
          <div className="dsc-sk-try-inner">
            <div className="dsc-sk-chips" role="group" aria-label="Example questions">
              {spec.examples.map((item, at) => (
                <button key={item.ask} type="button" aria-pressed={asked === at} onClick={() => setAsked(at)}>
                  {item.ask}
                </button>
              ))}
            </div>
            <div className="dsc-sk-thread" aria-live="polite">
              <p className="dsc-fx-bubble is-ask">{example.ask}</p>
              <p className="dsc-fx-bubble is-reply">
                {example.reply}
                <small>{example.cite}</small>
              </p>
            </div>
            {dirty ? <p className="dsc-fx-note">Answers show the suggested skill. Save to apply your edits.</p> : null}
          </div>
        </section>
      </div>
    </div></div>,
    document.body,
  );
}

export function ConnectionView({
  spec,
  value,
  original,
  editable,
  onChange,
}: {
  spec: ConnectionSpec;
  value: string[];
  original: string[];
  editable: boolean;
  onChange: (next: string[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const adding = spec.scopes.filter((scope) => !scope.have && value.includes(scope.id));
  const changed = JSON.stringify([...value].sort()) !== JSON.stringify([...original].sort());

  return (
    <div className="dsc-fx">
      <div className="dsc-fx-card">
        <header className="dsc-fx-head">
          <span className="dsc-fx-icon is-connection" aria-hidden="true">
            ⇄
          </span>
          <div>
            <b>{spec.app}</b>
            <span>{spec.account}</span>
          </div>
          {editable ? (
            <TextButton variant="secondary" type="button" aria-expanded={editing} onClick={() => setEditing((on) => !on)}>
              {editing ? 'Done' : 'Edit permissions'}
            </TextButton>
          ) : null}
        </header>

        <div className="dsc-cx-link" aria-label="Connection">
          <span className="dsc-cx-end">Studio</span>
          <span className={`dsc-cx-wire${spec.status.ok ? '' : ' is-broken'}`}>
            <em>{spec.status.ok ? 'Connected' : spec.status.text}</em>
          </span>
          <span className="dsc-cx-end">{spec.app}</span>
        </div>
        <p className="dsc-fx-note is-fix">
          The fix: reconnect, and {adding.length ? `add ${adding.length} ${adding.length === 1 ? 'permission' : 'permissions'}` : 'keep the same permissions'}.
        </p>

        <div>
          <p className="dsc-fx-label">Permissions{changed ? ' · edited' : ''}</p>
          <ul className="dsc-cx-scopes">
            {spec.scopes.map((scope) => {
              const on = value.includes(scope.id);
              const state = scope.have ? (on ? 'keep' : 'drop') : on ? 'add' : 'off';
              return (
                <li key={scope.id} className={`is-${state}`}>
                  {editing ? (
                    <input
                      type="checkbox"
                      aria-label={scope.name}
                      checked={on}
                      onChange={() => onChange(on ? value.filter((id) => id !== scope.id) : [...value, scope.id])}
                    />
                  ) : (
                    <span className="dsc-cx-mark" aria-hidden="true">
                      {state === 'add' ? '+' : state === 'keep' ? '✓' : state === 'drop' ? '−' : ''}
                    </span>
                  )}
                  <span>
                    <b>{scope.name}</b>
                    <small>{scope.what}</small>
                  </span>
                  <em>{state === 'add' ? 'Added' : state === 'keep' ? 'Has it' : state === 'drop' ? 'Removed' : 'Not asked for'}</em>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="dsc-fx-chat">
        <p className="dsc-fx-label">What starts working</p>
        <ul className="dsc-fx-unlocks">
          {spec.unlocks.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="dsc-fx-note">Only the permissions above are asked for. Nothing else in {spec.app} changes.</p>
      </div>
    </div>
  );
}
