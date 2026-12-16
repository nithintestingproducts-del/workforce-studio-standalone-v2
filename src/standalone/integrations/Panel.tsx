import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IconButton, Menu, Search, SliderPanel, Tag, TextButton, TextField, Toggle } from '@freshworks/dew-components';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import { Segmented } from '../../components/ui/Segmented';
import { Tabs } from '../../components/ui/Tabs';
import { helpdeskById, user } from '../data';
import { setupStore } from '../store';
import { DIGIT_NAME, skillCount, toolTotal, toolsOf, type DigitKey, type Integration } from './data';
import { HELP_CENTER_COUNT, integrationStore, isConnected, toolMode, useIntegrations, type ToolMode } from './store';

type Tab = 'overview' | 'tools' | 'skills';

function useHelpdeskName() {
  const setup = useSyncExternalStore(setupStore.subscribe, setupStore.get, setupStore.get);
  return setup.helpdesk ? helpdeskById(setup.helpdesk).name : null;
}
type Phase = 'idle' | 'waiting' | 'success';

const MODES = [{ id: 'on', label: 'On' }, { id: 'ask', label: 'Ask first' }, { id: 'off', label: 'Off' }];

function Overview({ app }: { app: Integration }) {
  const { status } = useIntegrations();
  const [useForAnswers, setUseForAnswers] = useState(true);
  const [hidePersonal, setHidePersonal] = useState(true);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => { if (!syncing) return; const t = setTimeout(() => setSyncing(false), 1600); return () => clearTimeout(t); }, [syncing]);
  const st = status(app.id);
  const tools = toolsOf(app);
  const writes = tools.filter((t) => t.write);
  const reads = tools.filter((t) => !t.write);
  const syncs = app.group === 'knowledge' || app.group === 'helpdesk';
  const count = app.id === 'helpcenter' ? HELP_CENTER_COUNT : app.count;
  const unit = app.unit ?? 'articles';
  return (
    <div className="ia-sec-stack">
      <section className="ia-sec">
        <h4>About</h4>
        <p>{app.aboutLong ?? `${app.about} Connected, Digits can use it within the permissions you grant.`}</p>
      </section>
      {app.host ? (
        <section className="ia-sec">
          <h4>Connection</h4>
          <ul className="ia-facts">
            <li>Signed in as admin@{app.host.replace(/^[^@]*@/, '')}</li>
            <li>Approved by {user.name} on 15 Dec 2026</li>
            <li>Access: {writes.length ? 'Read and write' : 'Read only'}</li>
          </ul>
        </section>
      ) : null}
      {st === 'attention' ? <p className="ia-warn">Sign-in expired 2 hours ago. Ticket Resolver still reads tickets, but 4 password resets went to people.</p> : null}
      <section className="ia-sec">
        <h4>What Digits can do in {app.name}</h4>
        <p>{[...reads.map((t) => t.name), ...writes.map((t) => `${t.name} (write)`)].join(' · ')}</p>
        <p className="ia-muted">Digits can only do what this account can do in {app.name}. Write tools ask first until you change them.</p>
        {Object.keys(app.skills).length ? <p className="ia-muted">Mapped to skills automatically when you connected {app.name}. Change it any time on the Skills tab.</p> : null}
      </section>
      {syncs ? (
        <section className="ia-sec">
          <div className="ia-sec-head">
            <h4>Sync</h4>
            <TextButton variant="secondary" size="mini" type="button" loading={syncing} onClick={() => setSyncing(true)}>Sync now</TextButton>
          </div>
          <p>{syncing ? `Syncing… 18 of ${count ?? 42} ${unit}` : `Synced 12 min ago${count ? ` · ${count} ${unit}` : ''} · Next sync in 48 min`}</p>
          {app.group === 'knowledge' ? (
            <>
              <Toggle checked={useForAnswers} onChange={setUseForAnswers} label="Use for answers" subtext="Turn off to stop Digits answering from this source without disconnecting." />
              {app.id !== 'helpcenter' ? <p className="ia-muted">3 of 8 folders selected. Restricted folders are used as internal context only. They are never shown to employees.</p> : null}
              {app.id === 'helpcenter' || app.id === 'confluence' ? <p className="ia-muted">Kept current by Knowledge Curator</p> : null}
            </>
          ) : (
            <Toggle checked={hidePersonal} onChange={setHidePersonal} label="Hide personal details in past tickets" subtext={`Digits reply as ${user.org} IT.`} />
          )}
        </section>
      ) : null}
    </div>
  );
}

