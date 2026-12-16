import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon, IconButton, Popover, Tag, TextButton, Tooltip } from '@freshworks/dew-components';
import suggestIcon from '../../../assets/try/suggest.svg';
import minimizeIcon from '../../../assets/discover/sidebar-right.svg';
import { Link, useNavigate } from 'react-router-dom';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { useAdoptLock } from '../../../lib/studio/adoption';
import { Locked } from '../adopt/Locked';
import { SPECIALISTS, deploySelection, useStudio, workerPending, workerPath, workerById, WORKER_SLUG, type Citation, type WorkerId } from '../../../lib/studio';
import { ChainList, Citations, CiteMarks } from '../../../components/chain/ChainRow';
import { useTryDock } from '../DiscoverShell';
import { answerApproval, newThread, sendMessage, setAssumed, toggleRun, useChat, type Msg } from './chat';
import { Composer, UserMessage } from './parts';
import { PROMPTS, type Source } from './plan';
import './try.css';
import './tryPane.css';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Scroll a log to `top` with a short ease-out, started at once (the browser's own smooth scroll can wait a beat before it moves).
 * Instant for reduced motion. A newer glide on the same log replaces an older one.
 */
const glides = new WeakMap<HTMLElement, number>();
function glide(el: HTMLElement, top: number) {
  cancelAnimationFrame(glides.get(el) ?? 0);
  const from = el.scrollTop;
  const to = Math.max(0, Math.min(top, el.scrollHeight - el.clientHeight));
  if (reduced() || Math.abs(to - from) < 2) { el.scrollTop = to; return; }
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / 320);
    el.scrollTop = from + (to - from) * (1 - (1 - t) ** 4);
    if (t < 1) glides.set(el, requestAnimationFrame(step));
  };
  glides.set(el, requestAnimationFrame(step));
}
const streamed = new Set<number>();

/** How fast an answer writes itself: one whole word every 65ms, the cadence of beautifului.dev's streaming text. chat.ts waits as long. */
export const STREAM_WORD_MS = 65;
const WORD = /\S+\s*/g;
/** How many words a text streams in: chat.ts uses the same count to know when the answer is done. */
export const wordCount = (text: string) => text.match(WORD)?.length ?? 0;

/**
 * Streamed answer: writes itself out once, a whole word at a time on a steady beat, and shows whole when the pane is opened again.
 * It streams under reduced motion too: words arriving is the content coming in, not decoration, and nothing moves while it happens.
 */
