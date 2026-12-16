import { useEffect, useRef, useState } from 'react';
import { StatusTag } from '../../../../components/ui/StatusTag';
import { Link } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import {
  LAUNCH, LAUNCH_APP, LAUNCH_APPROVERS, LAUNCH_CONNECTABLE, LAUNCH_GROUPS, LAUNCH_HOURS, LAUNCH_INCLUDED, LAUNCH_TRUST, WORKER_SLUG,
  canDeploy, countLabel, channelComplete, deployingWorkers, dispatchStudio, launchHand, needsChannels, questionsOf, settingsPath, studioTeam, useCaseLabel, useStudio, workerById, workerLive,
  type LaunchAppKey, type WorkerId,
} from '../../../../lib/studio';
import { AppMark } from '../../jobs/AppMark';
import { useTryDock } from '../../DiscoverShell';
import '../../jobs/jobs.css';
import { SidePicker } from './SidePicker';
import { CHANNELS, ChannelCards, reachLine } from './ChannelCards';

const Tick = ({ size = 16, stroke = '#1E7F45', width = 2.8 }: { size?: number; stroke?: string; width?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
/** A small arrow on a link that leaves the flow for another page, so leaving is never a surprise. */
const NavArrow = () => <svg className="lc-out" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg>;
const SUGGESTED = LAUNCH_GROUPS.find((g) => g.suggested)?.name ?? 'Service Desk';
const SUGGESTED_APPS = LAUNCH_CONNECTABLE.filter((app) => app.suggested).map((app) => LAUNCH_APP[app.key]);
/** What the right-hand picker is being used for right now. */
type Picker = null | { kind: 'group' | 'apps' };
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const PERSON = 'M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0';

/** The numbered dot on the rail: done (green with a tick), current (blue, haloed) or still to do. */
function Dot({ n, done, cur, label }: { n: number; done: boolean; cur: boolean; label: string }) {
  return (
    <span className={`lc-dotn ${done ? 'is-done' : cur ? 'is-cur' : ''}`}>
      {n}<span className="lc-sr">{label}{done ? ', done' : cur ? ', current step' : ''}</span>
      {done ? <span aria-hidden="true" className="lc-donebadge lc-pop"><span><Tick size={8} stroke="#fff" width={4} /></span></span> : null}
    </span>
  );
}

/** Four steps on one page: what we need, review the setup, test it, deploy. One primary button at a time. */
export function LaunchSetup({ onBack, onLive, onMeet, onNote }: { onBack: () => void; onLive: () => void; onMeet: (id: WorkerId) => void; onNote: (text: string) => void; onAskAi?: () => void }) {
  const state = useStudio();
  const { openTry } = useTryDock();
  const hand = launchHand(state);
  const handSet = Boolean(hand);
  const [picker, setPicker] = useState<Picker>(null);
  const [openConn, setOpenConn] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const team = studioTeam(state);
  const asks = questionsOf(state.useCases ?? ['access', 'software', 'device', 'kb']);
  const wantsChannels = needsChannels(state);
  const handWorkers = team.filter((id) => workerById(id).handover);
  // "What we need from you" is answered when the one required question, the handover, has been answered.
  const needOk = !asks.includes('handover') || handSet;
  const tested = state.tested;
  const reviewed = needOk && state.reviewed;
  const next = !needOk ? 'hand' : !reviewed ? 'review' : !tested ? 'test' : 'live';
  const handMeta = LAUNCH_GROUPS.find((g) => g.name === hand)?.meta;
  const hours = state.supportHours;
  const hoursLabel = hours.mode === 'custom' ? `${hours.days}, ${hours.from} to ${hours.to}` : LAUNCH_HOURS.find((h) => h.id === hours.mode)?.label ?? 'Always on (24/7)';
  const onIds = CHANNELS.filter(([id]) => state.channels[id]);
  const connected = LAUNCH_CONNECTABLE.filter((app) => state.connected.includes(app.key));
  // The channel cards report a channel with unsaved changes; Deploy waits for it.
  const [openName, setDirtyName] = useState<string | null>(null);
  const dirty = Boolean(openName);
  const going = deployingWorkers(state);
  const later = team.filter((id) => !going.includes(id));
  const canGo = reviewed && !dirty && canDeploy(state);
  const unfinished = onIds.filter(([id]) => !channelComplete(state.channelSettings[id])).map(([, name]) => name);

  const focus = (id: string, scroll = false) => window.setTimeout(() => {
    const el = document.getElementById(id);
    if (!el) return;
    if (scroll) el.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    el.focus({ preventScroll: scroll });
  }, 70);
  const wasTested = useRef(tested);
  useEffect(() => { if (tested && !wasTested.current) { onNote('Test passed. Ready to deploy.'); focus('lc-golive-btn', true); } wasTested.current = tested; }, [tested, onNote]);
  useEffect(() => { document.getElementById('lc-setup-h')?.focus({ preventScroll: true }); }, []);

  const chooseGroup = (group: string) => {
    const was = hand;
    if (group === was) return;
    dispatchStudio({ type: 'handoverAll', group });
    onNote(was ? `Handover changed to ${group}.` : 'Handover set. Connect apps or set hours if you like, then review.');
    // Stay in step 1: the next thing to look at is the apps question right below, not the review step further down.
    if (!was) focus('lc-apps-card');
  };
  const launch = () => {
    setBusy(true);
    timer.current = window.setTimeout(() => { dispatchStudio({ type: 'deploy' }); setBusy(false); onLive(); }, 1500);
  };

  return (
    <div className="lc-setup">
      <div className="lc-back"><TextButton variant="link" type="button" onClick={onBack} prefixIcon="ArrowLeft">Overview</TextButton></div>
      <header className="lc-setup-head">
        <p className="lc-eyebrow">{state.useCases ? useCaseLabel(state.useCases) : 'Automate your tickets and queries'}</p>
        <h1 id="lc-setup-h" tabIndex={-1} className="lc-h1 lc-h1-m">Review, test, deploy</h1>
        <p className="lc-sub">{countLabel(team.length)}, already set up with everything Freshservice ships. {asks.includes('handover') ? 'Choose a handover group, test it, and deploy.' : 'Look it over, test it, and deploy.'}</p>
      </header>

      <div className="lc-cols">
        <ol aria-label="Steps to deploy" className="lc-steps">
          {/* 1 What we need from you */}
          <li>
            <div className="lc-rail"><Dot n={1} done={needOk} cur={next === 'hand'} label="What we need from you" /><span aria-hidden="true" className={`lc-railline${needOk ? ' is-done' : ''}`} /></div>
            <div className="lc-stepbody">
              <section id="lc-need" aria-labelledby="lc-need-h" className={`lc-card lc-pad${next === 'hand' ? ' is-hi' : ''}`}>
                <div className="lc-rowh">
                  <h2 id="lc-need-h" className="lc-h3">What we need from you</h2>
                  <StatusTag variant={needOk ? 'green' : 'yellow'}>{needOk ? 'All set' : '1 of 3 needs you'}</StatusTag>
                </div>
                <p className="lc-need-lead">{asks.includes('handover') ? 'Three things. Only the first one is required.' : 'Nothing is required here. Change any of it if you like.'}</p>
                <ol className="lc-need-list">
                  {asks.includes('handover') ? (
                  <li className={handSet ? 'is-done' : 'is-now'}>
                    <span className="lc-need-n" aria-hidden="true">{handSet ? <Tick size={13} stroke="#fff" width={3.4} /> : '1'}</span>
                    <div className="lc-need-body">
                      <div className="lc-need-h"><h3 id="lc-hand-q">Where should we hand over if something goes wrong?</h3></div>
                      <p id="lc-hand-note">They get the ticket with a summary of what was tried. Applies to {handWorkers.length === 1 ? LAUNCH[handWorkers[0]! as 'wc'].short : `all ${handWorkers.length} workers`}.</p>
                      <button type="button" id="lc-hand-card" className={`lc-selcard${handSet ? ' is-set' : ''}`} aria-haspopup="dialog" aria-expanded={picker?.kind === 'group'} aria-describedby="lc-hand-note" onClick={() => setPicker({ kind: 'group' })}>
                        <span className={`lc-ic ${handSet ? 'is-ok' : 'is-amber'}`} aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d={PERSON} /></svg></span>
                        <span className="lc-selcard-t">
                          <small>{handSet ? 'Handover group' : `${LAUNCH_GROUPS.length} groups in Freshservice`}</small>
                          <b>{hand ?? 'Choose a group'}</b>
                          <span>{handSet ? (handMeta ?? 'Gets anything the workers can’t finish.') : `Suggested: ${SUGGESTED}. It gets most tickets today.`}</span>
                        </span>
                        <span className="lc-selcard-cta">{handSet ? 'Change' : 'Choose'}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6" /></svg></span>
                      </button>
                    </div>
                  </li>
                  ) : null}
                  {asks.includes('approver') ? (
                  <li className="is-done">
                    <span className="lc-need-n" aria-hidden="true"><Tick size={13} stroke="#fff" width={3.4} /></span>
                    <div className="lc-need-body">
                      <div className="lc-need-h"><h3 id="lc-appr-h">Who approves knowledge drafts?</h3><span className="lc-opt-tag">Pre-selected</span></div>
                      <p id="lc-appr-note">Knowledge Curator drafts the change. Nothing publishes until one of them says yes.</p>
                      <div className="lc-hours">
                        <label className="lc-field"><span className="lc-sr">Who approves knowledge drafts</span>
                          <select aria-labelledby="lc-appr-h" aria-describedby="lc-appr-note" value={state.approver} onChange={(e) => dispatchStudio({ type: 'approver', who: e.target.value })}>
                            {LAUNCH_APPROVERS.map((who) => <option key={who}>{who}</option>)}
                          </select>
                        </label>
                      </div>
                    </div>
                  </li>
                  ) : null}
                  <li className={connected.length ? 'is-done' : 'is-optional'}>
                    <span className="lc-need-n" aria-hidden="true">{connected.length ? <Tick size={13} stroke="#fff" width={3.4} /> : '2'}</span>
                    <div className="lc-need-body">
                      <div className="lc-need-h"><h3 id="lc-apps-q">Want the workers to do more on their own?</h3><span className="lc-opt-tag">Optional</span></div>
                      <p className="lc-need-copy" id="lc-apps-note">Connect an app and the steps that need it run on their own{asks.includes('handover') ? <>, instead of going to {hand ?? 'your handover group'}</> : null}.</p>
                      <button type="button" id="lc-apps-card" className={`lc-selcard is-plain${connected.length ? ' is-set' : ''}`} aria-haspopup="dialog" aria-expanded={picker?.kind === 'apps'} aria-describedby="lc-apps-note" onClick={() => setPicker({ kind: 'apps' })}>
                        {connected.length ? (
                          <span className="lc-selcard-marks" aria-hidden="true">{connected.map((app) => <AppMark key={app.key} app={LAUNCH_APP[app.key]} />)}</span>
                        ) : (
                          <span className="lc-ic is-plain" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg></span>
                        )}
                        <span className="lc-selcard-t">
                          <small>{connected.length ? `${connected.length} of ${LAUNCH_CONNECTABLE.length} connected` : `${LAUNCH_CONNECTABLE.length} apps available`}</small>
                          <b>{connected.length ? list(connected.map((app) => LAUNCH_APP[app.key])) : 'Connect apps'}</b>
                          <span>{connected.length ? 'Those steps now run without a person.' : `${list(SUGGESTED_APPS)} unlock the most steps.`}</span>
                        </span>
                        <span className="lc-selcard-cta">{connected.length ? 'Change' : 'Choose'}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6" /></svg></span>
                      </button>
                      <div className="lc-need-more">
                        <span>Using something we don’t list?</span>
                        <Link className="lc-linkbtn lc-golink" to="/discover/tools">Add more in Connectors<NavArrow /></Link>
                      </div>
                    </div>
                  </li>
                  {asks.includes('handover') ? (
                  <li className="is-optional">
                    <span className="lc-need-n" aria-hidden="true">3</span>
                    <div className="lc-need-body">
                      <div className="lc-need-h"><h3 id="lc-hours-h">When is your team around?</h3><span className="lc-opt-tag">Optional</span></div>
                      <p id="lc-hours-note">So the workers know when a person can pick up a handover. {hours.mode === 'always' ? 'Right now handovers go to your team at any hour.' : 'Outside these hours, the workers tell people when your team is back.'}</p>
                      <div className="lc-hours">
                        <label className="lc-field"><span className="lc-sr">Support hours</span>
                          <select aria-labelledby="lc-hours-h" aria-describedby="lc-hours-note" value={hours.mode} onChange={(e) => dispatchStudio({ type: 'supportHours', patch: { mode: e.target.value } })}>
                            {LAUNCH_HOURS.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                          </select>
                        </label>
                        {hours.mode === 'custom' ? (
                          <div className="lc-hours-custom lc-rise">
                            <label className="lc-field"><span>Days</span>
                              <select value={hours.days} onChange={(e) => dispatchStudio({ type: 'supportHours', patch: { days: e.target.value } })}>
                                {['Mon to Fri', 'Mon to Sat', 'Every day'].map((d) => <option key={d}>{d}</option>)}
                              </select>
                            </label>
                            <label className="lc-field"><span>From</span><input type="time" value={hours.from} onChange={(e) => dispatchStudio({ type: 'supportHours', patch: { from: e.target.value } })} /></label>
                            <label className="lc-field"><span>To</span><input type="time" value={hours.to} onChange={(e) => dispatchStudio({ type: 'supportHours', patch: { to: e.target.value } })} /></label>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </li>
                  ) : null}
                </ol>
              </section>
            </div>
          </li>

          {/* 2 Review your worker setup: ready only once step 1 is answered */}
          <li>
            <div className="lc-rail"><Dot n={2} done={reviewed} cur={next === 'review'} label="Review your worker setup" /><span aria-hidden="true" className={`lc-railline${reviewed ? ' is-done' : ''}`} /></div>
            <div className="lc-stepbody">
              <section id="lc-review" aria-labelledby="lc-ready-h" className={`lc-card lc-pad${next === 'review' ? ' is-hi' : ''}`}>
                <div className="lc-rowh">
                  <h2 id="lc-ready-h" className="lc-h3">Review your worker setup</h2>
                  {reviewed ? <StatusTag variant="green">Looks good</StatusTag> : needOk ? <StatusTag variant="yellow">Needs your review</StatusTag> : <StatusTag variant="gray">Ready once you finish step 1</StatusTag>}
                </div>
                <p className="lc-need-lead">{needOk ? 'Based on what you told us, here is what we set up. Change anything you like.' : 'Here is what the workers will use. Once you choose a handover group, every worker is set up and ready.'}</p>
                {needOk ? (
                  <ul className="lc-told" aria-label="What you told us">
                    {hand ? <li><span>Hands over to</span><b>{hand}</b></li> : null}
                    {asks.includes('handover') ? <li><span>Support hours</span><b>{hoursLabel}</b></li> : null}
                    {asks.includes('approver') ? <li><span>Drafts approved by</span><b>{state.approver}</b></li> : null}
                  </ul>
                ) : null}
                <div className="lc-conn">
                  {LAUNCH_INCLUDED.map((group) => {
                    const isTools = group.title.startsWith('Connectors');
                    const extra = isTools ? connected : [];
                    const label = group.title.split(',')[0]!;
                    const was = group.state.charAt(0).toLowerCase() + group.state.slice(1);
                    const base = group.keys.length === 1 ? `${LAUNCH_APP[group.keys[0]!]}, ${was}` : `${group.keys.length} ${was}`;
                    const detail = extra.length ? `${base}, plus ${extra.length} you connected` : base;
                    const isOpen = Boolean(openConn[group.title]);
                    return (
                      <div key={group.title} className={isOpen ? 'is-open' : ''}>
                        <div className="lc-conn-h">
                          <button type="button" className="lc-conn-sum" aria-expanded={isOpen} aria-controls={`lc-conn-${isTools ? 'tools' : 'know'}`} onClick={() => setOpenConn({ ...openConn, [group.title]: !isOpen })}>
                            <span className="lc-minis" aria-hidden="true">{[...group.keys, ...extra.map((app) => app.key)].slice(0, 5).map((k) => <AppMark key={k} app={LAUNCH_APP[k]} />)}</span>
                            <span className="lc-conn-t"><b>{label}</b><small>{detail}</small></span>
                            <svg className="lc-chev" style={{ transform: isOpen ? 'rotate(180deg)' : undefined }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6l6-6" /></svg>
                          </button>
                          <Link className="lc-linkbtn lc-golink" to={group.goTo}>{group.goLabel}<NavArrow /></Link>
                        </div>
                        {isOpen ? (
                          <ul id={`lc-conn-${isTools ? 'tools' : 'know'}`} className="lc-rise">
                            {group.keys.map((k) => <li key={k}><AppMark app={LAUNCH_APP[k]} /><span><b>{LAUNCH_APP[k]}</b><small><i aria-hidden="true" />{group.state}</small></span></li>)}
                            {extra.map((app) => <li key={app.key}><AppMark app={LAUNCH_APP[app.key]} /><span><b>{LAUNCH_APP[app.key]}</b><small><i aria-hidden="true" />You connected it</small></span></li>)}
                          </ul>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <ul className="lc-wlist">
                  {team.map((id) => {
                    const d = LAUNCH[id as 'wc'];
                    const isOpen = Boolean(open[id]);
                    const live = workerLive(state, id);
                    return (
                      <li key={id} className={isOpen ? 'is-open' : ''}>
                        <h3>
                          <button type="button" className="lc-wrow" id={`wb-${id}`} aria-expanded={isOpen} aria-controls={`wp-${id}`} onClick={() => setOpen({ ...open, [id]: !isOpen })}>
                            <WorkerAvatar worker={WORKER_SLUG[id]} size={40} motion="none" />
                            <span className="lc-wtxt"><b>{workerById(id).name}</b><small>{d.line}</small></span>
                            <span className="lc-minis" aria-hidden="true">{[...d.know, ...d.tools].slice(0, 4).map(([k, detail]) => <AppMark key={k + detail} app={LAUNCH_APP[k]} />)}</span>
                            <StatusTag variant={live ? 'green' : needOk ? 'green' : 'gray'}>{live ? 'Live' : needOk ? 'Ready' : 'Waiting on step 1'}</StatusTag>
                            <svg className="lc-chev" style={{ transform: isOpen ? 'rotate(180deg)' : undefined }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6l6-6" /></svg>
                          </button>
                        </h3>
                        {isOpen ? (
                          <div id={`wp-${id}`} role="region" aria-labelledby={`wb-${id}`} className="lc-wpanel lc-rise">
                            <div className="lc-three">
                              <div><p>Jobs</p><ul>{d.jobs.map((job) => <li key={job}><Tick size={15} stroke="#1E7F45" width={2.6} />{job}</li>)}</ul></div>
                              <div><p>Knowledge</p><ul className="lc-src">{d.know.map(([k, detail]) => <li key={k + detail}><AppMark app={LAUNCH_APP[k]} /><span><b>{LAUNCH_APP[k]}</b><small>{detail}</small></span></li>)}</ul></div>
                              <div><p>Connectors</p><ul className="lc-src">{d.tools.map(([k, detail]) => <li key={k + detail}><AppMark app={LAUNCH_APP[k]} /><span><b>{LAUNCH_APP[k]}</b><small>{detail}</small></span></li>)}{connected.filter((app) => app.workers.includes(id)).map((app) => <li key={app.key}><AppMark app={LAUNCH_APP[app.key]} /><span><b>{LAUNCH_APP[app.key]}</b><small>You connected it</small></span></li>)}</ul></div>
                            </div>
                            <p className="lc-whand">{!workerById(id).handover ? <>Every change waits for <b>{state.approver}</b>. Nothing publishes on its own.</> : handSet ? <>Hands over to <b>{hand}</b> when {d.when[0]!.charAt(0).toLowerCase() + d.when[0]!.slice(1)}.</> : 'Hands over to the group you choose in step 1.'}</p>
                            <div className="lc-wact">
                              <TextButton variant="secondary" size="mini" type="button" onClick={() => onMeet(id)} aria-haspopup="dialog">Meet {d.short}</TextButton>
                              <Link className="lc-linkbtn lc-golink" to={settingsPath(id)}>Edit {d.short} settings<NavArrow /></Link>
                            </div>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                {needOk ? (
                  <div className="lc-btnrow lc-reviewrow">
                    {reviewed ? (
                      <span className="lc-note">You said this looks good. Change anything and it stays that way.</span>
                    ) : (
                      <>
                        <TextButton variant="primary" type="button" id="lc-review-btn" onClick={() => { dispatchStudio({ type: 'reviewed', on: true }); onNote('Looks good. Now test it.'); focus('lc-test-btn', true); }}>Looks good</TextButton>
                        <span className="lc-note">Open a worker to see its jobs, knowledge and connectors.</span>
                      </>
                    )}
                  </div>
                ) : null}
              </section>
            </div>
          </li>

          {/* 3 Test */}
          <li>
            <div className="lc-rail"><Dot n={3} done={tested} cur={next === 'test'} label="Test it" /><span aria-hidden="true" className={`lc-railline${tested ? ' is-done' : ''}`} /></div>
            <div className="lc-stepbody">
              <section id="lc-test-card" aria-labelledby="lc-test-h" className={`lc-card lc-pad lc-testcard${next === 'test' ? ' is-hi' : ''}`}>
                <div className="lc-testtext">
                  <div className="lc-rowh lc-start"><h2 id="lc-test-h" className="lc-h3">Test it</h2>{tested ? <StatusTag variant="green">Passed</StatusTag> : null}</div>
                  <p>Send a message as an employee and watch every step. Ask anything: tickets, software, hardware, knowledge. Nothing changes in your systems.</p>
                </div>
                <div className="lc-btnrow">
                  <TextButton variant={next === 'test' ? 'primary' : 'secondary'} type="button" id="lc-test-btn" disabled={!reviewed} aria-haspopup="dialog" aria-describedby="lc-test-lock" onClick={() => openTry(team.includes('wc') ? 'wc' : team[0]!)}>{tested ? 'Test again' : 'Test it'}</TextButton>
                  {!reviewed ? <span id="lc-test-lock" className="lc-lock"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /></svg>{needOk ? 'Review your worker setup first' : 'Choose a handover first'}</span> : null}
                </div>
              </section>
            </div>
          </li>

          {/* 4 Deploy */}
          <li>
            <div className="lc-rail"><Dot n={4} done={false} cur={next === 'live'} label="Deploy" /></div>
            <div className="lc-stepbody">
              <section id="lc-live-card" aria-labelledby="lc-golive-h" className={`lc-card lc-pad${next === 'live' ? ' is-hi' : ''}`}>
                <h2 id="lc-golive-h" className="lc-h3">Deploy</h2>
                <p className="lc-need-lead">{wantsChannels ? 'Choose where employees reach Concierge. Set up one place at a time: where it goes, and who gets it first. Save it, then add the next.' : 'Knowledge Curator works inside Freshservice, so there is nowhere for employees to reach it. Check what it will do, then deploy.'}</p>
                {wantsChannels ? (
                <ChannelCards onNote={onNote} onDirty={setDirtyName} />
                ) : null}

                {/* Which workers this deploy actually starts. Concierge is the front door, so it always goes. */}
                <div className="lc-golist">
                  <div className="lc-rowh lc-start">
                    <h3 id="lc-going-h">Workers going live now</h3>
                    <span className="lc-note">{going.length} of {team.length}</span>
                  </div>
                  <ul aria-labelledby="lc-going-h">
                    {team.map((id) => {
                      const d = LAUNCH[id as 'wc'];
                      const now = going.includes(id);
                      const front = id === 'wc';
                      return (
                        <li key={id} className={now ? 'is-on' : ''}>
                          <label>
                            <input type="checkbox" checked={now} disabled={front} aria-describedby={front ? 'lc-front-note' : undefined}
                              onChange={() => { dispatchStudio({ type: 'defer', worker: id, on: now }); onNote(now ? `${d.short} will stay off until you start it.` : `${d.short} goes live with the rest.`); }} />
                            <span className={`lc-pick-box${front ? ' is-locked' : ''}`} aria-hidden="true">{now ? <Tick size={11} stroke="#fff" width={4} /> : null}</span>
                            <WorkerAvatar worker={WORKER_SLUG[id]} size={28} motion="none" />
                            <span className="lc-go-t"><b>{workerById(id).name}</b><small>{front ? 'Always goes: it is the front door' : now ? d.line : 'Stays off. Start it from the live screen any time.'}</small></span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  <p id="lc-front-note" className="lc-sr">Concierge talks to employees, so it always goes live.</p>
                </div>

                {/* What a real request will do, in the words of what was chosen above. */}
                <div className="lc-flow">
                  <h3 id="lc-flow-h">What happens when someone asks</h3>
                  <ol aria-labelledby="lc-flow-h">
                    {wantsChannels ? (
                      <>
                        <li>
                          <span className="lc-flow-ic" aria-hidden="true">{onIds.map(([, , k]) => <AppMark key={k} app={LAUNCH_APP[k]} />)}</span>
                          <span>{onIds.length ? <>Someone asks in <b>{list(onIds.map(([cid, cname]) => reachLine(state, cid, cname)))}</b>.</> : <>Choose where employees reach it.</>}</span>
                        </li>
                        <li>
                          <span className="lc-flow-ic" aria-hidden="true"><WorkerAvatar worker={WORKER_SLUG.wc} size={26} motion="none" /></span>
                          <span><b>Concierge</b> works out what they need, looks up who is asking, and passes it on.</span>
                        </li>
                      </>
                    ) : (
                      <li>
                        <span className="lc-flow-ic" aria-hidden="true"><AppMark app={LAUNCH_APP.fskb} /></span>
                        <span>A ticket is resolved, or an article goes stale in your <b>knowledge base</b>.</span>
                      </li>
                    )}
                    <li>
                      <span className="lc-flow-ic" aria-hidden="true">{going.filter((id) => id !== 'wc').map((id) => <WorkerAvatar key={id} worker={WORKER_SLUG[id]} size={26} motion="none" />)}</span>
                      <span>{going.filter((id) => id !== 'wc').length
                        ? <><b>{list(going.filter((id) => id !== 'wc').map((id) => LAUNCH[id as 'wc'].short))}</b> {going.filter((id) => id !== 'wc').length > 1 ? 'act' : 'acts'} within your Freshservice approvals.{later.length ? <> {list(later.map((id) => LAUNCH[id as 'wc'].short))} {later.length > 1 ? 'stay' : 'stays'} off until you start {later.length > 1 ? 'them' : 'it'}.</> : null}</>
                        : <>Concierge answers from your knowledge and passes anything else to a person.</>}</span>
                    </li>
                    <li>
                      <span className="lc-flow-ic" aria-hidden="true"><span className="lc-ic is-plain"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d={PERSON} /></svg></span></span>
                      <span>{asks.includes('handover')
                        ? <>Anything they can’t finish goes to <b>{hand ?? 'your handover group'}</b> with a summary of what was tried.</>
                        : <>Nothing publishes until <b>{state.approver}</b> approve the draft.</>}<>{asks.includes('handover') ? (hours.mode === 'always' ? ' Any hour, day or night.' : ` Outside ${hoursLabel.charAt(0).toLowerCase()}${hoursLabel.slice(1)}, people are told when your team is back.`) : ''}</></span>
                    </li>
                  </ol>
                </div>

                <div className="lc-btnrow lc-gorow">
                  <TextButton variant="primary" type="button" id="lc-golive-btn" disabled={!canGo || busy} aria-busy={busy} onClick={launch}>{busy ? 'Deploying' : 'Deploy'}</TextButton>
                  <span className="lc-note">{!needOk ? 'Choose a handover first' : !reviewed ? 'Review your worker setup first' : dirty ? `Save or close ${openName} first` : unfinished.length ? `Finish setting up ${list(unfinished)}` : tested ? 'Tested. You can pause any time.' : 'Not tested yet. We recommend a quick test first.'}</span>
                </div>
              </section>
            </div>
          </li>
        </ol>

      </div>

      {/* Two cards, and nothing more: where to get help, and why you stay in control. */}
      <div className="lc-bottom">
        <section aria-labelledby="lc-help2-h" className="lc-card lc-bcard">
          <span className="lc-hicon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0066CC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 11.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M5 20a7 7 0 0 1 14 0" /></svg></span>
          <h2 id="lc-help2-h" className="lc-ht">Need some help? We’re here to support.</h2>
          <p className="lc-hd">Talk to a person before you deploy, or let someone walk you through it.</p>
          <div className="lc-hbtns">
            <TextButton variant="primary" type="button" onClick={() => onNote('Opening chat with support')}>Chat with support</TextButton>
            <TextButton variant="secondary" type="button" onClick={() => onNote('Booking a 20-minute setup call')}>Book a setup call</TextButton>
          </div>
        </section>
        <section aria-labelledby="lc-trust-h" className="lc-card lc-bcard lc-trust">
          <h2 id="lc-trust-h" className="lc-ht">You stay in control</h2>
          <ul>{LAUNCH_TRUST.map((item) => <li key={item.text}><span aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1D1D1F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={item.glyph} /></svg></span><span>{item.text}</span></li>)}</ul>
        </section>
      </div>

      {picker?.kind === 'group' ? (
        <SidePicker
          title="Choose a handover group"
          reason="This group gets anything the workers can’t finish, with a summary of what was tried. Applies to all 4 workers."
          items={LAUNCH_GROUPS.map((g) => ({ id: g.name, label: g.name, meta: g.meta, badge: g.name === hand ? 'Current' : g.suggested ? 'Suggested' : undefined }))}
          value={[hand ?? SUGGESTED]}
          onSelect={([group]) => { if (group) chooseGroup(group); }}
          onClose={() => setPicker(null)}
        />
      ) : picker?.kind === 'apps' ? (
        <SidePicker
          title="Connect apps"
          reason="Each app lets the workers finish steps they would otherwise pass to a person. Nothing is required."
          items={LAUNCH_CONNECTABLE.map((app) => ({ id: app.key, label: LAUNCH_APP[app.key], meta: `${app.unlocks}. Helps ${list(app.workers.map((w) => LAUNCH[w as 'wc'].short))}.`, badge: app.suggested ? 'Unlocks steps' : undefined, icon: <AppMark app={LAUNCH_APP[app.key]} /> }))}
          multi
          allowEmpty
          value={state.connected}
          after={<Link className="lc-linkbtn lc-golink lc-pick-more" to="/discover/tools">Using something we don’t list? Add more in Connectors<NavArrow /></Link>}
          selectLabel={(n) => (n ? `Connect ${n}` : 'Connect none')}
          onSelect={(apps) => { dispatchStudio({ type: 'connectSet', apps }); onNote(apps.length ? `${list(apps.map((k) => LAUNCH_APP[k as LaunchAppKey]))} connected.` : 'No apps connected. The workers run on Freshservice alone.'); }}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </div>
  );
}