function Tools({ app }: { app: Integration }) {
  const { s } = useIntegrations();
  const [query, setQuery] = useState('');
  const tools = toolsOf(app);
  const total = toolTotal(app);
  const shown = tools.filter((t) => `${t.name} ${t.about}`.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = [
    { label: 'Read', items: shown.filter((t) => !t.write) },
    { label: 'Write', items: shown.filter((t) => t.write) },
  ].filter((g) => g.items.length);
  const usedBy = (tool: string) => Object.values(app.skills).flat().filter((skill) => skill.toLowerCase().includes(tool.toLowerCase().split(' ')[0]!)).length || 1;
  return (
    <div className="ia-sec-stack">
      <div className="ia-tools-bar">
        <b>{total} available</b>
        <Search aria-label="Search tools" placeholder="Search" value={query} onValueChange={setQuery} />
      </div>
      <p className="ia-muted">Everything {app.name} can do. Each Digit chooses which of these it uses. Read tools are On. Write tools ask first.</p>
      {groups.length ? groups.map((g) => (
        <section key={g.label} className="ia-tool-group">
          <h4>{g.label} ({g.items.length})</h4>
          <ul>
            {g.items.map((t) => (
              <li key={t.name} className="ia-tool">
                <span className="ia-tool-copy"><b>{t.name}</b><small>{t.about} Used by {usedBy(t.name)} {usedBy(t.name) === 1 ? 'skill' : 'skills'}.</small></span>
                <Segmented size="mini" label={`${t.name} access`} value={toolMode(s, app.id, t.name, t.write)} onChange={(v) => integrationStore.setTool(app.id, t.name, v as ToolMode)} options={MODES} />
              </li>
            ))}
          </ul>
        </section>
      )) : <p className="ia-muted">{query.trim() ? `No tools match “${query.trim()}”.` : `No tools yet. Connect ${app.name} to see what Digits can do.`}</p>}
      {total > tools.length && !query.trim() ? <p className="ia-muted">Showing {tools.length} of {total}. Example tools.</p> : null}
    </div>
  );
}

function Skills({ app, onNote }: { app: Integration; onNote: (m: string) => void }) {
  const { s } = useIntegrations();
  const entries = Object.entries(app.skills) as [DigitKey, string[]][];
  const { skills, digits } = skillCount(app);
  const tools = toolsOf(app);
  if (!entries.length) return <p className="ia-muted">No skill uses it yet. Skills pick up the tools you choose.</p>;
  return (
    <div className="ia-sec-stack">
      <p><b>{skills} skills in {digits} {digits === 1 ? 'Digit' : 'Digits'}</b></p>
      {entries.map(([d, list]) => {
        const edited = Boolean(s.edited[`${app.id}:${d}`]);
        return (
          <section key={d} className="ia-tool-group">
            <div className="ia-sec-head">
              <h4>{DIGIT_NAME[d]} · {Math.min(list.length + 1, tools.length)} of {toolTotal(app)} tools</h4>
              {edited
                ? <button type="button" className="sa-link" onClick={() => { integrationStore.setEdited(app.id, d, false); onNote(`${DIGIT_NAME[d]}'s tools updated.`); }}>Reset to automatic</button>
                : <TextButton variant="secondary" size="mini" type="button" onClick={() => { integrationStore.setEdited(app.id, d, true); onNote(`${DIGIT_NAME[d]}'s tools updated.`); }}>Edit mapping</TextButton>}
            </div>
            <ul>
              {list.map((skill) => (
                <li key={skill} className="ia-tool">
                  <span className="ia-tool-copy"><b>{skill}</b><small>Uses {tools.find((t) => t.name === skill)?.name ?? tools[0]?.name} · {d === 'wc' ? 'Answer employees' : 'Resolve tickets'}</small></span>
                  <Tag variant={edited ? 'blue' : 'normal'}>{edited ? 'Edited' : 'Auto'}</Tag>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** Not connected yet: the connect flow, in the same panel. Sign in (OAuth) or a domain and API key. */
function Connect({ app, blockedBy, onConnected, onCancel }: { app: Integration; blockedBy: string | null; onConnected: () => void; onCancel: () => void }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [domain, setDomain] = useState('acme');
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const hd = useHelpdeskName();
  const tools = toolsOf(app);
  const { skills, digits } = skillCount(app);
  const can = [...tools.filter((t) => !t.write).map((t) => t.name.toLowerCase()), ...tools.filter((t) => t.write).map((t) => `${t.name.toLowerCase()} (asks first)`)];

  if (app.flow === 'custom') {
    const st = integrationStore.get().status[app.id];
    const line = st === 'review' ? "Sent to IT security on 14 Dec. Digits can't use it yet." : st === 'fix' ? 'IT security asked for a change: limit it to read-only tools.' : st === 'blocked' ? 'Your security team blocked this server.' : 'Approved by IT security on 12 Dec.';
    return <div className="ia-sec-stack"><p>{line}</p><p className="ia-muted">{app.custom?.host} · Added by {app.custom?.addedBy} · {app.custom?.tools} tools</p></div>;
  }
  if (app.flow === 'auto') {
    if (!hd) return <div className="ia-sec-stack"><p>Connect a helpdesk first. {app.id === 'helpcenter' ? 'Its Help Center comes in from there.' : 'The portal is part of it.'}</p></div>;
    return (
      <div className="ia-sec-stack">
        <p>{app.id === 'helpcenter' ? `We found ${HELP_CENTER_COUNT} articles in ${hd}. Let your Digits read them? Studio cannot edit or publish anything.` : `Put Employee Concierge in ${hd}'s employee portal.`}</p>
        <div className="ia-actions"><TextButton variant="primary" type="button" onClick={onConnected}>{app.id === 'helpcenter' ? 'Allow and connect' : 'Turn on'}</TextButton></div>
      </div>
    );
  }
  if (app.flow === 'request') {
    return <div className="ia-sec-stack"><p>We connect this one with you. Tell us your instance and we'll set it up together.</p></div>;
  }
  if (blockedBy) return <div className="ia-sec-stack"><p>Disconnect {blockedBy} to connect another helpdesk.</p></div>;
  if (phase === 'success') {
    return (
      <div className="ia-sec-stack">
        <p className="ia-ok">Connected to {app.flow === 'apikey' ? `${domain}.freshservice.com` : app.host}. {skills ? `${skills} skills in ${digits} ${digits === 1 ? 'Digit' : 'Digits'} now use it.` : ''}</p>
      </div>
    );
  }
  if (app.flow === 'apikey') {
    const save = () => {
      if (key.trim().length < 8) { setError(`That key didn't work. Check it's an admin key for ${domain}.freshservice.com, then try again.`); return; }
      setError(null);
      setPhase('waiting');
      timer.current = setTimeout(() => { setPhase('success'); onConnected(); }, 900);
    };
    return (
      <div className="ia-sec-stack">
        <TextField label={`${app.name} domain`} helpText=".freshservice.com" value={domain} onChange={(v) => setDomain(String(v ?? ''))} />
        <TextField label="API key" type="password" helpText="Use an admin's key. Keys go into this secure form, never into chat." hasError={Boolean(error)} errorMessage={error ?? undefined} value={key} onChange={(v) => setKey(String(v ?? ''))} />
        <p className="ia-muted">Digits only read. Changes need your approval.</p>
        <div className="ia-actions"><TextButton variant="primary" type="button" loading={phase === 'waiting'} onClick={save}>Save securely</TextButton></div>
      </div>
    );
  }
  return (
    <div className="ia-sec-stack">
      <p>You'll sign in to {app.name} and approve access. Digits never see your password.</p>
      <section className="ia-sec">
        <h4>Digits will be able to</h4>
        <ul className="ia-facts">{can.slice(0, 5).map((c) => <li key={c}>{c}</li>)}</ul>
      </section>
      <p className="ia-muted">Digits only read. Changes need your approval.</p>
      {phase === 'waiting' ? (
        <div className="ia-wait" role="status">
          <p>Waiting for {app.name}. Finish signing in in the window that opened.</p>
          <TextButton variant="secondary" size="mini" type="button" onClick={() => { clearTimeout(timer.current); setPhase('idle'); onCancel(); }}>Cancel</TextButton>
        </div>
      ) : (
        <div className="ia-actions">
          <TextButton variant="primary" type="button" onClick={() => { setPhase('waiting'); timer.current = setTimeout(() => { setPhase('success'); onConnected(); }, 1600); }}>Sign in to {app.name}</TextButton>
        </div>
      )}
    </div>
  );
}

/** The right-side panel over a dimmed page, as Studio's Connectors page does it: Overview, Tools and Skills, the same on every integration. */
export function IntegrationPanel({ app, blockedBy, onClose, onDisconnect, onNote }: {
  app: Integration;
  blockedBy: string | null;
  onClose: () => void;
  onDisconnect: () => void;
  onNote: (message: string) => void;
}) {
  const { status } = useIntegrations();
  const st = status(app.id);
  const connected = isConnected(st);
  const [tab, setTab] = useState<Tab>('overview');
  const [justConnected, setJustConnected] = useState(false);
  const { skills } = skillCount(app);
  const badge = st === 'attention' ? <Tag variant="yellow">Needs attention</Tag> : connected ? <Tag variant="green">Connected</Tag> : <Tag variant="normal">Not connected</Tag>;
  const connect = () => {
    integrationStore.setStatus(app.id, 'connected');
    setJustConnected(true);
    onNote(app.group === 'helpdesk' ? `${app.name} connected. Your Help Center is importing.` : `${app.name} connected. Every skill that can use it has it now.`);
  };
  const showTabs = connected && !justConnected;
  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`${app.name} integration`}>
        <SliderPanel.Content.Heading
          customHeader={(
            <div className="tl-sheet-head">
              <div className="tl-sheet-head-row">
                <AppMark app={app.name} />
                <h3>{connected || justConnected ? app.name : `Connect ${app.name}`}</h3>
                {badge}
                {connected && app.group !== 'custom' ? (
                  <span className="ia-head-menu">
                    <Menu
                      options={[{ value: 'signin', label: 'Sign in again' }, { value: 'disconnect', label: 'Disconnect' }]}
                      onClick={(o) => (o.value === 'disconnect' ? onDisconnect() : onNote(`${app.name} reconnected.`))}
                      positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
                      aria-label={`More for ${app.name}`}
                      slots={{ trigger: <IconButton size="mini" iconName="MoreVertical" aria-label={`More for ${app.name}`} /> }}
                    />
                  </span>
                ) : null}
              </div>
              <p>{connected ? 'Connected once for every Digit. Choose what each Digit may use.' : 'Connect it once, then choose what each Digit may use.'}</p>
            </div>
          )}
        />
        <SliderPanel.Content.Body>
          {showTabs ? (
            <>
              <Tabs label={`${app.name} details`} value={tab} onChange={(id) => setTab(id as Tab)} items={[
                { id: 'overview', label: 'Overview' },
                { id: 'tools', label: `Tools (${toolTotal(app)})` },
                { id: 'skills', label: `Skills that use it (${skills})` },
              ]} />
              <div className="ia-panel-body">
                {tab === 'overview' ? <Overview app={app} /> : tab === 'tools' ? <Tools app={app} /> : <Skills app={app} onNote={onNote} />}
              </div>
            </>
          ) : (
            <div className="ia-panel-body">
              {justConnected ? (
                <div className="ia-sec-stack">
                  <p className="ia-ok">Connected to {app.host ?? app.name}.{skills ? ` ${skills} ${skills === 1 ? 'skill' : 'skills'} in ${skillCount(app).digits} ${skillCount(app).digits === 1 ? 'Digit' : 'Digits'} now use it.` : ''}</p>
                  {app.group === 'helpdesk' ? <p className="ia-muted">Your Help Center is importing. You'll find it under Knowledge.</p> : null}
                </div>
              ) : <Connect app={app} blockedBy={blockedBy} onConnected={connect} onCancel={() => undefined} />}
            </div>
          )}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="tl-sheet-foot">
          {justConnected && skills ? <TextButton variant="secondary" type="button" onClick={() => { setJustConnected(false); setTab('skills'); }}>Review mapping</TextButton> : null}
          {!connected && app.flow === 'request' ? <TextButton variant="primary" type="button" onClick={() => { onNote('Request sent to your admins.'); onClose(); }}>Request access</TextButton> : null}
          <TextButton variant={connected || justConnected ? 'primary' : 'secondary'} type="button" onClick={onClose}>Done</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
