import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import type { DigitId } from '../data';
import '../connect-helpdesk.css';
import '../connect-knowledge.css';
import '../analytics/analytics.css';
import '../test-run.css';

/** Step 4 of Get started, Test run. The 3 hired Digits replay the last 200 Zendesk tickets in test mode.
 *  States: proposal, running, result, complete. Open one with ?s4=proposal | running | result | complete. */

export type TestState = 'proposal' | 'running' | 'result' | 'complete';
export const TEST_STATES: TestState[] = ['proposal', 'running', 'result', 'complete'];

/* Example data. 76 + 42 + 82 = 200 (38% / 21% / 41%). Of the 82 handed off, 34 are hardware requests. */
export const RUN = { total: 200, resolved: 76, drafted: 42, handed: 82, approvals: 6, hardware: 34 };
const RUN_MS = 5000;
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;

function useElapsed(running: boolean) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!running) return;
    if (reduced()) { setMs(RUN_MS); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => { const e = now - t0; setMs(e); if (e < RUN_MS) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return ms;
}

type Outcome = 'resolved' | 'drafted' | 'handed';
const OUTCOME: Record<Outcome, string> = { resolved: 'Resolved', drafted: 'Drafted for approval', handed: 'Handed to your team' };
const FEED: { id: string; title: string; by: DigitId[]; out: Outcome }[] = [
  { id: '#4821', title: "Can't connect to VPN after macOS update", by: ['concierge', 'resolver', 'curator'], out: 'resolved' },
  { id: '#4820', title: 'How do I book a meeting room?', by: ['concierge'], out: 'resolved' },
  { id: '#4819', title: 'Need access to the Finance shared drive', by: ['concierge', 'resolver'], out: 'drafted' },
  { id: '#4818', title: 'Laptop battery drains in an hour', by: ['concierge', 'resolver'], out: 'handed' },
  { id: '#4817', title: 'Reset my Okta password', by: ['concierge', 'resolver'], out: 'resolved' },
  { id: '#4816', title: 'Printer on floor 3 is offline', by: ['concierge'], out: 'handed' },
  { id: '#4815', title: 'Set up email on my new phone', by: ['concierge', 'curator'], out: 'drafted' },
  { id: '#4814', title: 'Locked out after too many attempts', by: ['concierge', 'resolver'], out: 'resolved' },
];
const NAMES: Record<string, string> = { concierge: 'Employee Concierge', resolver: 'Ticket Resolver', curator: 'Knowledge Curator' };

function Proposal({ okta, onStart }: { okta: boolean; onStart: () => void }) {
  return (
    <div className="s1 s4t">
      <div className="s2k-finding">
        <p className="s2k-lead">I'll replay your last <b>{RUN.total} Zendesk tickets</b> with your 3 Digits, so you can see what they resolve before going live.</p>
        <p className="s2k-sub">Test mode only. Nothing reaches employees{okta ? ', and Okta actions are simulated' : ''}.</p>
      </div>
      <div className="s2k-act">
        <span />
        <TextButton variant="primary" type="button" onClick={onStart}>Start test run</TextButton>
      </div>
    </div>
  );
}

function Running({ onDone }: { onDone: () => void }) {
  const t = useElapsed(true);
  useEffect(() => {
    if (t < RUN_MS) return;
    const id = window.setTimeout(onDone, 500);
    return () => window.clearTimeout(id);
  }, [t, onDone]);
  const p = Math.min(1, t / RUN_MS);
  const n = Math.round(RUN.total * p);
  const share = (x: number) => Math.round((x * n) / RUN.total);
  /* A new ticket lands every ~600ms; the newest four stay on screen. */
  const landed = Math.min(FEED.length, Math.floor(t / 600) + 1);
  const rows = FEED.slice(Math.max(0, landed - 4), landed).reverse();
  return (
    <div className="s1 s1-read s4t">
      <div className="s1-read-head">
        <span className="s3h-avatars" aria-hidden="true">{(['concierge', 'resolver', 'curator'] as DigitId[]).map((d) => <WorkerAvatar key={d} worker={d} size="md" motion="none" />)}</span>
        <div className="s1-read-copy">
          <h3>Replaying your last {RUN.total} tickets</h3>
          <p><b className="s4t-count">{n}</b> of {RUN.total} replayed</p>
        </div>
        <span className="s1-live"><span className="s1-live-dot" aria-hidden="true" />Running</span>
      </div>
      <div className="s1-bar" role="progressbar" aria-valuemin={0} aria-valuemax={RUN.total} aria-valuenow={n} aria-label="Test run progress"><i style={{ transform: 'scaleX(' + p + ')' }} /></div>
      <ul className="s4t-tally" aria-live="off">
        <li><i className="s4t-dot is-resolved" />Resolved <b>{share(RUN.resolved)}</b></li>
        <li><i className="s4t-dot is-drafted" />Drafted <b>{share(RUN.drafted)}</b></li>
        <li><i className="s4t-dot is-handed" />Handed off <b>{share(RUN.handed)}</b></li>
      </ul>
      <ul className="s4t-feed" aria-live="polite">
        {rows.map((r) => (
          <li key={r.id} className="s4t-row">
            <span className="s4t-by" aria-label={r.by.map((d) => NAMES[d]).join(', then ')}>{r.by.map((d) => <WorkerAvatar key={d} worker={d} size="xs" motion="none" />)}</span>
            <span className="s4t-t"><span className="s4t-id">{r.id}</span> {r.title}</span>
            <span className={'s4t-out is-' + r.out}>{OUTCOME[r.out]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Result({ okta, onComplete }: { okta: boolean; onComplete: () => void }) {
  return (
    <div className="s1 s4t s4t-result">
      <p className="s2k-lead">Your Digits resolved <b>{RUN.resolved} of {RUN.total}</b> tickets on their own and drafted replies for <b>{RUN.drafted}</b>. <b>{RUN.approvals} drafts</b> need your approval before I can learn from them.</p>
      <div className="an-stats s4t-stats">
        <div className="an-stat"><span className="an-stat-l">Resolved on their own</span><span className="an-stat-v is-brand">{RUN.resolved}</span><span className="an-stat-b">38% of {RUN.total}</span></div>
        <div className="an-stat"><span className="an-stat-l">Drafted for approval</span><span className="an-stat-v">{RUN.drafted}</span><span className="an-stat-b">21% of {RUN.total}</span></div>
        <div className="an-stat"><span className="an-stat-l">Handed to your team</span><span className="an-stat-v">{RUN.handed}</span><span className="an-stat-b">41% of {RUN.total}</span></div>
      </div>
      <p className="s4t-insight"><b>{RUN.hardware} of the {RUN.handed} handoffs were hardware requests.</b> {okta ? 'Connecting Jamf would let Ticket Resolver take most of them.' : 'Connecting Jamf would let Ticket Resolver take most of them, and Okta would cover more password resets.'}</p>
      <div className="s1-done-foot s2k-done-foot s4t-foot">
        <button type="button" className="sa-link s4t-quiet" onClick={onComplete}>Go live</button>
        <Link to="/standalone/approvals" className="sa-cta s1-next" onClick={onComplete}>Review {RUN.approvals} approvals <Arrow /></Link>
      </div>
    </div>
  );
}

export default function TestRun({ state, okta, onStart, onDone, onComplete }: {
  state: TestState; okta: boolean; onStart: () => void; onDone: () => void; onComplete: () => void;
}) {
  if (state === 'proposal') return <Proposal okta={okta} onStart={onStart} />;
  if (state === 'running') return <Running onDone={onDone} />;
  return <Result okta={okta} onComplete={onComplete} />;
}
