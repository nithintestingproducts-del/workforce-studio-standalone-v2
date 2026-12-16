import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { IconButton, TextButton, Toggle } from '@freshworks/dew-components';
import { Link } from 'react-router-dom';
import {
  CUSTOM_CONDITIONS, LAUNCH_APP, LAUNCH_WHERE, channelComplete, deployChanges, dispatchStudio, launchHand, ruleSentence, rulesComplete, resolvePerson, rulesSummary, sameSetup, useStudio,
  type ChannelSetup, type LaunchAppKey, type SetupChannel, type StudioState,
} from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';
import { ConnectFlow } from '../../../../components/ConnectFlow';
import { RuleBuilder } from './RuleBuilder';
import { PeoplePicker } from './PeoplePicker';
import { SidePicker } from './SidePicker';

/** Where employees can reach Concierge, in the order every screen lists them. */
export const CHANNELS: [SetupChannel, string, LaunchAppKey][] = [['slack', 'Slack', 'slack'], ['teams', 'Teams', 'teams'], ['portal', 'Portal', 'portal']];
/** The accordion lists the portal first: it is already there for everyone. Everywhere else keeps CHANNELS order. */
/**
 * Setting up Slack or Teams no longer creates anything in them: a pilot is just the people who may ask, in the channel you chose.
 * Flip this to bring back the private channel the Studio used to create for a pilot (the name is still kept in the draft).
 */
const CREATE_PILOT_CHANNEL = false;
/** What Teams reaches once it is connected: the whole organisation, so there is no team to choose. */
const ORG = 'Whole organisation';
/** The same spring the rest of the Studio opens things with: settles without bounce. */
const SPRING = { type: 'spring', visualDuration: 0.45, bounce: 0 } as const;
const SHOWN: [SetupChannel, string, LaunchAppKey][] = [...CHANNELS].sort((a, b) => Number(b[0] === 'portal') - Number(a[0] === 'portal'));
/** The chat apps that must be connected through the marketplace before a channel can be set up in them. Slack and the portal are open already. */
const NEEDS_CONNECT: Partial<Record<SetupChannel, string>> = { teams: 'Microsoft Teams' };
export const CHANNEL_DESC: Record<SetupChannel, string> = {
  slack: 'Requests come from Slack channels and DMs',
  teams: 'Requests come from Teams channels and chat',
  portal: 'Requests come from the employee portal, already there for everyone',
};

