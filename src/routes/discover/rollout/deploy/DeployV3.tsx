import { useAdoptLock } from '../../../../lib/studio/adoption';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Popover, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import {
  LAUNCH, LAUNCH_APP, LAUNCH_GROUPS, SPECIALISTS, WORKER_ORDER, WORKER_SLUG, channelComplete, deployBlocker, deploySelection,
  dispatchStudio, deployChanges, deployedParts, getStudioState, hasAnythingToDeploy, launchHand, rejoiningUpdates, undoAllDeployChanges, useStudio,
  workerById, workerPath, workerProgress, type SetupChannel, type WorkerId,
} from '../../../../lib/studio';
import { WORKERS as MODEL } from '../../../onboarding/tour/model';
import { useTryDock } from '../../DiscoverShell';
import { AppMark } from '../../jobs/AppMark';
import { CHANNELS, channelSummary, listWords } from '../launch/ChannelCards';
import { SidePicker } from '../launch/SidePicker';
import '../launch/launch.css';
import { useNote } from '../useNote';
import { ChannelEditor } from './ChannelEditor';
import { DeployCelebration } from './DeployCelebration';
import { PendingElsewhere } from './PendingElsewhere';
import './deploy-v3.css';

/*
  V3. The deployment is one sentence, and the sentence is the page.

    Concierge answers employees in [Portal] [Slack] [+ Add]
    and passes requests to [Ticket Resolver] [Software Handler] [+ 4 more].
    Anything they can't finish goes to [Service Desk].

  One rule for every chip: click it, and a small card opens beside it saying what it is, where it stands, and what you can do.
  The worker list never sits on the page: it lives in a searchable picker, so 4 workers or 40 read the same.
  A change shows in the sentence itself: new chips are marked, removed ones are struck through. One button deploys it.
  Beside the sentence, what an employee will see, updated as you change it.
*/

const SHOW = 3; // worker chips before "+ N more"
const NOT_STARTED = MODEL.filter((w) => !['conc', 'tr', 'sh', 'hh', 'kc'].includes(w.id));
const nameOf = (id: SetupChannel) => CHANNELS.find(([c]) => c === id)![1];
const keyOf = (id: SetupChannel) => CHANNELS.find(([c]) => c === id)![2];
const inWords = (id: string, name: string) => (id === 'portal' ? 'the employee portal' : name);
const initialsOf = (name: string) => name.split(/\s+/).map((x) => x[0]).join('').slice(0, 2);
/** What each worker says it is doing, in the employee preview. Example wording, not live data. */
const DOING: Record<string, string> = {
  tr: 'Ticket Resolver is fixing it now. I’ll tell you when it’s done.',
  sh: 'Software Handler is checking your approval, then it installs it.',
  hh: 'Hardware Handler is reserving a replacement for you.',
};
const PREVIEW = [
  { key: 'vpn', quote: 'My VPN keeps dropping', worker: 'tr' as WorkerId },
  { key: 'sw', quote: 'Can I get Figma?', worker: 'sh' as WorkerId },
  { key: 'hw', quote: 'My laptop battery dies in an hour', worker: 'hh' as WorkerId },
];

