import { useEffect, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { WorkerMark } from '../../../../components/WorkerMark';
import { WORKER_SLUG, useStudio, workerById, workerStatus, type UseCaseId, type WorkerId } from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';
import { useReducedMotion } from '../../../onboarding/motion';
import '../../jobs/jobs.css';
import { GoalPicker } from './GoalPicker';
import { useOverviewStyle } from './overviewStyle';
import { LaunchMap } from './LaunchMap';
import { TalkToUs } from './TalkToUs';
import { useAdoptLock } from '../../../../lib/studio/adoption';
import { Locked } from '../../adopt/Locked';
import { SetupChecklist, type Progress } from './SetupChecklist';
import { SetupHelp } from './SetupHelp';
import { CTA, HEADLINE, HELPDESKS, INTRO, LOOK_AROUND, REASSURE, SKIP_NOTE, SUBDOMAIN, WELCOME, type Helpdesk, type StepId } from './setupCopy';
import { USER } from '../../home/overview/mock';

const Shield = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.1-7.5 9.5c-4.4-1.4-7.5-4.9-7.5-9.5V6z" /></svg>;

/** The five workers the first card introduces, one chip each. */
const CARD_WORKERS: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc'];

/** Where an employee can ask. Each channel plays its own example, so the card shows the same help arriving three different ways. */
type Scene = { key: string; tab: string; app: string; title: string; who: string; initial: string; time: string; ask: string; hand: 'resolver' | 'software' | 'hardware'; ack: string; doing: string; done: string; closed: string };
const SCENES: Scene[] = [
  { key: 'slack', tab: 'Slack', app: 'Slack', title: '# it-help', who: 'Priya', initial: 'P', time: '9:41', ask: 'My VPN keeps dropping since this morning', hand: 'resolver', ack: 'On it. Ticket Resolver fixes VPN issues.', doing: 'Ticket Resolver is fixing it', done: 'Fixed. Reconnect once and you’re set.', closed: 'Solved. No one on your team had to step in.' },
  { key: 'teams', tab: 'Teams', app: 'Microsoft Teams', title: 'IT Support', who: 'Marcus', initial: 'M', time: '2:15', ask: 'Can I get Figma on my laptop?', hand: 'software', ack: 'Sure. Software Handler will set it up.', doing: 'Software Handler is installing it', done: 'Figma is on your laptop. Open it any time.', closed: 'Done. Approved and installed in minutes.' },
  { key: 'portal', tab: 'Portal', app: 'Freshservice', title: 'Help portal', who: 'Aisha', initial: 'A', time: '4:02', ask: 'My laptop screen keeps flickering', hand: 'hardware', ack: 'Sorry about that. Hardware Handler is on it.', doing: 'Hardware Handler is booking a swap', done: 'A new laptop arrives Thursday. Your ticket is updated.', closed: 'Booked. Nothing for your team to chase.' },
];
const SCENE_MS = 9500;

/** One example conversation, inside its channel's frame. */
const SCENE = (item: (typeof SCENES)[number]) => (
  <>
    <div className="lc-slack-h"><AppMark app={item.app} /><b>{item.title}</b><span>Example</span></div>
    <div className="lc-slack-b">
      <div className="lc-m s1"><span className="lc-av">{item.initial}</span><div><p><b>{item.who}</b> <i>{item.time}</i></p><p>{item.ask}</p></div></div>
      <div className="lc-m s2"><WorkerAvatar worker="concierge" size={28} motion="none" /><div><p><b>Concierge</b></p><p>{item.ack}</p></div></div>
      <div className="lc-m lc-status s3"><WorkerAvatar worker={item.hand} size={18} motion="none" />{item.doing}<span className="lc-typing"><span /><span /><span /></span></div>
      <div className="lc-m s4"><WorkerAvatar worker="concierge" size={28} motion="none" /><div><p><b>Concierge</b></p><p>{item.done}</p></div></div>
      <div className="lc-m lc-resolved s5"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{item.closed}</div>
    </div>
  </>
);

/** The example on the right of the first card: one channel at a time, moving on by itself until someone picks one. */
export function ChannelDemo() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(false);
  // The height ghosts are added after the first paint, so the page's first markup is the one scene.
  const [ghosts, setGhosts] = useState(false);
  useEffect(() => setGhosts(true), []);
  useEffect(() => {
    if (picked || reduce) return undefined;
    const timer = window.setTimeout(() => setIndex((now) => (now + 1) % SCENES.length), SCENE_MS);
    return () => window.clearTimeout(timer);
  }, [index, picked, reduce]);
  const scene = SCENES[index]!;
  return (
    <div className="lc-demo">
      <div role="tablist" aria-label="Where employees ask" className="lc-demo-tabs">
        {SCENES.map((item, i) => (
          <button key={item.key} type="button" role="tab" aria-selected={i === index} className={i === index ? 'is-on' : undefined} onClick={() => { setIndex(i); setPicked(true); }}>
            <AppMark app={item.app} />{item.tab}
          </button>
        ))}
      </div>
      {/* The card keeps the height of its tallest scene: the other scenes sit invisible in the same grid cell, so switching tab never moves it. */}
      <div className="lc-chan-scenes">
        {ghosts ? SCENES.filter((item) => item.key !== scene.key).map((item) => (
          <div className="lc-slack lc-ghost" key={item.key} aria-hidden="true">{SCENE(item)}</div>
        )) : null}
        <div className="lc-slack" key={scene.key} role="tabpanel" aria-label={`${scene.tab} example`}>
          {SCENE(scene)}
        </div>
      </div>
    </div>
  );
}

