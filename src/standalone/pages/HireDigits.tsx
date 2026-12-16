import { useEffect, useState } from 'react';
import { TextButton, Toggle } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import { IntegrationPanel } from '../integrations/Panel';
import { findIntegration, integrationStore, useIntegrations } from '../integrations/store';
import type { DigitId } from '../data';
import { useChatDock } from '../chat';
import { freddy, WORKER_OF, type FreddyView } from '../freddy';
import '../connect-helpdesk.css';
import '../connect-knowledge.css';
import '../integrations/integrations.css';
import '../hire-digits.css';

/** Step 3 of Get started, Hire your Digits (story screen 3, Recommended workforce).
 *  ?s3=recommend | okta | done pins the step; &d3=concierge|resolver|curator&v3=about|ticket|running|resolved|chat pins the panel. */

export type HireState = 'recommend' | 'done';
export const HIRE_PINS = ['recommend', 'okta', 'done'];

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

const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

export default function HireDigits({ done, picked, onPick, oktaPinned, onHire, onNext, nextValue, pinDigit, pinView }: {
  done: boolean; picked: DigitId[]; onPick: (ids: DigitId[]) => void; oktaPinned: boolean;
  onHire: () => void; onNext: () => void; nextValue: string; pinDigit?: string | null; pinView?: string | null;
}) {
  const { status } = useIntegrations();
  const okta = findIntegration(integrationStore.get(), 'okta');
  const [panel, setPanel] = useState(false);
  const dock = useChatDock();
  const oktaOn = oktaPinned || status('okta') === 'connected';
  const on = DIGITS.filter((r) => picked.includes(r.id));
  const resolverOn = picked.includes('resolver');
  const total = RESOLVE + (oktaOn && resolverOn ? OKTA_MORE : 0);
  const valueOf = (d: Digit) => (oktaOn && d.valueOkta ? d.valueOkta : d.value);
  const show = (id: DigitId, view: FreddyView) => { freddy.set({ digit: id, view, included: picked.includes(id), okta: oktaOn }); dock.open(WORKER_OF[id]); };
  const explore = (id: DigitId) => show(id, 'about');
  const enable = (id: DigitId) => {
    const on = picked.includes(id);
    onPick(on ? picked.filter((x) => x !== id) : [...picked, id]);
    if (!on) show(id, 'enabled');
  };
  useEffect(() => () => { if (freddy.get()) freddy.set(null); }, []);
  /* Story mode and deep links drive the Freddy pane through ?d3 / ?v3. */
  useEffect(() => {
    if (pinDigit && DIGITS.some((d) => d.id === pinDigit)) {
      const v = (pinView === 'run' ? 'run' : ['about', 'enabled', 'ticket', 'resolved', 'chat'].includes(pinView ?? '') ? pinView : 'about') as FreddyView;
      show(pinDigit as DigitId, v);
    } else if (pinDigit === null || pinDigit === undefined) {
      if (freddy.get()) { freddy.set(null); dock.close(); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinDigit, pinView]);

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
              <span className="s3h-btns">
                <Toggle size="small" checked={isOn} aria-label={(isOn ? 'Disable ' : 'Enable ') + r.name} onChange={() => enable(r.id)} />
                <TextButton variant="secondary" size="mini" type="button" onClick={() => explore(r.id)}>Explore</TextButton>
              </span>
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

      {panel && okta ? <IntegrationPanel app={okta} blockedBy={null} onClose={() => setPanel(false)} onDisconnect={() => setPanel(false)} onNote={() => undefined} /> : null}
    </div>
  );
}
