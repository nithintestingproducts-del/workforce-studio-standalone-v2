import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ConnectHelpdesk, { ZendeskAuthModal, CONNECT_STATES, type ConnectState } from './ConnectHelpdesk';
import StoryBar from './StoryBar';
import HireDigits, { HIRE_PINS, type HireState } from './HireDigits';
import ConnectKnowledge, { KNOWLEDGE_STATES, type KnowledgeState } from './ConnectKnowledge';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { ChannelDemo } from '../../routes/discover/rollout/launch/LaunchHome';
import { LaunchMap } from '../../routes/discover/rollout/launch/LaunchMap';
import { HEADLINE, INTRO } from '../../routes/discover/rollout/launch/setupCopy';
import { ARTICLE_COUNT, digits, helpdeskById, sampleArticles, user, type DigitId, type HelpdeskId } from '../data';
import { useChatDock } from '../chat';
import { integrationStore } from '../integrations/store';
import { COMING_SOON, REQUIRED, STEP_ORDER, currentStep, doneCount, isDone, lockedReason, useSetup, type StepId } from '../store';

/** Long enough to read as "working", short enough not to make anyone wait. */
const CONNECT_MS = 700;

export function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/* The same tick and lock the Studio checklist draws. */
const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;

/** What each step gives you, shown while it is locked. */
const VALUE: Record<StepId, string> = {
  helpdesk: '',
  knowledge: 'Connect Confluence or SharePoint so Digits answer from all your docs, not just the Help Center.',
  digits: 'Hire the Digits that fit your tickets, and see what each one can take off your team.',
  test: 'Replay your latest tickets to see what Digits resolve on their own before they go live.',
};

const TITLES: Record<StepId, string> = {
  helpdesk: 'Connect your helpdesk',
  knowledge: 'Connect knowledge sources',
  digits: 'Hire Digital workers',
  test: 'Test run',
};

