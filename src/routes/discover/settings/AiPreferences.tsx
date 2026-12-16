import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon, Modal, SliderPanel, Tag, TextButton, Toggle } from '@freshworks/dew-components';
import { Tip } from '../../../components/ui/Tip';
import { STUDIO_LOCK_TIP, logSynthetic, setPrefs, useAdoption, type Learning } from '../../../lib/studio/adoption';
import { RadioCards, Section, Stack } from './parts';
import './ai-preferences.css';

/*
  AI preferences, in the Studio's Settings: turn Workforce Studio on or off for the account, choose whether the account's data trains AI (and
  whether that learning is shared), and whether tickets are rewritten as synthetic data. Changes apply right away; turning something off asks
  first. Each Workforce Studio switch is locked, with why, while the account may not use it (DW Opt-in / Opt-out). Ported from the
  optinoptout_v3 build's AI Preferences page, in our settings layout.
*/

type Ask = 'studio' | 'training' | 'synthetic' | 'account';
const ASK: Record<Ask, { title: string; body: string[]; ok: string }> = {
  studio: { title: 'Turn off Workforce Studio?', body: ['All live digital workers, AI training and other AI features stop right away. Tickets digital workers are handling go to your team.', 'You can turn Workforce Studio back on anytime.'], ok: 'Turn off' },
  training: { title: 'Turn off AI training?', body: ['AI stops learning from your organization’s data. AI features keep working, but their suggestions may fit your team less closely.'], ok: 'Turn off' },
  synthetic: { title: 'Turn off synthetic data?', body: ['Your tickets won’t be rewritten into examples with made-up personal details for AI training. AI features keep working as usual.'], ok: 'Turn off' },
  account: { title: 'Switch to your account only?', body: ['Your data will train AI for your account only. It won’t be used for shared training with other companies. AI features keep working.'], ok: 'Switch' },
};
const FAQ: [string, string][] = [
  ['Does using an AI feature mean my data is used for training?', 'Only if AI training is on. You choose it here, and you can change it at any time.'],
  ['What happens if I turn off synthetic data?', 'Real tickets are no longer rewritten into synthetic examples. Everything else keeps working.'],
  ['Does opting out delete data already used?', 'No. Turning a setting off applies from now on and does not remove what was already used.'],
];

/** A settings row whose control may be locked, with the reason on hover. Same layout as our ToggleRow. */
function SwitchRow({ label, description, checked, onChange, disabled, lockTip }: { label: string; description: ReactNode; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean; lockTip?: string }) {
  const toggle = <Toggle aria-label={label} checked={checked} onChange={onChange} disabled={disabled} />;
  return (
    <div className="st-row">
      <div className="st-row-text"><b>{label}</b><span>{description}</span></div>
      {lockTip ? <Tip label={lockTip}><span className="aip-locked" tabIndex={0} aria-label={lockTip}>{toggle}</span></Tip> : toggle}
    </div>
  );
}

/** "See how it works": opens the explanation in a panel from the right, so the setting itself stays a plain choice. */
function SeeHow({ label = 'See how it works', onOpen }: { label?: string; onOpen: () => void }) {
  return <button type="button" className="aip-link" aria-haspopup="dialog" onClick={onOpen}>{label} <Icon name="ChevronRight" size="sm" color="currentColor" /></button>;
}

