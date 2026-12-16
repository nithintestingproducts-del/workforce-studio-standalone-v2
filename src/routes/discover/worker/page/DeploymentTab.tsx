import { Segmented } from '../../../../components/ui/Segmented';
import { TextButton, Toggle } from '@freshworks/dew-components';
import { isLive } from './derive';
import { useWorkerPage } from './context';
import { ServiceLogo } from './marks';

type ChannelId = 'teams' | 'slack' | 'portal' | 'email';

type Setting = { key: string; label: string; help: string };

const CHANNELS: {
  id: ChannelId;
  name: string;
  letter: string;
  where: string;
  need: string;
}[] = [
  { id: 'teams', name: 'Microsoft Teams', letter: 'T', where: 'Personal chat and team channels', need: 'Needs a Microsoft 365 admin to approve the app' },
  { id: 'slack', name: 'Slack', letter: 'S', where: 'Direct messages and channels like #it-help', need: 'Needs a Slack admin to install the app' },
  { id: 'portal', name: 'Portal', letter: 'P', where: 'A chat on your Freshservice service portal', need: 'Already part of Freshservice. Nothing to install' },
  { id: 'email', name: 'Email', letter: '@', where: 'Replies to emails sent to it@acme.com', need: 'Uses a support mailbox you already have in Freshservice' },
];

const GROUPS: Record<ChannelId, { title: string; rows: Setting[] }[]> = {
  teams: [
    { title: 'Where it shows up', rows: [
      { key: 'dm', label: 'Personal chat', help: 'People message it one to one.' },
      { key: 'chn', label: 'Team channels', help: 'Add it to channels like IT Help.' },
      { key: 'mention', label: 'In channels, only reply when @mentioned', help: 'So it doesn’t answer every message.' },
    ] },
    { title: 'How it replies', rows: [
      { key: 'cards', label: 'Answers as cards with buttons', help: '“Open a ticket” and “Talk to a person” are one tap.' },
      { key: 'notify', label: 'Tell people when their ticket changes', help: 'A Teams message, not an email.' },
    ] },
  ],
  slack: [
    { title: 'Where it shows up', rows: [
      { key: 'dm', label: 'Direct messages', help: 'People message it one to one.' },
      { key: 'chn', label: 'Channels · #it-help', help: 'Add it to more channels any time.' },
      { key: 'mention', label: 'In channels, only reply when @mentioned', help: 'So it doesn’t answer every message.' },
    ] },
    { title: 'How it replies', rows: [
      { key: 'thread', label: 'Reply in a thread', help: 'Keeps channels tidy.' },
      { key: 'emoji', label: 'React with a ticket emoji to open a ticket', help: 'Anyone can turn a message into a ticket.' },
      { key: 'notify', label: 'Tell people when their ticket changes', help: 'A Slack message, not an email.' },
    ] },
  ],
  portal: [
    { title: 'Where it shows up', rows: [
      { key: 'home', label: 'On every portal page', help: 'A chat button in the corner.' },
      { key: 'form', label: 'Before the ticket form', help: 'Suggests an answer before someone files a ticket.' },
      { key: 'kb', label: 'On knowledge articles', help: 'People can ask a follow-up question.' },
    ] },
    { title: 'How it replies', rows: [
      { key: 'sugg', label: 'Show suggested questions', help: 'Three common questions when the chat opens.' },
      { key: 'notify', label: 'Show ticket updates in the chat', help: 'People see status without opening the ticket.' },
    ] },
  ],
  email: [
    { title: 'How it replies', rows: [
      { key: 'attach', label: 'Read screenshots and attachments', help: 'Helps it understand error messages.' },
      { key: 'once', label: 'One automatic reply per email thread', help: 'After that, a person takes over.' },
    ] },
  ],
};

const LOCKS: Record<ChannelId, [string, string][]> = {
  teams: [['People outside Acme', 'Never']],
  slack: [['Slack Connect, people outside Acme', 'Never']],
  portal: [['Sign-in', 'Always required']],
  email: [['People outside Acme', 'Never replies']],
};

const WHO: Record<ChannelId, [string, string, string]> = {
  teams: ['Everyone', 'English, German, French', 'Always on'],
  slack: ['Everyone', 'English', 'Always on'],
  portal: ['Everyone', 'English', 'Always on'],
  email: ['Everyone', 'English', 'Mon–Fri, 8:00–19:00'],
};

const QUESTION = 'How do I connect to the VPN?';
const ANSWER = 'Open GlobalProtect, choose “Acme-EU”, and sign in with your Acme account.';

function onSetting(settings: Record<string, boolean>, id: ChannelId, key: string) {
  return Boolean(settings[`${id}.${key}`]);
}

