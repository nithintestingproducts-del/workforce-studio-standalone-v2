import { useState } from 'react';
import { useChatDock } from '../chat';
import { freddy } from '../freddy';
import { Link } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { TraceStepRow } from '../../routes/discover/trace/TraceParts';
import type { TraceStep } from '../../routes/discover/trace/data';
import { RUN } from './TestRun';
import '../after-story.css';

const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;

type Draft = { id: string; digit: 'concierge' | 'resolver' | 'curator'; who: string; title: string; draft: string; learn: string };
const DRAFTS: Draft[] = [
  { id: '#4815', digit: 'resolver', who: 'Ticket Resolver', title: 'Set up email on my new phone', draft: 'Hi Tom, open Settings, then Mail, then Accounts, add your Acme account and approve the sign-in on your old phone.', learn: 'Ticket Resolver learned your email setup steps and will answer this on its own next time.' },
  { id: '#4809', digit: 'curator', who: 'Knowledge Curator', title: 'New article: VPN on macOS after an update', draft: 'Drafted from 412 tickets. Remove the old VPN profile, reinstall VPN Client and sign in again.', learn: 'Knowledge Curator published the article, so every Digit now answers VPN questions from it.' },
  { id: '#4802', digit: 'resolver', who: 'Ticket Resolver', title: 'Access to the Finance drive', draft: "Hi Ana, I've asked the Finance drive owner to approve your access. You'll get an email once it's granted.", learn: 'Ticket Resolver learned to route drive requests to the owner automatically.' },
  { id: '#4796', digit: 'concierge', who: 'Employee Concierge', title: 'Where do I find my payslips?', draft: 'Hi Raj, your payslips are in the HR portal under Pay, then Documents.', learn: 'Employee Concierge learned to answer payslip questions on the spot.' },
  { id: '#4790', digit: 'resolver', who: 'Ticket Resolver', title: "Laptop won't charge", draft: "Hi Mei, try another charger and port. If it still won't charge, I'll book a hardware swap for you.", learn: 'Ticket Resolver learned your hardware triage steps.' },
  { id: '#4783', digit: 'curator', who: 'Knowledge Curator', title: 'Update article: MFA reset', draft: 'The MFA article still describes the old app. Draft updated to the current sign-in flow.', learn: 'Knowledge Curator updated the MFA article, so answers stay current.' },
];

function AskFreddy() {
  const chat = useChatDock();
  return <div className="sa-hello-acts af-ask"><TextButton variant="secondary" type="button" prefixIcon="Ai" aria-pressed={chat.isOpen} onClick={() => { if (chat.isOpen) chat.close(); else { freddy.set(null); chat.open('wc'); } }}>Ask Freddy</TextButton></div>;
}

type Item = Draft & { requester: string; channel: string; time: string; msg: string; why: string; conf: number; sources: string[]; steps: string[] };
const ITEMS: Item[] = [
  { ...DRAFTS[0], requester: 'Tom Alvarez', channel: 'Zendesk', time: '2h', msg: "I just got my new iPhone and can't get my work email on it. Can someone help?", why: 'First time your Digits drafted an email setup reply.', conf: 82, sources: ['Mobile email setup (SharePoint)'], steps: ['Read the ticket', 'Found the setup guide', 'Drafted the reply for you'] },
  { ...DRAFTS[1], requester: 'Knowledge Curator', channel: '412 tickets', time: '3h', msg: 'VPN on macOS fails after the latest update. Employees keep raising the same ticket.', why: 'New articles publish only after you approve them.', conf: 91, sources: ['VPN setup on macOS (Confluence)', '412 similar tickets'], steps: ['Grouped 412 VPN tickets', 'Found the gap in the article', 'Drafted the new article'] },
  { ...DRAFTS[2], requester: 'Ana Silva', channel: 'Zendesk', time: '5h', msg: 'Could I get access to the Finance drive? I joined the team this week.', why: 'Access requests need the owner to approve.', conf: 78, sources: ['Access request policy (SharePoint)'], steps: ['Read the ticket', 'Checked the access policy', 'Drafted the reply for you'] },
  { ...DRAFTS[3], requester: 'Raj Mehta', channel: 'Slack', time: '6h', msg: 'Where do I find my payslips?', why: 'Payroll answers are held for your check at first.', conf: 88, sources: ['HR portal guide (Confluence)'], steps: ['Read the request', 'Found the HR portal guide', 'Drafted the reply for you'] },
  { ...DRAFTS[4], requester: 'Mei Chen', channel: 'Zendesk', time: '1d', msg: "My laptop won't charge, even overnight.", why: 'Hardware fixes may need a swap, so they wait for you.', conf: 74, sources: ['Hardware troubleshooting (Confluence)'], steps: ['Read the ticket', 'Checked troubleshooting steps', 'Drafted the reply for you'] },
  { ...DRAFTS[5], requester: 'Knowledge Curator', channel: 'Stale article', time: '1d', msg: 'The MFA article still describes the old authenticator app.', why: 'Article updates publish only after you approve them.', conf: 86, sources: ['MFA reset (Confluence)', 'Current sign-in flow'], steps: ['Compared the article with recent tickets', 'Found the outdated steps', 'Drafted the update'] },
];

