import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Checkbox, Icon, InlineMessage, Modal, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { StatusTag } from '../../../components/ui/StatusTag';
import { WORKER_SLUG, workerById, type WorkerId } from '../../../lib/studio';
import { SUPPORT_EMAIL, optIn, optOut, requestCallback, useAdoption } from '../../../lib/studio/adoption';
import { useMeetDock } from '../DiscoverShell';
import { ChannelDemo } from '../rollout/launch/LaunchHome';
import { LaunchMap } from '../rollout/launch/LaunchMap';
import { TalkToUs } from '../rollout/launch/TalkToUs';
import { Roi } from './Roi';
import earlyAccessIcon from '../../../assets/adopt/early-access.svg';
import freddyIcon from '../../../assets/adopt/freddy-ai.svg';
import '../rollout/launch/launch.css';
import './adopt.css';

/*
  "Meet Workforce Studio": where an account that has not moved to Workforce Studio yet lands. Who it is (the cohort) decides the words and the
  calls to action: try early access free, request a callback (Copilot customers), keep the current plan until renewal, or, for a No-AI account,
  write to support. Two heroes to compare: V1 lines the crew up in a row, V2 deals them out as a deck. Ported from the optinoptout_v3 build.
*/

const EARLY_ACCESS = 'Try early access for free';
const ROLE: Record<WorkerId, string> = { wc: 'Front door', tr: 'Troubleshooting', sh: 'Software fulfilment', hh: 'Hardware fulfilment', mc: 'For your agents', kc: 'Knowledge management', aa: 'Workflow automation', if: 'Service insights' };
const LINE: Record<WorkerId, string> = {
  wc: 'Understands what employees need, gathers context, sends work to the right worker and keeps them informed.',
  tr: 'Diagnoses and resolves incidents and service requests on its own.',
  sh: 'Handles software requests: provisioning, installation and access, across the software lifecycle.',
  hh: 'Handles hardware requests: provisioning, allocation, replacement and lifecycle management.',
  mc: 'Helps your agents inside the tickets they already work in: better replies, faster context and less busywork.',
  kc: 'Creates, improves, validates and maintains knowledge from resolved tickets and other trusted sources.',
  aa: 'Finds the recurring work that still reaches your agents, drafts it as an SOP in plain language, and generates the Freshservice workflow once you approve.',
  if: 'Finds what is changing in your service data, and tells the right person.',
};
const TINT: Record<WorkerId, string> = { wc: '#0087FF', tr: '#0087FF', sh: '#A85DE5', hh: '#A85DE5', kc: '#F29E0D', mc: '#0087FF', aa: '#A85DE5', if: '#F76EC6' };
const ROW: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'kc'];
const DECK_SIZE = 8;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const reduced = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const scrollToHow = () => document.getElementById('how')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });

/** The acknowledgement art: five pieces that drift in. */
const ART = import.meta.glob('../../../assets/adopt/ack-*.svg', { eager: true, import: 'default' }) as Record<string, string>;
function AckArt({ card }: { card: 'c1' | 'c2' }) {
  const pieces = Object.keys(ART).filter((key) => key.includes(`ack-${card}-`)).sort().map((key) => ART[key]!);
  return <div className="adopt-ack-art" aria-hidden="true">{pieces.map((src, i) => <img key={src} src={src} alt="" className={`ak${i + 1}`} />)}</div>;
}

