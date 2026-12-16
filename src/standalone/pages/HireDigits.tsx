import { useEffect, useState } from 'react';
import { SliderPanel, TextButton, Toggle } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import { TraceStepRow } from '../../routes/discover/trace/TraceParts';
import type { TraceStep } from '../../routes/discover/trace/data';
import { IntegrationPanel } from '../integrations/Panel';
import { findIntegration, integrationStore, useIntegrations } from '../integrations/store';
import type { DigitId } from '../data';
import '../connect-helpdesk.css';
import '../connect-knowledge.css';
import '../integrations/integrations.css';
import '../hire-digits.css';

/** Step 3 of Get started, Hire your Digits (story screen 3, Recommended workforce).
 *  ?s3=recommend | okta | done pins the step; &d3=concierge|resolver|curator&v3=about|ticket|running|resolved|chat pins the panel. */

export type HireState = 'recommend' | 'done';
export const HIRE_PINS = ['recommend', 'okta', 'done'];
type View = 'about' | 'ticket' | 'running' | 'resolved' | 'chat';
const VIEWS: View[] = ['about', 'ticket', 'running', 'resolved', 'chat'];

/* Example data, consistent with screens 1 and 2: 12,847 tickets, 4,882 resolvable on their own, 2 of 3 gaps closed. */
const fmt = (n: number) => n.toLocaleString('en-US');
const RESOLVE = 4882;
const OKTA_MORE = 1980;

type Digit = { id: DigitId; name: string; does: string; value: string; valueOkta?: string; intro: string; can: string[]; wont: string[]; ask: [string, string]; reply: string };
const DIGITS: Digit[] = [
  {
    id: 'concierge', name: 'Employee Concierge',
    does: 'The front door for every employee request on Slack, Teams and the portal. Answers on the spot or hands off.',
    value: 'Could answer about 1,200 requests before a ticket is raised',
    intro: "I'm the front door. Every employee request on Slack, Teams or the portal comes to me first.",
    can: ['Answer how-to questions from your articles, on the spot', 'Work out what each request needs and route it to the right Digit', 'Raise the ticket with the details already filled in'],
    wont: ["I won't change accounts, devices or permissions", "I hand off anything I'm unsure about to your team"],
    ask: ['What happens when you don’t know the answer?', 'Which requests do you hand off?'],
    reply: "I tell the employee I'm passing it on, then hand it to Ticket Resolver or your team with everything I've learned, so nobody has to ask twice.",
  },
  {
    id: 'resolver', name: 'Ticket Resolver',
    does: 'Takes the tickets Concierge hands over and resolves them end to end: access, passwords, VPN.',
    value: 'Could resolve about 2,900 of your tickets', valueOkta: 'Could resolve about 4,900 of your tickets, with Okta',
    intro: 'I take the tickets Employee Concierge hands over and resolve them end to end, following your SOPs.',
    can: ['Reset passwords and unlock accounts', 'Fix VPN and access issues, step by step', 'Write the resolution back to the ticket'],
    wont: ["I won't change admin permissions", "I won't act on high-risk requests without your approval", "I hand off anything I'm unsure about"],
    ask: ['Which tickets can’t you resolve yet?', 'What do you need approval for?'],
    reply: 'Hardware repairs and anything that needs a person on site. I route those to your team with the diagnosis already written up.',
  },
  {
    id: 'curator', name: 'Knowledge Curator',
    does: 'Keeps answers current: drafts missing articles and flags stale ones.',
    value: 'Could help resolve about 770 more once its articles are live',
    intro: 'I keep your answers current, so every Digit answers from what is true today.',
    can: ['Draft articles where tickets have no answer', 'Flag articles that are stale or contradict each other', 'Hand the right article to the Digit working a ticket'],
    wont: ["I won't publish anything without your approval", "I won't edit sources you haven't connected"],
    ask: ['What would you write first?', 'How do you spot a stale article?'],
    reply: '"Reset MFA on a new phone". 287 tickets asked for it and there is no article yet. My draft is ready for you to review.',
  },
];

/* The sample ticket, and how the Digits solve it together. Mock data: nothing is created in Zendesk. */
const TICKET = { id: '#4821', title: "Can't connect to VPN after macOS update", from: 'Priya Raman, Marketing', body: "Since this morning's macOS update the VPN won't connect. It says authentication failed. I have a client call at 11." };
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

