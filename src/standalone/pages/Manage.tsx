import { useState, type ReactNode } from 'react';
import { TextButton, Toggle } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { useChatDock } from '../chat';
import { freddy } from '../freddy';
import '../after-story.css';
import './manage.css';

function AskFreddy() {
  const chat = useChatDock();
  return <div className="sa-hello-acts af-ask"><TextButton variant="secondary" type="button" prefixIcon="Ai" aria-pressed={chat.isOpen} onClick={() => { if (chat.isOpen) chat.close(); else { freddy.set(null); chat.open('wc'); } }}>Ask Freddy</TextButton></div>;
}
function Head({ title, lede }: { title: string; lede: ReactNode }) {
  return <header className="af-head af-head-row"><div><h1>{title}</h1><p>{lede}</p></div><AskFreddy /></header>;
}
function Sw({ on, label, onChange }: { on: boolean; label: string; onChange?: (v: boolean) => void }) {
  return <Toggle size="small" checked={on} aria-label={label} onChange={(v: boolean) => onChange?.(v)} />;
}

/* ---------------- Settings ---------------- */
export function SettingsPage() {
  const [live, setLive] = useState(false);
  const [n, setN] = useState({ approvals: true, slack: true, email: false, weekly: true });
  const set = (k: keyof typeof n) => (v: boolean) => setN((s) => ({ ...s, [k]: v }));
  return (
    <div className="af mg">
      <Head title="Settings" lede="Your workspace, connections and how your Digits reach you." />
      <section className="mg-card">
        <h2>Workspace</h2>
        <div className="mg-row"><div><b>Acme Corp</b><span>acme.zendesk.com · Asia/Calcutta</span></div><TextButton variant="link" size="mini" type="button">Edit</TextButton></div>
      </section>
      <section className="mg-card">
        <h2>Helpdesk</h2>
        <div className="mg-row"><div><b>Zendesk</b><span>Connected · I read your last 200 tickets from here</span></div><span className="mg-ok">Connected</span></div>
      </section>
      <section className="mg-card">
        <h2>Knowledge sources</h2>
        <div className="mg-row"><div><b>Confluence</b><span>Answers come from your articles here</span></div><span className="mg-ok">Connected</span></div>
        <div className="mg-row"><div><b>SharePoint</b><span>Policies and how-to guides</span></div><span className="mg-ok">Connected</span></div>
        <div className="mg-row"><div><b>Okta</b><span>Connect Okta so Ticket Resolver can reset passwords: 1,980 more tickets resolved</span></div><TextButton variant="secondary" size="mini" type="button">Connect</TextButton></div>
      </section>
      <section className="mg-card">
        <h2>Test mode or live</h2>
        <div className="mg-row"><div><b>{live ? 'Live' : 'Test mode'}</b><span>{live ? 'Your Digits reply to employees in Zendesk.' : 'Your Digits work on past tickets only. Nothing reaches employees until you go live.'}</span></div><Sw on={live} label="Go live" onChange={setLive} /></div>
      </section>
      <section className="mg-card">
        <h2>Notifications</h2>
        <div className="mg-row"><div><b>When a draft needs your approval</b><span>In Workforce Studio</span></div><Sw on={n.approvals} label="Approval notifications" onChange={set('approvals')} /></div>
        <div className="mg-row"><div><b>Slack</b><span>Approve drafts without leaving Slack</span></div><Sw on={n.slack} label="Slack notifications" onChange={set('slack')} /></div>
        <div className="mg-row"><div><b>Email</b></div><Sw on={n.email} label="Email notifications" onChange={set('email')} /></div>
        <div className="mg-row"><div><b>Weekly summary</b><span>What your Digits resolved and learned</span></div><Sw on={n.weekly} label="Weekly summary" onChange={set('weekly')} /></div>
      </section>
    </div>
  );
}