export function useStream(id: number, text: string) {
  const ends = useMemo(() => [...text.matchAll(WORD)].map((m) => m.index! + m[0].length), [text]);
  const [words, setWords] = useState(streamed.has(id) ? ends.length : 0);
  useEffect(() => {
    if (streamed.has(id)) { setWords(ends.length); return undefined; }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const next = Math.min(ends.length, 1 + Math.floor((now - start) / STREAM_WORD_MS));
      setWords((prev) => Math.max(prev, next));
      if (next < ends.length) frame = requestAnimationFrame(tick); else streamed.add(id);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [id, ends]);
  const count = words >= ends.length ? text.length : ends[words - 1] ?? 0;
  return { shown: text.slice(0, count), done: count >= text.length };
}

/** The Studio's AI mark in its purple, as the pair of sparkles it is made of (the big one and the small one), without the tile behind it. */
export const Sparkle = ({ lit, size = 18 }: { lit: boolean; size?: number }) => (
  <svg viewBox="7 7 26 26" width={size} height={size} fill="#BC5BF1" aria-hidden="true" style={{ opacity: lit ? 1 : 0.9, transition: 'opacity 200ms var(--ease-out)' }}>
    <path d="M31.5625 20.2315V19.7704C25.8243 18.6988 21.3016 14.1758 20.231 8.4375H19.77C18.6983 14.1758 14.1756 18.6988 8.4375 19.7695V20.2305C14.1756 21.3012 18.6983 25.8241 19.769 31.5625H20.23C21.3006 25.8241 25.8235 21.3012 31.5614 20.2305L31.5625 20.2315Z" />
    <path d="M30.021 12.9496V12.8335C28.5759 12.5636 27.4369 11.4245 27.1672 9.97932H27.0511C26.7813 11.4245 25.6421 12.5636 24.1969 12.8333V12.9494C25.6421 13.2191 26.7813 14.3582 27.0507 15.8034H27.167C27.4365 14.3582 28.5757 13.2191 30.0208 12.9494L30.021 12.9496Z" />
  </svg>
);

/** The trace, after the Figma: the AI mark, "Analysing details" shining while it works, then a summary that opens one straight rail of steps. */
function RunBlock({ worker, msg }: { worker: WorkerId; msg: Extract<Msg, { role: 'run' }> }) {
  const total = msg.plan.chain.length;
  const running = msg.endedAt === null;
  const rows = running ? msg.plan.chain.slice(0, msg.done + 1) : msg.plan.chain;
  const open = running || msg.open;
  const stopped = msg.plan.chain.find((event) => event.status === 'failed');
  return (
    <div className="tr-run tp-run">
      <button type="button" className="tp-run-head" aria-expanded={open} disabled={running} onClick={() => toggleRun(worker, msg.id)}>
        <span className="tp-ai" aria-hidden="true"><Sparkle lit size={16} /></span>
        <span role="status" className="tp-run-label">
          {running ? <span className="tp-shine">Analysing details</span> : <span>{stopped ? 'Stopped after' : 'Worked through'} {total} step{total === 1 ? '' : 's'}</span>}
        </span>
        <span className={`tp-run-chev${open ? ' is-open' : ''}`} aria-hidden="true"><Icon name="ChevronRight" size="xs" color="currentColor" /></span>
      </button>
      <div className={`tr-trace${open ? ' is-open' : ''}`}>
        <div>
          <ChainList variant="rail" events={rows} runningIndex={running ? msg.done : -1} label="What happened" />
        </div>
      </div>
      {!running && stopped ? <p className="tr-fix"><Link to={workerPath(stopped.worker ?? worker, 'tools')}>Choose the app on Connectors</Link>, then run it again.</p> : null}
    </div>
  );
}

function ApprovalCard({ worker, msg }: { worker: WorkerId; msg: Extract<Msg, { role: 'approval' }> }) {
  const name = useId();
  const recommended = Math.max(0, msg.approval.options.findIndex((option) => option.recommended));
  const [pick, setPick] = useState(recommended);
  const answered = msg.picked !== null;
  return (
    <section className={`tr-approval${answered ? ' is-done' : ''}`} aria-label="Approval">
      <p className="tr-approval-q">{msg.approval.question}</p>
      <div className="tr-options" role="radiogroup" aria-label={msg.approval.question}>
        {msg.approval.options.map((option, i) => {
          const on = (answered ? msg.picked : pick) === i;
          return (
            <label key={option.label} className={on ? 'is-on' : ''}>
              <input type="radio" name={name} checked={on} disabled={answered} onChange={() => setPick(i)} />
              <span><b>{option.label}{option.recommended ? <em>Recommended</em> : null}</b>{option.note ? <small>{option.note}</small> : null}</span>
            </label>
          );
        })}
      </div>
      {answered ? null : (
        <div className="tr-approval-foot">
          <small>1 / 1</small>
          <span>
            <TextButton variant="secondary" size="mini" type="button" onClick={() => answerApproval(worker, recommended)}>Skip</TextButton>
            <TextButton variant="primary" size="mini" type="button" onClick={() => answerApproval(worker, pick)}>Continue</TextButton>
          </span>
        </div>
      )}
    </section>
  );
}

/** The sources an answer was written from, as the shared citations (the same ones a log shows under a reply). */
const citationsOf = (sources: Source[]): Citation[] => sources.map((source) => ({ title: source.title, app: source.from, snippet: source.snippet, url: `https://acme.freshservice.com/support/solutions/${source.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` }));

/** Text as words: each arrives whole. Spaces stay as plain text. */
export function Words({ text }: { text: string }) {
  return <>{text.split(/(\s+)/).map((part, i) => (/^\s+$/.test(part) || !part ? part : <span key={i} className="tp-word">{part}</span>))}</>;
}

/**
 * The answer, in one plain card so it never reads like another line of the thread: the answer itself as a semibold first line, then
 * the rest in plain text, written a word at a time. Sources sit under the card.
 */
function BotMessage({ msg }: { msg: Extract<Msg, { role: 'bot' }> }) {
  const { shown, done } = useStream(msg.id, msg.text);
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const cut = msg.text.search(/[.!?](\s|$)/);
  const head = cut > 0 ? cut + 1 : msg.text.length;
  const lead = shown.slice(0, head);
  const rest = shown.slice(head).trimStart();
  return (
    <div className="tp-bot">
      <section className="tp-answer" aria-label={msg.text} aria-busy={!done}>
        {/* The text streams first; the sources come after it. The number takes its place as soon as the first line is whole (so that line
            never rewraps), but stays invisible until the whole answer is written, then fades in with the Sources button. */}
        <p className="tp-headline"><Words text={lead} />{shown.length >= head ? <span className={`tp-cite${done ? ' is-in' : ''}`} aria-hidden={!done}><CiteMarks count={msg.sources.length} onSelect={(n) => { setFocus(n); setOpen(true); }} /></span> : null}</p>
        {rest ? <p className="tp-rest"><Words text={rest} /></p> : null}
      </section>
      {done ? <div className="tp-sources"><Citations items={citationsOf(msg.sources)} trigger="button" open={open} onOpenChange={(next) => { setOpen(next); if (!next) setFocus(null); }} focus={focus} /></div> : null}
    </div>
  );
}



function Assumed({ worker }: { worker: WorkerId }) {
  const chat = useChat(worker);
  const [open, setOpen] = useState(false);
  const a = chat.assumed;
  if (worker === 'kc') return null;
  const fields: [keyof typeof a, string][] = [['id', 'Employee ID'], ['title', 'Designation'], ['dept', 'Team'], ['loc', 'Location'], ['mgr', 'Manager']];
  return (
    <div className="tr-assumed">
      {open ? (
        <>
          <div className="tr-assumed-head"><b>Assumed details</b><TextButton variant="link" size="mini" type="button" onClick={() => setOpen(false)}>Done</TextButton></div>
          <p>The preview uses these in place of a real employee’s profile.</p>
          <div className="tr-fields">
            {fields.map(([key, label]) => <label key={key}>{label}<input type="text" value={String(a[key])} onChange={(event) => setAssumed(worker, { ...a, [key]: event.target.value })} /></label>)}
            <label>Employment type<select value={a.type} onChange={(event) => setAssumed(worker, { ...a, type: event.target.value as typeof a.type })}><option>Employee</option><option>Contractor</option></select></label>
          </div>
        </>
      ) : (
        <div className="tr-assumed-row"><small>Acting as</small><b>{a.title} · {a.dept}</b><TextButton variant="link" size="mini" type="button" aria-expanded="false" onClick={() => setOpen(true)}>Edit</TextButton></div>
      )}
    </div>
  );
}

/** The "Dry run: test … Nothing is created or sent." line and the "Acting as … Edit" row are hidden for every worker. Flip to bring both back. */
const SHOW_DRY_RUN_DETAILS = false;

const PURPOSE: Record<WorkerId, string> = {
  wc: 'how requests are understood, routed and answered',
  tr: 'how incidents are found, fixed and explained',
  hh: 'how device requests are checked, approved and fulfilled',
  sh: 'how software requests are matched, approved and installed',
  kc: 'how resolved tickets become drafts for review',
  mc: 'how replies, summaries and notes are suggested to an agent',
  aa: 'how tickets are read and turned into recommendations',
  if: 'how changes in your service data are noticed and reported',
};


/** The start view: the worker, what to try, and who the test acts as. */
/**
 * Employee Concierge cannot work alone: it hands a request to Ticket Resolver, Software Handler or Hardware Handler, so a preview
 * needs at least one of them linked. These are the ones linked right now (your current choices on Deploy, no need to deploy first).
 */
function linkedWorkers(studio: ReturnType<typeof useStudio>) {
  return deploySelection(studio).filter((id) => SPECIALISTS.includes(id));
}

/**
 * Concierge only: the linked workers as a small stack of their icons in the header. It is a button; pressing it opens a small
 * overlay that names them. With none linked it says so.
 */
/** How many linked workers show as logos in the header; any more are a +N, and the overlay names every one. */
const MAX_SHOWN = 3;

/**
 * The linked workers, as a button that opens the list. `hero` is the larger card on the empty start view; `header` is the small stack in
 * the top bar once a test has started. The list is the same in both, and ends with one link: Associate more, which opens Deploy where workers are chosen.
 */
function LinkedWorkers({ variant }: { variant: 'header' | 'hero' }) {
  // DW Opt-in / Opt-out: Deploy is closed while Workforce Studio is off, so the way to it says why instead.
  const lock = useAdoptLock();
  const studio = useStudio();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const using = linkedWorkers(studio);
  const off = SPECIALISTS.filter((id) => studio.ready[id] && !using.includes(id));
  // With none linked the notice below says so; there is nothing to show up here.
  if (!using.length) return null;
  const count = `${using.length} ${using.length === 1 ? 'worker' : 'workers'} associated`;
  const label = `${count}. See which`;
  const go = (to: string) => { setOpen(false); navigate(to); };
  const hero = variant === 'hero';
  return (
    <Popover open={open} onOpenChange={setOpen} placement="bottom" showArrow={false} mainAxisDistance={6}>
      <Popover.Trigger asChild>
        {hero ? (
          <button type="button" className="tr-linked-hero" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>
            {/* One thin strip, like the header: the workers as small white-ringed tiles side by side, then the count and their names on one line, cut short if long. */}
            <span className="tr-cluster" aria-hidden="true">
              {using.slice(0, MAX_SHOWN).map((id) => <span key={id} className="tr-tile"><WorkerAvatar worker={WORKER_SLUG[id]} size={20} motion="none" /></span>)}
              {using.length > MAX_SHOWN ? <span className="tr-tile is-more">+{using.length - MAX_SHOWN}</span> : null}
            </span>
            <span className="tr-linked-hero-t"><b>{count}</b><small>{using.map((id) => workerById(id).name).join(', ')}</small></span>
            <span className="tr-linked-chev"><Icon name="ChevronDown" size="xs" color="currentColor" /></span>
          </button>
        ) : (
          <button type="button" className="tr-linked" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>
            {/* However many are linked, the header holds the same width: the first few overlap, and the rest are a count. Opening it lists all. */}
            <span className="tr-crew" aria-hidden="true">
              {using.slice(0, MAX_SHOWN).map((id) => <span key={id} className="tr-tile is-sm"><WorkerAvatar worker={WORKER_SLUG[id]} size={12} motion="none" /></span>)}
              {using.length > MAX_SHOWN ? <span className="tr-tile is-sm is-more">+{using.length - MAX_SHOWN}</span> : null}
            </span>
            <Icon name="ChevronDown" size="xs" color="currentColor" />
          </button>
        )}
      </Popover.Trigger>
      <Popover.Content className="tr-linked-pop">
        <div className="tr-linked-card" role="group" aria-label="Associated workers">
          <b>{count}</b>
          <small className="tr-live-note">Concierge uses only the live version of each digital worker.</small>
          <ul>
            {using.map((id) => (
              <li key={id}><WorkerAvatar worker={WORKER_SLUG[id]} size={20} motion="none" /><span className="tr-lw-name">{workerById(id).name}</span></li>
            ))}
          </ul>
          {off.length ? <small>Off: {off.map((id) => workerById(id).name).join(', ')}.</small> : null}
          <div className="tr-linked-act">
            {lock.locked
              ? <Locked tip={lock.deployTip}><TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" disabled>Associate more</TextButton></Locked>
              : <TextButton variant="link" size="mini" type="button" suffixIcon="ArrowSlantUp" onClick={() => go('/discover/deploy')}>Associate more</TextButton>}
          </div>
        </div>
      </Popover.Content>
    </Popover>
  );
}

/** Concierge with no worker linked: nothing to preview yet, and the one thing to do about it. */
function NeedsAWorker({ onChoose }: { onChoose: () => void }) {
  return (
    <div className="tr-needs" role="alert">
      <span className="tr-needs-mark"><WorkerAvatar worker={WORKER_SLUG.wc} size="xl" motion="none" /></span>
      <h2>Associate at least one worker to preview</h2>
      <p>Employee Concierge can’t work alone. It hands each request to Ticket Resolver, Software Handler or Hardware Handler, so at least one of them has to be associated before you can try it.</p>
      <TextButton variant="primary" type="button" onClick={onChoose}>Choose workers</TextButton>
    </div>
  );
}

function Start({ worker, name }: { worker: WorkerId; name: string }) {
  return (
    <div className="tp-start">
      <div className="tp-hero">
        <span className="tp-hero-mark"><WorkerAvatar worker={WORKER_SLUG[worker]} size={64} expression="greet" /></span>
        <div className="tp-hero-t">
          <h2>Try {name}</h2>
          <p>{worker === 'kc' ? 'Describe a resolved ticket, or try this.' : 'Say what an employee might say, or try one of these.'}</p>
        </div>
        {/* Before the first message, the linked workers are the big thing to see: who this Concierge will hand requests to. They move to the header once a test starts. */}
        {worker === 'wc' ? <LinkedWorkers variant="hero" /> : null}
        {/* Said under the card, not inside it: it is about every linked worker, not one of them. */}
        {worker === 'wc' ? <small className="tr-live-note-out">Concierge uses only the live version of each digital worker.</small> : null}
      </div>
      {/* The only prompts the pane offers: here, before anything is asked. Once a test starts there are none. */}
      <ul className="tp-suggest">
        {PROMPTS[worker].map((text) => (
          <li key={text}>
            <button type="button" onClick={() => void sendMessage(worker, text)}>
              <img src={suggestIcon} alt="" width={14} height={12} />
              <span>{text}</span>
            </button>
          </li>
        ))}
      </ul>
      {SHOW_DRY_RUN_DETAILS ? (
        <>
          <p className="tr-purpose"><b>Dry run:</b> test {PURPOSE[worker]}. Nothing is created or sent.</p>
          <Assumed worker={worker} />
        </>
      ) : null}
    </div>
  );
}


/**
 * How long the pointer rests on a header button before its tooltip says what it does. Both buttons are ones people can predict at a
 * glance (a minimize mark and a reset mark), so the tooltip does not appear the instant the pointer arrives; it waits for the pointer
 * to settle. Design systems that state a figure put it at 300 to 600 ms (PatternFly 300, Visa up to 500, GitLab 500, Significa 600),
 * so this takes 500, and shows at once for someone arriving by keyboard.
 */
const TIP_DELAY_MS = 500;

/** A header icon button: a hover state straight away (Dew's own), and a tooltip after the pointer has rested on it for two seconds. */
export function HeadButton({ tip, children }: { tip: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number>();
  const start = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(true), TIP_DELAY_MS); };
  const stop = () => { window.clearTimeout(timer.current); setOpen(false); };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <span className="tr-hb" onPointerEnter={start} onPointerLeave={stop} onPointerDown={stop} onFocus={(event) => { if (event.target.matches(':focus-visible')) setOpen(true); }} onBlur={stop}>
      <Tooltip content={tip} placement="bottom" open={open} onOpenChange={() => undefined}>{children}</Tooltip>
    </span>
  );
}