const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** Explore: the Digit introduces itself, then you test it on a sample ticket or chat with it. */
function DigitPanel({ d, included, onInclude, okta, view, setView, onClose, fresh }: {
  fresh?: boolean;
  d: Digit; included: boolean; onInclude: (on: boolean) => void; okta: boolean; view: View; setView: (v: View) => void; onClose: () => void;
}) {
  const all = steps(okta);
  const [shown, setShown] = useState(view === 'resolved' ? all.length : view === 'running' ? (fresh ? 1 : 3) : 0);
  const [asked, setAsked] = useState<string | null>(null);
  useEffect(() => {
    if (view !== 'running') return;
    if (shown >= all.length) { const t = window.setTimeout(() => setView('resolved'), 500); return () => window.clearTimeout(t); }
    const t = window.setTimeout(() => setShown((n) => n + 1), 1100);
    return () => window.clearTimeout(t);
  }, [view, shown, all.length, setView]);
  const run = () => { setShown(1); setView('running'); };

  return (
    <SliderPanel open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={d.name}>
        <SliderPanel.Content.Heading
          customHeader={(
            <div className="tl-sheet-head s3p-head">
              <div className="tl-sheet-head-row">
                <WorkerAvatar worker={d.id} size="md" motion="none" />
                <h3>{d.name}</h3>
                <span className="s3p-include"><Toggle size="small" checked={included} onChange={onInclude} label="Include in hire" /></span>
              </div>
              <p>{view === 'about' ? d.value : view === 'chat' ? 'Ask me anything about how I work.' : 'Sample ticket, test mode. Nothing is sent to anyone.'}</p>
            </div>
          )}
        />
        <SliderPanel.Content.Body>
          {view === 'about' ? (
            <div className="s3p">
              <p className="s3p-intro">{d.intro}</p>
              <section className="s3p-sec"><h4>What I do</h4><ul className="s3p-list is-do">{d.can.map((t) => <li key={t}><span aria-hidden="true"><Tick /></span>{t}</li>)}</ul></section>
              <section className="s3p-sec"><h4>What I won't do</h4><ul className="s3p-list is-wont">{d.wont.map((t) => <li key={t}><span aria-hidden="true" />{t}</li>)}</ul></section>
            </div>
          ) : view === 'ticket' ? (
            <div className="s3p">
              <article className="s3p-ticket">
                <div className="s3p-ticket-h"><span className="s3p-ticket-id">{TICKET.id}</span><b>{TICKET.title}</b></div>
                <p className="s3p-ticket-from">{TICKET.from} · via Slack</p>
                <p>{TICKET.body}</p>
              </article>
              <p className="s3p-quiet">I'll work it with Ticket Resolver and Knowledge Curator, the way we would on a real ticket.</p>
            </div>
          ) : view === 'chat' ? (
            <div className="s3p s3p-chat">
              <div className="dsc-trace-bubble s3p-bot"><p>{d.intro} What would you like to know?</p></div>
              {asked ? (
                <>
                  <div className="s3p-me"><p>{asked}</p></div>
                  <div className="dsc-trace-bubble s3p-bot"><p>{d.reply}</p></div>
                </>
              ) : (
                <div className="s3p-asks">{d.ask.map((q) => <button key={q} type="button" className="s3p-ask" onClick={() => setAsked(q)}>{q}</button>)}</div>
              )}
            </div>
          ) : (
            <div className="s3p">
              {view === 'resolved' ? (
                <p className="s3p-result"><span aria-hidden="true"><Tick /></span><span><b>Resolved in 1m 12s</b>, in test mode. Nothing sent to Priya.</span></p>
              ) : (
                <p className="s3p-running"><span className="s1-spin" aria-hidden="true" />Working {TICKET.id} in test mode</p>
              )}
              <ol className="dsc-trace-steps s3p-steps" aria-live="polite">
                {all.slice(0, view === 'resolved' ? all.length : shown).map((s, i, arr) => <TraceStepRow key={s.id} step={s} last={i === arr.length - 1} />)}
              </ol>
            </div>
          )}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="tl-sheet-foot">
          {view === 'about' ? (
            <>
              <TextButton variant="secondary" type="button" onClick={() => setView('chat')}>Chat with me</TextButton>
              <TextButton variant="primary" type="button" onClick={() => setView('ticket')}>Test on a sample ticket</TextButton>
            </>
          ) : view === 'ticket' ? (
            <>
              <TextButton variant="secondary" type="button" onClick={() => setView('about')}>Back</TextButton>
              <TextButton variant="primary" type="button" onClick={run}>Run test</TextButton>
            </>
          ) : view === 'resolved' ? (
            <>
              <TextButton variant="secondary" type="button" onClick={() => setView('about')}>Back</TextButton>
              <TextButton variant="primary" type="button" onClick={onClose}>Done</TextButton>
            </>
          ) : (
            <TextButton variant="secondary" type="button" onClick={() => { setAsked(null); setView('about'); }}>Back</TextButton>
          )}
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

export default function HireDigits({ done, picked, onPick, oktaPinned, onHire, onNext, nextValue, pinDigit, pinView }: {
  done: boolean; picked: DigitId[]; onPick: (ids: DigitId[]) => void; oktaPinned: boolean;
  onHire: () => void; onNext: () => void; nextValue: string; pinDigit?: string | null; pinView?: string | null;
}) {
  const { status } = useIntegrations();
  const okta = findIntegration(integrationStore.get(), 'okta');
  const [panel, setPanel] = useState(false);
  const [open, setOpen] = useState<DigitId | null>(DIGITS.some((d) => d.id === pinDigit) ? (pinDigit as DigitId) : null);
  const pinnedView = (v?: string | null): View => (v === 'run' ? 'running' : VIEWS.includes(v as View) ? (v as View) : 'about');
  const [view, setView] = useState<View>(pinnedView(pinView));
  /* Story mode and deep links move the panel by changing ?d3 / ?v3. */
  useEffect(() => { setOpen(DIGITS.some((d) => d.id === pinDigit) ? (pinDigit as DigitId) : null); setView(pinnedView(pinView)); }, [pinDigit, pinView]);
  const oktaOn = oktaPinned || status('okta') === 'connected';
  const on = DIGITS.filter((r) => picked.includes(r.id));
  const resolverOn = picked.includes('resolver');
  const total = RESOLVE + (oktaOn && resolverOn ? OKTA_MORE : 0);
  const valueOf = (d: Digit) => (oktaOn && d.valueOkta ? d.valueOkta : d.value);
  const openD = DIGITS.find((d) => d.id === open) ?? null;
  const explore = (id: DigitId) => { setView('about'); setOpen(id); };

  if (done) {
    return (
      <div className="s1 s3h">
        <div className="s3h-done-h">
          <span className="s3h-avatars" aria-hidden="true">{on.map((r) => <WorkerAvatar key={r.id} worker={r.id} size="md" motion="none" />)}</span>
          <div className="s2k-finding">
            <h3 className="s3h-title">{on.length} {on.length === 1 ? 'Digit' : 'Digits'} hired, in test mode</h3>
            <p className="s2k-sub">They work on your past tickets only. Nothing reaches employees until you go live.</p>
          </div>
        </div>
        <ul className="s3h-list">
          {on.map((r) => (
            <li key={r.id} className="s3h-row is-done">
              <span className="s3h-tick" aria-hidden="true"><Tick /></span>
              <b>{r.name}</b>
              <span className="s3h-proj">{valueOf(r)}</span>
            </li>
          ))}
        </ul>
        <div className="s1-done-foot s2k-done-foot s3h-foot">
          <p>{nextValue}</p>
          <button type="button" className="sa-cta s1-next" onClick={onNext}>Test on your tickets <Arrow /></button>
        </div>
      </div>
    );
  }

  return (
    <div className="s1 s3h">
      <p className="s2k-lead">Based on your tickets, I recommend these {DIGITS.length} Digits. Together they could resolve <b>{fmt(total)}</b> tickets on their own.</p>
      <ul className="s3h-list" aria-label="Recommended Digits">
        {DIGITS.map((r) => {
          const isOn = picked.includes(r.id);
          return (
            <li key={r.id} className={'s3h-row' + (isOn ? '' : ' is-off')}>
              <WorkerAvatar worker={r.id} size="md" motion="none" />
              <div className="s3h-copy">
                <b>{r.name}{isOn ? null : <span className="s3h-out"> · Not included</span>}</b>
                <span className="s3h-does">{r.does}</span>
                <span className="s3h-val">{valueOf(r)}</span>
              </div>
              <TextButton variant="secondary" size="mini" type="button" onClick={() => explore(r.id)}>Explore</TextButton>
            </li>
          );
        })}
      </ul>

      {resolverOn ? (
        <div className={'s3h-okta' + (oktaOn ? ' is-on' : '')}>
          <span className="s2k-mark" style={{ width: 24, height: 24 }} aria-hidden="true"><AppMark app="Okta" /></span>
          {oktaOn ? (
            <p><b>Okta connected.</b> Ticket Resolver can now reset passwords and unlock accounts: {fmt(OKTA_MORE)} more tickets resolved.</p>
          ) : (
            <>
              <p>Connect Okta so Ticket Resolver can reset passwords and unlock accounts: <b>{fmt(OKTA_MORE)} more tickets resolved</b>.</p>
              <TextButton variant="secondary" size="mini" type="button" onClick={() => setPanel(true)}>Connect</TextButton>
            </>
          )}
        </div>
      ) : null}

      <div className="s3h-act">
        <p className="s2k-sub">Hired Digits start in test mode on your past tickets, not live.</p>
        <TextButton variant="primary" type="button" disabled={!on.length} onClick={onHire}>{on.length > 1 ? 'Hire ' + on.length + ' Digits' : on.length === 1 ? 'Hire 1 Digit' : 'Hire Digits'}</TextButton>
      </div>

      {openD ? (
        <DigitPanel
          key={openD.id + ':' + (pinView ?? '')}
          fresh={pinView === 'run'}
          d={openD}
          included={picked.includes(openD.id)}
          onInclude={(v) => onPick(v ? [...picked, openD.id] : picked.filter((x) => x !== openD.id))}
          okta={oktaOn}
          view={view}
          setView={setView}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {panel && okta ? <IntegrationPanel app={okta} blockedBy={null} onClose={() => setPanel(false)} onDisconnect={() => setPanel(false)} onNote={() => undefined} /> : null}
    </div>
  );
}