/* ---------------- Admin ---------------- */
const MEMBERS = [
  { n: 'Nithin Kumar', e: 'Owner', r: 'Owner' },
  { n: 'Priya Raman', e: 'IT service desk', r: 'Editor' },
  { n: 'Tom Alvarez', e: 'IT service desk', r: 'Viewer' },
];
const GUARDS: { t: string; s: string; on: boolean; fixed?: boolean }[] = [
  { t: 'Ask before changing access or permissions', s: 'Access requests wait for the owner or you', on: true },
  { t: 'Check identity before resetting a password', s: 'Through Okta once it is connected', on: true },
  { t: 'Hand off when unsure', s: 'Low-confidence tickets go to your team with the context filled in', on: true },
  { t: 'Never sign in as a person', s: 'Each Digit works as its own identity and takes no seat', on: true, fixed: true },
];
const DIGITS = [
  { id: 'concierge' as const, n: 'Employee Concierge', may: 'Answer from your articles, route requests, raise tickets', wont: "Change accounts or permissions" },
  { id: 'resolver' as const, n: 'Ticket Resolver', may: 'Resolve tickets end to end: access, passwords, VPN', wont: 'Act without checking identity first' },
  { id: 'curator' as const, n: 'Knowledge Curator', may: 'Draft new articles and flag stale ones', wont: 'Publish an article without your approval' },
];
export function AdminPage() {
  const [g, setG] = useState(GUARDS.map((x) => x.on));
  return (
    <div className="af mg">
      <Head title="Admin" lede="Who can manage your Digits, and what your Digits may and may not do." />
      <section className="mg-card">
        <h2>Members and roles</h2>
        {MEMBERS.map((m) => <div key={m.n} className="mg-row"><div><b>{m.n}</b><span>{m.e}</span></div><span className="mg-role">{m.r}</span></div>)}
        <div className="mg-row mg-foot-row"><span>Editors approve drafts. Viewers can see them.</span><TextButton variant="secondary" size="mini" type="button">Invite</TextButton></div>
      </section>
      <section className="mg-card">
        <h2>Permissions and guardrails</h2>
        {GUARDS.map((x, i) => <div key={x.t} className="mg-row"><div><b>{x.t}</b><span>{x.s}</span></div>{x.fixed ? <span className="mg-ok">Always on</span> : <Sw on={g[i]} label={x.t} onChange={(v) => setG((s) => s.map((y, j) => (j === i ? v : y)))} />}</div>)}
      </section>
      <section className="mg-card">
        <h2>Instances and workspaces</h2>
        <div className="mg-row"><div><b>Acme Corp</b><span>Zendesk · acme.zendesk.com · 3 Digits</span></div><span className="mg-ok">Test mode</span></div>
        <div className="mg-row"><div><b>Acme EU</b><span>Freshservice · acme-eu.freshservice.com</span></div><span className="mg-muted">Not connected</span></div>
        <div className="mg-row mg-foot-row"><span>Each workspace keeps its own helpdesk, knowledge and Digits.</span><TextButton variant="secondary" size="mini" type="button">Add workspace</TextButton></div>
      </section>
      <section className="mg-card">
        <h2>Org settings</h2>
        <div className="mg-row"><div><b>Organisation name</b></div><span className="mg-role">Acme Corp</span></div>
        <div className="mg-row"><div><b>Domain</b></div><span className="mg-role">acme.example</span></div>
        <div className="mg-row"><div><b>Data region</b></div><span className="mg-role">India</span></div>
        <div className="mg-row"><div><b>SSO and identity</b><span>Members sign in with your company account</span></div><span className="mg-ok">Okta SSO · on</span></div>
        <div className="mg-row"><div><b>Default time zone</b></div><span className="mg-role">Asia/Calcutta</span></div>
      </section>
      <section className="mg-card">
        <h2>What each Digit may do</h2>
        {DIGITS.map((d) => (
          <div key={d.id} className="mg-row mg-digit">
            <WorkerAvatar worker={d.id} size="sm" motion="none" />
            <div><b>{d.n}</b><span>May: {d.may}</span><span>Won't: {d.wont}</span></div>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ---------------- Automations ---------------- */
const AUTOS = [
  { t: 'Auto-close resolved tickets', s: 'Closes tickets your Digits solved after 48 hours with no reply', on: true },
  { t: 'Weekly knowledge gap digest', s: 'Knowledge Curator lists the articles employees needed but could not find', on: true },
  { t: 'Escalate hardware requests', s: 'Hands hardware tickets to your team with the details filled in', on: true },
  { t: 'Follow up on waiting tickets', s: 'Asks the requester once if a ticket waits 2 days for their reply', on: false },
];
export function AutomationsPage() {
  const [a, setA] = useState(AUTOS.map((x) => x.on));
  const [added, setAdded] = useState(false);
  return (
    <div className="af mg">
      <Head title="Automations" lede="Jobs your Digits run on their own, on a schedule or when a ticket changes." />
      <section className="mg-card">
        {AUTOS.map((x, i) => <div key={x.t} className="mg-row"><div><b>{x.t}</b><span>{x.s}</span></div><Sw on={a[i]} label={x.t} onChange={(v) => setA((s) => s.map((y, j) => (j === i ? v : y)))} /></div>)}
        {added && <div className="mg-row"><div><b>Draft replies for hardware requests</b><span>Ticket Resolver drafts, you approve</span></div><Sw on label="Draft replies for hardware requests" /></div>}
      </section>
      <section className="mg-rec">
        <div><b>I noticed 34 handoffs in your test run were hardware requests.</b><span>{added ? 'Added. Ticket Resolver will draft these for your approval.' : 'Want me to draft replies for them, for you to approve?'}</span></div>
        {!added && <TextButton variant="secondary" size="mini" type="button" onClick={() => setAdded(true)}>Add automation</TextButton>}
      </section>
    </div>
  );
}