export default function Home() {
  const { state, actions } = useSetup();
  const chat = useChatDock();
  /** The step the person opened. null follows the current step; 'none' means they closed everything. */
  const [openId, setOpenId] = useState<StepId | 'none' | null>(null);
  const pickHelpdesk: HelpdeskId = state.helpdesk ?? 'freshservice';
  const [pickDigits, setPickDigits] = useState<DigitId[]>(state.digits.length ? state.digits : ['concierge']);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState<StepId | null>(null);
  /* Screen 1 of the story. ?s1= pins a state for review; otherwise it follows the setup. */
  const [params, setParams] = useSearchParams();
  const pinned = params.get('s1') as ConnectState | null;
  const [s1, setS1] = useState<ConnectState>(pinned && CONNECT_STATES.includes(pinned) ? pinned : state.helpdesk ? 'done' : 'start');
  const [authApp, setAuthApp] = useState('Zendesk');
  useEffect(() => { if (pinned && CONNECT_STATES.includes(pinned)) setS1(pinned); }, [pinned]);
  const goS1 = (next: ConnectState) => { setS1(next); if (pinned) { const p = new URLSearchParams(params); p.set('s1', next); setParams(p, { replace: true }); } };
  /* Step 2 of the story. ?s2= pins a state for review; otherwise it follows the setup. */
  const pinned2 = params.get('s2') as KnowledgeState | null;
  const [s2, setS2] = useState<KnowledgeState>(pinned2 && KNOWLEDGE_STATES.includes(pinned2) ? pinned2 : state.knowledge === 'allowed' ? 'done' : 'recommend');
  const [sources, setSources] = useState<string[]>(['Confluence', 'SharePoint']);
  useEffect(() => { if (pinned2 && KNOWLEDGE_STATES.includes(pinned2)) setS2(pinned2); }, [pinned2]);
  const goS2 = (next: KnowledgeState) => { setS2(next); if (pinned2) { const p = new URLSearchParams(params); p.set('s2', next); setParams(p, { replace: true }); } };
  /* Step 3 of the story. ?s3= pins a state for review; otherwise it follows the setup. */
  const pinned3 = params.get('s3');
  const knowledgeReady = isDone(state, 'knowledge') || s2 === 'done' || (pinned3 !== null && HIRE_PINS.includes(pinned3));
  const [s3, setS3] = useState<HireState>(pinned3 === 'done' || isDone(state, 'digits') ? 'done' : 'recommend');
  const [hirePick, setHirePick] = useState<DigitId[]>(['resolver', 'concierge', 'curator']);
  useEffect(() => { if (pinned3 !== null && HIRE_PINS.includes(pinned3)) setS3(pinned3 === 'done' ? 'done' : 'recommend'); }, [pinned3]);
  const goS3 = (next: HireState) => { setS3(next); if (pinned3) { const p = new URLSearchParams(params); p.set('s3', next); setParams(p, { replace: true }); } };
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const after = (id: StepId, run: () => void) => {
    setBusy(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { run(); setBusy(null); setOpenId(null); }, CONNECT_MS);
  };

  /* Step 1 counts as done once Zendesk has been read, so step 2 opens from the story's Done state. */
  const helpdeskReady = isDone(state, 'helpdesk') || s1 === 'done' || pinned2 !== null || (pinned3 !== null && HIRE_PINS.includes(pinned3));
  const count = (helpdeskReady ? Math.max(1, doneCount(state)) : doneCount(state)) + (knowledgeReady && !isDone(state, 'knowledge') ? 1 : 0) + (s3 === 'done' && !isDone(state, 'digits') ? 1 : 0);
  const current = currentStep(state);
  /* While step 2 shows its Done state, step 3 waits collapsed with its value; its one next action is in step 2. */
  const opened: StepId | null = openId === 'none' ? null : openId ?? (current === 'digits' && s2 === 'done' && pinned3 === null ? null : current);
  /* The story runs on Zendesk, so a step 2 opened by link still names it. */
  const helpdeskName = helpdeskById(state.helpdesk ?? (pinned2 || pinned3 ? 'zendesk' : pickHelpdesk)).name;
  const hired = digits.filter((d) => state.digits.includes(d.id)).map((d) => d.name);
  const toHow = () => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const doneLine: Record<StepId, string> = {
    helpdesk: `${helpdeskName} connected.`,
    knowledge: s2 === 'done' || pinned3 !== null ? `${joinNames(sources)} connected.` : `${ARTICLE_COUNT} articles connected, read only.`,
    digits: `${joinNames(hired)} hired.`,
    test: '',
  };

  const digitsBody = () => (
    <HireDigits
      done={s3 === 'done'}
      picked={hirePick}
      onPick={setHirePick}
      oktaPinned={pinned3 === 'okta'}
      onHire={() => { actions.hire(hirePick); goS3('done'); }}
      onNext={() => undefined}
      nextValue={VALUE.test}
      pinDigit={params.get('d3')}
      pinView={params.get('v3')}
    />
  );

  const knowledgeBody = () => (
    <ConnectKnowledge
      state={s2}
      sources={sources}
      onConnect={(picked) => { setSources(picked); goS2('reading'); }}
      onDone={() => { actions.allowKnowledge(); goS2('done'); }}
      onNext={() => { /* Step 2 done means steps 1 and 2 are done in the setup, so step 3 can open. */ if (!state.helpdesk) actions.connectHelpdesk('zendesk'); if (state.knowledge !== 'allowed') actions.allowKnowledge(); if (pinned2) { const q = new URLSearchParams(params); q.delete('s2'); setParams(q, { replace: true }); } setOpenId('digits'); }}
      nextValue={VALUE.digits}
    />
  );

  const body = (id: StepId) => {
    if (id === 'helpdesk') {
      return (
        <ConnectHelpdesk
          state={s1 === 'auth' ? 'start' : s1}
          app={authApp}
          onConnect={(app) => { setAuthApp(app); goS1('auth'); }}
          onDone={() => { actions.connectHelpdesk('zendesk'); goS1('done'); /* Hand over to step 2: drop the step 1 pin so step 2 opens and step 1 folds. */ if (pinned && !params.get('story')) { const q = new URLSearchParams(params); q.delete('s1'); setParams(q, { replace: true }); } setOpenId(null); }}
        />
      );
    }
    if (id === 'knowledge') {
      return (
        <>
          <p>We found {ARTICLE_COUNT} articles in {helpdeskName}. Let your Digits read them?</p>
          {state.knowledge === 'declined' ? <p className="ss-step-nudge">Not connected yet. Your Digits have nothing to answer from.</p> : null}
          <div className="sa-articles">
            <button type="button" className="sa-link" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>{showAll ? 'Hide articles' : `See the ${ARTICLE_COUNT} articles`}</button>
            {showAll ? (
              <ul>
                {sampleArticles.map((t) => <li key={t}>{t}</li>)}
                <li className="sa-more">and {ARTICLE_COUNT - sampleArticles.length} more. Example articles.</li>
              </ul>
            ) : null}
          </div>
          <div className="ss-step-act">
            <TextButton variant="primary" type="button" loading={busy === id} onClick={() => after(id, actions.allowKnowledge)}>Allow and connect</TextButton>
            {state.knowledge !== 'declined' ? <TextButton variant="secondary" type="button" onClick={() => { actions.declineKnowledge(); setOpenId(null); }}>Not now</TextButton> : null}
          </div>
        </>
      );
    }
    return (
      <>
        <p>Pick who starts. They ask before they act.</p>
        <ul className="sa-digits" role="group" aria-label="Digits to hire">
          {digits.map((d) => {
            const on = pickDigits.includes(d.id);
            return (
              <li key={d.id} className={`sa-digit${on ? ' is-on' : ''}`}>
                <label className="sa-digit-pick">
                  <input type="checkbox" checked={on} onChange={() => setPickDigits((p) => (on ? p.filter((x) => x !== d.id) : [...p, d.id]))} />
                  <WorkerAvatar worker={d.id} size="md" motion="none" />
                  <span className="sa-digit-copy"><b>{d.name}</b><span>{d.description}</span></span>
                </label>
                {d.id === 'concierge' ? (
                  <TextButton variant="secondary" size="mini" type="button" prefixIcon="Ai" onClick={() => chat.open('wc')}>Chat with it</TextButton>
                ) : null}
              </li>
            );
          })}
        </ul>
        <div className="ss-step-act">
          <TextButton variant="primary" type="button" disabled={pickDigits.length === 0} loading={busy === id} onClick={() => after(id, () => actions.hire(pickDigits))}>
            {pickDigits.length > 1 ? `Hire ${pickDigits.length} Digits` : 'Hire Digit'}
          </TextButton>
        </div>
      </>
    );
  };

  return (
    <div className="lc sa-home">
      <header className="sa-hello">
        <div>
          <h1 className="sa-hello-title"><span aria-hidden="true">👋</span> {greeting(new Date().getHours())}, {user.name}</h1>
          <p className="sa-hello-sub">Let's get your Digits ready for {user.org}.</p>
        </div>
        <TextButton variant="secondary" type="button" prefixIcon="BookGuide" onClick={toHow}>How Digits work</TextButton>
      </header>

      <section aria-labelledby="ss-check-h" className="lc-card ss-check">
        <div className="ss-check-main">
          <div className="ss-check-head">
            <h2 id="ss-check-h" className="lc-h2">Before your Digits start: {count} of {REQUIRED.length} ready</h2>
            <div className="ss-check-bar" role="progressbar" aria-valuemin={0} aria-valuemax={REQUIRED.length} aria-valuenow={count} aria-label="Setup progress"><i style={{ width: `${(count / REQUIRED.length) * 100}%` }} /></div>
          </div>
          <ol className="ss-steps">
            {STEP_ORDER.map((id, i) => {
              if (COMING_SOON.includes(id)) {
                return (
                  <li key={id} className="ss-step is-locked">
                    <button type="button" className="ss-step-h" disabled>
                      <span className="ss-step-n" aria-hidden="true">{i + 1}</span>
                      <span className="ss-step-t">Step {i + 1}: {TITLES[id]}</span>
                      <span className="ss-step-s">Coming soon</span>
                    </button>
                    {s3 === 'done' ? null : <p className="ss-step-note">{VALUE.test}</p>}
                  </li>
                );
              }
              const done = id === 'helpdesk' ? helpdeskReady : id === 'knowledge' ? knowledgeReady : id === 'digits' ? isDone(state, id) || s3 === 'done' : isDone(state, id);
              const stored = lockedReason(state, id);
              /* Always show the value: a locked step says what it unlocks, never what blocks it. */
              const reason = stored === 'Set up your helpdesk first.' && helpdeskReady ? null : stored !== null ? VALUE[id] : stored;
              const locked = reason !== null;
              const isOpen = opened === id && !locked && !done;
              const storyOpen = id === 'helpdesk' && (openId === 'helpdesk' || (!done && (isOpen || pinned !== null)) || (done && opened === 'helpdesk' && pinned2 === null && pinned3 === null) || (pinned === 'done' && pinned2 === null && pinned3 === null));
              const story3 = id === 'digits' && knowledgeReady && !locked && (pinned3 !== null || opened === 'digits' || (done && s3 === 'done' && opened !== 'helpdesk' && opened !== 'knowledge'));
              const story2 = id === 'knowledge' && helpdeskReady && (isOpen || done || pinned2 !== null) && (pinned2 !== null || opened === 'knowledge' || (done && pinned3 === null && opened !== 'digits'));
              return (
                <li key={id} className={`ss-step${done && id !== 'helpdesk' ? ' is-done' : ''}${isOpen || storyOpen || story2 || story3 ? ' is-open' : ''}${locked ? ' is-locked' : ''}`}>
                  <button type="button" className="ss-step-h" aria-expanded={isOpen || storyOpen || story2 || story3} disabled={locked} onClick={() => setOpenId(isOpen ? 'none' : id)}>
                    <span className={'ss-step-n' + (done ? ' is-tick' : '')} aria-hidden="true">{done ? <Tick /> : locked ? <Lock /> : i + 1}</span>
                    <span className="ss-step-t">Step {i + 1}: {TITLES[id]}</span>
                    {done && id !== 'helpdesk' ? <span className="ss-step-s">Done</span> : locked ? <span className="ss-step-s">Locked</span> : null}
                  </button>
                  {storyOpen || story2 || story3 ? <div className="ss-step-b s1-step-b">{story3 ? digitsBody() : story2 ? knowledgeBody() : body(id)}</div> : null}
                  {done && !storyOpen && !story2 && !story3 ? (
                    <p className="ss-step-done">
                      {doneLine[id]}{' '}
                      <button type="button" className="sa-link" onClick={() => { actions.undo(id); setOpenId(id); }}>Change</button>
                    </p>
                  ) : null}
                  {locked ? <p className="ss-step-note">{reason}</p> : null}
                  {isOpen && !storyOpen && !story2 && !story3 ? <div className="ss-step-b">{body(id)}</div> : null}
                  {/* Always show the value: a collapsed step that can be opened says what it gives you. */}
                  {!locked && !done && !isOpen && !storyOpen && !story2 && !story3 && VALUE[id] ? <p className="ss-step-note">{VALUE[id]}</p> : null}
                </li>
              );
            })}
          </ol>
          {count === REQUIRED.length && s3 !== 'done' ? (
            <div className="ss-step-act">
              <Link to="/standalone/digits" className="sa-cta">Open Digits</Link>
            </div>
          ) : null}
        </div>
      </section>

      {/* How Digits work: the Studio's own explainer, the channel demo and the round-trip map, at the bottom of Home. */}
      <section id="how" aria-labelledby="lc-goal-h" className="lc-card lc-goal sa-how">
        <div className="lc-goal-main">
          <h2 id="lc-goal-h" className="lc-h1">{HEADLINE}</h2>
          <p className="lc-sub">{INTRO(helpdeskName)}</p>
          <TextButton variant="secondary" type="button" prefixIcon="Ai" onClick={() => chat.open('wc')}>Chat with Employee Concierge</TextButton>
        </div>
        <ChannelDemo />
      </section>
      <section aria-labelledby="lc-how-h" className="lc-sec"><LaunchMap hand={null} /></section>

      <ZendeskAuthModal open={s1 === 'auth'} app={authApp} onCancel={() => goS1('start')} onApprove={() => goS1('reading')} />

      {params.get('story') ? <StoryBar onRestart={() => { actions.reset(); integrationStore.setStatus('okta', 'off'); setOpenId(null); }} /> : null}
      <p className="sa-reset"><button type="button" className="sa-link" onClick={() => { actions.reset(); setOpenId(null); setShowAll(false); goS1('start'); }}>Reset this demo</button></p>
    </div>
  );
}