export const listWords = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const Tick = ({ size = 11 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** One line per channel: where it goes and who gets it. Null until it knows where. */
export function channelSummary(cs: ChannelSetup, _id?: SetupChannel): string | null {
  if (!cs.where) return null;
  if (!cs.audience) return `${cs.where}. Choose who gets it first.`;
  if (cs.audience === 'everyone') return `${cs.where}, everyone`;
  if (cs.audience === 'rules') return cs.rules.length ? `${cs.where}, ${cs.rules.length} ${cs.rules.length === 1 ? 'rule' : 'rules'}` : `${cs.where}. Set up the conditions.`;
  if (!cs.people.length) return `${cs.where}. Choose the people.`;
  return `${cs.where}, ${cs.people.length} ${cs.people.length === 1 ? 'person' : 'people'} first`;
}

/** Where a channel's requests come from and who can ask, in a sentence: "Requests come from Slack, in Acme Corp. 4 people can ask first." */
export function channelSource(cs: ChannelSetup, id: SetupChannel): string {
  const from = id === 'portal' ? `the ${cs.where || 'employee portal'}` : `${id === 'slack' ? 'Slack' : 'Teams'}${cs.where ? `, in ${cs.where}` : ''}`;
  const who = cs.audience === 'everyone' ? 'Everyone can ask.'
    : cs.audience === 'pilot' ? `${cs.people.length} ${cs.people.length === 1 ? 'person' : 'people'} can ask first.`
      : cs.audience === 'rules' ? `${cs.rules.length} ${cs.rules.length === 1 ? 'condition decides' : 'conditions decide'} who can ask.` : '';
  return `Requests come from ${from}.${who ? ` ${who}` : ''}`;
}

/** A channel's row, only what is set: where it lives and who can ask, each in semibold. */
export function channelFacts(cs: ChannelSetup, id: SetupChannel) {
  const where = cs.where || (id === 'portal' ? 'Employee portal' : id === 'slack' ? 'Slack' : 'Teams');
  const who = cs.audience === 'everyone' ? <><b>Everyone</b> can ask</>
    : cs.audience === 'pilot' ? <><b>{cs.people.length} {cs.people.length === 1 ? 'person' : 'people'}</b> can ask</>
      : cs.audience === 'rules' ? <><b>{cs.rules.length} {cs.rules.length === 1 ? 'condition' : 'conditions'}</b> {cs.rules.length === 1 ? 'decides' : 'decide'} who can ask</> : null;
  return <><b>{where}</b>{who ? <> · {who}</> : null}</>;
}

/** How one channel reads in a sentence: the pilot channel if there is one, else where it lives. */
export function reachLine(state: StudioState, id: SetupChannel, name: string): string {
  const cs = state.channelSettings[id];
  if (!cs.where) return name;
  if (cs.audience === 'rules') return `${id === 'portal' ? `the ${cs.where.toLowerCase()}` : name} (by your rules)`;
  if (id === 'portal') return cs.audience === 'pilot' ? `the ${cs.where.toLowerCase()}, for ${cs.people.length} ${cs.people.length === 1 ? 'person' : 'people'}` : `the ${cs.where.toLowerCase()}`;
  return `${name}, ${cs.where}`;
}

/** Who a channel reaches, in a few words: "Everyone" or "6 people first". */
export function audienceLine(cs: ChannelSetup): string {
  if (cs.audience === 'rules') return `${cs.rules.length} ${cs.rules.length === 1 ? 'rule' : 'rules'}`;
  if (cs.audience === 'pilot') return `${cs.people.length} ${cs.people.length === 1 ? 'person' : 'people'} first`;
  return cs.audience === 'everyone' ? 'Everyone' : 'Not chosen';
}

type Picker = null | { kind: 'where' | 'people' | 'rules'; channel: SetupChannel };

/**
 * Slack, Teams and the portal as an accordion, one open at a time. The open card shows what is saved now; Save wakes only on a
 * change. Used by the setup flow and by Concierge's Deploy page, so a channel is set up the same way wherever you meet it.
 * `onDirty` reports the channel that has unsaved changes, so the page can hold its Deploy button until they are saved.
 * `allowRules` adds a third answer, custom conditions by requester property; only Concierge's Deploy page offers it.
 */
export function ChannelCards({ onNote, onDirty, allowRules = false, initialOpen, only }: {
  onNote: (text: string) => void; onDirty?: (name: string | null) => void; allowRules?: boolean;
  /** A channel to show already open, for a page that sends you straight to one channel's setup. */
  initialOpen?: SetupChannel | null;
  /** Show only this channel: for a page that opens one channel's setup by itself. */
  only?: SetupChannel | null;
}) {
  const state = useStudio();
  const [openCh, setOpenCh] = useState<SetupChannel | null>(initialOpen ?? null);
  const [draft, setDraft] = useState<ChannelSetup | null>(() => {
    if (!initialOpen) return null;
    const base = state.channelSettings[initialOpen];
    return { ...base, ...(initialOpen === 'teams' && !base.where ? { where: ORG } : null) };
  });
  const [picker, setPicker] = useState<Picker>(null);
  const [connecting, setConnecting] = useState<SetupChannel | null>(null);
  // Closing a card is instant for every card: the ones below must not glide up after it. Opening keeps the soft spring.
  const [snap, setSnap] = useState(false);
  const reduce = useReducedMotion();
  const changes = deployChanges(state);
  const openName = openCh ? CHANNELS.find(([c]) => c === openCh)![1] : '';
  // Only unsaved changes to a channel that is already saved can be lost, so only those hold up a deploy.
  const dirty = Boolean(openCh && draft && channelComplete(state.channelSettings[openCh]) && !sameSetup(draft, state.channelSettings[openCh]));
  useEffect(() => { onDirty?.(dirty ? openName : null); }, [dirty, openName, onDirty]);

  const focus = (id: string) => window.setTimeout(() => document.getElementById(id)?.focus({ preventScroll: true }), 70);
  /** Leaving a card without saving: a channel that was switched on but never set up goes back off, so nothing is left half done. */
  const leave = (id: SetupChannel | null) => {
    if (!id || !state.channels[id] || channelComplete(state.channelSettings[id])) return;
    dispatchStudio({ type: 'channel', channel: id, on: false });
    onNote(`${CHANNELS.find(([c]) => c === id)![1]} is off until it is set up.`);
  };
  const toggle = (id: SetupChannel) => {
    setPicker(null);
    if (openCh === id) { leave(id); setSnap(true); setOpenCh(null); setDraft(null); return; }
    leave(openCh);
    setSnap(false);
    // Teams is connected for the whole organisation, so there is no team to pick: it goes straight to who gets it.
    const base = state.channelSettings[id];
    setOpenCh(id); setDraft({ ...base, ...(id === 'teams' && !base.where ? { where: ORG } : null) });
  };
  const close = () => { const id = openCh; leave(id); setSnap(true); setOpenCh(null); setDraft(null); setPicker(null); if (id) focus(`lc-chb-${id}`); };
  const save = () => {
    if (!openCh || !draft || !channelComplete(draft)) return;
    const id = openCh;
    // Saving keeps the setup and nothing else. Whether the channel is in the deploy is the switch's job, never a side effect of Save.
    dispatchStudio({ type: 'channelSetup', channel: id, patch: draft });
    onNote(`${openName} saved. ${channelSummary(draft, id)}.`);
    setSnap(true);
    setOpenCh(null); setDraft(null); setPicker(null);
    focus(`lc-chb-${id}`);
  };
  /** The switch: on puts the channel in the deploy and, if it has no setup yet, opens the setup. Off leaves it out and keeps its setup. */
  const switchChannel = (id: SetupChannel, name: string, next: boolean, ready: boolean) => {
    if (!next) {
      if (openCh === id) { setSnap(true); setOpenCh(null); setDraft(null); setPicker(null); }
      include(id, name, false);
      return;
    }
    dispatchStudio({ type: 'channel', channel: id, on: true });
    if (ready) { onNote(`${name} is in the deploy.`); return; }
    if (openCh !== id) { leave(openCh); setSnap(false); setPicker(null); setOpenCh(id); setDraft({ ...state.channelSettings[id], ...(id === 'teams' && !state.channelSettings[id].where ? { where: ORG } : null) }); }
    onNote(`${name} is on. Set it up to deploy there.`);
  };
  /** Leave a channel out of the deploy, or put it back. Its setup is kept either way. */
  const include = (id: SetupChannel, name: string, next: boolean) => {
    dispatchStudio({ type: 'channel', channel: id, on: next });
    onNote(next ? `${name} is in the deploy.` : `${name} is left out of the deploy.`);
  };

  return (
    <>
      <div className="lc-chcards">
        {SHOWN.filter(([id]) => !only || id === only).map(([id, name, key]) => {
          const on = state.channels[id];
          const saved = state.channelSettings[id];
          const isOpen = openCh === id && draft !== null;
          const ready = channelComplete(saved);
          const done = on && ready;
          // After a deploy, say what the next update will do to this channel.
          const change = changes.find((item) => item.kind === 'channel' && item.target === id);
          const chip = change ? (change.line === 'Removed' ? 'Goes off on update' : change.line.startsWith('Added') ? 'Goes live on update' : 'Changed') : null;
          // A channel that needs the marketplace and is not connected yet: no accordion, just Connect. Once connected it opens like the others.
          const app = NEEDS_CONNECT[id];
          if (app && !state.chatConnected[app]) {
            return (
              <div key={id} id={`lc-ch-${id}`} className="lc-chcard is-connect">
                <div className="lc-chhead">
                  <AppMark app={LAUNCH_APP[key]} />
                  <span className="lc-chhead-t"><b>{name}</b><small>Not connected. Connect {app} to deploy there.</small></span>
                  <TextButton variant="secondary" type="button" aria-haspopup="dialog" aria-expanded={connecting === id} onClick={() => setConnecting(id)}>Connect</TextButton>
                </div>
              </div>
            );
          }
          return (
            // `layout="position"` lets the cards below an opening one glide to their new place instead of jumping (transform only).
            // Measured only when a channel opens or closes: when a card above this list grows or shrinks, the rows move with their card at once.
            <motion.div key={id} id={`lc-ch-${id}`} layout={reduce ? false : 'position'} layoutDependency={openCh} transition={snap ? { duration: 0 } : SPRING} className={`lc-chcard${isOpen ? ' is-edit' : done ? ' is-done' : on ? ' is-on' : ''}`}>
              <h3 className="lc-chh3">
                <button type="button" id={`lc-chb-${id}`} className="lc-chhead" aria-expanded={isOpen} aria-controls={`lc-chp-${id}`} onClick={() => toggle(id)}>
                  <AppMark app={LAUNCH_APP[key]} />
                  <span className="lc-chhead-t">
                    <b>{name}{chip ? <em>{chip}</em> : null}</b>
                    <small className={ready ? 'lc-chfacts' : undefined}>{ready ? channelFacts(saved, id) : on ? 'Finish setting it up to deploy.' : CHANNEL_DESC[id]}</small>
                  </span>
                </button>
                {/* Every channel has the same switch, and it is the whole decision: on is in this deploy, off is not. Switching on a channel that has no setup opens its setup. Save keeps the setup and never changes the switch. */}
                <span className="lc-chsw"><small className="lc-chstate">{on ? 'Included' : 'Not included'}</small><Toggle checked={on} aria-label={`Include ${name} in the deploy`} onChange={(next) => switchChannel(id, name, next, ready)} /></span>
                <span className="lc-chevbtn"><IconButton size="mini" iconName={isOpen ? 'ChevronUp' : 'ChevronDown'} aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${name}`} aria-expanded={isOpen} aria-controls={`lc-chp-${id}`} onClick={() => toggle(id)} /></span>
              </h3>
              {isOpen ? (
                <motion.div id={`lc-chp-${id}`} role="region" aria-labelledby={`lc-chb-${id}`} initial={reduce ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
                  <ChannelForm id={id} name={name} draft={draft} saved={ready ? saved : null} setDraft={setDraft} picker={picker} allowRules={allowRules} onWhere={() => setPicker({ kind: 'where', channel: id })} onPeople={() => setPicker({ kind: 'people', channel: id })} onRules={() => setPicker({ kind: 'rules', channel: id })}
                    onClose={close} onSave={save} />
                </motion.div>
              ) : null}
            </motion.div>
          );
        })}
      </div>

      {connecting && NEEDS_CONNECT[connecting] ? (
        <ConnectFlow
          open
          app={NEEDS_CONNECT[connecting]!}
          access="Answer employees in team channels and in chat"
          onOpenChange={(open) => { if (!open) setConnecting(null); }}
          onApprove={() => {
            const app = NEEDS_CONNECT[connecting]!;
            dispatchStudio({ type: 'chat', app, on: true });
            onNote(`${app} connected. You can set it up now.`);
          }}
        />
      ) : null}

      {picker?.kind === 'where' && draft ? (
        <SidePicker
          title={LAUNCH_WHERE[picker.channel].label}
          reason="Pick the workspace your employees are in. Concierge answers there."
          items={LAUNCH_WHERE[picker.channel].options.map((o) => ({ id: o, label: o, meta: o === LAUNCH_WHERE[picker.channel].options[0] ? 'Most people start here' : undefined }))}
          value={draft.where ? [draft.where] : []}
          onSelect={([where]) => { if (where) setDraft((d) => (d ? { ...d, where } : d)); }}
          onClose={() => setPicker(null)}
        />
      ) : picker?.kind === 'people' && draft ? (
        <PeoplePicker
          title={`Who gets it first in ${openName}?`}
          reason={picker.channel === 'portal' ? 'Only these people see Concierge in the portal until you open it to everyone.' : `Only these people can ask Concierge in ${picker.channel === 'teams' ? 'Microsoft Teams' : draft.where}. Nothing is created there.`}
          value={draft.people}
          onSelect={(people) => setDraft((d) => (d ? { ...d, people } : d))}
          onClose={() => setPicker(null)}
        />
      ) : picker?.kind === 'rules' && draft ? (
        <RuleBuilder
          channel={openName}
          where={draft.where}
          rules={draft.rules}
          otherwise={draft.otherwise}
          hand={launchHand(state)}
          onUse={(rules, otherwise) => setDraft((d) => (d ? { ...d, rules, otherwise } : d))}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </>
  );
}

/** One channel being set up: where it goes, then everyone or specific people first, then Save. Nothing is kept until Save. */
function ChannelForm({ id, name, draft, saved, setDraft, picker, allowRules, onWhere, onPeople, onRules, onClose, onSave }: {
  id: SetupChannel; name: string; draft: ChannelSetup; saved: ChannelSetup | null; setDraft: (fn: (d: ChannelSetup | null) => ChannelSetup | null) => void;
  picker: Picker; allowRules: boolean; onWhere: () => void; onPeople: () => void; onRules: () => void; onClose: () => void; onSave: () => void;
}) {
  const where = LAUNCH_WHERE[id];
  const noun = where.label.split(' ').pop()!.toLowerCase();
  const chat = id !== 'portal';
  // Teams has no team to pick, so its form opens on who gets it, as step 1.
  const pickWhere = id !== 'teams';
  const at = id === 'teams' ? 'Microsoft Teams' : draft.where;
  const patch = (p: Partial<ChannelSetup>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const people = draft.people.map(resolvePerson);
  const missing = !draft.where ? `Choose a ${noun}` : !draft.audience ? 'Choose who gets it first' : draft.audience === 'pilot' && !people.length ? 'Choose at least one person'
    : draft.audience === 'rules' && !rulesComplete(draft.rules) ? 'Set up at least one complete rule' : null;
  // A third answer, Custom conditions, only where the page asks for it: Concierge's Deploy page does, the setup flow does not.
  const showRules = allowRules && CUSTOM_CONDITIONS;
  const options = ([
    ['everyone', 'Everyone', chat ? `Anyone in ${at || `the ${noun}`} can ask it.` : 'Every employee sees it in the portal.'],
    ['pilot', 'Specific people first', 'Try it with a small group. Open it to everyone later.'],
    ...(showRules ? [['rules', 'Custom conditions', 'Decide by email, department, location and more.']] : []),
  ] as [ChannelSetup['audience'] & string, string, string][]);
  // Save wakes up only when there is something to save: a new channel, or a change to a saved one.
  const sameAsSaved = Boolean(saved) && sameSetup(saved!, draft);
  return (
    <div className="lc-chset">
      {pickWhere ? <div className="lc-chstep">
        <span className={`lc-chstep-n${draft.where ? ' is-done' : ''}`} aria-hidden="true">{draft.where ? <Tick /> : '1'}</span>
        <div className="lc-chstep-b">
          <p className="lc-field" id={`lc-where-h-${id}`}><b>{id === 'portal' ? 'Your portal' : `Select your ${noun}`}</b></p>
          <div className={`lc-selcard is-plain is-row${draft.where ? ' is-set' : ''}`} role="group" aria-labelledby={`lc-where-h-${id} lc-where-v-${id}`}>
            <span className="lc-selcard-t"><b id={`lc-where-v-${id}`}>{draft.where || `Choose a ${noun}`}</b><span>{id === 'portal' ? 'Primary portal' : `${where.options.length} in your account`}</span></span>
            {/* The portal is the primary one, picked for you. Its Change button is there so the choice reads the same everywhere, and stays off. */}
            <TextButton variant="secondary" size="mini" type="button" id={`lc-where-${id}`} disabled={id === 'portal'} aria-haspopup={id === 'portal' ? undefined : 'dialog'} aria-expanded={id === 'portal' ? undefined : picker?.kind === 'where'} onClick={onWhere}>{draft.where ? 'Change' : 'Choose'}</TextButton>
          </div>
        </div>
      </div> : null}
      <div className={`lc-chstep${draft.where ? '' : ' is-wait'}${pickWhere ? '' : ' is-first'}`} aria-disabled={!draft.where}>
        <span className={`lc-chstep-n${!missing ? ' is-done' : ''}`} aria-hidden="true">{!missing ? <Tick /> : pickWhere ? '2' : '1'}</span>
        <div className="lc-chstep-b">
          <p className="lc-field" id={`lc-aud-${id}`}><b>Choose your deployment strategy</b></p>
          <div role="radiogroup" aria-labelledby={`lc-aud-${id}`} className={`lc-aud${showRules ? ' is-three' : ''}`}>
            {options.map(([v, t, d]) => (
              <label key={v} className={`lc-audopt${draft.audience === v ? ' is-on' : ''}`}>
                <input type="radio" name={`lc-aud-${id}`} disabled={!draft.where} checked={draft.audience === v} onChange={() => { patch({ audience: v }); if (v === 'rules' && allowRules && !draft.rules.length) onRules(); }} />
                <span className="lc-radio" aria-hidden="true" />
                <span><b>{t}</b><small>{d}</small></span>
              </label>
            ))}
          </div>
          {draft.audience === 'pilot' ? (
            <div className="lc-pilot lc-rise">
              {people.length ? (
                <div className="lc-pilot-row">
                  <span className="lc-pilot-av" aria-hidden="true">{people.slice(0, 5).map((p) => <i key={p.id}>{p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</i>)}{people.length > 5 ? <i className="is-more">+{people.length - 5}</i> : null}</span>
                  <span className="lc-pilot-t"><b>{people.length} {people.length === 1 ? 'person' : 'people'} first</b><small>{listWords(people.slice(0, 3).map((p) => p.name.split(' ')[0]!))}{people.length > 3 ? ` and ${people.length - 3} more` : ''}</small></span>
                  <TextButton variant="secondary" size="mini" type="button" aria-haspopup="dialog" aria-expanded={picker?.kind === 'people'} onClick={onPeople}>Change people</TextButton>
                </div>
              ) : (
                <div className="lc-pilot-empty">
                  <span className="lc-pilot-t"><b>Who should try it first?</b><small>Pick a few people from {at}. Nobody is chosen yet.</small></span>
                  <TextButton variant="primary" size="mini" type="button" aria-haspopup="dialog" aria-expanded={picker?.kind === 'people'} onClick={onPeople}>Choose people</TextButton>
                </div>
              )}
              {chat && CREATE_PILOT_CHANNEL ? (
                <label className="lc-pilot-ch">
                  <span><b>Private channel for them</b><small>We create it in {draft.where} and add these people. Only they can ask there.</small></span>
                  <input aria-label="Private channel name" value={draft.pilotChannel} onChange={(e) => patch({ pilotChannel: e.target.value })} />
                </label>
              ) : <p className="lc-pilot-note">{chat ? `Only these people can ask Concierge in ${at}. Nothing is created in ${name}.` : `Only these people see Concierge in the ${draft.where.toLowerCase()}.`}</p>}
            </div>
          ) : null}
          {draft.audience === 'rules' ? (
            <div className="lc-pilot lc-rulesum lc-rise">
              {draft.rules.length ? (
                <>
                  <ol className="lc-rulesum-list">{draft.rules.map((r, i) => <li key={r.id}><span aria-hidden="true">{i + 1}</span>{ruleSentence(r)}</li>)}</ol>
                  <div className="lc-pilot-row">
                    <span className="lc-pilot-t"><b>{rulesSummary(draft.rules, draft.otherwise)}</b><small>Checked in order. The first rule that matches decides.</small></span>
                    {allowRules
                      ? <TextButton variant="secondary" size="mini" type="button" aria-haspopup="dialog" aria-expanded={picker?.kind === 'rules'} onClick={onRules}>Edit conditions</TextButton>
                      : <Link className="lc-linkbtn" to="/discover/agents/concierge/channels">Change in Concierge Deploy</Link>}
                  </div>
                </>
              ) : (
                <div className="lc-pilot-empty">
                  <span className="lc-pilot-t"><b>No conditions yet</b><small>For example: if the requester’s email ends with @acme-eu.com, Concierge answers.</small></span>
                  <TextButton variant="primary" size="mini" type="button" aria-haspopup="dialog" aria-expanded={picker?.kind === 'rules'} onClick={onRules}>Set up conditions</TextButton>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
      <div className="lc-chfoot">
        <TextButton variant="primary" type="button" disabled={Boolean(missing) || sameAsSaved} onClick={onSave}>Save {name}</TextButton>
        <TextButton variant="secondary" type="button" onClick={onClose}>{sameAsSaved ? 'Close' : 'Cancel'}</TextButton>
        <span className="lc-chfoot-r">
          <span className={`lc-note${missing || sameAsSaved ? '' : ' is-ok'}`} aria-live="polite">{missing ?? (sameAsSaved ? '' : `${name} is ready to save.`)}</span>
        </span>
      </div>
    </div>
  );
}