/** V1: the crew in a row. Each Digit is alive (Johnny's engine) and opens its details. */
function CrewRow() {
  const { meetWorker, openMeet } = useMeetDock();
  return (
    <div className="crew-wrap">
      <ul className="crew" aria-label="Meet the Digits">
        {ROW.map((id, i) => (
          <li key={id} className="crew-item" style={{ '--i': i } as CSSProperties}>
            <button type="button" className={`crew-btn${meetWorker === id ? ' is-active' : ''}`} aria-label={`Meet ${workerById(id).name}`} aria-haspopup="dialog" onClick={() => openMeet(id)}>
              <span className="crew-body"><WorkerAvatar worker={WORKER_SLUG[id]} size={52} expression="greet" /></span>
              <span className="crew-name" aria-hidden="true">{workerById(id).name}<Icon name="ChevronRight" size="sm" color="currentColor" /></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The deck's card size for the room it has. */
const layoutFor = (width: number) => {
  const cw = width < 520 ? Math.max(150, Math.round(width * 0.44)) : width < 860 ? Math.max(150, Math.round(width / 3.4)) : Math.min(224, Math.round(width / 4.4));
  const compact = cw < 176;
  return { cw, step: Math.round(cw * (width < 520 ? 0.8 : width < 860 ? 0.92 : 0.96)), ch: compact ? 204 : 262, compact };
};

/** V2: the crew dealt out as a deck you can drag or step through. Copilot customers see Freshworker first. */
function Deck() {
  const { openMeet } = useMeetDock();
  const copilot = useAdoption().cohort === 'c2';
  const order: WorkerId[] = copilot ? ['mc', 'wc', 'tr', 'sh', 'hh', 'kc', 'aa', 'if'] : ['wc', 'tr', 'sh', 'hh', 'mc', 'kc', 'aa', 'if'];
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [dealt, setDealt] = useState(false);
  const [settled, setSettled] = useState(false);
  const press = useRef<{ x: number; moved: boolean } | null>(null);
  const still = reduced();
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    setWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (still) { setDealt(true); setSettled(true); return undefined; }
    const a = window.setTimeout(() => setDealt(true), 120);
    const b = window.setTimeout(() => setSettled(true), 1800);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [still]);
  const { cw, step, ch, compact } = useMemo(() => layoutFor(width), [width]);
  const half = Math.max(0, Math.floor((width / 2 - cw / 2) / step));
  const lo = Math.min(half, (DECK_SIZE - 1) / 2);
  const hi = Math.max(DECK_SIZE - 1 - half, (DECK_SIZE - 1) / 2);
  const at = clamp(index, lo, hi);
  const pos = clamp(at + drag, lo - 0.35, hi + 0.35);
  const go = useCallback((by: number) => setIndex(() => clamp(Math.round(at) + by, Math.ceil(lo), Math.floor(hi))), [at, lo, hi]);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1); } else if (event.key === 'ArrowRight') { event.preventDefault(); go(1); }
  };
  const down = (event: PointerEvent) => { press.current = { x: event.clientX, moved: false }; };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!p) return;
    const dx = event.clientX - p.x;
    if (!p.moved && Math.abs(dx) > 6) { p.moved = true; event.currentTarget.setPointerCapture(event.pointerId); }
    if (p.moved) setDrag(-dx / step);
  };
  const up = () => {
    const p = press.current;
    if (p?.moved) { setIndex(clamp(Math.round(at + drag), Math.ceil(lo), Math.floor(hi))); setDrag(0); }
    window.setTimeout(() => { press.current = null; }, 0);
  };
  const place = (i: number): CSSProperties => {
    const off = i - pos;
    const far = Math.abs(off);
    if (!dealt) return { transform: `translate(-50%, ${ch * 0.7}px) rotate(0deg) scale(0.78)`, opacity: 0 };
    return { transform: `translate(-50%, ${Math.pow(far, 1.7) * 12}px) translateX(${off * step}px) rotate(${off * 6}deg) scale(${Math.max(0.84, 1 - far * 0.04)})`, opacity: far > 3.6 ? 0 : 1 };
  };
  return (
    <div className="deck" role="group" aria-roledescription="carousel" aria-label="Meet the Digits" onKeyDown={onKey}>
      <div ref={stage} className="deck-stage" style={{ height: ch + 62 }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {order.map((id, i) => {
          const far = Math.abs(i - pos);
          return (
            <div key={id} className={`deck-slot${settled ? ' is-settled' : ''}${drag ? ' is-dragging' : ''}`} style={{ ...place(i), width: cw, height: ch, zIndex: 30 - Math.round(far * 4), '--tint': TINT[id], '--delay': `${Math.abs(i - at) * 70}ms` } as CSSProperties}>
              <button type="button" className={`deck-card${compact ? ' is-compact' : ''}`} aria-label={`Meet ${workerById(id).name}. ${ROLE[id]}. ${LINE[id]}`} aria-haspopup="dialog" tabIndex={far < 2.8 ? 0 : -1} onClick={() => { if (!press.current?.moved) openMeet(id); }}>
                <span className="deck-art"><WorkerAvatar worker={WORKER_SLUG[id]} size={compact ? 44 : 56} /></span>
                <span className="deck-role">{ROLE[id]}</span>
                <b className="deck-name">{workerById(id).name}</b>
                {compact ? null : <span className="deck-line">{LINE[id]}</span>}
                <span className="deck-link">View details</span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="deck-nav">
        <button type="button" aria-label="Previous Digit" disabled={at <= lo} onClick={() => go(-1)}><Icon name="ChevronLeft" size="sm" color="currentColor" /></button>
        <button type="button" aria-label="Next Digit" disabled={at >= hi} onClick={() => go(1)}><Icon name="ChevronRight" size="sm" color="currentColor" /></button>
      </div>
    </div>
  );
}

/** Starting early access: what happens, and an "I understand" before it starts. */
function ConsentDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const [agreed, setAgreed] = useState(false);
  return (
    <Modal open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <Modal.Content size="md" placement="center">
        <Modal.Header title="Start early access to Workforce Studio?" description="Use Workforce Studio free until renewal." />
        <Modal.Body>
          <ul className="adopt-points">
            <li><span className="adopt-emoji" aria-hidden="true">⚡</span><span>It starts right away. <b>Some AI features begin learning how your service desk works</b>, so digital workers are ready when you are.</span></li>
            <li><span className="adopt-emoji" aria-hidden="true">📋</span><span><b>Ticket Resolver, Knowledge Curator and other digital workers are ready to set up</b>. Check each one, then deploy it on your tickets.</span></li>
            <li><span className="adopt-emoji" aria-hidden="true">⏸️</span><span>You stay in control. <b>Turn off Workforce Studio anytime</b> in Settings, under AI preferences.</span></li>
          </ul>
          <Checkbox checked={agreed} onChange={setAgreed}>
            <span className="adopt-agree">I understand Workforce Studio turns on for my account right away, and that I can manage digital workers and AI training in Settings. <a className="adopt-learn" href="#learn-more" onClick={(event) => event.preventDefault()}>Learn more</a></span>
          </Checkbox>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={onCancel}>Cancel</TextButton>
          <TextButton variant="primary" type="button" disabled={!agreed} onClick={onConfirm}>Start early access</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}

/** Keeping the current plan: it is fine, and early access is still one click away. */
function SkipDialog({ onContinue, onEarlyAccess, onClose }: { onContinue: () => void; onEarlyAccess: () => void; onClose: () => void }) {
  return (
    <Modal open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Modal.Content size="md" placement="center">
        <Modal.Header title="Skip early access for now?" />
        <Modal.Body>
          <p className="adopt-reco-lead">Workforce Studio stays off for your account. You can still try it free anytime before renewal.</p>
          <div className="adopt-reco">
            <p className="adopt-reco-h"><b>Or try it free now</b><StatusTag variant="green">Recommended</StatusTag></p>
            <p className="adopt-reco-p">Try Workforce Studio free with early access and let digital workers take routine work off your team’s plate.</p>
            <ul>
              {([['Tickets', 'is-info', 'Routine tickets resolved'], ['Solution', 'is-success', 'Resolved issues turned into knowledge articles'], ['MyWork', 'is-warning', 'Everyday employee requests handled'], ['Pause', 'is-highlight', 'You stay in control']] as const).map(([icon, tone, text]) => (
                <li key={text}><span className={`adopt-reco-ic ${tone}`} aria-hidden="true"><Icon name={icon as never} size="sm" color="currentColor" /></span>{text}</li>
              ))}
            </ul>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <TextButton variant="secondary" type="button" onClick={onEarlyAccess}>{EARLY_ACCESS}</TextButton>
          <TextButton variant="primary" type="button" onClick={onContinue}>Skip for now</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}

/** For Copilot customers: what they have carries forward, as Freshworker, and the new digital workers come with it. */
function Continuity() {
  const navigate = useNavigate();
  return (
    <section aria-labelledby="adopt-cont" className="lc-sec adopt-cont-sec">
      <p className="lc-eyebrow adopt-cont-eyebrow">Continuity</p>
      <h2 id="adopt-cont" className="adopt-cont-h">Your Copilot investment carries forward</h2>
      <p className="adopt-cont-lead">Everything is retained. Copilot is no longer a per-seat add-on. It is part of your base license, with the other Digits.</p>
      <div className="adopt-evo">
        <div className="adopt-evo-before">
          <StatusTag variant="gray">Before</StatusTag>
          <img src={freddyIcon} alt="" width={32} height={32} />
          <p className="adopt-evo-t">Freddy AI Copilot</p>
          <p>Copilot features only</p>
          <p><b>Per-seat pricing</b></p>
          <p>Selected agents</p>
        </div>
        <div className="adopt-evo-arrow" aria-hidden="true"><Icon name="ArrowRight" size="sm" color="currentColor" /></div>
        <div className="adopt-evo-now">
          <div className="adopt-evo-top">
            <StatusTag variant="green">Now in base license</StatusTag>
            <p className="adopt-evo-h">Freshworker + digital workers</p>
          </div>
          <div className="adopt-evo-keep">
            <div className="adopt-evo-sc">
              <WorkerAvatar worker={WORKER_SLUG.mc} size={40} />
              <div><b>Freshworker</b><span>For all users · no seat charge</span></div>
            </div>
            <p className="adopt-evo-check"><Icon name="CircleCheck" size="sm" color="currentColor" />Contains everything you had as features as “jobs and skills”</p>
            <ul className="adopt-evo-skills"><li>Suggest replies</li><li>Find answers</li><li>Summarize tickets</li><li>Hand off to workers</li></ul>
          </div>
          <TextButton variant="secondary" type="button" suffixIcon="ArrowRight" onClick={() => navigate('/discover/agents/my-concierge/jobs')}>View all jobs and skills</TextButton>
          <hr />
          <div className="adopt-evo-new">
            <p className="adopt-evo-plus"><Icon name="CirclePlus" size="sm" color="currentColor" />Plus, new digital workers</p>
            <ul>{(['tr', 'sh', 'kc', 'hh'] as WorkerId[]).map((id) => <li key={id}><WorkerAvatar worker={WORKER_SLUG[id]} size={20} />{workerById(id).name}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The landing itself. */
export function AdoptLanding() {
  const a = useAdoption();
  const v2 = a.hero === 'v2';
  const [dialog, setDialog] = useState<'consent' | 'optout' | null>(null);
  const start = () => { setDialog(null); optIn(); };
  return (
    <div className="lc adopt">
      {a.callbackSent ? (
        <section aria-labelledby="adopt-recv" className="adopt-ack">
          <div className="adopt-ack-in">
            <StatusTag variant="green">Request received</StatusTag>
            <h1 id="adopt-recv" className="adopt-ack-h">Thanks, we’ve got your request</h1>
            <p className="adopt-ack-p">Our team will reach out to talk through moving to Workforce Studio before renewal.</p>
            <p className="adopt-ack-p">Until then, keep using your current plan as usual.</p>
            <AckArt card="c2" />
          </div>
        </section>
      ) : a.noted ? (
        <section aria-labelledby="adopt-noted" className="adopt-ack">
          <div className="adopt-ack-in">
            <h1 id="adopt-noted" className="adopt-ack-h">Early access skipped for now</h1>
            <p className="adopt-ack-p">An admin chose to keep Workforce Studio off for your account.</p>
            <p className="adopt-ack-p is-strong">You can still try it free anytime.</p>
            <div className="lc-cta-row"><TextButton variant="primary" type="button" onClick={() => setDialog('consent')}>{EARLY_ACCESS}</TextButton></div>
            <AckArt card="c1" />
          </div>
        </section>
      ) : (
        <section aria-labelledby="adopt-h" className={`lc-card lc-goal${v2 ? ' is-v2' : ''}`}>
          <div className="lc-goal-main">
            <span className="adopt-badge"><img src={earlyAccessIcon} alt="" />Early access</span>
            <h1 id="adopt-h" tabIndex={-1} className="adopt-h1">Meet Workforce Studio</h1>
            <p className="adopt-desc">
              {a.cohort === 'c2'
                ? 'Meet a crew of digital workers that resolve tickets, handle requests and keep your knowledge base up to date. Your Freddy AI Copilot becomes Freshworker, with your existing features, configurations and training preferences carried over when you move.'
                : 'Digital workers can resolve routine tickets, handle software and hardware requests, and keep your knowledge base up to date. You decide when each one goes live.'}
            </p>
            {v2 ? <Deck /> : <CrewRow />}
            {a.cohort !== 'c4'
              ? <p className="adopt-launch">Workforce Studio launches on April 2nd. Explore it sooner with earlier access.</p>
              : <p className="adopt-launch adopt-contact">Interested in using digital workers? Contact us at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>}
            <div className="lc-cta-row">
              {a.cta.includes('earlyAccess') ? <TextButton variant="primary" type="button" onClick={() => setDialog('consent')}>{EARLY_ACCESS}</TextButton> : null}
              {a.cta.includes('callback') ? <TextButton variant="primary" type="button" onClick={requestCallback}>Request callback</TextButton> : null}
              {a.cta.includes('seeHow') ? <TextButton variant="secondary" type="button" prefixIcon="CirclePlay" onClick={scrollToHow}>See how they work</TextButton> : null}
            </div>
            {a.cta.includes('optOut') ? <p className="adopt-wait">Not ready? <button type="button" onClick={() => setDialog('optout')}>Keep your current plan</button> until renewal</p> : null}
          </div>
          {v2 ? null : <ChannelDemo />}
        </section>
      )}
      {a.cohort === 'c2' ? <Continuity /> : null}
      <section id="how" aria-labelledby="lc-how-h" className="lc-sec">
        <p className="lc-eyebrow">How it works</p>
        <LaunchMap hand={null} />
      </section>
      <section aria-labelledby="adopt-roi" className="lc-sec">
        <p className="lc-eyebrow">ROI</p>
        <h2 id="adopt-roi" className="lc-h2">What would digital workers give back?</h2>
        <p className="lc-lead">See how many tickets digital workers could auto-resolve, and how much agent capacity that returns to your team.</p>
        <Roi />
      </section>
      <TalkToUs id="lc-help-h" title="Need a hand?" lede="Talk to a person, or read up on how digital workers do their jobs." onNote={() => undefined} onAskAi={() => undefined} />
      {dialog === 'consent' ? <ConsentDialog onCancel={() => setDialog(null)} onConfirm={start} /> : null}
      {dialog === 'optout' ? <SkipDialog onClose={() => setDialog(null)} onEarlyAccess={() => setDialog('consent')} onContinue={() => { setDialog(null); optOut(); }} /> : null}
    </div>
  );
}

/** On Setup, for an account using Workforce Studio on its current offering: until renewal, then the new offering. */
export function AdoptBanner() {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <div className="adopt-banner">
      <InlineMessage variant="info" onDismiss={() => setShown(false)}>
        <b>You can use Workforce Studio with your current offering until renewal.</b> At renewal, you’ll move to the new offering. <a href="#learn-more" onClick={(event) => event.preventDefault()}>Learn more</a>
      </InlineMessage>
    </div>
  );
}
