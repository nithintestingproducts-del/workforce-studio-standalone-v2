import { useState } from 'react';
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

export function Approvals({ story }: { story?: boolean }) {
  const [approved, setApproved] = useState<string[]>([]);
  const left = RUN.approvals - approved.length;
  return (
    <div className="af">
      <header className="af-head">
        <h1>Approvals</h1>
        <p>{left > 0 ? <>I've drafted replies for {RUN.drafted} of your last {RUN.total} tickets. <b>{left} {left === 1 ? 'draft needs' : 'drafts need'} your approval</b> before your Digits learn from them.</> : <>All {RUN.approvals} drafts approved. Your Digits learned from each one and will handle these on their own next time.</>}</p>
      </header>
      <ul className="af-list">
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
                  <TextButton variant="secondary" size="mini" type="button">Edit</TextButton>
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

const SOLVED: TraceStep[] = [
  { id: 'in', kind: 'received', title: 'Ticket #4821 received', time: '9:41', meta: "From Priya Raman · Can't connect to VPN after macOS update", channel: 'Slack' },
  { id: 'cls', kind: 'intent', title: 'Employee Concierge classified it', time: '9:41', meta: 'VPN and network · needs an account fix', badge: { label: '96%', tone: 'confidence' } },
  { id: 'ho', kind: 'handoff', title: 'Handed to Ticket Resolver', time: '9:41', meta: 'Concierge answers questions. Resolver can fix accounts.' },
  { id: 'kb', kind: 'investigate', title: 'Ticket Resolver asked Knowledge Curator for the fix', time: '9:42', meta: 'Got "Set up the VPN on macOS"', tools: [{ app: 'Confluence', action: 'VPN setup on macOS', endpoint: '' }] },
  { id: 'act', kind: 'investigate', title: 'Ticket Resolver reset the VPN sign-in', time: '9:42', meta: 'Identity checked first' },
  { id: 'out', kind: 'confirm', title: 'Solved in Zendesk', time: '9:42', badge: { label: 'Resolved', tone: 'neutral' }, bubble: "Hi Priya, I've reset your VPN sign-in. Open VPN Client and sign in again; it will connect. Reply here if it doesn't." },
];

export function Solved({ story }: { story?: boolean }) {
  return (
    <div className="af">
      <header className="af-head">
        <h1>A ticket solved</h1>
        <p>Priya asked about her VPN on Slack at 9:41. <b>Your Digits solved it in Zendesk in 1 minute</b>, and no one on your team touched it.</p>
      </header>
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
      <header className="af-head">
        <h1>Monitor</h1>
        <p>I've tracked your first 6 weeks: <b>your Digits resolved 1,284 tickets</b> and saved your team about 214 hours. Resolution on their own rose from 22% to 51%.</p>
      </header>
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
