import { SHOW_ASSISTANT } from '../assistantFlag';
import { useAdoptLock } from '../../../lib/studio/adoption';
import { Locked } from '../adopt/Locked';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Accordion, AccordionContent, AccordionHeader, AccordionItem, TextButton } from '@freshworks/dew-components';
import WorkerGlyph from '../../../components/WorkerGlyph';
import { Confetti } from '../../../components/ui/Confetti';
import {
  LAUNCH, deployPath, WORKER_OVERVIEW, WORKER_SLUG, kbAmount, dispatchStudio, settingsPath, settingsTabs, stepDone, useStudio, workerById, workerChoices, workerPath,
  type SetupStepId, type WorkerId, type WorkerPageId,
} from '../../../lib/studio';
import { FLOWS } from '../../../components/flow-scene';
import { FlowHowItWorks } from './FlowHowItWorks';
import { ApprovalsArt, BrandingArt, HandoverArt, JobsArt, KnowledgeArt, ToolsArt } from './WorkerSetupArt';
import { useNote } from './useNote';
import { useMeetDock } from '../DiscoverShell';
import './rollout.css';
import './worker-overview.css';

/** Workers whose "Ready to deploy" launch has played, so it plays once (a reload starts the demo again, and the launch with it). */
const celebrated = new Set<WorkerId>();
/*
  The first "Ready to deploy", in one take, the way a payment succeeds: nothing new on arrival, only the page as it was. Then each step's
  tick lands, one after another, and the ring closes. Then the card opens its own room below the steps (what is under it slides down with
  it; nothing jumps), a success check draws itself in its tile, the confetti bursts from it, the check gives way to the rocket and the words
  rise in. Then it rests. Times in ms from arrival.
*/
const TICK_START = 380;
const TICK_GAP = 170;
const ticksDone = (n: number) => TICK_START + n * TICK_GAP + 320;
/** From the card opening to the confetti, and to rest. */
const CONFETTI_AT = 760;
const REST_AT = 2600;

/*
 * A worker's Overview before first deploy: a short card about the worker, then every step as an accordion card.
 * One card is open at a time, and it is always the next thing to do: finish a step and it closes and the next one
 * opens. Each open card says why, in one line, with one button that goes to where the step is done, and a small
 * picture of the pillars this step sets up, drawn from this worker's own setup.
 */

/** Every step a worker can show before it is ready, in order. Only the ones in its own setup steps appear. Going live always comes last. */
// Knowledge and Tools first: they are set once, here, and jobs only inherit them, so Jobs come after.
const STEPS: SetupStepId[] = ['knowledge', 'tools', 'jobs', 'branding', 'approvals', 'handover'];
type Key = SetupStepId;
const ORDER: Key[] = [...STEPS];
const TITLE: Record<Key, string> = { jobs: 'Review jobs', branding: 'Branding', knowledge: 'Choose its knowledge', tools: 'Connectors', approvals: 'Set approvals', handover: 'Set handover' };
const PAGE: Record<SetupStepId, WorkerPageId> = { jobs: 'jobs', branding: 'settings', knowledge: 'knowledge', tools: 'tools', approvals: 'settings', handover: 'settings' };
/** The one button on each step: where to go. */
const GO: Record<SetupStepId, string> = { jobs: 'Go to Jobs', branding: 'Go to Branding', knowledge: 'Go to Knowledge', tools: 'Go to Connectors', approvals: 'Go to Approvals', handover: 'Go to Handover' };
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const handoverGroup = (settings: unknown) => (settings as { handover?: { group?: string } }).handover?.group;
const sentence = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

function pathFor(worker: WorkerId, step: SetupStepId): string {
  if (PAGE[step] !== 'settings') return workerPath(worker, PAGE[step]);
  return settingsPath(worker, settingsTabs(worker).includes(step as never) ? (step as never) : undefined);
}

const reduceMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/* ---- Glyphs ---------------------------------------------------------------- */
const G = {
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20',
  plug: 'M9 2v6M15 2v6M7 8h10v4a5 5 0 0 1-10 0zM12 17v5',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9c-4.6-.7-8-4.5-8-9V6z',
  person: 'M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0',
  brush: 'M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A3.7 3.7 0 0 0 21 10.7C21 6.4 17 3 12 3M7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01',
  rocket: 'M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 15l-3-3c1-4 4.5-8 12-9c-1 7.5-5 11-9 12M14.5 9.5a1 1 0 1 0 0-.1',
  flow: 'M5 6h4v4H5zM15 14h4v4h-4zM9 8h3a3 3 0 0 1 3 3v3',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  chat: 'M4 5h16v11H9l-5 4z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  fingerprint: 'M12 11v4M8 21c1-2 1.5-4 1.5-6a2.5 2.5 0 0 1 5 0c0 2 .5 4 1.5 6M5 18c.7-1.5 1-3 1-5a6 6 0 0 1 12 0c0 1 .1 2 .3 3M7 5.5A9 9 0 0 1 21 12c0 .7 0 1.2-.1 1.8',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
  arrow: 'M5 12h14M13 6l6 6l-6 6',
};
// pathLength 1 lets a tick draw itself from start to end with one dash, whatever its real length.
const Glyph = ({ d, size = 16 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} pathLength={1} /></svg>;
const TIP: Record<Key, string> = { jobs: G.bulb, branding: G.brush, knowledge: G.book, tools: G.plug, approvals: G.shield, handover: G.person };

/** The open card: why, in one tinted line; what, in a sentence; one action; and the picture on the right. */
function Body({ tip, icon, text, actions, art }: { tip: string; icon: string; text: ReactNode; actions?: ReactNode; art?: ReactNode }) {
  return (
    <div className="wo-body">
      <div className="wo-body-main">
        <div className="wo-body-copy">
          <p className="wo-tip"><span aria-hidden="true"><Glyph d={icon} size={14} /></span>{tip}</p>
          <p className="wo-text">{text}</p>
          {actions ? <div className="wo-acts">{actions}</div> : null}
        </div>
        {art ? <div className="wo-art">{art}</div> : null}
      </div>
    </div>
  );
}

/** Closed content stays in the page for the animation, but out of reach of the keyboard and screen readers. */
const closedProps = (isOpen: boolean) => (isOpen ? {} : ({ inert: '' } as Record<string, string>));

/** Help and resources: what the worker is, and a way to reach the team. Shown in setup and, once the worker is live, under its Overview. */
export function HelpAndResources({ worker, note }: { worker: WorkerId; note: (text: string) => void }) {
  const info = workerById(worker);
  const short = info.name;
  return (
    <section className="wo-help r5" aria-labelledby="wo-help-h">
        <h2 id="wo-help-h">Help and resources</h2>
        {/* Two cards for now. The four action cards (`help` above: recommended settings, ask AI, how it works, invite a teammate)
            are kept in the code and hidden. */}
        <ul className="wo-help-two">
          <li className="wo-help-card">
            <span className="wo-help-ic" aria-hidden="true"><Glyph d={G.bulb} size={15} /></span>
            <b>Learn more about {short}</b>
            <span>{info.about}</span>
          </li>
          <li className="wo-help-card">
            <span className="wo-help-ic" aria-hidden="true"><Glyph d={G.chat} size={15} /></span>
            <b>Need more help?</b>
            <span>Our team can walk you through it, or answer a question.</span>
            <TextButton variant="secondary" size="mini" type="button" onClick={() => note('Opening chat with support')}>Talk to us</TextButton>
          </li>
        </ul>
      </section>
  );
}

/** The same section on its own, for pages that are not the setup Overview. */
export function WorkerHelp({ worker }: { worker: WorkerId }) {
  const { note, toast } = useNote();
  return <div className="wo wo-solo"><HelpAndResources worker={worker} note={note} />{toast}</div>;
}

export function WorkerSetupOverview({ worker, onAskAi }: { worker: WorkerId; onAskAi?: () => void }) {
  const state = useStudio();
  const navigate = useNavigate();
  const { note, toast } = useNote();
  const info = workerById(worker);
  const view = WORKER_OVERVIEW[worker];
  const short = info.name;
  const isReady = Boolean(state.ready[worker]);
  // DW Opt-in / Opt-out: until the account may run digital workers, Go to Deploy is shown but locked.
  const lock = useAdoptLock();
  // There is no "Mark as done" step for any worker: finishing every step makes it ready to deploy (the Studio marks it for you).
  // The moment setup is finished, the card launches into "Ready to deploy" with confetti, then rests on its gradient. Once per worker:
  // if the last step was finished elsewhere (Handover is set on its own page), it plays when you come back to the Overview.
  // `ticks`: the steps' ticks land, no card yet. `enter`: the card opens and celebrates. Every later visit, it is simply there.
  const [phase, setPhase] = useState<'ticks' | 'enter' | null>(null);
  const [burst, setBurst] = useState(0);
  const [launch, setLaunch] = useState(false);
  useEffect(() => {
    if (!launch) return undefined;
    const timer = window.setTimeout(() => setLaunch(false), 2400);
    return () => window.clearTimeout(timer);
  }, [launch]);
  const how = useRef<HTMLElement>(null);
  const { openMeet } = useMeetDock();

  const applies = (step: SetupStepId) => info.setupSteps.includes(step);
  const noTools = workerChoices(state, worker).length === 0;
  const auto = (step: SetupStepId): string | null => (step === 'tools' && noTools ? 'Included' : null);
  const isDone = (step: Key) => Boolean(auto(step)) || stepDone(state, worker, step);

  // A step this worker doesn't have (Concierge reads no library, Ticket Resolver has no approvals) is left out, not shown as done.
  const shown = ORDER.filter((step) => applies(step));
  const pending = shown.filter((step) => !isDone(step));
  const stepsLeft = STEPS.filter((step) => applies(step) && !isDone(step));
  const allDone = stepsLeft.length === 0;
  const live = state.liveWorkers.includes(worker);
  // Freshworker is not deployed: it has no Deploy page, so setup ends with its last step, not with a "Ready to deploy" card.
  const noDeploy = worker === 'mc';
  useEffect(() => {
    if (noDeploy || !allDone || !isReady || live || celebrated.has(worker)) return undefined;
    if (reduceMotion()) { celebrated.add(worker); return undefined; }
    setPhase('ticks');
    const open = ticksDone(shown.length);
    // Counted only when it plays, so an effect that is cleaned up early (or run twice in development) still gets its moment.
    const timers = [
      window.setTimeout(() => { celebrated.add(worker); setBurst(Date.now()); setPhase('enter'); }, open),
      window.setTimeout(() => setLaunch(true), open + CONFETTI_AT),
      window.setTimeout(() => setPhase(null), open + REST_AT),
    ];
    return () => { timers.forEach((t) => window.clearTimeout(t)); setPhase(null); };
  }, [allDone, isReady, live, worker, noDeploy]);
  const doneN = shown.length - pending.length;
  const group = handoverGroup(state.settings[worker]) ?? info.handover?.team ?? 'your team';

  // One card open at a time, and it follows the work: when the open step is finished, the next one opens.
  const first: string = pending[0] ?? '';
  // '' means every card is closed. It is never undefined: a value that flips to undefined hands the accordion back to
  // its own state, and it then needs an extra click to close.
  const [open, setOpen] = useState<string>(first);
  const was = useRef(first);
  useEffect(() => {
    const before = was.current;
    if (before === first) return;
    was.current = first;
    // Only follow along when the person was on the step that just finished (or had everything closed).
    setOpen((now) => (now === before || now === '' ? first : now));
  }, [first]);

  // Going to a page to review it counts as reviewing it, so the list moves on when you come back. Handover is the exception:
  // it is only done once a group is chosen, because the rest of the Studio waits on that choice.
  const go = (step: SetupStepId) => {
    if (step !== 'tools' && step !== 'handover') dispatchStudio({ type: 'step', worker, step, done: true });
    navigate(pathFor(worker, step));
  };

  const summary = (step: Key): string => {
    if (step === 'jobs') return 'Reviewed. Change any job in Jobs.';
    if (step === 'knowledge') return worker === 'mc' ? `${kbAmount().articles.toLocaleString('en-US')} articles in your knowledge base` : sentence(state.sources[worker].map((source) => source.name)) || 'No source yet';
    if (step === 'tools') return noTools ? 'Everything it uses is included with Freshservice.' : 'Apps chosen for the whole Studio.';
    if (step === 'branding') return `Shown to employees as ${(state.settings.wc as { profile?: { name?: string } }).profile?.name || info.name}.`;
    if (step === 'approvals') return 'Settings saved.';
    if (step === 'handover') return `Hands over to ${group} when it can’t finish`;
    return 'Marked ready. It goes live when you deploy.';
  };

  const ring = (doneN / shown.length) * 113.1;
  const left = pending.length;
  const head: ReactNode = noDeploy && allDone
    ? <>All set. <em>{short} is ready.</em></>
    : isReady
    ? <>{short} is ready. <em>Deploy to go live.</em></>
    : allDone ? <>All set. You’re ready to <em>go live.</em></>
      : left <= 2 ? <>You’re almost there: <em>{WORDS[left]} {left === 1 ? 'step' : 'steps'} to go</em></>
        : <>Get {info.name} ready: <em>{WORDS[left]} steps to go</em></>;

  const openHow = () => {
    window.setTimeout(() => how.current?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }), 60);
  };

  /* ---- Each step's open card ------------------------------------------------ */
  const goButton = (step: SetupStepId) => (
    <TextButton variant="primary" type="button" suffixIcon="Actions/ArrowRight" onClick={() => go(step)}>{GO[step]}</TextButton>
  );

  const content = (step: Key): ReactNode => {
    if (step === 'jobs') {
      return (
        <Body
          icon={TIP.jobs}
          tip="What are jobs?"
          text={<>A job is one part of the work {short} does{info.sequential ? ', in order' : ''}. Each one is already set up, so you only check it and turn off anything you don’t want yet.</>}
          actions={goButton('jobs')}
          art={<JobsArt state={state} worker={worker} />}
        />
      );
    }
    if (step === 'branding') {
      return (
        <Body
          icon={TIP.branding}
          tip="Make it yours."
          text={<>Add your logo, name and colour. Employees see them whenever they reach {short} in Slack, Teams or the portal.</>}
          actions={goButton('branding')}
          art={<BrandingArt state={state} />}
        />
      );
    }
    if (step === 'knowledge' && worker === 'mc') {
      return (
        <Body
          icon={TIP.knowledge}
          tip="Replies come from your knowledge base."
          text={<>{short} draws its replies and articles from your Freshservice knowledge base: <b>{kbAmount().articles.toLocaleString('en-US')} articles</b>.</>}
          actions={goButton('knowledge')}
          art={<KnowledgeArt state={state} worker={worker} />}
        />
      );
    }
    if (step === 'knowledge') {
      // Only suggest the places it doesn't read yet.
      const more = ['SharePoint', 'Confluence'].filter((name) => !state.sources[worker].some((source) => source.name.includes(name)));
      return (
        <Body
          icon={TIP.knowledge}
          tip={worker === 'kc' ? 'It looks after the folders you choose.' : 'Start with the articles you already trust.'}
          text={worker === 'kc' ? 'Pick the folders it keeps current. It drafts and flags inside them.' : `${short} reads only the categories you choose. ${more.length ? `Add ${more.join(' or ')} if your answers live there too.` : 'Add another source if your answers live somewhere else.'}`}
          actions={goButton('knowledge')}
          art={<KnowledgeArt state={state} worker={worker} />}
        />
      );
    }
    if (step === 'tools') {
      const included = Boolean(auto('tools'));
      return (
        <Body
          icon={TIP.tools}
          tip={included ? 'Nothing to connect. It runs on Freshservice.' : 'Connect once, for the whole Studio.'}
          text={included ? 'Every skill it uses comes with Freshservice, so there is nothing to choose.' : 'Apps like Entra ID and Intune unlock more steps. Without them, those steps go to a person.'}
          actions={goButton('tools')}
          art={<ToolsArt state={state} worker={worker} />}
        />
      );
    }
    if (step === 'approvals') {
      return (
        <Body
          icon={TIP.approvals}
          tip={worker === 'kc' ? 'Nothing is published without you.' : 'You decide what needs a person’s OK.'}
          text={worker === 'kc' ? `${state.approver} approve every draft and edit. Choose who approves, and how they hear about it.` : `${short} asks first for the things on the right. Everything else it does on its own, within policy.`}
          actions={goButton('approvals')}
          art={<ApprovalsArt state={state} worker={worker} />}
        />
      );
    }
    if (step === 'handover') {
      return (
        <Body
          icon={TIP.handover}
          tip="Hands over when it’s unsure."
          text={<>When {short} can’t finish, <b>{group}</b> takes over, with a summary of what was tried, so no one starts again.</>}
          actions={goButton('handover')}
          art={<HandoverArt worker={worker} group={group} />}
        />
      );
    }
    return null;
  };

  const help: { icon: string; title: string; body: string; onClick: () => void }[] = [
    { icon: G.spark, title: 'Use recommended settings', body: 'Fill every step with what most teams choose. You still review before it goes live.', onClick: () => { dispatchStudio({ type: 'autofill', worker }); note('Recommended settings applied'); } },
    ...(SHOW_ASSISTANT ? [{ icon: G.chat, title: 'Ask AI to set it up', body: 'Answer a few questions, and it fills in the steps with you.', onClick: () => (onAskAi ? onAskAi() : note('Opening the AI assistant with this setup')) }] : []),
    { icon: G.flow, title: `How ${short} works`, body: worker === 'mc' ? 'Watch a ticket open, and see where it pops up to offer help.' : 'Watch a request arrive, run through its jobs, and end with an answer or a person.', onClick: openHow },
    { icon: G.users, title: 'Invite a teammate', body: `Bring in someone who knows your ${worker === 'kc' ? 'knowledge base' : 'service desk'} to review with you.`, onClick: () => note('Invite sent') },
  ];

  // Hidden for now (the Help section shows two cards); kept so the actions come back by rendering this list again.
  void help;

  return (
    <div className="wo">
      <section className="wo-hero r1" aria-label={`About ${info.name}`}>
        <span className="wo-hero-art" aria-hidden="true">
          <WorkerGlyph worker={WORKER_SLUG[worker]} height={24} />
        </span>
        <div className="wo-hero-copy">
          {/* A question, so the card teaches before it tells: the line under it is the answer. */}
          <h2 className="wo-hero-h">What is {info.name}?</h2>
          <p className="wo-hero-p">{view.bio}</p>
        </div>
        {/* The fuller answer is the panel the Studio Overview opens from a worker: what it does, what it won't, what it reads. */}
        {worker in LAUNCH ? (
          <TextButton className="wo-hero-btn" variant="secondary" type="button" onClick={() => openMeet(worker as keyof typeof LAUNCH)} aria-haspopup="dialog" aria-label={`Explore ${info.name}`}>Explore</TextButton>
        ) : null}
      </section>

      <div className={`wo-progress r2${phase === 'ticks' ? ' is-ticking' : ''}`}>
        <h2 id="wo-ready-h" className={isReady ? 'is-ready' : ''}>{head}</h2>
        <span className="wo-count" aria-label={`${doneN} of ${shown.length} completed`}>
          {doneN} / {shown.length} completed
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" className={isReady ? 'is-ready' : ''}><circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="18" className="is-bar" strokeDasharray={`${ring.toFixed(1)} 113.1`} transform="rotate(-90 20 20)" /></svg>
        </span>
      </div>

      <Accordion type="single" isCollapsible value={open} onValueChange={(value) => setOpen(value ?? '')} className={`wo-acc r3${phase === 'ticks' ? ' is-ticking' : ''}`} aria-labelledby="wo-ready-h">
        {shown.map((step, index) => {
          const done = isDone(step);
          const isOpen = open === step;
          return (
            <AccordionItem key={step} value={step} className={`wo-item${done ? ' is-done' : ''}${isOpen ? ' is-open' : ''}`}>
              <AccordionHeader icon={<span className={`wo-n${done ? ' is-done' : ''}`} style={{ '--i': index } as CSSProperties}>{done ? <Glyph d={G.tick} size={13} /> : index + 1}<span className="ro-sr">{done ? ' done' : ''}</span></span>}>
                <span className="wo-item-h">
                  <b>{TITLE[step]}</b>
                  {done && !isOpen ? <small>{summary(step)}</small> : null}
                </span>
              </AccordionHeader>
              <AccordionContent {...closedProps(isOpen)}>{content(step)}</AccordionContent>
            </AccordionItem>
          );
        })}

      </Accordion>

      {/* No "Mark as done" step for any worker: the moment the steps are done it is ready, and this card says so. The first time, it
          launches in with confetti; after that it rests on its gradient. */}
      {!noDeploy && isReady && allDone && phase !== 'ticks' ? (
        <div className={`wo-ready-slot${phase === 'enter' ? ' is-enter' : ''}`}>
        {/* The room the card opens: a wrapper with no padding of its own, so it can start from nothing. */}
        <div className="wo-ready-room">
        <div key={burst || 'rest'} className={`wo-ready r3 is-deep${phase === 'enter' ? ' is-enter' : ''}`} role="status">
          {launch ? <Confetti seed={burst} /> : null}
          <span className="wo-ready-ic" aria-hidden="true">
            {phase === 'enter' ? (
              <svg className="wo-success" viewBox="0 0 48 48" width="48" height="48">
                <circle cx="24" cy="24" r="15" pathLength={1} />
                <path d="M17 24.5l4.8 4.8L31.5 19" pathLength={1} />
              </svg>
            ) : null}
            <span className="wo-ready-glyph">🚀</span>
          </span>
          <span className="wo-ready-t">
            <b>Ready to deploy</b>
            <small>{worker === 'kc' || worker === 'aa' || worker === 'if' ? 'It goes live on its own, not with the crew. Nothing changes for employees until you review and deploy.' : 'Every step is done. Nothing changes for employees until you deploy.'}</small>
          </span>
          <span className="wo-ready-act">
            {lock.locked
              ? <Locked tip={lock.deployTip}><TextButton variant="primary" type="button" suffixIcon="ArrowRight" disabled>{worker === 'kc' || worker === 'aa' || worker === 'if' ? 'Review and deploy' : 'Go to Deploy'}</TextButton></Locked>
              : <TextButton variant="primary" type="button" suffixIcon="ArrowRight" onClick={() => navigate(worker === 'kc' || worker === 'aa' || worker === 'if' ? workerPath(worker, 'go-live') : deployPath(worker))}>{worker === 'kc' || worker === 'aa' || worker === 'if' ? 'Review and deploy' : 'Go to Deploy'}</TextButton>}
          </span>
        </div>
        </div>
        </div>
      ) : null}


      <section ref={how} className="wo-how r4" aria-labelledby="wo-how-h">
        <div className="wo-how-head">
          <h2 id="wo-how-h">{FLOWS[worker].copy.heading}</h2>
          <p>{FLOWS[worker].copy.sub}</p>
        </div>
        <FlowHowItWorks key={worker} flow={FLOWS[worker]} />
      </section>

      <HelpAndResources worker={worker} note={note} />
      {toast}
    </div>
  );
}