export function Approvals({ story, approved: startApproved }: { story?: boolean; approved?: boolean }) {
  const [approved, setApproved] = useState<string[]>(startApproved ? [ITEMS[0].id] : []);
  const [rejected, setRejected] = useState<string[]>([]);
  const [sel, setSel] = useState(ITEMS[0].id);
  const [editing, setEditing] = useState(false);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [learned, setLearned] = useState<string | null>(startApproved ? ITEMS[0].learn : null);
  const left = ITEMS.filter((d) => !approved.includes(d.id) && !rejected.includes(d.id)).length;
  const cur = ITEMS.find((d) => d.id === sel)!;
  const done = approved.includes(cur.id);
  const rej = rejected.includes(cur.id);
  const next = (from: string, a: string[], r: string[]) => {
    const i = ITEMS.findIndex((d) => d.id === from);
    const order = [...ITEMS.slice(i + 1), ...ITEMS.slice(0, i)];
    return order.find((d) => !a.includes(d.id) && !r.includes(d.id))?.id ?? from;
  };
  const approve = () => {
    const a = [...approved, cur.id];
    setApproved(a); setLearned(cur.learn); setEditing(false); setSel(next(cur.id, a, rejected));
  };
  const reject = () => {
    const r = [...rejected, cur.id];
    setRejected(r); setLearned(null); setSel(next(cur.id, approved, r));
  };
  return (
    <div className="af">
      <header className="af-head af-head-row">
        <div>
          <h1>Approvals</h1>
          <p>{left > 0 ? <>I've drafted replies for {RUN.drafted} of your last {RUN.total} tickets. <b>{left} {left === 1 ? 'draft needs' : 'drafts need'} your approval</b> so your Digits can learn from them.</> : <>All drafts reviewed. Your Digits learned from each approval and will handle these on their own next time.</>}</p>
        </div>
        <AskFreddy />
      </header>
      {learned && <p className="af-learned" role="status"><Tick />{learned}</p>}
      <div className="ib">
        <ul className="ib-list" aria-label="Drafts waiting for approval">
          <li className="ib-list-h"><span>Waiting on you</span><span>{left}</span></li>
          {ITEMS.map((d) => {
            const ok = approved.includes(d.id), no = rejected.includes(d.id);
            return (
              <li key={d.id}>
                <button type="button" className={'ib-item' + (d.id === sel ? ' is-sel' : '') + (ok || no ? ' is-done' : '')} aria-current={d.id === sel} onClick={() => { setSel(d.id); setEditing(false); }}>
                  <WorkerAvatar worker={d.digit} size="sm" motion="none" />
                  <span className="ib-item-c">
                    <span className="ib-item-t">{d.title}</span>
                    <span className="ib-item-m">{d.requester} · {d.who}</span>
                  </span>
                  <span className="ib-item-r">{ok ? <span className="ib-ok"><Tick /></span> : no ? <span className="ib-no">Handed off</span> : d.time}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <section className="ib-detail" aria-label={'Draft for ' + cur.title}>
          <div className="ib-dh">
            <div>
              <h2>{cur.title}</h2>
              <p>{cur.id} · {cur.requester} · {cur.channel} · {cur.time === '1d' ? '1 day ago' : cur.time + ' ago'}</p>
            </div>
            <span className={'ib-conf' + (done ? ' is-ok' : '')}>{done ? <><Tick /> Approved</> : rej ? 'Handed off' : 'Needs your approval'}</span>
          </div>
          <div className="ib-block">
            <h3>Ticket</h3>
            <p className="ib-msg">{cur.msg}</p>
          </div>
          <div className="ib-block">
            <h3>{cur.who}'s draft</h3>
            {editing ? <textarea className="ib-edit" value={texts[cur.id] ?? cur.draft} onChange={(e) => setTexts((t) => ({ ...t, [cur.id]: e.target.value }))} rows={3} aria-label="Draft reply" /> : <p className="ib-draft">{texts[cur.id] ?? cur.draft}</p>}
          </div>
          <div className="ib-why">
            <span><b>{cur.conf}% confident</b> · {cur.why}</span>
          </div>
          <div className="ib-cols">
            <div className="ib-block">
              <h3>Sources used</h3>
              <ul className="ib-src">{cur.sources.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="ib-block">
              <h3>Steps taken</h3>
              <ol className="ib-steps">{cur.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            </div>
          </div>
          <footer className="ib-acts">
            {done || rej ? <span className="af-done">{done ? <><Tick /> Approved · {cur.who} learned from this</> : 'Handed to your team'}</span> : <>
              <button type="button" className="ib-quiet" onClick={reject}>Hand off to team</button>
              <TextButton variant="secondary" size="mini" type="button" onClick={() => setEditing((e) => !e)}>{editing ? 'Done editing' : 'Edit'}</TextButton>
              <button type="button" className="sa-cta af-approve" onClick={approve}>Approve</button>
            </>}
          </footer>
        </section>
      </div>
      <footer className="af-foot">
        <p>{approved.length ? approved.length + ' of ' + RUN.approvals + ' approved · your Digits are learning' : 'Approving takes one click. Editing teaches them your wording.'}</p>
        <Link to={'/standalone/home' + (story ? '?story=20&s6=solved' : '?s6=solved')} className="sa-cta s1-next">See a ticket solved <Arrow /></Link>
      </footer>
    </div>
  );
}

const SOLVED: TraceStep[] = [
  { id: 'in', kind: 'received', title: 'Ticket #4821 received', time: '9:41', meta: "From Priya Raman · Can't connect to VPN after macOS update", channel: 'Slack' },
  { id: 'cls', kind: 'intent', title: 'Employee Concierge classified it', time: '9:41', meta: 'VPN and network · needs an account fix', badge: { label: '96%', tone: 'confidence' } },
  { id: 'ho', kind: 'handoff', title: 'Handed to Ticket Resolver', time: '9:41', meta: 'Concierge answers questions. Resolver can fix accounts.' },
  { id: 'kb', kind: 'investigate', title: 'Ticket Resolver asked Knowledge Curator for the fix', time: '9:42', meta: 'Got "Set up the VPN on macOS"', tools: [{ app: 'Confluence', action: 'VPN setup on macOS', endpoint: '' }] },
  { id: 'act', kind: 'investigate', title: 'Ticket Resolver reset the VPN sign-in', time: '9:42', meta: 'Identity checked first' },
  { id: 'out', kind: 'confirm', title: 'Solved in Zendesk', time: '9:42', badge: { label: 'Resolved', tone: 'neutral' }, bubble: "Hi Priya, I've reset your VPN sign-in. Open VPN Client and sign in again; it will connect. Reply here if it doesn't." },
];

export function ApprovalsClean({ story }: { story?: boolean }) {
  const [approved, setApproved] = useState<string[]>([]);
  const left = RUN.approvals - approved.length;
  return (
    <div className="af">
      <header className="af-head af-head-row"><div>
        <h1>Approvals</h1>
        <p>{left > 0 ? <>I've drafted replies for {RUN.drafted} of your last {RUN.total} tickets. <b>{left} {left === 1 ? 'draft needs' : 'drafts need'} your approval</b> before your Digits learn from them.</> : <>All {RUN.approvals} drafts approved. Your Digits learned from each one and will handle these on their own next time.</>}</p>
      </div><AskFreddy /></header>
      <ul className="af-list af-clean">
        {DRAFTS.map((d) => {
          const ok = approved.includes(d.id);
          return (
            <li key={d.id} className={'af-row' + (ok ? ' is-ok' : '')}>
              <WorkerAvatar worker={d.digit} size="md" motion="none" />
              <div className="af-copy">
                <div className="af-t"><span className="af-id">{d.id}</span><b>{d.title}</b><span className="af-who">{d.who}</span></div>
                {ok ? <p className="af-learn"><span aria-hidden="true"><Tick /></span>{d.learn}</p> : <p className="af-draft">{d.draft}</p>}
              </div>
              {ok ? <span className="af-done"><Tick /> Approved</span> : (
                <span className="af-acts">
                  <TextButton variant="link" size="mini" type="button">Edit</TextButton>
                  <button type="button" className="sa-cta af-approve" onClick={() => setApproved((a) => [...a, d.id])}>Approve</button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <footer className="af-foot">
        <p>{approved.length ? approved.length + ' of ' + RUN.approvals + ' approved · your Digits are learning' : 'Approving takes one click. Editing teaches them your wording.'}</p>
        <Link to={'/standalone/home' + (story ? '?story=20&s6=solved' : '?s6=solved')} className="sa-cta s1-next">See a ticket solved <Arrow /></Link>
      </footer>
    </div>
  );
}

export function Solved({ story }: { story?: boolean }) {
  return (
    <div className="af">
      <header className="af-head af-head-row"><div>
        <h1>A ticket solved</h1>
        <p>Priya asked about her VPN on Slack at 9:41. <b>Your Digits solved it in Zendesk in 1 minute</b>, and no one on your team touched it.</p>
      </div><AskFreddy /></header>
      <section className="af-card">
        <div className="af-ticket-h">
          <span className="af-avatars" aria-hidden="true">{(['concierge', 'resolver', 'curator'] as const).map((w) => <WorkerAvatar key={w} worker={w} size="sm" motion="none" />)}</span>
          <b>#4821 · Can't connect to VPN after macOS update</b>
          <span className="af-badge"><Tick /> Solved by Digits</span>
        </div>
        <ol className="dsc-trace-steps af-steps">
          {SOLVED.map((st, i) => <TraceStepRow key={st.id} step={st} last={i === SOLVED.length - 1} />)}
        </ol>
      </section>
      <footer className="af-foot">
        <p>Zendesk shows it as solved by Ticket Resolver, with every step written back to the ticket.</p>
        <Link to={'/standalone/home' + (story ? '?story=21&s7=progress' : '?s7=progress')} className="sa-cta s1-next">See your progress <Arrow /></Link>
      </footer>
    </div>
  );
}

const WEEKS = [22, 27, 31, 38, 44, 51];
export function Progress() {
  return (
    <div className="af">
      <header className="af-head af-head-row"><div>
        <h1>Monitor</h1>
        <p>I've tracked your first 6 weeks: <b>your Digits resolved 1,284 tickets</b> and saved your team about 214 hours. Resolution on their own rose from 22% to 51%.</p>
      </div><AskFreddy /></header>
      <div className="an-stats af-stats">
        <div className="an-stat"><span className="an-stat-l">Resolution rate</span><span className="an-stat-v is-brand">51%</span><span className="an-stat-b">of tickets solved by Digits alone</span></div>
        <div className="an-stat"><span className="an-stat-l">Tickets resolved by Digits</span><span className="an-stat-v">1,284</span><span className="an-stat-b">in the last 6 weeks</span></div>
        <div className="an-stat"><span className="an-stat-l">Hours saved</span><span className="an-stat-v">214</span><span className="an-stat-b">about 10 minutes per ticket</span></div>
      </div>
      <section className="af-card">
        <div className="af-trend-h"><b>Resolution rate by week</b><span>Test run baseline: {RUN.resolved} of {RUN.total} resolved ({Math.round((RUN.resolved / RUN.total) * 100)}%), {RUN.drafted} drafted</span></div>
        <div className="af-bars" role="img" aria-label="Resolution rate rising from 22% to 51% over six weeks">
          {WEEKS.map((v, i) => (
            <div key={i} className="af-bar"><span className="af-bar-v">{v}%</span><span className="af-bar-b" style={{ height: (v / 60) * 100 + '%' }} /><span className="af-bar-l">Week {i + 1}</span></div>
          ))}
        </div>
      </section>
      <footer className="af-foot">
        <p>Every approval you give teaches your Digits, so this keeps rising.</p>
        <Link to="/standalone/approvals" className="sa-cta s1-next">Review approvals <Arrow /></Link>
      </footer>
    </div>
  );
}
