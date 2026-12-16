import { StickyFooter } from '../../../../components/ui/StickyFooter';
import { useEffect, useRef, useState } from 'react';
import { useAdoptLock } from '../../../../lib/studio/adoption';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Icon, Modal, TextButton, Toggle, Wizard } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import {
  ASKS_DONE, configOf, diffConfig,
  LAUNCH, SPECIALISTS, WORKER_SLUG, deployBlocker, deploySelection, dispatchStudio,
  deployChanges, deployIssues, deployedParts, hasAnythingToDeploy, launchHand, pendingElsewhere, rejoiningUpdates, useStudio, workerById, workerIdFromSlug, workerPath, workerProgress,
  type SetupChannel, type WorkerId,
} from '../../../../lib/studio';
import { useTryDock } from '../../DiscoverShell';
import { CrewTree, type TreeNode } from '../../crew/CrewTree';
import '../../jobs/jobs.css';
import { CHANNELS, ChannelCards, listWords } from '../launch/ChannelCards';
import '../launch/launch.css';
import { useNote } from '../useNote';
import { DeployCelebration } from './DeployCelebration';
import { useDeployLayout } from './deployLayout';
import { DeployV3 } from './DeployV3';
import { WorkersSummary } from './WorkersSummary';
import { StepCard } from './StepCard';
import { ChangesLine, Readiness } from './Readiness';
import { PendingElsewhere, UpdateWorkerLink, waitingText } from './PendingElsewhere';
import './deploy.css';

// Knowledge Curator and Freshworker have no launch entry (they are not part of the crew's release), so fall back to their name.
/** A channel in a sentence: "Slack", "Teams", "the portal". */
const inWords = (id: string, name: string) => (id === 'portal' ? 'the portal' : name);

/**
 * Concierge's Deploy page, in two steps. 1 Digital workers: switch on the workers to deploy. Next. 2 Channels: switch on where
 * employees ask, set each one up, then Deploy. The step is in the address (?step=channels), so Back works and a step can be linked.
 * Before the first deploy the steps go in order: Channels opens once a worker is switched on. Once something is live, both steps are
 * open at any time, and the one bar at the foot says what an update will do, from either step.
 */
/** Concierge's Deploy page, in the layout the demo card chooses. V3 is its own page; V1 and V2 share the classic one. */
/**
 * When the "this one" moment runs after arriving from a worker, in ms from arrival. The CSS in crew.css is timed from `focus`:
 * dim 400ms ease-out and lift 560ms spring at once, the border trace 1200ms ease-in-out from +120, the switch's two 800ms pings from +1300,
 * then the release (500ms) at `release`.
 */
const PICK = { find: 360, focus: 420, release: 420 + 2900, done: 420 + 2900 + 600 };

export function DeployMaster(props: { onDeployed: () => void }) {
  const [layout] = useDeployLayout();
  return layout === 'v3' ? <DeployV3 {...props} /> : <DeployClassic {...props} />;
}