/** A panel from the right that explains one setting, with the page dimmed behind it. */
function HowPanel({ title, intro, onClose, children }: { title: string; intro: string; onClose: () => void; children: ReactNode }) {
  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={title}>
        <SliderPanel.Content.Heading customHeader={<div className="kn-sheet-head"><div><h3>{title}</h3></div></div>} />
        <SliderPanel.Content.Body className="kn-sheet-body"><div className="aip-panel"><p className="aip-intro">{intro}</p>{children}</div></SliderPanel.Content.Body>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

/** The two learning options, traced on one ticket. */
const LEARN: { value: Learning; label: string; summary: string; steps: [string, string, ('added' | 'result')?][] }[] = [
  { value: 'shared', label: 'Your account and shared learning', summary: 'Uses what AI learned at your company and at other companies that use Freshworks.', steps: [['New ticket', '“I can’t log in.”'], ['Shared learning', 'Has seen this issue at other companies', 'added'], ['Account context', 'Knows your teams and labels'], ['Result', 'Routed to the Access team as a login issue, high priority', 'result']] },
  { value: 'account', label: 'Your account only', summary: 'Uses only what AI learned at your company. Nothing is shared with other companies.', steps: [['New ticket', '“I can’t log in.”'], ['Account context', 'Knows your teams and labels'], ['Result', 'Routed to the Access team, no category or priority', 'result']] },
];

/** One ticket as the AI sees it: the fields that identify someone change, the problem stays. */
const TICKET = [
  { k: 'Requester', before: 'Alex Rivera', after: 'John Mathew', changed: true },
  { k: 'Email', before: 'alex@acme.com', after: 'john@example.com', changed: true },
  { k: 'Device', before: 'LT-10482', after: 'LT-20931', changed: true },
  { k: 'Problem', before: 'Laptop won’t turn on after last night’s update', after: 'Laptop won’t turn on after last night’s update', changed: false },
] as const;
function TicketCard({ title, side }: { title: string; side: 'before' | 'after' }) {
  return (
    <div className={`aip-ticket is-${side}`}>
      <small>{title}</small>
      <dl>
        {TICKET.map((row) => (
          <div key={row.k}>
            <dt>{row.k}</dt>
            <dd>{row.changed ? <mark>{row[side]}</mark> : row[side]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Top right of the Settings page, level with the title. */
export function ActivityLogButton() {
  const navigate = useNavigate();
  return <TextButton variant="secondary" type="button" prefixIcon="Article" onClick={() => navigate('/discover/studio-settings/activity-log')}>View activity log</TextButton>;
}

/** The title with its state beside it: green while it runs, grey when it is off or paused. */
function Titled({ text, running, off }: { text: string; running: boolean; off: string }) {
  return <span className="aip-title">{text}<Tag variant={running ? 'green' : 'gray'}>{running ? 'Running' : off}</Tag></span>;
}

export function AiPreferences() {
  const a = useAdoption();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [faq, setFaq] = useState<number | null>(null);
  const [how, setHow] = useState<'training' | 'synthetic' | null>(null);
  const prefs = a.prefs;
  const allowed = a.on ? a.entitled : true;
  const studioOn = allowed && prefs.studioOn;
  const confirm = () => {
    if (ask === 'studio') setPrefs({ studioOn: false });
    if (ask === 'training') setPrefs({ training: false });
    if (ask === 'account') setPrefs({ learning: 'account' });
    if (ask === 'synthetic') { setPrefs({ synthetic: false }); logSynthetic(false); }
    setAsk(null);
  };
  // Why the two options can't be chosen: Workforce Studio is off, or it is on but AI training is not.
  const offTip = !studioOn ? 'Paused because Workforce Studio is off.' : 'Turn on “Use your data to improve AI” to choose one.';
  const pickLearning = (next: Learning) => { if (next === prefs.learning) return; if (next === 'account') setAsk('account'); else setPrefs({ learning: 'shared' }); };
  return (
    <>
      <Section
        title={<Titled text="AI preferences" running={studioOn} off="Off" />}
        description={<>Turn Workforce Studio on or off, and choose how your data is used to improve AI. Changes apply to your account right away. <a className="aip-learn" href="#learn-more" onClick={(event) => event.preventDefault()}>Learn more</a></>}      >
        <Stack>
          <SwitchRow
            label="Workforce Studio"
            description="Turn Workforce Studio on or off for your account. Turning it off stops all live digital workers, AI training and other AI features right away. Synthetic data has its own setting."
            checked={studioOn}
            disabled={!allowed}
            lockTip={allowed ? undefined : STUDIO_LOCK_TIP[a.cohort]}
            onChange={(next) => (next ? setPrefs({ studioOn: true }) : setAsk('studio'))}
          />
        </Stack>
      </Section>

      {allowed ? (
        <Section title={<Titled text="AI training" running={studioOn && prefs.training} off={studioOn ? 'Off' : 'Paused'} />} description="AI learns from patterns in your organization’s data, so its suggestions fit your team better.">
          <Stack>
            <SwitchRow label="Use your data to improve AI" description={studioOn ? 'On, your data helps AI fit your team.' : 'Paused while Workforce Studio is off.'} checked={prefs.training} disabled={!studioOn} onChange={(next) => (next ? setPrefs({ training: true }) : setAsk('training'))} />
            <div className={`aip-learning${!studioOn || !prefs.training ? ' is-off' : ''}`}>
              <RadioCards<Learning>
                legend="Learning preference"
                name="aip-learning"
                value={prefs.learning}
                onChange={pickLearning}
                options={[
                  { value: 'shared', label: 'Your account and shared learning', badge: 'Recommended', description: 'Your data trains AI for your account and shared AI, which also learns from other companies that use Freshworks.', disabled: !studioOn || !prefs.training, disabledTip: offTip },
                  { value: 'account', label: 'Your account only', description: 'Your data trains AI for your account only. Shared training with other companies is off.', disabled: !studioOn || !prefs.training, disabledTip: offTip },
                ]}
              />
            </div>
            <SeeHow label="See how the two options compare" onOpen={() => setHow('training')} />
          </Stack>
        </Section>
      ) : null}

      <Section title="Synthetic data" description="Real tickets are rewritten with made-up names, email addresses and other personal details. The problem stays the same.">
        <Stack>
          <SwitchRow label="Rewrite tickets as synthetic data" description="Synthetic data keeps the problem in a real ticket and changes the identifying details." checked={prefs.synthetic} onChange={(next) => (next ? (setPrefs({ synthetic: true }), logSynthetic(true)) : setAsk('synthetic'))} />
          <SeeHow onOpen={() => setHow('synthetic')} />
        </Stack>
      </Section>

      <Section title="Top questions">
        <div className="aip-faq">
          {FAQ.map(([q, answer], i) => (
            <div key={q}>
              <button type="button" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>{q}<Icon name={faq === i ? 'ChevronUp' : 'ChevronDown'} size="sm" color="currentColor" /></button>
              {faq === i ? <p>{answer}</p> : null}
            </div>
          ))}
        </div>
      </Section>

      {how === 'training' ? (
        <HowPanel title="How the two options compare" intro="The same ticket, handled with each option. Shared learning adds what AI has seen at other companies, so it matches more precisely." onClose={() => setHow(null)}>
          {LEARN.map((option) => {
            const current = prefs.learning === option.value;
            const locked = !studioOn || !prefs.training;
            return (
              <section key={option.value} className={`aip-compare${current ? ' is-current' : ''}`} aria-label={option.label}>
                <header>
                  <b>{option.label}</b>
                  {current ? <span className="aip-tag">Current</span> : null}
                </header>
                <p>{option.summary}</p>
                <ol className="aip-trace">
                  {option.steps.map(([k, v, kind]) => <li key={k} className={kind ? `is-${kind}` : undefined}><b>{k}</b><span>{v}</span></li>)}
                </ol>
                {current ? null : <TextButton variant="secondary" size="mini" type="button" disabled={locked} onClick={() => { setHow(null); pickLearning(option.value); }}>Use this option</TextButton>}
              </section>
            );
          })}
        </HowPanel>
      ) : null}

      {how === 'synthetic' ? (
        <HowPanel title="How synthetic data works" intro="Before a ticket is used for AI training, a copy is made with the identifying details replaced. AI learns from the copy." onClose={() => setHow(null)}>
          <div className="aip-rewrite">
            <TicketCard title="Real ticket" side="before" />
            <TicketCard title="Synthetic copy used for training" side="after" />
          </div>
          <ul className="aip-key">
            <li><mark>Changed</mark>Names, email addresses, device and asset IDs</li>
            <li><span className="aip-kept">Kept</span>The problem, so AI still learns how to solve it</li>
            <li><span className="aip-kept">Original</span>Your real ticket is not changed. Your team sees it as it was.</li>
          </ul>
        </HowPanel>
      ) : null}

      {ask ? (
        <Modal open onOpenChange={(open) => { if (!open) setAsk(null); }}>
          <Modal.Content size="sm" placement="center">
            <Modal.Header title={ASK[ask].title} />
            <Modal.Body>{ASK[ask].body.map((line) => <p key={line} className="aip-modal-p">{line}</p>)}</Modal.Body>
            <Modal.Footer>
              <TextButton variant="secondary" type="button" onClick={() => setAsk(null)}>Cancel</TextButton>
              <TextButton variant="primary" type="button" onClick={confirm}>{ASK[ask].ok}</TextButton>
            </Modal.Footer>
          </Modal.Content>
        </Modal>
      ) : null}
    </>
  );
}
