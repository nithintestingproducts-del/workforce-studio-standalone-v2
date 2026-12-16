import { StickyFooter } from '../../../components/ui/StickyFooter';
import { Toast } from '../../../components/ui/Toast';
import { Segmented } from '../../../components/ui/Segmented';
import { Badge } from '../../../components/ui/Badge';
import { PageHeader } from '../../../components/ui/PageHeader';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon, TextButton, Toggle } from '@freshworks/dew-components';
import {
  AFTER_SENTENCE,
  BRIEF,
  CONF_OPTIONS,
  HISTORY,
  HOW,
  HOW_DETAIL,
  MSG_FIELDS,
  OPTIONS,
  SCENARIOS,
  SENSITIVITY,
  STRATEGIES,
  TIME_OPTIONS,
  behaviorDefaults,
  cloneHandoff,
  createHandoff,
  type AfterMode,
  type ConfMode,
  type DestKind,
  type HandoffState,
  type Method,
  type MsgKey,
  type OptKey,
  type RouteRow,
  type SensKey,
  type TimeMode,
} from './data';
import {
  afterItems,
  applyDestination,
  behaviorDirty,
  destinationItems,
  destValue,
  missingTopics,
  resolvePreview,
  routeCaption,
  type Preview,
} from './resolve';
import './handoff.css';

type ListKey = 'rows' | 'exc';
type Sheet = null | 'review' | 'msgs' | 'hist' | { kind: 'more'; list: ListKey; index: number };
type MenuItem = { id: string; label: string; group: string };

