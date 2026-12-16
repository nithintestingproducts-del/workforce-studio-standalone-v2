import { useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { FullScreen } from './parts';
import type { ConnectionSpec, SkillSpec } from './types';

type SkillValue = { instructions: string; sources: string[]; guardrails: string[] };

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

function Bubbles({ ask, reply, cite }: { ask: string; reply: string; cite: string }) {
  return (
    <>
      <p className="imp-bubble is-ask">{ask}</p>
      <p className="imp-bubble is-reply">{reply}<small>{cite}</small></p>
    </>
  );
}

/** A skill fix: the card summarising it, and a full-screen reader (and editor) with a "try it" side. */
export function SkillCard({ spec, value, original, editable, onChange }: {
  spec: SkillSpec; value: SkillValue; original: SkillValue; editable: boolean; onChange: (v: SkillValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const example = spec.examples[0]!;
  const read = spec.sources.filter((s) => value.sources.includes(s.id));
  const edited = JSON.stringify(value) !== JSON.stringify(original);
  return (
    <>
      <div className="imp-skill">
        <div className="imp-fx-card">
          <header className="imp-fx-head">
            <span className="imp-fx-icon" aria-hidden="true">{'✦'}</span>
            <div><b>{spec.name}</b><span>New skill for {spec.worker}{edited ? ' · edited' : ''}</span></div>
          </header>
          <dl className="imp-facts">
            <div><dt>Starts when</dt><dd>Questions like {'“'}{spec.asks[0]}{'”'}</dd></div>
            <div><dt>Reads</dt><dd>{read.map((s) => s.name).join(' and ') || 'Nothing yet'}</dd></div>
            <div><dt>Limits</dt><dd>{spec.guardrails[0]!.text}{spec.guardrails.length > 1 ? ` · ${spec.guardrails.length - 1} more` : ''}</dd></div>
          </dl>
        </div>
        <div className="imp-sample" aria-label="Example answer"><Bubbles {...example} /></div>
      </div>
      <button type="button" className="imp-pill-btn" onClick={() => setOpen(true)}>{editable ? 'Read and edit the skill' : 'Read the skill'}</button>
      {open ? <SkillFull spec={spec} value={value} original={original} editable={editable} onClose={() => setOpen(false)} onSave={(v) => { onChange(v); setOpen(false); }} /> : null}
    </>
  );
}

function SkillFull({ spec, value, original, editable, onClose, onSave }: {
  spec: SkillSpec; value: SkillValue; original: SkillValue; editable: boolean; onClose: () => void; onSave: (v: SkillValue) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState(0);
  const dirty = JSON.stringify(draft) !== JSON.stringify(value);
  const fromSuggestion = JSON.stringify(draft) !== JSON.stringify(original);
  const invalid = !draft.instructions.trim() || !draft.sources.length;
  const example = spec.examples[pick]!;
  return (
    <FullScreen
      label={`${spec.name}: read the skill`}
      onClose={onClose}
      bar={(
        <>
          <div><b>{spec.name}</b><span>New skill for {spec.worker}. Read it, try it on the right, and edit it if something is off.</span></div>
          <div className="imp-full-tools">
            {editable && fromSuggestion ? <TextButton variant="secondary" size="mini" type="button" onClick={() => setDraft(original)}>Reset to suggestion</TextButton> : null}
            {editable ? <TextButton variant="secondary" size="mini" type="button" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>{editing ? 'Stop editing' : 'Edit'}</TextButton> : null}
            <TextButton variant="secondary" size="mini" type="button" onClick={onClose}>{editable && dirty ? 'Discard' : 'Close'}</TextButton>
            {editable ? <TextButton variant="primary" size="mini" type="button" disabled={!dirty || invalid} onClick={() => onSave(draft)}>Save changes</TextButton> : null}
          </div>
        </>
      )}
    >
      <article className="imp-doc" aria-label="The skill">
        <div className="imp-doc-in">
          <section>
            <h3>When it starts</h3>
            <p>When an employee asks {spec.worker} things like:</p>
            <ul className="imp-asks">{spec.asks.map((a) => <li key={a}>{'“'}{a}{'”'}</li>)}</ul>
          </section>
          <section>
            <h3>What it does</h3>
            {editing ? (
              <textarea className={`imp-textarea${draft.instructions !== original.instructions ? ' is-changed' : ''}`} rows={6} aria-label="What the skill does" value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} />
            ) : <p className="imp-prose">{draft.instructions}</p>}
          </section>
          <section>
            <h3>What it reads</h3>
            <ul className="imp-slist">
              {spec.sources.map((s) => {
                const on = draft.sources.includes(s.id);
                return (
                  <li key={s.id} className={on ? undefined : 'is-off'}>
                    {editing ? <input type="checkbox" aria-label={s.name} checked={on} onChange={() => setDraft({ ...draft, sources: toggle(draft.sources, s.id) })} /> : null}
                    <span><b>{s.name}</b><small>{s.kind} {'·'} {s.note}</small></span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section>
            <h3>Limits it keeps</h3>
            <ul className="imp-slist">
              {spec.guardrails.map((g) => {
                const on = draft.guardrails.includes(g.id);
                return (
                  <li key={g.id} className={on ? undefined : 'is-off'}>
                    {editing ? <input type="checkbox" aria-label={g.text} checked={on} onChange={() => setDraft({ ...draft, guardrails: toggle(draft.guardrails, g.id) })} /> : null}
                    <span>{g.text}</span>
                  </li>
                );
              })}
            </ul>
          </section>
          {invalid ? <p className="imp-warn">The skill needs instructions and at least one source before you can save.</p> : null}
        </div>
      </article>
      <section className="imp-pane imp-try" aria-label="Try it">
        <p className="imp-pane-label"><b>Try it</b><span>Pick a question to see the answer</span></p>
        <div className="imp-try-in">
          <div className="imp-chips" role="group" aria-label="Example questions">
            {spec.examples.map((e, i) => <button key={e.ask} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}>{e.ask}</button>)}
          </div>
          <div className="imp-thread" aria-live="polite"><Bubbles {...example} /></div>
          {dirty ? <p className="imp-note">Answers show the suggested skill. Save to apply your edits.</p> : null}
        </div>
      </section>
    </FullScreen>
  );
}

/** A connection fix: reconnect, and add the permissions the fix needs. */
export function ConnectionCard({ spec, value, original, editable, onChange }: {
  spec: ConnectionSpec; value: string[]; original: string[]; editable: boolean; onChange: (v: string[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const added = spec.scopes.filter((s) => !s.have && value.includes(s.id));
  const edited = JSON.stringify([...value].sort()) !== JSON.stringify([...original].sort());
  return (
    <div className="imp-conn">
      <div className="imp-fx-card">
        <header className="imp-fx-head">
          <span className="imp-fx-icon is-conn" aria-hidden="true">{'⇄'}</span>
          <div><b>{spec.app}</b><span>{spec.account}</span></div>
          {editable ? <TextButton variant="secondary" size="mini" type="button" aria-expanded={editing} onClick={() => setEditing((e) => !e)}>{editing ? 'Done' : 'Edit permissions'}</TextButton> : null}
        </header>
        <div className="imp-link" aria-label="Connection">
          <span className="imp-link-end">Studio</span>
          <span className={`imp-wire${spec.status.ok ? '' : ' is-broken'}`}><em>{spec.status.ok ? 'Connected' : spec.status.text}</em></span>
          <span className="imp-link-end">{spec.app}</span>
        </div>
        <p className="imp-note is-fix">The fix: reconnect, and {added.length ? `add ${added.length} ${added.length === 1 ? 'permission' : 'permissions'}` : 'keep the same permissions'}.</p>
        <div>
          <p className="imp-label">Permissions{edited ? ' · edited' : ''}</p>
          <ul className="imp-scopes">
            {spec.scopes.map((s) => {
              const on = value.includes(s.id);
              const state = s.have ? (on ? 'keep' : 'drop') : on ? 'add' : 'off';
              return (
                <li key={s.id} className={`is-${state}`}>
                  {editing ? (
                    <input type="checkbox" aria-label={s.name} checked={on} onChange={() => onChange(on ? value.filter((x) => x !== s.id) : [...value, s.id])} />
                  ) : <span className="imp-mark" aria-hidden="true">{state === 'add' ? '+' : state === 'keep' ? '✓' : state === 'drop' ? '−' : ''}</span>}
                  <span><b>{s.name}</b><small>{s.what}</small></span>
                  <em>{state === 'add' ? 'Added' : state === 'keep' ? 'Has it' : state === 'drop' ? 'Removed' : 'Not asked for'}</em>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="imp-unlocks">
        <p className="imp-label">What starts working</p>
        <ul>{spec.unlocks.map((u) => <li key={u}>{u}</li>)}</ul>
        <p className="imp-note">Only the permissions above are asked for. Nothing else in {spec.app} changes.</p>
      </div>
    </div>
  );
}