function Preview({ id, settings, emailMode }: { id: ChannelId; settings: Record<string, boolean>; emailMode: 'draft' | 'reply' }) {
  if (id === 'teams') {
    return (
      <div className="wp-pv">
        <div className="wp-pvh" style={{ background: '#4b53bc' }}>Employee Concierge · Chat</div>
        <div className="wp-pvb">
          <div className="wp-pm is-me">{QUESTION}</div>
          <div className="wp-pm">
            {ANSWER}
            {onSetting(settings, id, 'cards') ? <div className="wp-pvbtn"><span>Open a ticket</span><span>Talk to a person</span></div> : null}
          </div>
        </div>
      </div>
    );
  }
  if (id === 'slack') {
    const thread = onSetting(settings, id, 'thread');
    return (
      <div className="wp-pv">
        <div className="wp-pvh" style={{ background: '#3f0e40' }}># it-help</div>
        <div className="wp-pvb">
          <div className="wp-pl2"><b>Priya S.</b> {onSetting(settings, id, 'mention') ? '@Concierge ' : ''}{QUESTION}</div>
          {thread ? <div className="wp-pthr">1 reply in thread</div> : null}
          <div className={`wp-pl2${thread ? ' is-in' : ''}`}><b>Concierge</b> {ANSWER}</div>
          {onSetting(settings, id, 'emoji') ? <div className="wp-pvr">Ticket 1</div> : null}
        </div>
      </div>
    );
  }
  if (id === 'portal') {
    return (
      <div className="wp-pv">
        <div className="wp-pvh" style={{ background: '#2563eb' }}>Acme IT help</div>
        <div className="wp-pvb">
          <div className="wp-pm">Hi! Ask me anything about IT or HR.</div>
          {onSetting(settings, id, 'sugg') ? <div className="wp-pvbtn"><span>Reset my password</span><span>Connect to VPN</span></div> : null}
          <div className="wp-pm is-me">{QUESTION}</div>
          <div className="wp-pm">{ANSWER}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="wp-pv">
      <div className="wp-pvh" style={{ background: '#475467' }}>Re: {QUESTION}</div>
      <div className="wp-pvb">
        {emailMode === 'draft' ? <div className="wp-pdraft">Draft for an agent · not sent yet</div> : null}
        <div className="wp-pem">
          <b>From:</b> it@acme.com<br />
          <b>To:</b> priya@acme.com<br /><br />
          Hi Priya,<br />
          {ANSWER}<br /><br />
          Reply to this email if it doesn’t work.
        </div>
      </div>
    </div>
  );
}

export default function DeploymentTab() {
  const { state, dispatch, withUndo } = useWorkerPage();
  const live = isLive(state);
  const detail = CHANNELS.find((channel) => channel.id === state.dep);
  const connected = Object.keys(state.chan).length;

  if (detail) {
    const on = Boolean(state.chan[detail.id]);
    const groups = GROUPS[detail.id];
    const who = WHO[detail.id];
    const whoLabel = state.audience === 'it' ? 'Your IT team first' : who[0];
    return (
      <>
        <button type="button" className="wp-link" onClick={() => dispatch({ type: 'dep', id: null })}>‹ All channels</button>
        <div className="ui-card is-raised pad-none wp-pad wp-dhd" style={{ marginTop: 12 }}>
          <ServiceLogo id={detail.id} size={48} />
          <div className="l"><h2>{detail.name}</h2><p className="wp-d">{detail.where}</p></div>
          {on ? <span className={`ui-badge ${live ? 'is-success' : 'is-info'}`}>{live ? 'Live' : 'Ready'}</span> : <span className="ui-badge">Not connected</span>}
          {on ? null : (
            <TextButton variant="primary" size="default" type="button" onClick={() => dispatch({ type: 'chan', id: detail.id })}>
              Connect {detail.name}
            </TextButton>
          )}
        </div>
        {on ? null : (
          <div className="ui-card is-raised pad-none wp-note is-info" style={{ marginTop: 12 }}>
            <div>
              <b>Before you connect</b>
              <span>{detail.need}. It can only read messages sent to the Concierge, and reply.</span>
            </div>
          </div>
        )}
        <div className="wp-dgrid">
          <div className="wp-dstack">
            {detail.id === 'portal' ? (
              <div className="ui-card is-raised pad-none wp-pad">
                <h3 style={{ marginBottom: 4 }}>How it looks</h3>
                <div className="wp-row">
                  <div className="l"><b>Name</b><span>Acme IT help</span></div>
                  <TextButton variant="secondary" size="default" type="button" onClick={() => dispatch({ type: 'toast', text: 'Edit the name (demo)' })}>Edit</TextButton>
                </div>
                <div className="wp-row">
                  <div className="l"><b>Greeting</b><span>Hi! Ask me anything about IT or HR.</span></div>
                  <TextButton variant="secondary" size="default" type="button" onClick={() => dispatch({ type: 'toast', text: 'Edit the greeting (demo)' })}>Edit</TextButton>
                </div>
              </div>
            ) : null}
            {detail.id === 'email' ? (
              <div className="ui-card is-raised pad-none wp-pad">
                <h3 style={{ marginBottom: 4 }}>Mailbox</h3>
                <div className="wp-row">
                  <div className="l"><b>it@acme.com</b><span>Emails here still become tickets. The Concierge reads each new one first.</span></div>
                  <TextButton variant="secondary" size="default" type="button" onClick={() => dispatch({ type: 'toast', text: 'Choose another Freshservice mailbox (demo)' })}>Change</TextButton>
                </div>
              </div>
            ) : null}
            {groups.map((group, index) => (
              <div className="ui-card is-raised pad-none wp-pad" key={group.title}>
                <h3 style={{ marginBottom: 4 }}>{group.title}</h3>
                {detail.id === 'email' && group.title === 'How it replies' ? (
                  <>
                    <Segmented
                      label="Email"
                      value={state.emailMode}
                      onChange={(value) => dispatch({ type: 'email-mode', value: value as 'draft' | 'reply' })}
                      options={[
                        { id: 'draft', label: 'Draft a reply for an agent' },
                        { id: 'reply', label: 'Reply on its own' },
                      ]}
                    />
                    <p className="wp-d" style={{ marginBottom: 4 }}>
                      {state.emailMode === 'draft' ? 'An agent reads the draft and sends it. A safe way to start.' : 'It replies straight away when it knows the answer.'}
                    </p>
                  </>
                ) : null}
                {group.rows.map((row) => (
                  <div className="wp-row" key={row.key}>
                    <div className="l"><b>{row.label}</b><span>{row.help}</span></div>
                    <Toggle checked={Boolean(state.channelSettings[`${detail.id}.${row.key}`])} aria-label={row.label} onChange={() => dispatch({ type: 'cfg', key: `${detail.id}.${row.key}` })} />
                  </div>
                ))}
                {index === groups.length - 1 ? LOCKS[detail.id].map(([label, value]) => (
                  <div className="wp-row" key={label}>
                    <div className="l"><b>{label}</b></div>
                    <span className="wp-lock">{value}</span>
                  </div>
                )) : null}
              </div>
            ))}
            <div className="ui-card is-raised pad-none wp-pad">
              <h3 style={{ marginBottom: 4 }}>Who and when</h3>
              {([['Who can use it', whoLabel], ['Languages', who[1]], ['Hours', who[2]]] as const).map(([label, value]) => (
                <div className="wp-row" key={label}>
                  <div className="l"><b>{label}</b><span>{value}</span></div>
                  <TextButton variant="secondary" size="default" type="button" onClick={() => dispatch({ type: 'toast', text: `Edit ${label.toLowerCase()} for ${detail.name} (demo)` })}>Edit</TextButton>
                </div>
              ))}
            </div>
          </div>
          <div className="wp-dprev">
            <div className="wp-eyebrow" style={{ marginBottom: 8 }}>Preview · how people see it</div>
            <Preview id={detail.id} settings={state.channelSettings} emailMode={state.emailMode} />
            {on ? (
              <div style={{ marginTop: 12 }}>
                <TextButton
                  variant="secondary"
                  size="default"
                  type="button"
                  onClick={() => {
                    if (live && Object.keys(state.chan).length <= 1) {
                      dispatch({ type: 'toast', text: 'It’s live, so it needs at least one channel.' });
                      return;
                    }
                    withUndo({ type: 'chan-off', id: detail.id });
                  }}
                >
                  Disconnect {detail.name}
                </TextButton>
              </div>
            ) : null}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="wp-lead">Where employees reach the Concierge. It’s the only worker people talk to, so it’s the only one you deploy. Every channel uses the same knowledge, workflows and handoff rules.</p>
      <section className="wp-section" id="sec_chan">
        <div className="wp-sh"><div><h3>Channels</h3><p className="wp-d">{connected ? `${connected} of 4 connected. Open one to change how it behaves there.` : 'Connect at least one. You can add the others later.'}</p></div></div>
        <div className="wp-chg">
          {CHANNELS.map((channel) => {
            const on = Boolean(state.chan[channel.id]);
            return (
              <button key={channel.id} type="button" className="ui-card is-raised pad-none wp-chc" onClick={() => dispatch({ type: 'dep', id: channel.id })}>
                <ServiceLogo id={channel.id} size={40} />
                <span className="l"><b>{channel.name}</b><span>{channel.where}</span></span>
                {on ? <span className={`ui-badge ${live ? 'is-success' : 'is-info'}`}>{live ? 'Live' : 'Ready'}</span> : <span className="ui-badge">Not connected</span>}
              </button>
            );
          })}
        </div>
      </section>
      <section id="sec_aud">
        <div className="wp-sh"><div><h3>Who goes first</h3><p className="wp-d">Applies to every channel. Start small, then widen.</p></div></div>
        <div className="wp-cols">
          <button type="button" className={`wp-choice${state.audience === 'it' ? ' is-on' : ''}`} onClick={() => dispatch({ type: 'audience', value: 'it' })}><b>Your IT team</b><span>25 people. They meet it before employees do. Recommended.</span></button>
          <button type="button" className={`wp-choice${state.audience === 'all' ? ' is-on' : ''}`} onClick={() => dispatch({ type: 'audience', value: 'all' })}><b>Everyone</b><span>All 1,240 employees.</span></button>
        </div>
      </section>
    </>
  );
}