export default function HandoffPage() {
  const [state, setState] = useState(createHandoff);
  const [saved, setSaved] = useState(createHandoff);
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [testing, setTesting] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [draft, setDraft] = useState<RouteRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!menu) return undefined;
    const onDoc = (event: MouseEvent) => {
      const root = document.querySelector(`[data-menu="${menu}"]`);
      if (root && !root.contains(event.target as Node)) setMenu(null);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menu]);

  useEffect(() => {
    if (!sheet) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSheet();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sheet]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const preview = resolvePreview(state, SCENARIOS[state.sel]);
  const miss = missingTopics(state);
  const changeCount = Object.keys(changes).length;
  const dirtyBehavior = behaviorDirty(state);

  function note(key: string, text: string) {
    setChanges((current) => ({ ...current, [key]: text }));
  }

  function closeSheet() {
    setSheet(null);
    setDraft(null);
  }

  function openMore(list: ListKey, index: number) {
    setMenu(null);
    setDraft({ ...state[list][index] });
    setSheet({ kind: 'more', list, index });
  }

  function pickDestination(list: ListKey, index: number, value: string) {
    setMenu(null);
    if (value === '__more') {
      openMore(list, index);
      return;
    }
    const current = state[list][index];
    const next = applyDestination(current, value);
    setState((prev) => ({
      ...prev,
      [list]: prev[list].map((item, itemIndex) => (itemIndex === index ? next : item)),
    }));
    if (value === 'off') {
      note(`d:${current.id}`, `${current.cat}: turned off`);
      return;
    }
    const wasOff = current.on === false;
    const moved = current.target === next.target ? '' : `${current.target} to `;
    note(`d:${current.id}`, `${current.cat}: ${wasOff ? 'turned on, ' : ''}${moved}${next.target}`);
  }

  function saveMore() {
    if (!draft || !sheet || sheet === 'review' || sheet === 'msgs' || sheet === 'hist') return;
    const original = state[sheet.list][sheet.index];
    setState((prev) => ({
      ...prev,
      [sheet.list]: prev[sheet.list].map((item, index) => (index === sheet.index ? draft : item)),
    }));
    const parts: string[] = [];
    if (original.method !== draft.method) parts.push(`${HOW[original.method]} to ${HOW[draft.method]}`);
    if (original.backup !== draft.backup) parts.push(`backup is ${draft.backup}`);
    if (original.strategy !== draft.strategy) parts.push(`choose by ${draft.strategy}`);
    closeSheet();
    if (parts.length) note(`d:${draft.id}:opts`, `${draft.cat}: ${parts.join(', ')}`);
  }

  function setSensitivity(id: SensKey) {
    setState((prev) => ({ ...prev, sens: id }));
    const label = SENSITIVITY.find((item) => item.id === id)?.label ?? id;
    note('sens', `Workers hand off: ${label}`);
  }

  function toggleOption(id: OptKey) {
    const next = !state.opts[id];
    setState((prev) => ({ ...prev, opts: { ...prev.opts, [id]: next } }));
    setChanges((current) => {
      const copy = { ...current };
      if (next) delete copy[`o:${id}`];
      else copy[`o:${id}`] = `${OPTIONS.find((item) => item.id === id)?.name ?? id}: off`;
      return copy;
    });
  }

  function setWait(index: 0 | 1, value: number) {
    const lad: [number, number] = [state.lad[0], state.lad[1]];
    lad[index] = value;
    setState((prev) => ({ ...prev, lad }));
    note('lad', `Waiting times: ${lad[0]} and ${lad[1]} minutes`);
  }

  function setAfter(id: Exclude<AfterMode, 'same'>) {
    setState((prev) => ({
      ...prev,
      afterAll: id,
      rows: prev.rows.map((item) => (item.after === 'same' ? item : { ...item, after: id })),
      exc: prev.exc.map((item) => (item.after === 'same' || item.lock ? item : { ...item, after: id })),
    }));
    note('after', `Outside business hours: ${AFTER_SENTENCE[id]}`);
  }

  function resetBehavior() {
    const defaults = behaviorDefaults();
    setState((prev) => ({
      ...prev,
      sens: defaults.sens,
      lad: [defaults.lad[0], defaults.lad[1]],
      afterAll: defaults.afterAll,
      opts: { ...defaults.opts },
      rows: prev.rows.map((item) => (item.after === 'same' ? item : { ...item, after: defaults.afterAll })),
    }));
    setChanges((current) => {
      const copy = { ...current };
      Object.keys(copy).forEach((key) => {
        if (key === 'sens' || key === 'lad' || key === 'after' || key.startsWith('o:')) delete copy[key];
      });
      return copy;
    });
    setToast('Behavior reset to defaults');
  }

  function setConfidential(id: ConfMode) {
    setState((prev) => ({ ...prev, conf: id }));
    const label = id === 'summary' ? 'summary only' : id === 'named' ? 'named person only' : 'same as other cases';
    note('conf', `Confidential cases: ${label}`);
  }

  function setMessage(id: MsgKey, value: string) {
    setState((prev) => ({ ...prev, msgs: { ...prev.msgs, [id]: value } }));
    note('msgs', 'Requester messages edited');
  }

  function publish() {
    setSaved(cloneHandoff(state));
    setChanges({});
    closeSheet();
    setToast('Published. Live for all workers.');
  }

  function discard() {
    setState(cloneHandoff(saved));
    setChanges({});
    closeSheet();
    setToast('Changes discarded');
  }

  const sensitivity = SENSITIVITY.find((item) => item.id === state.sens) ?? SENSITIVITY[1];

  return (
    <article className="ho">
      <div className="ho-stage">
        <div className="ho-main">
          <PageHeader
            eyebrow="All workers"
            title="Handoff"
            lede="When a worker can’t finish something, it passes it to a person. Choose who, and Studio does the rest for every worker."
            actions={
              <Badge tone={miss ? 'warning' : 'success'} dot>
                {miss ? `${miss} topic${miss === 1 ? '' : 's'} need attention` : `Ready · ${state.rows.length} topics covered`}
              </Badge>
            }
          />

          <section className={`ho-section${testing ? ' is-testing' : ''}`} aria-labelledby="ho-who">
            <div className="ho-section-head">
              <div>
                <h2 id="ho-who">Who gets it</h2>
                <p>Anything you see here can be changed in place.</p>
              </div>
              <TextButton
                variant={testing ? 'secondary' : 'primary'}
                size="mini"
                type="button"
                aria-pressed={testing}
                onClick={() => setTesting((open) => !open)}
              >
                {testing ? 'Close test' : 'Test'}
              </TextButton>
            </div>
            <div className="ho-who">
            <div className="ui-card is-raised pad-none">
              <p className="ho-group">By topic</p>
              {state.rows.map((row, index) => (
                <RouteLine
                  key={row.id}
                  row={row}
                  menuId={`row-${row.id}`}
                  menu={menu}
                  setMenu={setMenu}
                  allowOff={false}
                  onPick={(value) => pickDestination('rows', index, value)}
                  onMore={() => openMore('rows', index)}
                />
              ))}
              <p className="ho-group">Special cases, checked first</p>
              {state.exc.map((row, index) => (
                <RouteLine
                  key={row.id}
                  row={row}
                  menuId={`exc-${row.id}`}
                  menu={menu}
                  setMenu={setMenu}
                  allowOff={!row.lock}
                  onPick={(value) => pickDestination('exc', index, value)}
                  onMore={() => openMore('exc', index)}
                />
              ))}
            </div>
            {testing ? (
              <TryIt
                state={state}
                preview={preview}
                menu={menu}
                setMenu={setMenu}
                onSelect={(index) => setState((prev) => ({ ...prev, sel: index }))}
                onTime={(id) => setState((prev) => ({ ...prev, time: id }))}
                onClose={() => setTesting(false)}
              />
            ) : null}
            </div>
          </section>

          <section className="ho-section" aria-labelledby="ho-how">
            <div className="ho-section-head">
              <div>
                <h2 id="ho-how">How it behaves</h2>
                <p>Everything here is already set to a sensible default. Change only what you need.</p>
              </div>
            </div>
            <h3>When workers hand off</h3>
            <p className="ho-sub">How readily should workers stop and ask a person?</p>
            <div className="ui-card is-raised pad-none ho-pad">
              <Segmented
                fill
                label="How readily workers hand off"
                value={state.sens}
                onChange={(id) => setSensitivity(id as (typeof SENSITIVITY)[number]['id'])}
                options={SENSITIVITY.map((item) => ({ id: item.id, label: item.label }))}
              />
              <p className="ho-note">{sensitivity.detail}</p>
              <p className="ho-note">Always, regardless of this setting: someone asks for a person, an action needs approval, or the priority is Critical or High.</p>
              {OPTIONS.map((option) => (
                <div key={option.id}>
                  {option.group ? <p className="ho-kicker">{option.group}</p> : null}
                  <div className="ho-toggle">
                    <div>
                      <b>{option.name}</b>
                      <span>{option.detail}</span>
                    </div>
                    <Toggle checked={state.opts[option.id]} aria-label={option.name} onChange={() => toggleOption(option.id)} />
                  </div>
                </div>
              ))}
            </div>

            <h3>When no one is there</h3>
            <p className="ho-sub">Nothing is ever dropped.</p>
            <div className="ui-card is-raised pad-none ho-sent">
              <div className="ho-sent-text">
                If nobody picks it up within{' '}
                <input type="number" min={5} max={240} value={state.lad[0]} aria-label="Minutes before the backup" onChange={(event) => setWait(0, Number(event.target.value))} />{' '}
                minutes, it goes to the topic's backup. After{' '}
                <input type="number" min={10} max={480} value={state.lad[1]} aria-label="Minutes before the default team" onChange={(event) => setWait(1, Number(event.target.value))} />{' '}
                minutes it goes to the default team and the requester is told. Outside business hours,{' '}
                <MenuButton
                  menuId="after"
                  menu={menu}
                  setMenu={setMenu}
                  label={AFTER_SENTENCE[state.afterAll]}
                  selectedId={state.afterAll}
                  items={afterItems()}
                  width={370}
                  menuLabel="Outside business hours"
                  onSelect={(id) => {
                    setMenu(null);
                    setAfter(id as Exclude<AfterMode, 'same'>);
                  }}
                />
                .
              </div>
            </div>
            {dirtyBehavior ? (
              <p className="ho-links">
                <button type="button" onClick={resetBehavior}>Reset to defaults</button>
              </p>
            ) : null}
            <p className="ho-links">
              Messages to requesters are written for you.{' '}
              <button type="button" onClick={() => setSheet('msgs')}>Edit wording</button>
              {' · '}
              <button type="button" onClick={() => setSheet('hist')}>Change history</button>
            </p>
          </section>
        </div>
      </div>

      {changeCount ? (
        <StickyFooter label="Publish changes" note={`${changeCount} change${changeCount === 1 ? '' : 's'} not published`}>
          <TextButton variant="primary" type="button" onClick={publish}>Publish</TextButton>
          <TextButton variant="secondary" type="button" onClick={() => setSheet('review')}>Review</TextButton>
          <TextButton variant="secondary" type="button" onClick={discard}>Discard</TextButton>
        </StickyFooter>
      ) : null}

      {sheet ? (
        <div className="ho-scrim" onMouseDown={closeSheet}>
          <div className="ho-sheet" role="dialog" aria-modal="true" aria-labelledby="ho-sheet-title" onMouseDown={(event) => event.stopPropagation()}>
            {sheet === 'review' ? (
              <>
                <h3 id="ho-sheet-title">Review changes</h3>
                <p className="ho-sub">These go live for every worker when you publish.</p>
                {Object.values(changes).map((text) => (
                  <p key={text} className="ho-change">{text}</p>
                ))}
                <div className="ho-acts">
                  <button type="button" onClick={closeSheet}>Keep editing</button>
                  <button type="button" className="is-primary" onClick={publish}>Publish</button>
                </div>
              </>
            ) : null}
            {sheet === 'msgs' ? (
              <>
                <h3 id="ho-sheet-title">Messages to requesters</h3>
                <p className="ho-sub">Use {'{who}'} for the destination and {'{eta}'} for the timing.</p>
                {MSG_FIELDS.map((field) => (
                  <label key={field.id} className="ho-field">
                    <span>{field.label}</span>
                    <textarea value={state.msgs[field.id]} onChange={(event) => setMessage(field.id, event.target.value)} />
                  </label>
                ))}
                <div className="ho-acts">
                  <button type="button" className="is-primary" onClick={closeSheet}>Done</button>
                </div>
              </>
            ) : null}
            {sheet === 'hist' ? (
              <>
                <h3 id="ho-sheet-title">Change history</h3>
                <p className="ho-sub">Every change is saved and can be restored.</p>
                {HISTORY.map((item) => (
                  <p key={item.what} className="ho-change">
                    <b>{item.what}</b>
                    <span>{item.who} · {item.when}</span>
                  </p>
                ))}
                <div className="ho-acts">
                  <button type="button" className="is-primary" onClick={closeSheet}>Done</button>
                </div>
              </>
            ) : null}
            {sheet !== 'review' && sheet !== 'msgs' && sheet !== 'hist' && draft ? (
              <>
                <h3 id="ho-sheet-title">{draft.cat}</h3>
                <p className="ho-sub">{draft.desc}</p>
                <div className="ho-field">
                  <span>How</span>
                  <Segmented
                    fill
                    label="How it is handed off"
                    value={draft.method}
                    onChange={(id) => setDraft({ ...draft, method: id as Method })}
                    options={(Object.keys(HOW) as Method[]).map((id) => ({ id, label: HOW[id] }))}
                  />
                  <p className="ho-note">{HOW_DETAIL[draft.method]}</p>
                </div>
                <div className="ho-field">
                  <span>If they don't respond, try</span>
                  <MenuButton
                    menuId="backup"
                    menu={menu}
                    setMenu={setMenu}
                    label={draft.backup}
                    selectedId={destValue(draft.bt, draft.backup)}
                    items={destinationItems(false)}
                    width={420}
                    block
                    menuLabel="Backup destination"
                    onSelect={(id) => {
                      setMenu(null);
                      const split = id.indexOf('|');
                      setDraft({ ...draft, bt: id.slice(0, split) as DestKind, backup: id.slice(split + 1) });
                    }}
                  />
                </div>
                {draft.tt === 'group' || draft.tt === 'skill' ? (
                  <div className="ho-field">
                    <span>Within the team, choose by</span>
                    <MenuButton
                      menuId="strategy"
                      menu={menu}
                      setMenu={setMenu}
                      label={draft.strategy || STRATEGIES[0]}
                      selectedId={draft.strategy || STRATEGIES[0]}
                      items={STRATEGIES.map((item) => ({ id: item, label: item, group: '' }))}
                      width={420}
                      block
                      menuLabel="How to choose within the team"
                      onSelect={(id) => {
                        setMenu(null);
                        setDraft({ ...draft, strategy: id });
                      }}
                    />
                  </div>
                ) : null}
                {draft.conf ? (
                  <div className="ho-field">
                    <span>Who can read the conversation</span>
                    <MenuButton
                      menuId="conf"
                      menu={menu}
                      setMenu={setMenu}
                      label={CONF_OPTIONS.find((item) => item.id === state.conf)?.label ?? ''}
                      selectedId={state.conf}
                      items={CONF_OPTIONS.map((item) => ({ id: item.id, label: item.label, group: '' }))}
                      width={420}
                      block
                      menuLabel="Who can read the conversation"
                      onSelect={(id) => {
                        setMenu(null);
                        setConfidential(id as ConfMode);
                      }}
                    />
                  </div>
                ) : null}
                <div className="ho-acts">
                  <button type="button" onClick={closeSheet}>Cancel</button>
                  <button type="button" className="is-primary" onClick={saveMore}>Done</button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      <Toast message={toast} />
    </article>
  );
}

function RouteLine({
  row,
  menuId,
  menu,
  setMenu,
  allowOff,
  onPick,
  onMore,
}: {
  row: RouteRow;
  menuId: string;
  menu: string | null;
  setMenu: (id: string | null) => void;
  allowOff: boolean;
  onPick: (value: string) => void;
  onMore: () => void;
}) {
  const off = row.on === false;
  const caption = routeCaption(row);
  return (
    <div className="ho-row">
      <div className="ho-copy">
        <b>
          {row.cat}
          {row.lock ? <span className="ho-lock">Always on</span> : null}
        </b>
        <span>{row.desc}</span>
      </div>
      <div className="ho-value">
        <MenuButton
          menuId={menuId}
          menu={menu}
          setMenu={setMenu}
          label={off ? 'Off' : row.target}
          selectedId={off ? 'off' : destValue(row.tt, row.target)}
          items={destinationItems(allowOff)}
          width={240}
          muted={off}
          menuLabel={`Who gets ${row.cat}`}
          footer={{ label: 'More options…', onClick: onMore }}
          onSelect={onPick}
        />
        {caption ? <small>{caption}</small> : null}
      </div>
    </div>
  );
}

function MenuButton({
  menuId,
  menu,
  setMenu,
  label,
  selectedId,
  items,
  width,
  muted,
  block,
  menuLabel,
  footer,
  onSelect,
}: {
  menuId: string;
  menu: string | null;
  setMenu: (id: string | null) => void;
  label: string;
  selectedId: string;
  items: MenuItem[];
  width: number;
  muted?: boolean;
  block?: boolean;
  menuLabel: string;
  footer?: { label: string; onClick: () => void };
  onSelect: (id: string) => void;
}) {
  const open = menu === menuId;
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState(false);

  useLayoutEffect(() => {
    if (!open || !rootRef.current || !listRef.current) return;
    const trigger = rootRef.current.getBoundingClientRect();
    const below = window.innerHeight - trigger.bottom;
    setFlip(below < 280 && trigger.top > below);
  }, [open]);

  let lastGroup = '';
  return (
    <div className={`ho-menu${block ? ' is-block' : ''}`} data-menu={menuId} ref={rootRef} style={{ width }}>
      <button
        type="button"
        className={muted ? 'is-off' : ''}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setMenu(open ? null : menuId)}
      >
        <span>{label}</span>
        <Icon name="ChevronDown" size="sm" />
      </button>
      {open ? (
        <div className={`ho-list${flip ? ' is-up' : ''}`} ref={listRef} role="listbox" aria-label={menuLabel}>
          {items.map((item) => {
            const heading = item.group && item.group !== lastGroup ? item.group : '';
            if (item.group) lastGroup = item.group;
            return (
              <div key={item.id}>
                {heading ? <p>{heading}</p> : null}
                <button type="button" role="option" aria-selected={item.id === selectedId} onClick={() => onSelect(item.id)}>
                  {item.label}
                </button>
              </div>
            );
          })}
          {footer ? (
            <button type="button" className="is-more" onClick={footer.onClick}>
              {footer.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TryIt({
  state,
  preview,
  menu,
  setMenu,
  onSelect,
  onTime,
  onClose,
}: {
  state: HandoffState;
  preview: Preview;
  menu: string | null;
  setMenu: (id: string | null) => void;
  onSelect: (index: number) => void;
  onTime: (id: TimeMode) => void;
  onClose: () => void;
}) {
  const scenario = SCENARIOS[state.sel];
  const [decided, setDecided] = useState(false);
  const confLabel = state.conf === 'summary' ? 'transcript hidden from the team' : state.conf === 'named' ? 'named person only' : 'visible as usual';

  return (
    <aside className="ho-try" aria-label="Try it">
      <div className="ho-try-fit">
        <div className="ho-try-top">
          <p>Try it</p>
          <button type="button" onClick={onClose}>Close</button>
        </div>
        <div className="ho-try-card">
          <MenuButton
            menuId="scenario"
            menu={menu}
            setMenu={setMenu}
            label={scenario.text}
            selectedId={String(state.sel)}
            items={SCENARIOS.map((item, index) => ({ id: String(index), label: item.text, group: '' }))}
            width={268}
            menuLabel="Example request"
            onSelect={(id) => {
              setMenu(null);
              onSelect(Number(id));
              setDecided(false);
            }}
          />
          <Segmented
            fill
            label="When this happens"
            value={state.time}
            onChange={(id) => onTime(id as typeof state.time)}
            options={TIME_OPTIONS.map((item) => ({ id: item.id, label: item.label }))}
          />
          {preview.kind === 'none' ? (
            <p className="ho-result">
              No handoff
              <small>The worker can finish this by itself under its current authority.</small>
            </p>
          ) : null}
          {preview.kind === 'off' ? (
            <p className="ho-result">
              Would carry on
              <small>"{preview.name}" is turned off, so the worker wouldn't stop here.</small>
            </p>
          ) : null}
          {preview.kind === 'go' ? (
            <>
              <p className="ho-result">
                {preview.who}
                <small>{preview.how} · because {preview.because}</small>
              </p>
              {preview.note ? <span className="ho-pill">{preview.note}</span> : null}
              {preview.vipOff ? <span className="ho-pill">VIP routing is off</span> : null}
              {preview.confidential ? <span className="ho-pill">Confidential · {confLabel}</span> : null}
              <p className="ho-kicker">Requester sees</p>
              <p className="ho-bubble">{preview.message}</p>
              <p className="ho-kicker">They receive</p>
              <div className="ho-brief">
                {BRIEF.map((line) => (
                  <p key={line.label}><b>{line.label}.</b> {line.text}</p>
                ))}
              </div>
              <button type="button" className="ho-decided" aria-expanded={decided} onClick={() => setDecided((open) => !open)}>
                How this was decided
              </button>
              {decided ? (
                <p className="ho-decided-body">
                  Matched: {preview.via}
                  <br />
                  If not picked up: backup <b>{preview.backup}</b> after {preview.wait[0]} min, default team after {preview.wait[1]} min.
                  {preview.handback ? <><br />They can hand it back to the worker with a note.</> : null}
                  {preview.curate ? <><br />The Knowledge Curator will draft an article from the fix.</> : null}
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