/** The right-hand pane that lets you try a worker: a dry run through the Digits you set up. Nothing is created or sent. */
export function TryPane({ worker, onClose, script, onScriptSend }: { worker: WorkerId; onClose: () => void; script?: ReactNode; onScriptSend?: (text: string) => void }) {
  const info = workerById(worker);
  const name = info.name;
  const chat = useChat(worker);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const started = chat.current !== null;
  const studio = useStudio();
  const navigate = useNavigate();
  // Only for Concierge: with no worker linked there is nothing to try, so the pane says that and offers nothing else.
  const blocked = worker === 'wc' && linkedWorkers(studio).length === 0;
  // A draft is what is not live yet: a worker that was never published, or a live one with changes since. A live worker nobody has touched is just the live version.
  const isDraft = worker !== 'wc' && (!studio.liveWorkers.includes(worker) || workerPending(studio, worker).length > 0);

  /*
   * Scrolling, the way Claude and ChatGPT do it: when you send, your message moves to the top of the log and the space under it is held
   * open (the spacer), so the steps, their fold and the answer all happen in place and nothing on screen jumps. The spacer only ever
   * makes up the difference to one screen; a long answer simply runs on below.
   */
  const spacer = useRef<HTMLDivElement>(null);
  const lastUser = [...chat.msgs].reverse().find((msg) => msg.role === 'user')?.id ?? null;
  const fit = () => {
    const el = log.current; const sp = spacer.current;
    if (!el || !sp) return;
    const user = [...el.querySelectorAll<HTMLElement>('.tp-user')].pop();
    if (!user) { sp.style.height = '0px'; return; }
    const css = getComputedStyle(el);
    const room = el.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
    const turn = sp.offsetTop - user.offsetTop;
    // Never less than what keeps the current view where it is: when tall steps fold away, the view must not be pulled down.
    const keep = el.scrollTop + el.clientHeight - parseFloat(css.paddingBottom) - sp.offsetTop;
    sp.style.height = `${Math.max(0, room - turn, keep)}px`;
  };
  useLayoutEffect(() => {
    const el = log.current;
    if (!el || !started) return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    [...el.children].forEach((child) => { if (child !== spacer.current) ro.observe(child); });
    fit();
    return () => ro.disconnect();
  });
  // A new question: bring it to the top, smoothly. Opening the pane on an earlier test: show its end.
  const seen = useRef<number | null | undefined>(undefined);
  useLayoutEffect(() => {
    const el = log.current;
    if (el) {
      fit();
      const user = [...el.querySelectorAll<HTMLElement>('.tp-user')].pop();
      if (user && chat.busy && lastUser !== seen.current) glide(el, user.offsetTop - parseFloat(getComputedStyle(el).paddingTop));
      else if (seen.current === undefined) el.scrollTo({ top: el.scrollHeight });
    }
    seen.current = lastUser;
  }, [lastUser, worker]);
  useEffect(() => { if (!chat.busy) input.current?.focus({ preventScroll: true }); }, [chat.busy, worker, started]);

  // Start over: a fresh test, from the start view. The test that was running stays in the store but is not shown.
  const reset = () => newThread(worker);

  return (
    <aside className="dsc-assistant tr-pane tp-pane" aria-label={`Try ${name}`}>
      <header className="tr-head tp-head">
        {/* Who is being tested, once a test has started (hidden before, as in the Figma). Clear and Minimize sit together on the right.
            Minimizing closes the pane and keeps the test, which the page's button picks up again. */}
        <span className="tr-id">
          {started || script ? (
            <span className="tr-settle">
              <WorkerAvatar worker={WORKER_SLUG[worker]} size={16} motion="none" expression={chat.busy ? 'working' : 'default'} />
              <b>{name}</b>
            </span>
          ) : null}
        </span>
        {worker === 'wc' && started ? <LinkedWorkers variant="header" /> : null}
        <span className="tr-head-actions">
          {/* A worker's preview runs its draft, so what you are editing is what you try. Concierge's runs the live versions, said with its linked workers. */}
          {isDraft && !script ? <span className="tr-draft-tag"><Tag variant="normal">Testing your draft</Tag></span> : null}
          <HeadButton tip="Clear conversation. Start the test over."><IconButton iconName="ClearConversation" withBackground={false} aria-label="Clear conversation" disabled={!started} onClick={reset} /></HeadButton>
          <HeadButton tip="Minimize. The test is kept."><IconButton iconName="custom" iconSrc={minimizeIcon} withBackground={false} aria-label="Minimize" onClick={onClose} /></HeadButton>
        </span>
      </header>

      {blocked ? (
        <div className="tr-log" ref={log}><NeedsAWorker onChoose={() => { onClose(); navigate(workerPath('wc', 'channels')); }} /></div>
      ) : script ? (
        <div className="tr-log" ref={log}>{script}</div>
      ) : started ? (
        <div className="tr-log" ref={log} aria-live="polite">
          {chat.msgs.map((msg) => {
            if (msg.role === 'user') return <UserMessage key={msg.id} msg={msg} />;
            if (msg.role === 'run') return <RunBlock key={msg.id} worker={worker} msg={msg} />;
            if (msg.role === 'approval') return <ApprovalCard key={msg.id} worker={worker} msg={msg} />;
            return <BotMessage key={msg.id} msg={msg} />;
          })}
          <div ref={spacer} className="tp-spacer" aria-hidden="true" />
        </div>
      ) : (
        <div className="tr-log" ref={log}><Start worker={worker} name={name} /></div>
      )}


      {/* The box stays while a run works, as in the Figma; Send waits until the answer is in. */}
      {/* Keyed by the thread, so Clear conversation also empties the box, as Reset always has. */}
      {blocked ? null : <Composer key={chat.current?.id ?? 'new'} busy={chat.busy} input={input} onSend={(text, files) => { if (script && onScriptSend) onScriptSend(text); else void sendMessage(worker, text, files); }} />}
    </aside>
  );
}

/**
 * The header button every worker page carries. While the pane is open it is not needed, so it steps aside. Minimize closes the
 * pane and keeps the test, and the button comes back reading Continue testing, with the test still there to pick up.
 */
export function TryButton({ worker }: { worker: WorkerId }) {
  const { openTry, tryWorker } = useTryDock();
  const lock = useAdoptLock();
  const chat = useChat(worker);
  // Knowledge Curator works on tickets after they close, so there is nothing to try yet. Hidden for now.
  if (worker === 'kc') return null;
  if (tryWorker === worker) return null;
  const resume = chat.current !== null;
  const button = (
    <TextButton variant="secondary" type="button" prefixIcon="ChatOnline" suffixIcon="ArrowRight" disabled={lock.locked} onClick={() => openTry(worker)}>
      {resume ? 'Continue testing' : 'Test'}
    </TextButton>
  );
  // DW Opt-in / Opt-out: testing runs a worker, so it waits until the account may.
  return lock.locked ? <Locked tip={lock.tip}>{button}</Locked> : button;
}
