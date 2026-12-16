import { useEffect, useRef, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { ConnectFlow } from '../../../../components/ConnectFlow';
import { Segmented } from '../../../../components/ui/Segmented';
import {
  CUSTOM_CONDITIONS, LAUNCH_APP, LAUNCH_WHERE, channelComplete, dispatchStudio, resolvePerson, useStudio, type ChannelSetup, type SetupChannel,
} from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';
import { CHANNELS, ChannelCards, channelSummary, listWords } from '../launch/ChannelCards';
import { PeoplePicker } from '../launch/PeoplePicker';

/*
  One channel, set up in a few seconds, in the same calm style as the sentence above it.
  Where: the Slack workspace (three to pick from), the whole organisation for Teams, the primary portal for the portal.
  Who can ask: Everyone, or Specific people (search to add, or paste a list). Custom conditions keep the full form, because
  rules need room; choosing them opens it.
  Nothing is kept until Save. Teams that is not connected yet asks you to connect it first.
*/

const ORG = 'Whole organisation';
type Who = 'everyone' | 'pilot' | 'rules';

export function ChannelEditor({ channel, onDone, onNote, onDirty }: {
  channel: SetupChannel;
  onDone: () => void;
  onNote: (text: string) => void;
  onDirty: (name: string | null) => void;
}) {
  const state = useStudio();
  const name = CHANNELS.find(([c]) => c === channel)![1];
  const key = CHANNELS.find(([c]) => c === channel)![2];
  const saved = state.channelSettings[channel];
  const needsConnect = channel === 'teams' && !state.chatConnected['Microsoft Teams'];
  const [draft, setDraft] = useState<ChannelSetup>(() => ({
    ...saved,
    where: saved.where || (channel === 'teams' ? ORG : channel === 'portal' ? LAUNCH_WHERE.portal.options[0]! : ''),
    audience: saved.audience ?? 'everyone',
  }));
  const [people, setPeople] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [full, setFull] = useState(saved.audience === 'rules');
  const heading = useRef<HTMLHeadingElement>(null);
  // The chip's popover gives focus back as it closes, so the editor takes it a moment later.
  useEffect(() => { const t = window.setTimeout(() => heading.current?.focus({ preventScroll: false }), 80); return () => window.clearTimeout(t); }, []);

  const same = JSON.stringify({ w: draft.where, a: draft.audience, p: draft.people }) === JSON.stringify({ w: saved.where, a: saved.audience, p: saved.people });
  const missing = !draft.where ? 'Choose a workspace' : draft.audience === 'pilot' && !draft.people.length ? 'Add at least one person' : null;
  useEffect(() => { onDirty(same ? null : name); return () => onDirty(null); }, [same, name, onDirty]);

  const save = () => {
    if (missing) return;
    dispatchStudio({ type: 'channelSetup', channel, patch: { where: draft.where, audience: draft.audience, people: draft.people } });
    onNote(`${name} saved. ${channelSummary(draft, channel)}.`);
    onDone();
  };
  const chosen = draft.people.map(resolvePerson);

  return (
    <section className="ce" aria-labelledby={`ce-h-${channel}`}>
      <header className="ce-h">
        <span className="ce-m" aria-hidden="true"><AppMark app={LAUNCH_APP[key]} /></span>
        <h3 id={`ce-h-${channel}`} ref={heading} tabIndex={-1}>{name}</h3>
        <TextButton variant="link" size="mini" type="button" onClick={onDone}>{same ? 'Close' : 'Cancel'}</TextButton>
      </header>

      {needsConnect ? (
        <div className="ce-connect">
          <p>Connect Microsoft Teams from the marketplace first. It takes a minute, and nothing is posted until you deploy.</p>
          <TextButton variant="primary" size="mini" type="button" aria-haspopup="dialog" onClick={() => setConnecting(true)}>Connect Microsoft Teams</TextButton>
        </div>
      ) : full ? (
        // Rules need room, so custom conditions use the full form.
        <>
          <ChannelCards onNote={onNote} onDirty={onDirty} allowRules initialOpen={channel} only={channel} />
          <TextButton variant="link" size="mini" type="button" onClick={() => { setFull(false); setDraft((d) => ({ ...d, audience: d.audience === 'rules' ? 'everyone' : d.audience })); }}>Back to Everyone or Specific people</TextButton>
        </>
      ) : (
        <>
          <div className="ce-row">
            <span className="ce-l" id={`ce-where-${channel}`}>Where</span>
            {channel === 'slack' ? (
              <Segmented label="Slack workspace" value={draft.where} onChange={(where) => setDraft((d) => ({ ...d, where }))} options={LAUNCH_WHERE.slack.options.map((o) => ({ id: o, label: o }))} />
            ) : <span className="ce-v">{channel === 'teams' ? `${ORG}, in Microsoft Teams` : 'Employee portal (your primary portal)'}</span>}
          </div>

          <div className="ce-row">
            <span className="ce-l">Who can ask</span>
            <Segmented label="Who can ask" value={draft.audience ?? 'everyone'} onChange={(v) => { const a = v as Who; if (a === 'rules') { setFull(true); return; } setDraft((d) => ({ ...d, audience: a })); if (a === 'pilot' && !draft.people.length) setPeople(true); }}
              options={[{ id: 'everyone', label: 'Everyone' }, { id: 'pilot', label: 'Specific people' }, ...(CUSTOM_CONDITIONS ? [{ id: 'rules', label: 'Custom conditions' }] : [])]} />
          </div>

          {draft.audience === 'pilot' ? (
            <div className="ce-people">
              {chosen.length ? (
                <span><b>{chosen.length} {chosen.length === 1 ? 'person' : 'people'}</b> {listWords(chosen.slice(0, 3).map((p) => p.name.split(' ')[0]!))}{chosen.length > 3 ? ` and ${chosen.length - 3} more` : ''}</span>
              ) : <span>No one yet. Search for people, or paste a list of emails.</span>}
              <TextButton variant="secondary" size="mini" type="button" aria-haspopup="dialog" onClick={() => setPeople(true)}>{chosen.length ? 'Change people' : 'Add people'}</TextButton>
            </div>
          ) : null}

          <footer className="ce-f">
            <TextButton variant="primary" size="mini" type="button" disabled={Boolean(missing) || same} onClick={save}>Save {name}</TextButton>
            <span className="ce-note" aria-live="polite">{missing ?? (same ? (channelComplete(saved) ? 'Saved' : '') : 'Not saved yet')}</span>
          </footer>
        </>
      )}

      {people ? (
        <PeoplePicker
          title={`Who can ask in ${name}?`}
          reason={channel === 'portal' ? 'Only these people see Concierge in the portal until you open it to everyone.' : `Only these people can ask Concierge in ${name}. Nothing is created there.`}
          value={draft.people}
          onSelect={(ids) => setDraft((d) => ({ ...d, people: ids }))}
          onClose={() => setPeople(false)}
        />
      ) : null}
      {connecting ? (
        <ConnectFlow open app="Microsoft Teams" access="Answer employees in team channels and in chat" onOpenChange={(o) => { if (!o) setConnecting(false); }}
          onApprove={() => { dispatchStudio({ type: 'chat', app: 'Microsoft Teams', on: true }); onNote('Microsoft Teams connected. Choose who can ask.'); }} />
      ) : null}
    </section>
  );
}
