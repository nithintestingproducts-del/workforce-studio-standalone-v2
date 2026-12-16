import { Fragment, type ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import suggestIcon from '../assets/try/suggest.svg';
import WorkerAvatar from '../components/WorkerAvatar';
import { TraceStepRow } from '../routes/discover/trace/TraceParts';
import type { TraceStep } from '../routes/discover/trace/data';
import { freddy, useFreddy, useFreddySaid } from './freddy';
import { HANDOFF_PROMPT, INTRO, TEST_PROMPT, TICKET, WONT_PROMPT } from './freddyContent';
import './freddy.css';

const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** The sample ticket, and how the Digits solve it together. Mock data: nothing is created in Zendesk. */
function steps(okta: boolean): TraceStep[] {
  return [
    { id: 'in', kind: 'received', title: 'Ticket ' + TICKET.id + ' received', time: '0:00', meta: 'From ' + TICKET.from, channel: 'Slack' },
    { id: 'cls', kind: 'intent', title: 'Employee Concierge classified it', time: '0:04', meta: 'VPN and network · needs an account fix', badge: { label: '96%', tone: 'confidence' } },
    { id: 'ho', kind: 'handoff', title: 'Handed to Ticket Resolver', time: '0:06', meta: 'Concierge answers questions. Resolver can fix accounts.' },
    { id: 'kb', kind: 'investigate', title: 'Ticket Resolver asked Knowledge Curator for the fix', time: '0:21', meta: 'Got "Set up the VPN on macOS", drafted from 412 tickets', tools: [{ app: 'Confluence', action: 'VPN setup on macOS', endpoint: '' }] },
    okta
      ? { id: 'act', kind: 'investigate', title: 'Ticket Resolver reset the VPN sign-in in Okta', time: '0:48', meta: 'Identity checked first', tools: [{ app: 'Okta', action: 'Reset sign-in session', endpoint: '' }] }
      : { id: 'act', kind: 'investigate', title: 'Ticket Resolver wrote a guided fix', time: '0:48', meta: 'Connect Okta and I reset the sign-in myself next time', bullets: ['Remove the old VPN profile', 'Reinstall VPN Client for macOS', 'Sign in again and approve on your phone'] },
    { id: 'out', kind: 'confirm', title: 'Reply ready for Priya', time: '1:12', badge: { label: 'Test mode', tone: 'neutral' }, bubble: okta ? "Hi Priya, I've reset your VPN sign-in. Open VPN Client and sign in again; it will connect. Reply here if it doesn't." : "Hi Priya, the macOS update broke your VPN profile. Remove it, reinstall VPN Client and sign in again. It takes about 3 minutes." },
  ];
}

const Bot = ({ children }: { children: ReactNode }) => <div className="tp-bot"><section className="tp-answer fp-msg">{children}</section></div>;
const Me = ({ children }: { children: ReactNode }) => <div className="tp-user fp-me"><p>{children}</p></div>;

function Chips({ items }: { items: { label: string; onClick: () => void }[] }) {
  return (
    <ul className="tp-suggest fp-chips">
      {items.map((c) => (
        <li key={c.label}><button type="button" onClick={c.onClick}><img src={suggestIcon} alt="" width={14} height={12} /><span>{c.label}</span></button></li>
      ))}
    </ul>
  );
}

/** Explore, Enable, the sample-ticket test and chat, as a conversation inside the existing Freddy (Try) pane. */
export default function FreddyScriptView() {
  const s = useFreddy()!;
  const d = INTRO[s.digit];
  const said = useFreddySaid();
  const asked = said.length ? said[said.length - 1] : null;
  const all = steps(s.okta);
  const [shown, setShown] = useState(s.view === 'run' ? 1 : all.length);
  const end = useRef<HTMLDivElement>(null);
  const go = (view: typeof s.view) => freddy.set({ ...s, view });

  useEffect(() => { setShown(s.view === 'run' ? 1 : all.length); }, [s.key, s.view, all.length]);
  useEffect(() => {
    if (s.view !== 'run') return;
    if (shown >= all.length) { const t = window.setTimeout(() => go('resolved'), 600); return () => window.clearTimeout(t); }
    const t = window.setTimeout(() => setShown((n) => n + 1), 850);
    return () => window.clearTimeout(t);
  });
  useEffect(() => { if (s.view === 'run' || s.view === 'resolved' || asked) end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); else end.current?.parentElement?.parentElement?.scrollTo({ top: 0 }); }, [s.view, shown, asked]);

  const chips = (
    <Chips items={[
      { label: TEST_PROMPT, onClick: () => go('ticket') },
      { label: WONT_PROMPT, onClick: () => freddy.say(WONT_PROMPT) },
      { label: HANDOFF_PROMPT, onClick: () => freddy.say(HANDOFF_PROMPT) },
    ]} />
  );
  const reply = (q: string) => {
    const t = q.toLowerCase();
    if (/hand|route|pass|other digit/.test(t)) return d.handoff;
    if (/won|can't|cannot|not do|limit/.test(t)) return d.wontReply;
    if (/test mode|live|employee/.test(t)) return 'In test mode I work only on your past tickets, so nothing reaches employees. Once you go live, I handle real requests within the permissions you grant.';
    return d.fallback;
  };
  const wontTurn = said.length ? said.map((q, i) => <Fragment key={i}><Me>{q}</Me><Bot><p>{reply(q)}</p></Bot></Fragment>) : null;

  if (s.view === 'about' || s.view === 'enabled' || s.view === 'chat') {
    return (
      <div className="fp">
        <div className="tp-start fp-start">
          <div className="tp-hero">
            <span className="tp-hero-mark"><WorkerAvatar worker={s.digit} size={64} expression="greet" /></span>
            <div className="tp-hero-t"><h2>{d.name}</h2><p>{d.intro}</p></div>
          </div>
        </div>
        {s.view === 'enabled' ? <Bot><p>{d.enabled}</p></Bot> : null}
        {asked ? null : chips}
        <section className="fp-sec"><h4>What I do</h4><ul className="fp-list is-do">{d.can.map((t) => <li key={t}><span aria-hidden="true"><Tick /></span>{t}</li>)}</ul></section>
        <section className="fp-sec"><h4>What I won't do</h4><ul className="fp-list is-wont">{d.wont.map((t) => <li key={t}><span aria-hidden="true" />{t}</li>)}</ul></section>
        {wontTurn}
        <div ref={end} />
      </div>
    );
  }

  return (
    <div className="fp fp-thread">
      <Me>{TEST_PROMPT}</Me>
      <Bot>
        <p>Here's the sample ticket.</p>
        <article className="fp-ticket">
          <div className="fp-ticket-h"><span>{TICKET.id}</span><b>{TICKET.title}</b></div>
          <p className="fp-ticket-from">{TICKET.from} · via Slack</p>
          <p>{TICKET.body}</p>
        </article>
        {s.view === 'ticket' ? <p className="fp-quiet">I'll work it with Ticket Resolver and Knowledge Curator, the way we would on a real ticket. Test mode: nothing is sent.</p> : null}
      </Bot>
      {s.view === 'ticket' ? <Chips items={[{ label: 'Run test', onClick: () => go('run') }]} /> : (
        <>
          <Me>Run test</Me>
          <Bot>
            {s.view === 'resolved' ? (
              <p className="fp-result"><span aria-hidden="true"><Tick /></span><span><b>Resolved in 1m 12s</b>, in test mode. Nothing sent to Priya.</span></p>
            ) : (
              <p className="fp-running"><span className="s1-spin" aria-hidden="true" />Working {TICKET.id} in test mode</p>
            )}
            <ol className="dsc-trace-steps fp-steps" aria-live="polite">
              {all.slice(0, s.view === 'resolved' ? all.length : shown).map((st, i, arr) => <TraceStepRow key={st.id} step={st} last={i === arr.length - 1} />)}
            </ol>
          </Bot>
        </>
      )}
      <div ref={end} />
    </div>
  );
}