function DeployClassic({ onDeployed }: { onDeployed: () => void }) {
  const state = useStudio();
  const navigate = useNavigate();
  const { openTry } = useTryDock();
  const { note, toast } = useNote();
  const [dirtyName, setDirtyName] = useState<string | null>(null);
  // Live: switches flipped in the workers card wait here until Save. Nothing counts for the update before that, so Cancel simply forgets them.
  const [draft, setDraft] = useState<Partial<Record<WorkerId, boolean>>>({});
  const workersDirty = Object.keys(draft).length > 0;
  const [done, setDone] = useState<{ workers: WorkerId[]; where: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Every worker is shown here, so every one gets the steps the Studio ships ready. Channels are left alone.
  useEffect(() => { dispatchStudio({ type: 'prepare' }); }, []);

  const sel = deploySelection(state);
  const frontOn = sel.includes('wc');
  const chans = CHANNELS.filter(([id]) => state.channels[id]);
  const live = state.liveWorkers.length > 0;
  const changes = hasAnythingToDeploy(state);
  const [leaving, setLeaving] = useState(false);
  // V2: one step is open at a time. Done closes it to a summary and opens the next; Change, or a pill, opens it again.
  const [openV2, setOpenV2] = useState<0 | 1 | 2>(1);
  // A channel row in the summary opens that channel's own setup, so you land where the detail lives.
  const [chOpen, setChOpen] = useState<SetupChannel | null>(null);
  const [doneV2, setDoneV2] = useState<number[]>([]);
  // Undoing puts the saved settings back, so any channel card that is open is rebuilt from them.
  const [fresh, setFresh] = useState(0);
  const changeList = deployChanges(state);
  // While something is live, switching off every channel, or every worker under Concierge, leaves nothing live. That is not an update: the one button becomes Undeploy.
  const leavesNothing = live && (chans.length === 0 || !sel.some((id) => SPECIALISTS.includes(id)));
  // V4: Concierge cannot go live until opt-in is switched on.
  // Workforce Studio off (Settings, AI preferences) or not opted in: nothing goes live, whatever else is ready. The bar says why.
  const optIn = useAdoptLock();
  const blocker = optIn.locked ? optIn.deployTip : dirtyName ? `Save or close ${dirtyName} first` : live && workersDirty ? 'Save or cancel your worker changes first' : leavesNothing ? null : deployBlocker(state);
  const canGo = !blocker && (leavesNothing || !live || changes);
  // The confirmation names what is live now, not what the page shows: that is what employees lose.
  const liveParts = deployedParts(state);
  const liveWorkers = (liveParts?.workers ?? state.liveWorkers).map((id) => workerById(id as WorkerId).name);
  const liveWhere = (liveParts?.channels ?? []).map(([id]) => (id === 'portal' ? 'the employee portal' : CHANNELS.find(([c]) => c === id)?.[1] ?? id));

  const hand = launchHand(state) ?? 'your team';
  const where = chans.length ? listWords(chans.map(([id, name]) => (id === 'portal' ? 'the employee portal' : name))) : 'nowhere yet';

  // Step 1 is done once a worker under Concierge is switched on: that is all the Channels step needs.
  const doers = sel.filter((id) => SPECIALISTS.includes(id));
  const workersOk = doers.length > 0;
  const workersBlocker = !state.ready.wc ? 'Finish setting up Employee Concierge first'
    : !SPECIALISTS.some((id) => state.ready[id]) ? 'Finish setting up a worker first'
      : 'Switch on at least one worker';
  /** Edits made in a worker after it was switched on and not pushed yet: they will not go live with this deploy. */
  const unpushed = (id: WorkerId) => {
    const done = state.markedDone?.[id];
    return ASKS_DONE.includes(id) && done && sel.includes(id) && !state.liveWorkers.includes(id) ? diffConfig(id, done.config, configOf(state, id)).length : 0;
  };
  const [layout] = useDeployLayout();
  const [params, setParams] = useSearchParams();
  const asked = params.get('step') === 'channels' ? 'channels' : 'workers';
  // Before the first deploy, Channels waits for a worker. After it, either step can be opened.
  const step: 'workers' | 'channels' = asked === 'channels' && (live || workersOk) ? 'channels' : 'workers';
  const reduce = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const go = (next: 'workers' | 'channels') => {
    if (next === step) return;
    moved.current = true;
    setParams((p) => { const q = new URLSearchParams(p); if (next === 'channels') q.set('step', 'channels'); else q.delete('step'); return q; });
  };
  // A new step starts at its title: the page goes to the top and focus moves to the heading, so a screen reader hears where it is.
  useEffect(() => {
    if (!moved.current) return;
    document.getElementById('discover-main')?.scrollTo?.({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    window.scrollTo?.({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    heading.current?.focus({ preventScroll: true });
  }, [step, reduce]);
  const dir = step === 'channels' ? 1 : -1;
  const people = listWords(sel.map((id) => workerById(id).name));
  // "today at 14:32", "yesterday at 09:10" or "on 3 Nov at 16:05": when the last deploy went through.
  const deployedAtWords = (() => {
    if (!state.deployedAt) return '';
    const at = new Date(state.deployedAt);
    const time = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diff = Math.round((day(new Date()) - day(at)) / 86400000);
    return diff === 0 ? `today at ${time}` : diff === 1 ? `yesterday at ${time}` : `on ${at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} at ${time}`;
  })();
  // Once live there are no steps: an old link to the Channels step lands on the Channels section.
  useEffect(() => {
    if (live && asked === 'channels') document.getElementById('dp-live-channels')?.scrollIntoView({ block: 'start' });
  }, [live, asked]);
  const wizardSteps = [
    { id: 'workers', label: 'Digital workers', description: workersOk ? `${doers.length + (frontOn ? 1 : 0)} included` : 'Choose who to deploy', status: step === 'workers' ? 'active' : 'completed' },
    { id: 'channels', label: 'Channels', description: chans.length ? `${chans.length} included` : 'Choose where employees ask', status: step === 'channels' ? 'active' : live ? 'completed' : 'upcoming' },
  ] as const;

  /*
    One worker as a node on the crew tree: what it does, where it stands, and the one control that
    decides. A worker still being set up shows the way to finish, because a switch would promise
    something it cannot do yet.
  */
  /** "Finish one step" or "Finish 3 steps": what is still to do before this worker can be switched on. */
  const stepsLeft = (id: WorkerId) => {
    const { done, total } = workerProgress(state, id);
    const n = Math.max(1, total - done);
    return n === 1 ? 'Finish one step' : `Finish ${n} steps`;
  };
  const node = (id: WorkerId): TreeNode => {
    const on = live && id in draft ? Boolean(draft[id]) : sel.includes(id);
    const ready = Boolean(state.ready[id]);
    const isFront = id === 'wc';
    // Concierge is always on once it is set up, shown on and locked. Only the workers under it can be switched off.
    const locked = isFront && ready;
    const needsFront = SPECIALISTS.includes(id) && ready && !state.ready.wc;
    // One word beside every worker's switch, the same as the channels: Included in this deploy, or Not included.
    const included = on && ready;
    const rejoin = rejoiningUpdates(state, id);
    // A live worker with changes not live yet says so here as well as in the closed card. Each worker updates itself, from its own page.
    const waiting = pendingElsewhere(state).find((item) => item.worker === id);
    return {
      id,
      title: workerById(id).name,
      line: !ready ? LAUNCH[id as 'wc'].line
        : isFront
        ? (on ? `Answers employees in ${where}` : 'Off, so no one can ask')
        : id === 'kc'
          ? `Keeps your articles current. ${state.approver} approve every change.`
          : on ? LAUNCH[id as 'tr'].flowLine : `Not in this deploy. Requests go to ${hand}.`,
      mark: <WorkerAvatar worker={WORKER_SLUG[id]} size={isFront ? 40 : 36} motion="none" />,
      tag: isFront ? 'Front door' : undefined,
      // After a deploy, a worker whose switch differs from what is live says so beside its name.
      badge: (() => { const c = changeList.find((item) => item.kind === 'worker' && item.target === id); return c ? (c.line === 'Goes off' ? 'Goes off on update' : 'Goes live on update') : undefined; })(),
      // Three states, said by the one word beside the switch. Included and Not included are both ready, so both keep full colour: a ready
      // worker that is off is the one you are most likely to switch on, so it must never look disabled. Only Not ready goes quiet.
      muted: !ready,
      highlight: pick === id,
      // Shown whenever a step is missing, for every worker: how many are left, and the way to finish them.
      // The design's action row: an amber marker, how many steps remain, and the way to finish them.
      // A worker switched on with edits not pushed: said here, never blocking. Deploy goes on with what was pushed.
      note: ready ? (unpushed(id) ? (
        <>
          <span className="ct-action-t is-info"><Icon name="CircleInfo" size="sm" color="currentColor" />{`${unpushed(id) === 1 ? '1 change' : `${unpushed(id)} changes`} in ${workerById(id).name} ${unpushed(id) === 1 ? 'isn’t' : 'aren’t'} pushed. Deploy uses what you pushed.`}</span>
          <TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(id))}>{`Open ${workerById(id).name}`}</TextButton>
        </>
      ) : waiting ? (
        <>
          <span className="ct-action-t is-info"><Icon name="CircleInfo" size="sm" color="currentColor" />{waitingText(workerById(id).name, waiting.count)}</span>
          <UpdateWorkerLink worker={id} name={workerById(id).name} />
        </>
      ) : rejoin ? <span className="ct-action-t is-info is-rejoin"><Icon name="CircleInfo" size="sm" color="currentColor" />{rejoin}</span> : undefined) : (
        <>
          <span className="ct-action-mark" aria-hidden="true"><Icon name="CircleError" size="sm" /></span>
          <span className="ct-action-t">{`${stepsLeft(id)} to turn on ${workerById(id).name}.`}</span>
          <TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => navigate(workerPath(id))}>Continue setup</TextButton>
        </>
      ),
      action: (
        <span className="dp-act">
          <small className={ready ? undefined : 'is-quiet'}>{included ? 'Included' : ready ? 'Not included' : 'Not ready'}</small>
          {/* A worker still being set up cannot go live, so its switch sits off and says why on hover: the way to finish is in the row below. */}
          {ready ? (
            <Toggle checked={on} aria-label={`${workerById(id).name} goes live`} disabled={locked || needsFront} onChange={(next) => setOn(id, next)} />
          ) : (
            <span className="dp-tgl-wrap" title="Finish setup to include it"><Toggle checked={false} aria-label={`${workerById(id).name} goes live`} disabled onChange={() => undefined} /></span>
          )}
        </span>
      ),
    };
  };

  // Who is in this deploy, who could be added, and who still needs setup: the finished workers card shows all three.
  const crew: WorkerId[] = ['wc', ...SPECIALISTS];
  const included = crew.filter((id) => sel.includes(id) && state.ready[id]);
  const channelsOk = frontOn && chans.length > 0 && !dirtyName;
  const stepStatus = (k: 1 | 2) => (k === openV2 ? 'active' : doneV2.includes(k) ? 'done' : 'upcoming');
  const scrollToStep = (k: number) => window.setTimeout(() => {
    const el = document.getElementById(`dp-p${k}`);
    el?.closest('li')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, 60);
  const openStep = (k: 1 | 2, ch: SetupChannel | null = null) => { setChOpen(ch); setOpenV2(k); scrollToStep(k); };
  // Done moves on to the first step you have not finished, so going back to change step 1 does not make you redo step 2.
  const finishStep = (k: 1 | 2) => {
    if (k === 1 && !workersOk) return;
    if (k === 2 && !channelsOk) return;
    const done = doneV2.includes(k) ? doneV2 : [...doneV2, k];
    const next = ([1, 2] as const).find((j) => !done.includes(j)) ?? 0;
    setDoneV2(done);
    setChOpen(null);
    setOpenV2(next);
    if (next) scrollToStep(next);
  };
  // After a deploy: what the next update changes, said on the summaries.
  const workerPending = changeList.filter((c) => c.kind === 'worker').map((c) => ({ text: `${workerById(c.target as WorkerId).name} ${c.line === 'Goes off' ? 'goes off' : 'goes live'} on update`, tone: (c.line === 'Goes off' ? 'off' : 'on') as 'on' | 'off' }));
  // Live: every card starts as its summary. Opening one closes the other.
  // Arriving from a worker's "Go to Deploy" (?from=<worker>), live or not: once live its workers card opens; either way that worker is highlighted,
  // so it can be switched on straight away. The same for every worker. Taken once: the address is cleaned afterwards.
  const [pick, setPick] = useState<WorkerId | null>(() => {
    const from = workerIdFromSlug(params.get('from') ?? undefined);
    return from && ['wc', ...SPECIALISTS].includes(from) ? from : null;
  });
  const [liveOpen, setLiveOpen] = useState<0 | 1 | 2>(() => (live && pick ? 1 : params.get('step') === 'channels' ? 2 : 0));
  useEffect(() => {
    if (params.get('from') === null) return undefined;
    setParams((p) => { const q = new URLSearchParams(p); q.delete('from'); return q; }, { replace: true });
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The moment, in Apple's order: let the card open and scroll into place first, then one focused beat (the others dim, the card lifts, a
  // light traces its border, the switch pings), then a gentle release. Focus is on the switch as soon as it is in view: nothing waits.
  const [focusing, setFocusing] = useState(false);
  useEffect(() => {
    if (!pick) return undefined;
    const card = () => document.querySelector<HTMLElement>(`[data-worker="${pick}"]`);
    const timers = [
      window.setTimeout(() => {
        card()?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
        card()?.querySelector<HTMLElement>('[role="switch"]:not([disabled])')?.focus({ preventScroll: true });
      }, PICK.find),
      window.setTimeout(() => setFocusing(true), PICK.focus),
      window.setTimeout(() => setFocusing(false), PICK.release),
      window.setTimeout(() => setPick(null), PICK.done),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [pick, reduce]);
  const openAny = (k: 1 | 2, ch: SetupChannel | null = null) => {
    if (!live) { openStep(k, ch); return; }
    setChOpen(ch); setLiveOpen(k); scrollToStep(k);
  };
  // V2, before the first deploy: one readiness line beside Deploy, with everything that is left and the way to each fix.
  const issues = [
    ...(dirtyName ? [{ key: 'dirty', text: `Save or close ${dirtyName}`, hint: 'You have unsaved changes', fix: 'Open', target: { kind: 'step' as const, step: 2 as const }, subject: { kind: 'channels' as const } }] : []),
    ...deployIssues(state),
  ];
  // After a deploy the same line shows only while something blocks the update; otherwise the bar says what will change.
  const isPage = layout === 'page' || layout === 'v4';
  const v2Readiness = (!live && isPage) || (live && issues.length && !leavesNothing)
    ? <Readiness issues={issues} onFix={(t) => (t.kind === 'worker' ? navigate(workerPath(t.worker)) : openAny(t.step, t.channel ?? null))} />
    : null;
  const setOn = (id: WorkerId, on: boolean) => {
    if (live) {
      // Kept as a draft: flipping it back to what is saved leaves nothing to save.
      setDraft((d) => { const next = { ...d }; if (on === sel.includes(id)) delete next[id]; else next[id] = on; return next; });
      return;
    }
    dispatchStudio({ type: 'defer', worker: id, on: !on });
    note(on ? `${workerById(id).name} goes live with this deploy.` : `${workerById(id).name} stays off.${SPECIALISTS.includes(id) ? ' Its requests go to your team.' : ''}`);
  };
  const saveWorkers = () => {
    const entries = Object.entries(draft) as [WorkerId, boolean][];
    for (const [id, on] of entries) dispatchStudio({ type: 'defer', worker: id, on: !on });
    setDraft({}); setLiveOpen(0);
    note(`Saved. ${entries.length === 1 ? 'It goes' : 'They go'} live when you update the deployment.`);
  };
  const cancelWorkers = () => { setDraft({}); setLiveOpen(0); };
  const deploy = () => {
    // Only the first deploy is celebrated. An update just says what went live, with no confetti.
    const first = !live;
    const count = changeList.length;
    setBusy(true);
    timer.current = window.setTimeout(() => {
      dispatchStudio(first ? { type: 'deploySelection' } : { type: 'updateDeployment' });
      setBusy(false);
      // The update went out: any card left open closes back to its summary. Done was never needed to deploy.
      setLiveOpen(0); setChOpen(null); setDraft({});
      if (first) setDone({ workers: [...sel], where: frontOn ? listWords(chans.map(([id, name]) => inWords(id, name))) : '' });
      else note(`Deployment updated. ${count === 1 ? '1 change is' : `${count} changes are`} live.`);
    }, first ? 500 : 700);
  };

  return (
    <div className="lc dp">
      {/* The page title comes from the worker page; this line says where the release stands. */}
      {/* Nothing is said up here: the switches and the bar at the foot already show what is live and what will change. */}

      {live ? (
        <div className="dp-stage">
          {/* What is live right now, before you touch anything. It reads the last deploy, not the switches below. */}
          <section className="dp-now" aria-label="What is live">
            <span className="dp-now-pill"><i aria-hidden="true" />Live</span>
            <p><b>{liveWorkers.length} digital {liveWorkers.length === 1 ? 'worker' : 'workers'}</b> in {listWords(liveWhere) || 'your channels'}.{deployedAtWords ? <span> Deployed {deployedAtWords}.</span> : null}</p>
          </section>

          {/* The same cards as before the first deploy, without the numbers. The workers card, closed, shows only the workers switched on; its header row
              opens and closes it. Save and Cancel appear only once a switch is flipped, and only Save counts for the update. */}
          <ol className="dp-steps is-live" aria-label="What is deployed">
            <StepCard
              n={1} plain id="dp-p1" status={liveOpen === 1 ? 'active' : 'done'}
              title="Digital workers" doneTitle="Digital workers"
              sub="Concierge hands each request to the worker who can resolve it."
              disclosure={{ onToggle: () => setLiveOpen(liveOpen === 1 ? 0 : 1), locked: workersDirty ? 'Save or cancel your change first' : undefined }}
              summary={<WorkersSummary included={included} pending={workerPending} extra={<PendingElsewhere />} />}
              done={workersDirty ? (
                <>
                  <TextButton variant="primary" type="button" id="dp-save" onClick={saveWorkers}>Save</TextButton>
                  <TextButton variant="secondary" type="button" onClick={cancelWorkers}>Cancel</TextButton>
                </>
              ) : undefined}
            >
              <div className={`dp-crew${pick ? ' has-pick' : ''}${focusing ? ' is-focus' : ''}`}>
                <CrewTree
                  layout="classic"
                  collapsible={false}
                  root={node('wc')}
                  kids={SPECIALISTS.map(node)}
                  // Knowledge Curator is not shown here: it goes live on its own, from its Overview.
                  support={[]}
                  label="Your crew, and what goes live"
                />
              </div>
            </StepCard>
            <StepCard
              // Channels are never in an "edit mode": each channel is a row you can read, and opening one is the only way to change it, with its own Save and Cancel.
              n={2} plain id="dp-p2" status="active"
              title="Channels" doneTitle="Channels"
              sub="Where employees ask. Open a channel to change it."
            >
              <div id="dp-live-channels"><ChannelCards key={`${fresh}-${chOpen ?? ''}`} initialOpen={chOpen} onNote={note} onDirty={setDirtyName} allowRules /></div>
            </StepCard>
          </ol>
        </div>
      ) : isPage ? (
        // V2: one page. The workers, the channels and Try it as numbered sections down a rail, and Deploy at the foot.
        <>
        <ol className="dp-steps" aria-label="Steps to deploy">
          <StepCard
            n={1} id="dp-p1" status={stepStatus(1)}
            title="Choose your digital workers" doneTitle="Digital workers you picked"
            sub="Concierge hands each request to the worker who can resolve it."
            // The header row opens and closes the card with a chevron, as on the live page: no Edit button.
            disclosure={{ onToggle: () => (stepStatus(1) === 'active' ? finishStep(1) : openStep(1)), locked: stepStatus(1) === 'active' && !workersOk ? 'Pick at least one worker first' : undefined }}
            summary={<WorkersSummary included={included} />}
            done={<TextButton variant="primary" type="button" id="dp-done" disabled={!workersOk} onClick={() => finishStep(1)}>Continue</TextButton>}
          >
            <div className={`dp-crew${pick ? ' has-pick' : ''}${focusing ? ' is-focus' : ''}`}>
              <CrewTree
                layout="classic"
                collapsible={false}
                root={node('wc')}
                kids={SPECIALISTS.map(node)}
                // Knowledge Curator is not shown here: it goes live on its own, from its Overview.
                support={[]}
                label="Your crew, and what goes live"
              />
            </div>
          </StepCard>
          <StepCard
            // Once reached, the channels stay open: each channel opens on its own and has its own Save and Cancel, so there is no Edit or Done for the card.
            n={2} id="dp-p2" status={openV2 === 2 || doneV2.includes(1) ? 'active' : 'upcoming'}
            title="Choose your channels" doneTitle="Channels you picked"
            sub="Where employees ask. Every request goes to Concierge first."
          >
            {frontOn || !state.ready.wc ? <ChannelCards key={`${fresh}-${chOpen ?? ''}`} initialOpen={chOpen} onNote={note} onDirty={setDirtyName} allowRules /> : (
              <p className="dp-empty">Concierge is off, so there is nowhere for employees to ask. Turn it on in step 1 to use the portal, Slack or Teams.</p>
            )}
          </StepCard>
        </ol>
        {/* Not a step: trying is optional, so it sits outside the numbered rail and never reads as one more thing to finish. */}
        <section aria-labelledby="dp-try-h" className="lc-card dp-card dp-extra">
          <div className="dp-sh dp-sh-row">
            <div>
              <h2 id="dp-try-h" className="lc-h3">Test it first <span className="dp-opt">Optional</span></h2>
              <p>Send a few requests the way an employee would, with your current choices. No need to deploy first.</p>
            </div>
            <TextButton variant="secondary" type="button" onClick={() => openTry('wc')}>{state.tested ? 'Test again' : 'Test'}</TextButton>
          </div>
          {state.tested ? <p className="dp-rest">Tried. It looked good to you.</p> : null}
        </section>
        </>
      ) : (
        <>
      {/* The two steps, in Dew's own wizard. Before the first deploy, Channels opens once a worker is on; after it, both are open. */}
      {typeof document === 'undefined' ? (
        // Dew's wizard needs a browser; a server render (tests) gets the same two steps as a plain list.
        <ol className="dp-wizard" aria-label="Deploy in two steps">{wizardSteps.map((s) => <li key={s.id} aria-current={s.status === 'active' ? 'step' : undefined}>{s.label} {s.description}</li>)}</ol>
      ) : (
        <Wizard.Horizontal
          className="dp-wizard"
          aria-label="Deploy in two steps"
          currentStep={step === 'workers' ? 1 : 2}
          allowClickableSteps={live || workersOk}
          onStepClick={(_i, s) => { if (s.id === 'workers' || live || workersOk) go(s.id as 'workers' | 'channels'); }}
          steps={wizardSteps}
        />
      )}

      <motion.div
        key={step}
        className="dp-stage"
        initial={reduce || !moved.current ? false : { opacity: 0, x: 16 * dir }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: 'spring', visualDuration: 0.35, bounce: 0 }}
      >
        {step === 'workers' ? (
          <section aria-labelledby="dp-s1" className="lc-card dp-card">
            <div className="dp-sh">
              <h2 id="dp-s1" ref={heading} tabIndex={-1} className="lc-h3">Choose your digital workers</h2>
              <p>Switch on the workers you want to deploy. Concierge answers employees and passes each request to the worker that can finish it.</p>
            </div>

            <div className={`dp-crew${pick ? ' has-pick' : ''}${focusing ? ' is-focus' : ''}`}>
              <CrewTree
                layout="classic"
                collapsible={false}
                root={node('wc')}
                kids={SPECIALISTS.map(node)}
                // Knowledge Curator is not shown here: it goes live on its own, from its Overview.
                support={[]}
                label="Your crew, and what goes live"
              />
            </div>

            {/* The one rule of this step, after the workers it is about: Concierge only hands work on, so it cannot be the whole release. */}
            <p className="dp-tip" role="note"><Icon name="BulbIdea" size="sm" color="currentColor" /><span>Concierge needs at least one worker under it to go live.</span></p>
          </section>
        ) : (
          <>
            <section aria-labelledby="dp-s2" className="lc-card dp-card">
              <div className="dp-sh">
                <h2 id="dp-s2" ref={heading} tabIndex={-1} className="lc-h3">Choose your channels</h2>
                <p>Switch on the channels where employees can ask. Open a channel to set it up.</p>
              </div>
              {/* What the previous step chose, in one line, with the way back to it. */}
              <p className="dp-recap"><span>Deploying <b>{people}</b></span><TextButton variant="link" size="mini" type="button" onClick={() => go('workers')}>Change</TextButton></p>
              <ChannelCards key={fresh} onNote={note} onDirty={setDirtyName} allowRules />
            </section>

            {/* Try it: not required, so it sits after the channels and never holds Deploy up. */}
            <section aria-labelledby="dp-s3" className="lc-card dp-card dp-card-try">
              <div className="dp-sh">
                <h2 id="dp-s3" className="lc-h3">Test it first <span className="dp-opt">Optional</span></h2>
                <p>Send a few requests the way an employee would, with your current choices. No need to deploy first.</p>
              </div>
              <div className="dp-try">
                <TextButton variant="secondary" type="button" onClick={() => openTry('wc')}>{state.tested ? 'Test again' : 'Test'}</TextButton>
                <span className={`dp-try-s${state.tested ? ' is-ok' : ''}`}>{state.tested ? 'Tested. It looked good to you.' : 'Not tried yet.'}</span>
              </div>
            </section>
          </>
        )}
      </motion.div>
        </>
      )}

      {/* The bar that follows you down the page: what this deploy is, and the one button. */}
      {/* The bar at the foot. Before the first deploy it walks the steps: Next on step 1, Back and Deploy on step 2. Once something is live it is the same on both steps and always there: Update deployment (off until something changes), Discard changes, or Undeploy. */}
      {!live && layout === 'steps' && step === 'workers' ? (
        <StickyFooter label="Deploy" note={workersOk ? `${doers.length + (frontOn ? 1 : 0)} digital workers included` : workersBlocker}>
          <TextButton variant="primary" type="button" id="dp-next" suffixIcon="ArrowRight" disabled={!workersOk} onClick={() => go('channels')}>Next: Channels</TextButton>
        </StickyFooter>
      ) : (
        <StickyFooter
          label="Deploy"
          note={v2Readiness ?? blocker ?? (leavesNothing ? 'Nothing would stay live' : live && changes ? <ChangesLine changes={changeList} onUndone={(t) => { setFresh((n) => n + 1); note(t); }} /> : live ? 'Concierge is up to date' : null)}
        >
          {/* One button, and it says what will happen. When your changes would leave nothing live it becomes Undeploy, in red, and asks first. */}
          <TextButton variant={leavesNothing ? 'destructive' : 'primary'} type="button" id="dp-deploy" disabled={!canGo || busy} aria-busy={busy} aria-haspopup={leavesNothing ? 'dialog' : undefined} onClick={leavesNothing ? () => setLeaving(true) : deploy}>{busy ? 'Deploying…' : leavesNothing ? 'Undeploy' : live ? 'Update deployment' : sel.length ? `Deploy ${sel.length} ${sel.length === 1 ? 'worker' : 'workers'}` : 'Deploy'}</TextButton>
          {!live && layout === 'steps' ? <TextButton variant="secondary" type="button" onClick={() => go('workers')}>Back</TextButton> : null}
        </StickyFooter>
      )}


      {/* Deploy goes straight through, then this page says so. Leaving it finishes the deploy flow. */}
      {done ? (
        <DeployCelebration
          workers={done.workers}
          where={done.where}
          hand={hand}
          onBack={() => setDone(null)}
          onTry={() => { setDone(null); openTry('wc'); }}
          onDone={() => { setDone(null); onDeployed(); navigate('/discover/overview'); }}
        />
      ) : null}

      {/* Undeploy. It takes the workers out of where they are live and keeps every setting, so deploying again is one click. */}
      <Modal open={leaving} onOpenChange={setLeaving}>
        <Modal.Content size="sm">
          {leaving ? (
            <>
              <Modal.Header title="Undeploy these digital workers?" />
              <Modal.Body>
                <p>If you continue, {listWords(liveWorkers) || 'the digital workers'} will no longer be part of {listWords(liveWhere) || 'your channels'}. Employees won’t be able to ask them anything there.</p>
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
