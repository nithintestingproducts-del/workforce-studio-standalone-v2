import { Icon } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { WORKER_SLUG, type Channel, type FeedbackStyle } from '../../../lib/studio';

const HEX = /^#[0-9a-f]{6}$/i;
export const DEFAULT_ACCENT = '#2C5CC5';
const safe = (accent: string) => (HEX.test(accent) ? accent : DEFAULT_ACCENT);

export type Identity = { name: string; logo: string | null; accent: string; description: string };
export type PreviewMessage = { from: 'employee' | 'worker'; text: string; rating?: FeedbackStyle };

/** The icon: the uploaded logo, or the Concierge mark until there is one. Always a squircle. */
export function AppIcon({ logo, size }: { logo: string | null; size: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`st-sk-icon is-${size}`}>
      {logo ? <img src={logo} alt="" /> : <WorkerAvatar worker={WORKER_SLUG.wc} size={size === 'lg' ? 'lg' : 'sm'} motion="none" />}
    </span>
  );
}

function Rating({ style }: { style: FeedbackStyle }) {
  if (style === 'thumbs') {
    return <span className="st-cp-rate"><span><Icon name="Upvote" size="sm" />Yes</span><span><Icon name="Downvote" size="sm" />No</span></span>;
  }
  if (style === 'faces') {
    return <span className="st-cp-rate is-icons"><span aria-label="Good"><Icon name="CSATHappy" size="md" /></span><span aria-label="Okay"><Icon name="CSATNeutral" size="md" /></span><span aria-label="Bad"><Icon name="CSATSad" size="md" /></span></span>;
  }
  return <span className="st-cp-rate is-icons">{[1, 2, 3, 4, 5].map((n) => <span key={n} aria-label={`${n} of 5`}><Icon name="FavouriteStar" size="md" /></span>)}</span>;
}

/** How each channel draws its profile: Slack's banner card, Teams' app tile, the portal's chat header. */
function Profile({ channel, identity }: { channel: Channel; identity: Identity }) {
  const accent = safe(identity.accent);
  if (channel === 'portal') {
    return (
      <div className="st-cp-head" style={{ background: accent }}>
        <AppIcon logo={identity.logo} size="sm" />
        <span><b>{identity.name}</b><small>{identity.description || 'No description yet.'}</small></span>
      </div>
    );
  }
  if (channel === 'teams') {
    return (
      <div className="st-cp-tile">
        <span className="st-cp-tile-icon" style={{ background: accent }}><AppIcon logo={identity.logo} size="md" /></span>
        <span><b>{identity.name}</b><small>{identity.description || 'No description yet.'}</small></span>
      </div>
    );
  }
  return (
    <div className="st-sk-card">
      <span className="st-sk-band" style={{ background: accent }} />
      <AppIcon logo={identity.logo} size="lg" />
      <b>{identity.name}<span className="st-sk-app">App</span></b>
      <p>{identity.description || 'No description yet.'}</p>
    </div>
  );
}

function Message({ channel, identity, message }: { channel: Channel; identity: Identity; message: PreviewMessage }) {
  const worker = message.from === 'worker';
  const body = <>{message.text ? <p>{message.text}</p> : null}{message.rating ? <Rating style={message.rating} /> : null}</>;
  if (channel === 'slack') {
    return (
      <div className="st-sk-msg">
        {worker ? <AppIcon logo={identity.logo} size="sm" /> : <span className="st-sk-icon is-sm is-person" aria-hidden="true">PR</span>}
        <div>
          <span className="st-sk-meta"><b>{worker ? identity.name : 'Priya Ramesh'}</b>{worker ? <span className="st-sk-app">App</span> : null}<time>{worker ? '10:42 AM' : '10:41 AM'}</time></span>
          {body}
        </div>
      </div>
    );
  }
  // Teams and the portal both draw bubbles: the employee on the right, the worker on the left.
  return (
    <div className={`st-cp-msg is-${channel}${worker ? '' : ' is-mine'}`}>
      {worker ? <AppIcon logo={identity.logo} size="sm" /> : null}
      <div className="st-cp-bubble">
        {worker && channel === 'teams' ? <span className="st-cp-meta"><b>{identity.name}</b><time>10:42 AM</time></span> : null}
        {body}
      </div>
    </div>
  );
}

/**
 * One preview, drawn the way Slack shows it. Teams and the portal are not previewed for now, so there is no switcher;
 * `Profile` and `Message` still draw all three, so a channel can come back by passing it here.
 */
export function ChannelPreview({ channel = 'slack', identity, profile, messages }: {
  channel?: Channel; identity: Identity; profile?: boolean; messages: PreviewMessage[];
}) {
  return (
    <aside className={`st-preview st-cp is-${channel}`} aria-label="Preview">
      <div className="st-cp-top">
        <small>Preview</small>
      </div>
      <div className="st-cp-stage">
        {profile ? <Profile channel={channel} identity={identity} /> : null}
        {messages.length ? (
          <div className="st-sk-log">
            {messages.map((message, i) => <Message key={i} channel={channel} identity={identity} message={message} />)}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