export function DeployV3({ onDeployed }: { onDeployed: () => void }) {
  const state = useStudio();
  const navigate = useNavigate();
  const { openTry } = useTryDock();
  const { note, toast } = useNote();
  const [detail, setDetail] = useState<SetupChannel | null>(null);
  const [pop, setPop] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [dirtyName, setDirtyName] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [fresh, setFresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ workers: WorkerId[]; where: string } | null>(null);
  const [view, setView] = useState<SetupChannel | null>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { dispatchStudio({ type: 'prepare' }); }, []);
  // A chip's card takes focus when it opens, so the keyboard lands on its first action; Escape gives focus back to the chip.
  useEffect(() => {
    if (!pop) return undefined;
    const t = window.setTimeout(() => (document.querySelector('.d3-card button, .d3-card [role="radio"]') as HTMLElement | null)?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [pop]);

  const sel = deploySelection(state);
  const live = state.liveWorkers.length > 0;
  const changes = hasAnythingToDeploy(state);
  const changeList = deployChanges(state);
  const chanIds = CHANNELS.filter(([id]) => state.channels[id]).map(([id]) => id);
  const doers = sel.filter((id) => SPECIALISTS.includes(id));
  const leavesNothing = live && (chanIds.length === 0 || doers.length === 0);
  const optIn = useAdoptLock();
  const blocker = optIn.locked ? optIn.deployTip : dirtyName ? `Save or close ${dirtyName} first` : leavesNothing ? null : deployBlocker(state);
  const canGo = !blocker && (leavesNothing || !live || changes);
  const hand = launchHand(state) ?? 'your team';

  const was = deployedParts(state);
  const wasWorkers = (was?.workers ?? []) as WorkerId[];
  const wasChans = (was?.channels ?? []).map(([id]) => id);
  const goneChans = live ? wasChans.filter((id) => !chanIds.includes(id)) : [];
  const goneWorkers = live ? wasWorkers.filter((id) => SPECIALISTS.includes(id) && !doers.includes(id)) : [];

  const readyDoers = SPECIALISTS.filter((id) => state.ready[id]);
  const unready = SPECIALISTS.filter((id) => !state.ready[id]);
  const frontReady = Boolean(state.ready.wc);
  const canAddChannel = chanIds.length < CHANNELS.length;
  const previewOn = view && chanIds.includes(view) ? view : chanIds[0] ?? null;

  const close = () => setPop(null);
  const setWorker = (id: WorkerId, on: boolean) => dispatchStudio({ type: 'defer', worker: id, on: !on });
  const setChannel = (id: SetupChannel, on: boolean) => {
    dispatchStudio({ type: 'channel', channel: id, on });
    if (!on && detail === id) setDetail(null);
  };
  const openSetup = (id: SetupChannel) => { close(); setFresh((n) => n + 1); setDetail(id); };
  const discard = () => { undoAllDeployChanges(getStudioState); setFresh((n) => n + 1); setDetail(null); note('Changes discarded. What is live is unchanged.'); };
  const deploy = () => {
    const first = !live;
    const count = changeList.length;
    setBusy(true);
    timer.current = window.setTimeout(() => {
      dispatchStudio({ type: first ? 'deploySelection' : 'updateDeployment' });
      setBusy(false);
      setDetail(null);
      if (first) setDone({ workers: [...sel], where: listWords(chanIds.map((id) => inWords(id, nameOf(id)))) });
      else note(`Deployed. ${count === 1 ? '1 change is' : `${count} changes are`} live.`);
    }, first ? 500 : 700);
  };

  /** Every chip works the same way: click it, and a small card opens beside it. */
  const chip = (p: { id: string; mark: ReactNode; label: string; tone?: 'new' | 'gone' | 'todo'; card: ReactNode; aria: string }) => (
    <Popover key={p.id} open={pop === p.id} onOpenChange={(o) => setPop(o ? p.id : null)} placement="bottom-start" showArrow={false} mainAxisDistance={8}>
      <Popover.Trigger asChild>
        <button type="button" className={`d3-chip${p.tone ? ` is-${p.tone}` : ''}${pop === p.id ? ' is-open' : ''}`} aria-haspopup="dialog" aria-expanded={pop === p.id} aria-label={p.aria} onClick={() => setPop(pop === p.id ? null : p.id)}>
          <span className="d3-chip-m" aria-hidden="true">{p.mark}</span>
          <span className="d3-chip-l">{p.label}</span>
          {p.tone === 'new' ? <em>New</em> : p.tone === 'todo' ? <em>Set up</em> : null}
        </button>
      </Popover.Trigger>
      <Popover.Content className="d3-pop">
        <div className="d3-card" role="dialog" aria-label={p.label}>{p.card}</div>
      </Popover.Content>
    </Popover>
  );
  const head = (mark: ReactNode, title: string, line: string) => (
    <header className="d3-card-h"><span className="d3-card-m" aria-hidden="true">{mark}</span><span><b>{title}</b><small>{line}</small></span></header>
  );
  const stateLine = (text: string, tone: 'live' | 'new' | 'gone' | 'todo' | 'idle') => <p className={`d3-card-s is-${tone}`}><i aria-hidden="true" />{text}</p>;

  /* ---- The chips ---------------------------------------------------------------------------------------------------- */
  const conciergeChip = chip({
    id: 'wc', mark: <WorkerAvatar worker={WORKER_SLUG.wc} size={22} motion="none" />, label: 'Employee Concierge', aria: 'Employee Concierge: what it does',
    card: (
      <>
        {head(<WorkerAvatar worker={WORKER_SLUG.wc} size={32} motion="none" />, 'Employee Concierge', 'The front door. It answers what it can and passes the rest on.')}
        {stateLine(!frontReady ? 'Not set up yet' : live && wasWorkers.includes('wc') ? 'Live. It stays in every deploy.' : 'In every deploy, always', !frontReady ? 'todo' : live ? 'live' : 'idle')}
        <footer className="d3-card-f"><TextButton variant="secondary" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath('wc'))}>{frontReady ? 'Open Concierge' : 'Finish setup'}</TextButton></footer>
      </>
    ),
  });
  const channelChip = (id: SetupChannel) => {
    const ready = channelComplete(state.channelSettings[id]);
    const isNew = live && !wasChans.includes(id);
    const mark = <AppMark app={LAUNCH_APP[keyOf(id)]} />;
    return chip({
      id: `c-${id}`, mark, label: nameOf(id), tone: !ready ? 'todo' : isNew ? 'new' : undefined, aria: `${nameOf(id)}: change or remove`,
      card: (
        <>
          {head(mark, nameOf(id), ready ? channelSummary(state.channelSettings[id], id) ?? '' : 'Choose where and who can ask, then save.')}
          {stateLine(!ready ? 'Needs setup before it can go live' : isNew ? 'Goes live when you deploy' : live ? 'Live' : 'Goes live with the first deploy', !ready ? 'todo' : isNew ? 'new' : live ? 'live' : 'idle')}
          <footer className="d3-card-f">
            <TextButton variant={ready ? 'secondary' : 'primary'} size="mini" type="button" onClick={() => openSetup(id)}>{ready ? 'Change who can ask' : 'Set it up'}</TextButton>
            <TextButton variant="link" size="mini" type="button" onClick={() => { close(); setChannel(id, false); note(live && wasChans.includes(id) ? `${nameOf(id)} comes off when you deploy.` : `${nameOf(id)} removed.`); }}>Remove</TextButton>
          </footer>
        </>
      ),
    });
  };
  const goneChannelChip = (id: SetupChannel) => {
    const mark = <AppMark app={LAUNCH_APP[keyOf(id)]} />;
    return chip({
      id: `cg-${id}`, mark, label: nameOf(id), tone: 'gone', aria: `${nameOf(id)}: comes off on deploy. Keep it?`,
      card: (
        <>
          {head(mark, nameOf(id), 'Live now. It comes off when you deploy.')}
          {stateLine('Comes off on deploy', 'gone')}
          <footer className="d3-card-f"><TextButton variant="secondary" size="mini" type="button" onClick={() => { close(); setChannel(id, true); note(`${nameOf(id)} stays.`); }}>Keep {nameOf(id)}</TextButton></footer>
        </>
      ),
    });
  };
  const workerChip = (id: WorkerId, gone = false) => {
    const w = workerById(id);
    const isNew = !gone && live && !wasWorkers.includes(id);
    const mark = <WorkerAvatar worker={WORKER_SLUG[id]} size={22} motion="none" />;
    return chip({
      id: `${gone ? 'wg' : 'w'}-${id}`, mark, label: w.name, tone: gone ? 'gone' : isNew ? 'new' : undefined,
      aria: gone ? `${w.name}: comes off on deploy. Keep it?` : `${w.name}: change or remove`,
      card: (
        <>
          {head(<WorkerAvatar worker={WORKER_SLUG[id]} size={32} motion="none" />, w.name, LAUNCH[id as 'tr'].flowLine ?? LAUNCH[id as 'tr'].line)}
          {!gone && rejoiningUpdates(state, id) ? stateLine(rejoiningUpdates(state, id)!, 'new') : null}
          {stateLine(gone ? `Comes off on deploy. Its requests go to ${hand}.` : isNew ? 'Goes live when you deploy' : live ? 'Live' : 'Goes live with the first deploy', gone ? 'gone' : isNew ? 'new' : live ? 'live' : 'idle')}
          <footer className="d3-card-f">
            {gone
              ? <TextButton variant="secondary" size="mini" type="button" onClick={() => { close(); setWorker(id, true); note(`${w.name} stays.`); }}>Keep {w.name}</TextButton>
              : <TextButton variant="secondary" size="mini" type="button" onClick={() => { close(); setWorker(id, false); note(`${w.name} comes off when you deploy. Its requests go to ${hand}.`); }}>Remove</TextButton>}
            <TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(id))}>Open {w.name}</TextButton>
          </footer>
        </>
      ),
    });
  };
  const handChip = chip({
    id: 'hand', mark: <span className="d3-team" aria-hidden="true">{initialsOf(hand)}</span>, label: hand, aria: `Handover team: ${hand}. Change it`,
    card: (
      <>
        {head(<span className="d3-team is-lg">{initialsOf(hand)}</span>, 'Who takes over', 'Anything the workers can’t finish goes here, with a summary of what was tried.')}
        <div className="d3-card-list" role="radiogroup" aria-label="Handover team">
          {LAUNCH_GROUPS.slice(0, 6).map((g) => (
            <button key={g.name} type="button" role="radio" aria-checked={g.name === hand} className={g.name === hand ? 'is-on' : ''}
              onClick={() => { close(); dispatchStudio({ type: 'handoverAll', group: g.name, workers: [...WORKER_ORDER] }); note(`Handover goes to ${g.name}.`); }}>
              <span><b>{g.name}</b><small>{g.meta}</small></span>
            </button>
          ))}
        </div>
      </>
    ),
  });
  const addChannel = (
    <Popover open={pop === 'add-c'} onOpenChange={(o) => setPop(o ? 'add-c' : null)} placement="bottom-start" showArrow={false} mainAxisDistance={8}>
      <Popover.Trigger asChild>
        <button type="button" className="d3-add" aria-haspopup="dialog" aria-expanded={pop === 'add-c'} onClick={() => setPop(pop === 'add-c' ? null : 'add-c')}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          {chanIds.length ? 'Add' : 'Add a channel'}
        </button>
      </Popover.Trigger>
      <Popover.Content className="d3-pop">
        <div className="d3-card" role="dialog" aria-label="Add a channel">
          <header className="d3-card-h"><span><b>Add a channel</b><small>Where else employees can ask Concierge.</small></span></header>
          <div className="d3-card-list">
            {CHANNELS.filter(([id]) => !chanIds.includes(id)).map(([id, name, key]) => {
              const needsConnect = id === 'teams' && !state.chatConnected['Microsoft Teams'];
              const setUp = channelComplete(state.channelSettings[id]);
              return (
                <button key={id} type="button" onClick={() => { close(); setChannel(id, true); if (!setUp || needsConnect) openSetup(id); else note(`${name} added. Deploy to make it live.`); }}>
                  <span className="d3-card-m"><AppMark app={LAUNCH_APP[key]} /></span>
                  <span><b>{name}</b><small>{needsConnect ? 'Connect it first, from the marketplace' : setUp ? channelSummary(state.channelSettings[id], id) : 'Set it up next'}</small></span>
                </button>
              );
            })}
          </div>
        </div>
      </Popover.Content>
    </Popover>
  );

  const shown = doers.slice(0, SHOW);
  const more = doers.length - shown.length;
  const status = !live ? { tone: '', text: 'Not deployed yet' } : changes || leavesNothing ? { tone: 'is-draft', text: 'Changes not deployed' } : { tone: 'is-live', text: 'Live' };
  const when = state.deployedAt ? new Date(state.deployedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div className="lc d3">
      <div className="d3-grid">
        <section className="d3-hero" aria-labelledby="d3-h">
          <header className="d3-top">
            <span className={`d3-pill ${status.tone}`}><i aria-hidden="true" />{status.text}</span>
            {live && when ? <small>Last deployed {when}</small> : null}
          </header>
          {/* Other live workers with changes waiting: a note only. They update from their own pages, not from here. */}
          <PendingElsewhere />
          <h2 id="d3-h" className="lc-sr">What employees get</h2>

          {/* The sentence. Each chip is a decision; nothing else on the page competes with it. */}
          <div className="d3-sentence">
            <p><span className="d3-chips">{conciergeChip}</span> answers employees in <span className="d3-chips">{chanIds.map(channelChip)}{goneChans.map(goneChannelChip)}{canAddChannel ? addChannel : null}</span></p>
            <p>and passes requests to <span className="d3-chips">
              {shown.map((id) => workerChip(id))}
              {goneWorkers.map((id) => workerChip(id, true))}
              {more > 0 ? <button type="button" className="d3-add is-more" aria-haspopup="dialog" onClick={() => setPicking(true)}>+ {more} more</button> : null}
              {frontReady || !doers.length ? (
                <button type="button" className="d3-add" aria-haspopup="dialog" onClick={() => setPicking(true)} disabled={!frontReady}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  {doers.length ? 'Add' : 'Add a worker'}
                </button>
              ) : null}
            </span></p>
            <p>Anything they can’t finish goes to <span className="d3-chips">{handChip}</span></p>
          </div>

          {/* One channel's setup, right under the sentence, only when asked for. */}
          {detail ? (
            <div className="d3-detail">
              <ChannelEditor key={`${fresh}-${detail}`} channel={detail} onDone={() => setDetail(null)} onNote={note} onDirty={setDirtyName} />
            </div>
          ) : null}

          {/* What stands in the way, said once, with the way through it. */}
          {(blocker && !(detail && dirtyName)) || leavesNothing || unready.length || !frontReady ? (
            <ul className="d3-notes">
              {!frontReady ? <li><span>Employee Concierge isn’t set up yet.</span><TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath('wc'))}>Finish setup</TextButton></li> : null}
              {frontReady && unready.map((id) => {
                const { done: d, total } = workerProgress(state, id);
                const left = Math.max(1, total - d);
                return <li key={id}><span>{workerById(id).name} has {left === 1 ? 'one step' : `${left} steps`} left before it can join.</span><TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(id))}>Finish setup</TextButton></li>;
              })}
              {blocker && frontReady && !(detail && dirtyName) ? <li className="is-block"><span>{blocker}.</span></li> : null}
              {leavesNothing ? <li className="is-block"><span>Nothing would stay live. Employees could no longer ask Concierge.</span></li> : null}
            </ul>
          ) : null}

          {/* The one transaction. */}
          <footer className="d3-go">
            {!live || changes || leavesNothing ? (
              <TextButton variant={leavesNothing ? 'destructive' : 'primary'} type="button" id="d3-deploy" disabled={!canGo || busy} aria-busy={busy} aria-haspopup={leavesNothing ? 'dialog' : undefined} onClick={leavesNothing ? () => setLeaving(true) : deploy}>
                {busy ? 'Deploying…' : leavesNothing ? 'Undeploy' : live ? (changeList.length === 1 ? 'Deploy 1 change' : `Deploy ${changeList.length} changes`) : 'Deploy'}
              </TextButton>
            ) : <span className="d3-uptodate">Everything above is live.</span>}
            {live && (changes || leavesNothing) ? <TextButton variant="secondary" type="button" onClick={discard}>Discard</TextButton> : null}
            <span className="d3-hint">Click any part of the sentence to change it.</span>
          </footer>
        </section>

        {/* What an employee will see, from the sentence as it is now. Example conversation. */}
        <aside className="d3-preview" aria-labelledby="d3-p-h">
          <header className="d3-preview-h">
            <h2 id="d3-p-h">What employees see</h2>
            <span className="d3-tag">Example</span>
          </header>
          {previewOn ? (
            <>
              {chanIds.length > 1 ? (
                <div className="d3-preview-tabs" role="tablist" aria-label="Channel">
                  {chanIds.map((id) => <button key={id} type="button" role="tab" aria-selected={previewOn === id} className={previewOn === id ? 'is-on' : ''} onClick={() => setView(id)}><AppMark app={LAUNCH_APP[keyOf(id)]} />{nameOf(id)}</button>)}
                </div>
              ) : null}
              <div className={`d3-thread is-${previewOn}`}>
                <div className="d3-thread-h"><AppMark app={LAUNCH_APP[keyOf(previewOn)]} /><b>{previewOn === 'slack' ? '#it-help' : previewOn === 'teams' ? 'IT Help' : 'Employee portal'}</b><small>with Concierge</small></div>
                {PREVIEW.filter((p) => readyDoers.includes(p.worker)).map((p) => {
                  const handles = doers.includes(p.worker);
                  return (
                    <div key={p.key} className="d3-ex">
                      <p className="d3-me">{p.quote}</p>
                      <p className={`d3-bot${handles ? '' : ' is-hand'}`}>
                        <span className="d3-bot-m"><WorkerAvatar worker={WORKER_SLUG.wc} size={20} motion="none" /></span>
                        <span>{handles ? DOING[p.worker] : `I’ve passed this to ${hand}, with everything you told me, so you won’t have to repeat it.`}</span>
                      </p>
                    </div>
                  );
                })}
                {!readyDoers.length ? <p className="d3-empty">Set up a worker to see how Concierge will answer.</p> : null}
              </div>
            </>
          ) : <p className="d3-empty">Add a channel to see what employees will see.</p>}
          <TextButton variant="link" size="mini" type="button" onClick={() => openTry('wc')}>{state.tested ? 'Try it again yourself' : 'Try it yourself'}</TextButton>
        </aside>
      </div>

      {picking ? (
        <SidePicker
          title="Workers Concierge passes requests to"
          reason="Concierge answers what it can, and passes the rest to the right worker. Anything they can’t finish goes to your team."
          items={[
            // The whole crew, so the list reads the same at 4 or 40: ready workers to choose, the rest shown and greyed.
            ...readyDoers.map((id) => ({ id, label: workerById(id).name, meta: LAUNCH[id as 'tr'].flowLine ?? LAUNCH[id as 'tr'].line, icon: <WorkerAvatar worker={WORKER_SLUG[id]} size={28} motion="none" /> })),
            ...unready.map((id) => ({ id, label: workerById(id).name, meta: 'Finish its setup to add it', badge: 'Needs setup', icon: <WorkerAvatar worker={WORKER_SLUG[id]} size={28} motion="none" />, disabled: true })),
            ...NOT_STARTED.map((w) => ({ id: `m-${w.id}`, label: w.name, meta: w.line, badge: 'Not started', disabled: true })),
          ]}
          multi
          allowEmpty
          value={doers}
          selectLabel={(n) => (n ? `Use ${n}` : 'Use none')}
          countLabel={(n) => `${n} of ${readyDoers.length} chosen`}
          after={<p className="d3-pick-note">Greyed workers aren’t ready yet. Finish a worker’s setup to add it here.</p>}
          onSelect={(picked) => {
            const ids = picked.filter((id) => readyDoers.includes(id as WorkerId));
            readyDoers.forEach((id) => setWorker(id, ids.includes(id)));
            note(ids.length ? `${ids.length} ${ids.length === 1 ? 'worker' : 'workers'} chosen. Deploy to make it live.` : 'No workers chosen.');
          }}
          onClose={() => setPicking(false)}
        />
      ) : null}

      {done ? (
        <DeployCelebration workers={done.workers} where={done.where} hand={hand}
          onBack={() => setDone(null)} onTry={() => { setDone(null); openTry('wc'); }}
          onDone={() => { setDone(null); onDeployed(); navigate('/discover/overview'); }} />
      ) : null}
      <Modal open={leaving} onOpenChange={setLeaving}>
        <Modal.Content size="sm">
          {leaving ? (
            <>
              <Modal.Header title="Undeploy these digital workers?" />
              <Modal.Body>
                <p>If you continue, {listWords(wasWorkers.map((id) => workerById(id).name)) || 'the digital workers'} will no longer be part of {listWords(wasChans.map((id) => inWords(id, nameOf(id)))) || 'your channels'}. Employees won’t be able to ask them anything there.</p>
                <p>Your setup is kept, so you can deploy again whenever you like.</p>
              </Modal.Body>
              <Modal.Footer>
                <TextButton variant="secondary" type="button" onClick={() => setLeaving(false)}>Cancel</TextButton>
                <TextButton variant="destructive" type="button" onClick={() => { dispatchStudio({ type: 'undeploy' }); setLeaving(false); note('Undeployed. Your setup is kept.'); }}>Undeploy</TextButton>
              </Modal.Footer>
            </>
          ) : null}
        </Modal.Content>
      </Modal>
      {toast}
    </div>
  );
}
