import { useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { FS_ACCOUNT_USERS, NOTIFY_CHANNELS, type NotifyChannel } from '../../../lib/studio';
import { SidePicker } from '../rollout/launch/SidePicker';
import { Section, SelectRow } from './parts';
import type { Patch } from './types';
import '../rollout/launch/launch.css';

const words = (names: string[]) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`);

/**
 * Who is told when something is waiting for review, and whether Slack or Teams hear about it too. Knowledge Curator and Automation
 * Architect both only ever suggest, so both end their settings with these two questions, built once here.
 */
export function NotifySections({ notify, patch }: { notify: { people: string[]; channel: NotifyChannel }; patch: Patch }) {
  const [picking, setPicking] = useState(false);
  const chosen = FS_ACCOUNT_USERS.filter((user) => notify.people.includes(user.id));
  return (
    <>
      <Section title="Who should be notified?" description="These people get an email when something is waiting for review.">
        <div className="st-row">
          <div className="st-row-text">
            <b>{chosen.length ? `${chosen.length} ${chosen.length === 1 ? 'person' : 'people'}` : 'Nobody yet'}</b>
            <span>{chosen.length ? `${words(chosen.map((user) => user.name))}. We write to their Freshservice address.` : 'Pick from the people in your Freshservice account.'}</span>
          </div>
          <TextButton variant="secondary" type="button" aria-haspopup="dialog" aria-expanded={picking} onClick={() => setPicking(true)}>{chosen.length ? 'Change people' : 'Choose people'}</TextButton>
        </div>
        {chosen.length ? (
          <ul className="st-chips is-static" aria-label="People who are notified">
            {chosen.map((user) => <li key={user.id} className="st-chip" title={user.email}>{user.name} · {user.email}</li>)}
          </ul>
        ) : null}
        {picking ? (
          <SidePicker
            title="Who should be notified?"
            reason="People in your Freshservice account. We write to each one at their account address."
            items={FS_ACCOUNT_USERS.map((user) => ({ id: user.id, label: user.name, meta: user.email }))}
            multi
            allowEmpty
            value={notify.people}
            selectLabel={(count) => (count ? `Select ${count}` : 'Select')}
            countLabel={(count) => `${count} selected`}
            onSelect={(people) => patch({ notify: { people } })}
            onClose={() => setPicking(false)}
          />
        ) : null}
      </Section>

      <Section title="Should I notify you on Slack or Teams?" description="Get a message there as well as an email when something is waiting.">
        <SelectRow
          label="Also notify on"
          value={notify.channel}
          options={NOTIFY_CHANNELS.map((option) => ({ value: option.value, label: option.label }))}
          onChange={(channel) => patch({ notify: { channel: channel as NotifyChannel } })}
        />
      </Section>
    </>
  );
}
