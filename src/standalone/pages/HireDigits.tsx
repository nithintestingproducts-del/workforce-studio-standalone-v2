import { useState } from 'react';
import { TextButton, Toggle } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import { IntegrationPanel } from '../integrations/Panel';
import { findIntegration, integrationStore, useIntegrations } from '../integrations/store';
import type { DigitId } from '../data';
import '../connect-helpdesk.css';
import '../connect-knowledge.css';
import '../integrations/integrations.css';
import '../hire-digits.css';

/** Step 3 of Get started, Hire your Digits (story screen 3, Recommended workforce). The system has matched
 *  the Digits to the tickets and recommends a workforce. States: recommend, done. ?s3=recommend | okta | done. */

export type HireState = 'recommend' | 'done';
export const HIRE_PINS = ['recommend', 'okta', 'done'];

/* Example data, consistent with screens 1 and 2: 12,847 tickets, six ticket types,
 * 4,882 resolvable on their own, 2,698 handled with approval, 2 of 3 knowledge gaps closed. */
const fmt = (n: number) => n.toLocaleString('en-US');
const OKTA_MORE = 1980;
type Rec = { id: DigitId; name: string; takes: string; projected: string; resolve: number; approve: number };
const RECS: Rec[] = [
  { id: 'resolver', name: 'Ticket Resolver', takes: 'Password and sign-in · 3,214, VPN and network · 2,180, software access · 1,896', projected: 'Could resolve 2,910 on its own', resolve: 2910, approve: 1240 },
  { id: 'concierge', name: 'Employee Concierge', takes: 'Email and calendar · 1,203, Onboarding · 987', projected: 'Could answer 1,204 before a ticket is raised', resolve: 1204, approve: 610 },
  { id: 'curator', name: 'Knowledge Curator', takes: 'Keeps answers current: publishes the 2 drafted articles, flags stale ones', projected: 'Could resolve 768 more once articles are live', resolve: 768, approve: 848 },
];
const Arrow = () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

export default function HireDigits({ done, picked, onPick, oktaPinned, onHire, onNext, nextValue }: {
  done: boolean; picked: DigitId[]; onPick: (ids: DigitId[]) => void; oktaPinned: boolean;
  onHire: () => void; onNext: () => void; nextValue: string;
}) {
  const { status } = useIntegrations();
  const okta = findIntegration(integrationStore.get(), 'okta');
  const [panel, setPanel] = useState(false);
  const oktaOn = oktaPinned || status('okta') === 'connected';
  const on = RECS.filter((r) => picked.includes(r.id));
  const resolverOn = picked.includes('resolver');
  const toggle = (id: DigitId) => onPick(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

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
              <span className="s3h-proj">{r.id === 'resolver' && oktaOn ? 'Could resolve ' + fmt(r.resolve + OKTA_MORE) + ' on its own, with Okta' : r.projected}</span>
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
      <p className="s2k-lead">Based on your tickets, I recommend <b>{RECS.length} Digits</b>. Together they could resolve <b>4,882</b> tickets on their own and draft replies for <b>2,698</b> more.</p>
      <ul className="s3h-list" role="group" aria-label="Recommended Digits">
        {RECS.map((r) => {
          const isOn = picked.includes(r.id);
          return (
            <li key={r.id} className={'s3h-row' + (isOn ? '' : ' is-off')}>
              <WorkerAvatar worker={r.id} size="md" motion="none" />
              <div className="s3h-copy">
                <b>{r.name}</b>
                <span>{r.takes}</span>
              </div>
              <span className="s3h-proj">{r.id === 'resolver' && oktaOn ? 'Could resolve ' + fmt(r.resolve + OKTA_MORE) + ' on its own, with Okta' : r.projected}</span>
              <Toggle size="small" checked={isOn} onChange={() => toggle(r.id)} aria-label={'Hire ' + r.name} />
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
        <p className="s2k-sub">Hired Digits start in test mode on your past tickets, not live. Switch any off.</p>
        <TextButton variant="primary" type="button" disabled={!on.length} onClick={onHire}>{on.length > 1 ? 'Hire ' + on.length + ' Digits' : on.length === 1 ? 'Hire 1 Digit' : 'Hire Digits'}</TextButton>
      </div>

      {panel && okta ? <IntegrationPanel app={okta} blockedBy={null} onClose={() => setPanel(false)} onDisconnect={() => setPanel(false)} onNote={() => undefined} /> : null}
    </div>
  );
}
