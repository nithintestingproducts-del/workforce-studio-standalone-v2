import { useState, type ReactNode } from 'react';
import { Icon, Modal, Tag, TextButton, Toggle } from '@freshworks/dew-components';
import { DewSelect } from '../components/ui/DewSelect';
import { AiPreferences } from '../routes/discover/settings/AiPreferences';
import '../routes/discover/settings/settings.css';
import { user } from './data';
import { PLAN, USED } from './analytics/data';
import { useNavigate } from 'react-router-dom';

type SectionId = 'general' | 'members' | 'notifications' | 'ai' | 'billing' | 'developers';

const SECTIONS: { id: SectionId; label: string; icon: string }[] = [
  { id: 'general', label: 'General', icon: 'SettingsGear' },
  { id: 'members', label: 'Members', icon: 'User' },
  { id: 'notifications', label: 'Notifications', icon: 'Notification' },
  { id: 'ai', label: 'AI and data', icon: 'Ai' },
  { id: 'billing', label: 'Plan and billing', icon: 'Reports' },
  { id: 'developers', label: 'Developers', icon: 'Link' },
];

type Role = 'Owner' | 'Editor' | 'Viewer';
const ROLE_LINE: Record<Role, string> = {
  Owner: 'Everything, including billing',
  Editor: 'Change Digits and approve their actions',
  Viewer: 'See everything. Changes wait for an Editor',
};

/** Example people. Labelled as example data on screen. */
const PEOPLE: { name: string; email: string; role: Role }[] = [
  { name: user.name, email: 'nithin@acme.example', role: 'Owner' },
  { name: 'Priya Raman', email: 'priya@acme.example', role: 'Editor' },
  { name: 'Marcus Lee', email: 'marcus@acme.example', role: 'Viewer' },
];

function Row({ title, line, children }: { title: string; line?: string; children: ReactNode }) {
  return (
    <div className="sd-row">
      <div className="sd-row-copy">
        <p className="sd-row-title">{title}</p>
        {line ? <p className="sd-row-line">{line}</p> : null}
      </div>
      <div className="sd-row-control">{children}</div>
    </div>
  );
}

function General() {
  const [tz, setTz] = useState('Asia/Kolkata');
  const [lang, setLang] = useState('English');
  return (
    <>
      <Row title="Workspace name" line="Shown to your team and in messages from your Digits."><span className="sd-value">{user.org}</span></Row>
      <Row title="Time zone" line="Used for reports and support hours.">
        <DewSelect className="sd-select" label="Time zone" value={tz} onChange={setTz} options={[{ value: 'Asia/Kolkata', label: 'India (GMT+5:30)' }, { value: 'Europe/London', label: 'London (GMT+0)' }, { value: 'America/New_York', label: 'New York (GMT-5)' }]} />
      </Row>
      <Row title="Language" line="The language your Digits answer in by default.">
        <DewSelect className="sd-select" label="Language" value={lang} onChange={setLang} options={['English', 'German', 'French', 'Spanish']} />
      </Row>
    </>
  );
}

function Members() {
  const [roles, setRoles] = useState<Role[]>(PEOPLE.map((p) => p.role));
  return (
    <>
      <div className="sd-head-row">
        <Tag variant="normal">Example people</Tag>
        <TextButton variant="secondary" size="mini" type="button" prefixIcon="Plus">Invite</TextButton>
      </div>
      <ul className="sd-people">
        {PEOPLE.map((p, i) => (
          <li key={p.email}>
            <span className="sd-avatar" aria-hidden="true">{p.name[0]}</span>
            <span className="sd-person"><b>{p.name}</b><small>{p.email}</small></span>
            {roles[i] === 'Owner' ? <span className="sd-value">Owner</span> : (
              <DewSelect className="sd-select is-sm" label={`Role for ${p.name}`} value={roles[i]!} onChange={(v) => setRoles((r) => r.map((x, j) => (j === i ? (v as Role) : x)))} options={['Editor', 'Viewer']} />
            )}
          </li>
        ))}
      </ul>
      <dl className="sd-roles">
        {(Object.keys(ROLE_LINE) as Role[]).map((r) => <div key={r}><dt>{r}</dt><dd>{ROLE_LINE[r]}</dd></div>)}
      </dl>
    </>
  );
}