/** Setup, Set 1 (third-party helpdesk): a workspace checklist, then the welcome card with the example thread. Nothing goes live until you deploy. */
function SimpleGoal({ onMeet, onNote, onDeploy }: { live: UseCaseId[]; onConcierge: () => void; onOpen?: (id: WorkerId) => void; onDeploy?: () => void; onMeet: (id: WorkerId) => void; onNote: (text: string) => void }) {
  const studio = useStudio();
  const lock = useAdoptLock();
  const [helpdesk, setHelpdesk] = useState<Helpdesk>('Zendesk');
  const [progress, setProgress] = useState<Progress>({ done: [], skipped: [], mode: 'Full connection' });
  const done = (id: WorkerId) => workerStatus(studio, id) !== 'setting-up';
  const next = CARD_WORKERS.find((id) => !done(id)) ?? null;
  const connected = progress.done.includes('connect');
  const complete = (id: StepId) => setProgress((p) => ({ ...p, done: p.done.includes(id) ? p.done : [...p.done, id], skipped: p.skipped.filter((x) => x !== id) }));
  const skip = (id: StepId) => { setProgress((p) => ({ ...p, skipped: [...p.skipped, id] })); onNote(SKIP_NOTE); };
  const connect = () => { complete('connect'); onNote(`Connected to ${SUBDOMAIN[helpdesk]}. Approved by ${USER.name}.`); };
  const deploy = () => (onDeploy ? onDeploy() : onNote('Opening Review and deploy'));
  return (
    <>
      <p className="lc-welcome">{WELCOME(USER.name, helpdesk)}</p>
      <div role="radiogroup" aria-label="Your helpdesk" className="ss-seg ss-seg-hd">
        {HELPDESKS.map((h) => <button key={h} type="button" role="radio" aria-checked={helpdesk === h} className={helpdesk === h ? 'is-on' : undefined} onClick={() => setHelpdesk(h)}>{h}</button>)}
      </div>
      <SetupChecklist helpdesk={helpdesk} admin={USER.name} progress={progress} onComplete={complete} onSkip={skip} onMode={(mode) => setProgress((p) => ({ ...p, mode }))} deployAction={lock.locked ? <Locked tip={lock.deployTip}><TextButton variant="primary" type="button" disabled>Choose channels and deploy</TextButton></Locked> : <TextButton variant="primary" type="button" onClick={deploy}>Choose channels and deploy</TextButton>} />
      <section aria-labelledby="lc-goal-h" className="lc-card lc-goal">
        <div className="lc-goal-main">
          <h1 id="lc-goal-h" tabIndex={-1} className="lc-h1">{HEADLINE}</h1>
          <p className="lc-sub">{INTRO(helpdesk)}</p>
          <ul aria-label="Workers involved" className="lc-chips">
            {CARD_WORKERS.map((id) => {
              const isDone = done(id);
              const name = workerById(id).name;
              return (
                <li key={id}>
                  <button type="button" onClick={() => onMeet(id)} aria-haspopup="dialog" className={isDone ? 'is-done' : id === next ? 'is-next' : undefined} aria-label={`${name}${isDone ? ', set up' : id === next ? ', next to set up' : ''}. Meet ${name}`}>
                    <span className="lc-chip-ic"><WorkerMark worker={WORKER_SLUG[id]} size={24} /></span>
                    {name}
                    {isDone ? <span className="lc-chip-tick" role="img" aria-label="Set up"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span> : null}
                    <svg className="lc-chip-go" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6" /></svg>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="lc-cta-row">
            {connected
              ? <TextButton variant="primary" type="button" onClick={() => document.getElementById('ss-check-h')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} suffixIcon="ArrowRight">Continue setup</TextButton>
              : <TextButton variant="primary" type="button" onClick={connect} suffixIcon="ArrowRight">{CTA(helpdesk)}</TextButton>}
            {!connected ? <button type="button" className="ss-link" onClick={() => { setProgress((p) => ({ ...p, mode: 'Look around first' })); onNote('Starting with your help center address'); }}>{LOOK_AROUND}</button> : null}
          </div>
          <span className="lc-meta" aria-live="polite">{lock.locked ? null : <Shield />}{REASSURE}</span>
        </div>
        <ChannelDemo />
      </section>
    </>
  );
}

/** The Overview: what to automate, the round-trip map of how the workers work together, and where to get help. */
export function LaunchHome({ hand, live, channels, onPick, onConcierge, onOpen, onDeploy, onMeet, onNote, onAskAi }: {
  hand: string | null; live: UseCaseId[]; channels: string; onPick: (ids: UseCaseId[]) => void; onConcierge: () => void; onOpen?: (id: WorkerId) => void; onDeploy?: () => void; onMeet: (id: WorkerId) => void; onNote: (text: string) => void; onAskAi: () => void;
}) {
  const [style] = useOverviewStyle();
  return (
    <>
      {style === 'simple' ? <SimpleGoal live={live} onConcierge={onConcierge} onOpen={onOpen} onDeploy={onDeploy} onMeet={onMeet} onNote={onNote} /> : <GoalPicker live={live} onPick={onPick} onMeet={onMeet} />}
      {hand ? <span className="lc-sr">Handover is set to {hand}. Employees ask in {channels}.</span> : null}

      <section id="how" aria-labelledby="lc-how-h" className="lc-sec"><LaunchMap hand={hand} /></section>

      <TalkToUs id="lc-help-h" title="Need a hand?" lede="Talk to a person, or read up on how digital workers do their jobs." onNote={onNote} onAskAi={onAskAi} />
      <SetupHelp helpdesk="your helpdesk" onAsk={(q) => onNote(`Asking: ${q}`)} />
    </>
  );
}

