import { useState } from 'react';
import { StatusTag } from '../../../components/ui/StatusTag';
import { Link } from 'react-router-dom';
import { SliderPanel, TextButton } from '@freshworks/dew-components';
import {
  actionsFor, appFor, connectorTools, dispatchStudio, needOptionApps, skillsForNeed, useStudio, usersOfTool,
  workerById, workerPath, WORKER_SLUG, type Need, type SkillUse, type WorkerId,
} from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { Tabs } from '../../../components/ui';

const nm = (app: string) => app.replace(/^Freshservice (.+)$/, 'Freshservice · $1');
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** The tool rows this app actually exposes: what it can do, and which skills call each one. */
function ToolsIHave({ needId, uses }: { needId: Need['id']; uses: SkillUse[] }) {
  const tools = connectorTools(needId);
  if (!tools.length) return <p className="tl-note">No actions listed for this connector yet.</p>;
  return (
    <ul className="tl-caps">
      {tools.map((toolItem) => {
        const users = usersOfTool(uses, toolItem.name);
        return (
          <li key={toolItem.name} className="tl-cap">
            <div>
              <b>{toolItem.name}</b>
              <small>{users.length ? `Used by ${list(users.map((use) => use.skill.name))}` : 'Not used by any skill yet'}</small>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Every skill that calls this app, which of its tools it calls, and why. */
function PlacesUsed({ uses, worker, chosen, need, onNavigate }: { uses: SkillUse[]; worker?: WorkerId; chosen: string; need: Need; onNavigate: () => void }) {
  const byWorker = [...new Set(uses.map((use) => use.worker))];
  if (!uses.length) return <p className="tl-note">No skill uses it{worker ? ` in ${workerById(worker).name}` : ''} yet.</p>;
  return (
    <>
      {byWorker.map((id) => (
        <div key={id} className="tl-group">
          {!worker ? <p className="tl-who">{workerById(id).name}</p> : null}
          <ul className="tl-skills">
            {uses.filter((use) => use.worker === id).map((use) => (
              <li key={use.skill.id}>
                <Link to={`${workerPath(id, 'jobs')}/${use.job + 1}`} onClick={onNavigate}>
                  <AppMark app={chosen} />
                  <span>
                    <b>{use.skill.name}</b>
                    <small>{use.skill.tool?.action ? `${use.skill.tool.action}: ` : ''}{use.skill.does}</small>
                  </span>
                  <i aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="tl-note">Fills {need.name} for {uses.length} skill{uses.length === 1 ? '' : 's'}.</p>
    </>
  );
}

/** This app is the one filling the need: its own tools, and where they're used. */
function ConnectedApp({
  need, app, worker, uses, onChange, onClose,
}: { need: Need; app: string; worker?: WorkerId; uses: SkillUse[]; onChange: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<'have' | 'used'>('have');
  return (
    <div className="tl-app">
      <Tabs
        label={`${nm(app)} detail`}
        items={[{ id: 'have', label: 'Connectors I have' }, { id: 'used', label: "Places where they're used" }]}
        value={tab}
        onChange={(id) => setTab(id === 'used' ? 'used' : 'have')}
      />
      <div className="tl-app-pane">
        {tab === 'have' ? <ToolsIHave needId={need.id} uses={uses} /> : null}
        {tab === 'used' ? <PlacesUsed uses={uses} worker={worker} chosen={app} need={need} onNavigate={onClose} /> : null}
      </div>
      <TextButton variant="link" size="default" type="button" className="tl-app-exit" onClick={onChange}>
        Switch away from {nm(app)}
      </TextButton>
    </div>
  );
}

/** This one app, not yet filling the need: what connecting it does, and the button to do just that. */
function DisconnectedApp({
  need, app, uses, onConnect, onPickOther, otherCount,
}: { need: Need; app: string; uses: SkillUse[]; onConnect: () => void; onPickOther: () => void; otherCount: number }) {
  const option = need.options?.find((item) => item.app === app);
  return (
    <div className="tl-app">
      {/* Connect sits on the app's own card, so the thing being connected and the button are one piece. */}
      <div className="tl-inc">
        <AppMark app={app} />
        <span><b>{nm(app)}</b><small>{option?.note || need.meaning}</small></span>
        <TextButton variant="primary" size="mini" type="button" onClick={onConnect}>Connect</TextButton>
      </div>
      <p className="tl-note">
        Connecting it fills {need.name}: all {uses.length} skill{uses.length === 1 ? '' : 's'} below would use it right away.
      </p>
      {otherCount > 0 ? (
        <TextButton variant="link" size="default" type="button" className="tl-app-alt" onClick={onPickOther}>
          Choose a different app for {need.name.toLowerCase()}
        </TextButton>
      ) : null}
    </div>
  );
}

/**
 * The side sheet for one app. It always opens to that one app, never a list: connected shows its
 * own tools and where they're used; not connected shows a single "Connect" action for it. The
 * full switcher (every option for the need) is one tap away, not the default view.
 */
export function ToolSheet({ need, app, worker, onClose, onNote }: { need: Need; app: string; worker?: WorkerId; onClose: () => void; onNote: (text: string) => void }) {
  const state = useStudio();
  const chosen = appFor(state, need);
  const uses = skillsForNeed(need, worker);
  const options = need.options ?? [];
  const extra = need.options ? needOptionApps(state, need.id).filter((item) => !options.some((option) => option.app === item)) : [];
  const otherOptions = [...options.map((option) => option.app), ...extra].filter((item) => item !== app);
  const [picking, setPicking] = useState(false);

  const pick = (target: string) => {
    dispatchStudio({ type: 'choose', need: need.id, app: target });
    const served = skillsForNeed(need);
    const names = [...new Set(served.map((use) => workerById(use.worker).name))];
    onNote(`${target} now serves ${served.length} skill${served.length === 1 ? '' : 's'} in ${list(names)}.`);
    setPicking(false);
  };

  const connected = need.options ? chosen === app : true;

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`${nm(app)} connector`}>
        <SliderPanel.Content.Heading
          customHeader={(
            <div className="tl-sheet-head">
              <div className="tl-sheet-head-row">
                <AppMark app={app} />
                <h3>{nm(app)}</h3>
                <StatusTag variant={connected ? 'green' : 'yellow'}>{connected ? 'Connected' : 'Not connected'}</StatusTag>
              </div>
              <p>{need.options ? need.meaning : 'Included with Freshservice. Nothing to connect.'}</p>
            </div>
          )}
        />
        <SliderPanel.Content.Body className="tl-sheet-body">
          {picking ? (
            <section aria-labelledby="tl-pick">
              <h4 id="tl-pick">Pick a connector</h4>
              <ul className="tl-opts" role="radiogroup" aria-labelledby="tl-pick">
                {[...options, ...extra.map((item) => ({ app: item, recommended: false, note: '' }))].map((option) => {
                  const on = chosen === option.app;
                  return (
                    <li key={option.app}>
                      <button type="button" role="radio" aria-checked={on} className={`tl-opt${on ? ' is-on' : ''}`} onClick={() => pick(option.app)}>
                        <AppMark app={option.app} />
                        <span><b>{nm(option.app)}{option.recommended ? <em>Recommended</em> : null}</b>{option.note ? <small>{option.note}</small> : null}</span>
                        <i aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="tl-note">Whichever you pick, all {uses.length} skill{uses.length === 1 ? '' : 's'} use it. You can switch later; nothing else changes.</p>
              <TextButton variant="link" size="default" type="button" className="tl-change" onClick={() => setPicking(false)}>Cancel</TextButton>
            </section>
          ) : connected ? (
            need.options ? (
              <ConnectedApp need={need} app={app} worker={worker} uses={uses} onChange={() => setPicking(true)} onClose={onClose} />
            ) : (
              <>
                {actionsFor(uses).length ? (
                  <section aria-labelledby="tl-does">
                    <h4 id="tl-does">What the skills do with it</h4>
                    <ul className="tl-actions">{actionsFor(uses).map((action) => <li key={action}>{action}</li>)}</ul>
                  </section>
                ) : null}
                <section aria-labelledby="tl-uses">
                  <h4 id="tl-uses">Skills that use it · {uses.length}</h4>
                  {uses.length ? (
                    [...new Set(uses.map((use) => use.worker))].map((id) => (
                      <div key={id} className="tl-group">
                        {!worker ? <p className="tl-who">{workerById(id).name}</p> : null}
                        <ul className="tl-skills">
                          {uses.filter((use) => use.worker === id).map((use) => (
                            <li key={use.skill.id}>
                              <Link to={`${workerPath(id, 'jobs')}/${use.job + 1}`} onClick={onClose}>
                                <AppMark app={app} filled />
                                <span><b>{use.skill.name}</b><small>{use.jobName}</small></span>
                                <i aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  ) : <p className="tl-note">No skill uses it{worker ? ` in ${workerById(worker).name}` : ''}.</p>}
                </section>
              </>
            )
          ) : (
            <DisconnectedApp need={need} app={app} uses={uses} otherCount={otherOptions.length} onConnect={() => pick(app)} onPickOther={() => setPicking(true)} />
          )}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="tl-sheet-foot">
          <TextButton variant="primary" type="button" onClick={onClose}>Done</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

export { WORKER_SLUG };