function Notifications() {
  const [on, setOn] = useState({ studio: true, slack: false, email: true, digest: true });
  const flip = (k: keyof typeof on) => (v: boolean) => setOn((s) => ({ ...s, [k]: v }));
  return (
    <>
      <p className="sd-group">When a Digit asks for approval</p>
      <Row title="In Studio" line="In Approvals, with a count in the navigation."><Toggle checked={on.studio} onChange={flip('studio')} aria-label="In Studio" /></Row>
      <Row title="Slack" line="A direct message with Approve and Decline."><Toggle checked={on.slack} onChange={flip('slack')} aria-label="Slack" /></Row>
      <Row title="Email" line="One email per request."><Toggle checked={on.email} onChange={flip('email')} aria-label="Email" /></Row>
      <p className="sd-group">Summaries</p>
      <Row title="Weekly summary" line="What your Digits handled and what needs you, every Monday."><Toggle checked={on.digest} onChange={flip('digest')} aria-label="Weekly summary" /></Row>
    </>
  );
}

function Billing({ onUsage }: { onUsage: () => void }) {
  return (
    <>
      <div className="sd-plan">
        <div>
          <p className="sd-row-title">Pro plan</p>
          <p className="sd-row-line">{USED.toLocaleString('en-GB')} of {PLAN.included.toLocaleString('en-GB')} work units used this period ({PLAN.period}).</p>
        </div>
        <TextButton variant="secondary" type="button" onClick={onUsage}>View usage</TextButton>
      </div>
      <Row title="Billing email" line="Where invoices and receipts go."><span className="sd-value">billing@acme.example</span></Row>
      <Row title="Invoices" line="None yet."><TextButton variant="secondary" size="mini" type="button" disabled>Download</TextButton></Row>
    </>
  );
}

function Developers() {
  const [tokens, setTokens] = useState<string[]>([]);
  return (
    <>
      <Row title="API tokens" line="Let your own tools read from and act through Studio. A token is shown once.">
        <TextButton variant="secondary" size="mini" type="button" prefixIcon="Plus" onClick={() => setTokens((t) => [...t, `Token ${t.length + 1}`])}>Create token</TextButton>
      </Row>
      {tokens.length ? (
        <ul className="sd-tokens">{tokens.map((t) => <li key={t}><b>{t}</b><small>Created just now by {user.name} · Example</small></li>)}</ul>
      ) : <p className="sd-empty">No tokens yet.</p>}
      <Row title="Webhooks" line="Wake a Digit when something happens in another system."><Tag variant="normal">Coming soon</Tag></Row>
    </>
  );
}

const PANELS: Record<SectionId, { title: string; lede: string; body: (ctx: { usage: () => void }) => ReactNode }> = {
  general: { title: 'General', lede: 'Your workspace.', body: () => <General /> },
  members: { title: 'Members', lede: 'Who can see and change your Digits.', body: () => <Members /> },
  notifications: { title: 'Notifications', lede: 'Where your Digits reach you.', body: () => <Notifications /> },
  ai: { title: 'AI and data', lede: 'How Workforce Studio uses your data. Changes apply right away.', body: () => <div className="st"><div className="st-tabpanel"><AiPreferences /></div></div> },
  billing: { title: 'Plan and billing', lede: 'Your plan, usage and invoices.', body: (ctx) => <Billing onUsage={ctx.usage} /> },
  developers: { title: 'Developers', lede: 'Connect your own tools.', body: () => <Developers /> },
};

/** Settings, in a dialog over the page, as Claude and Cursor do it: sections on the left, the chosen one on the right. */
export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [section, setSection] = useState<SectionId>('general');
  const navigate = useNavigate();
  const panel = PANELS[section];
  const usage = () => { onOpenChange(false); navigate('/standalone/usage'); };
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Content size="lg" placement="center" containerClassNames="sd">
        <div className="sd-shell">
          <nav className="sd-nav" aria-label="Settings sections">
            <p className="sd-nav-title">Settings</p>
            <ul>
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <button type="button" className={`sd-nav-item${section === s.id ? ' is-on' : ''}`} aria-current={section === s.id ? 'page' : undefined} onClick={() => setSection(s.id)}>
                    <Icon name={s.icon as never} size="sm" color="currentColor" />
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <section className="sd-panel" aria-labelledby="sd-panel-h">
            <header className="sd-panel-head">
              <div>
                <h2 id="sd-panel-h">{panel.title}</h2>
                <p>{panel.lede}</p>
              </div>
              <button type="button" className="sd-close" aria-label="Close settings" onClick={() => onOpenChange(false)}>
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
              </button>
            </header>
            <div className="sd-panel-body" key={section}>{panel.body({ usage })}</div>
          </section>
        </div>
      </Modal.Content>
    </Modal>
  );
}
