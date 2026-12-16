/* The conversation that opens on the Overview when someone asks a question.
   A turn runs the way a model's reply does: it reads and works through a few steps (shown one at a time, then folded away),
   streams its prose, drops in a table or chart when it reaches one, and ends with the basis, actions and follow-ups.
   It can be stopped mid-answer, regenerated, and followed up ("next", "as a table") because the engine keeps context. */
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, IconButton, Spinner, TextButton } from '@freshworks/dew-components';
import { useReducedMotion } from '../../../onboarding/motion';
import studioMark from '../../../../assets/discover/studio-mark.svg';
import { BlockView, type Flow } from './Blocks';
import { answer, replyText } from './engine';
import type { Context, Reply } from './types';

/** A finished turn as a chat keeps it: enough to draw it again, done, on the next visit. */
export type SavedTurn = { question: string; reply: Reply; vote?: 'up' | 'down' };

type Status = 'thinking' | 'streaming' | 'done' | 'stopped';
type Turn = { id: number; question: string; reply: Reply; status: Status; step: number; cursor: number; ms: number; vote?: 'up' | 'down'; restored?: boolean };

let seq = 0;

/* ---------- Composer: one field, and Send that turns into Stop while an answer is coming. The question decides the form of the answer. ---------- */

export function Composer({ onSend, onStop, busy, placeholder, autoFocus, variant, chip }: {
  onSend: (q: string) => void; onStop?: () => void; busy?: boolean;
  placeholder: string; autoFocus?: boolean; variant: 'hero' | 'dock';
  /** What the question is about, shown inside the box before the text. */
  chip?: { label: string; onRemove: () => void };
}) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (autoFocus || chip) ref.current?.focus(); }, [autoFocus, chip?.label]);
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) { onStop?.(); return; }
    const q = value.trim();
    if (!q) return;
    onSend(q);
    setValue('');
  };
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) submit(); }
  };
  return (
    <div className={`ask-composer is-${variant}`}>
      <form className="ovl-ask" onSubmit={submit}>
        {chip ? (
          <div className="ask-chiprow">
            <span className="ask-chip">
              <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="5" /><path d="M10 2v3M10 15v3M2 10h3M15 10h3" /></svg>
              <b title={chip.label}>{chip.label}</b>
              <button type="button" aria-label={`Remove ${chip.label}`} onClick={chip.onRemove}>×</button>
            </span>
          </div>
        ) : null}
        <textarea ref={ref} rows={1} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={key}
          placeholder={placeholder} aria-label="Ask Concierge" />
        <button type="submit" aria-label={busy ? 'Stop answering' : 'Send'} className={busy ? 'is-stop' : undefined}>
          {busy
            ? <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true"><rect x="4" y="4" width="10" height="10" rx="2" fill="currentColor" /></svg>
            : <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 14.5v-11M4.5 8 9 3.5 13.5 8" /></svg>}
        </button>
      </form>
    </div>
  );
}

/* ---------- One assistant turn ---------- */

function Thinking({ turn }: { turn: Turn }) {
  const [open, setOpen] = useState(false);
  const { steps } = turn.reply;
  if (!steps.length) return null;
  if (turn.status === 'thinking') {
    return (
      <ol className="ask-steps is-live" aria-live="polite">
        {steps.slice(0, turn.step + 1).map((s, i) => (
          <li key={s} className={i < turn.step ? 'is-done' : 'is-now'}>
            {i < turn.step ? <Icon name="Check" size="xs" color="var(--color-text-semantic-success)" /> : <Spinner size="xs" aria-label="Working" />}
            <span>{s}</span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="ask-thought">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Worked through {steps.length} steps{turn.ms ? ` in ${(turn.ms / 1000).toFixed(1)}s` : ''}
        <span className={`ask-chev${open ? ' is-open' : ''}`} aria-hidden="true">›</span>
      </button>
      {open && (
        <ol className="ask-steps">
          {steps.map((s) => <li key={s} className="is-done"><Icon name="Check" size="xs" color="var(--color-text-secondary)" /><span>{s}</span></li>)}
        </ol>
      )}
    </div>
  );
}

function AssistantTurn({ turn, instant, onAdvance, onAsk, onRegenerate, onVote, latest }: {
  turn: Turn; instant: boolean; latest: boolean;
  onAdvance: (id: number) => void; onAsk: (q: string) => void; onRegenerate: (id: number) => void; onVote: (id: number, v: 'up' | 'down') => void;
}) {
  const [copied, setCopied] = useState(false);
  const done = turn.status === 'done';
  const advance = useCallback(() => onAdvance(turn.id), [onAdvance, turn.id]);
  const visible = turn.status === 'thinking' ? [] : turn.reply.blocks.slice(0, turn.cursor + 1);
  const copy = async () => {
    try { await navigator.clipboard.writeText(replyText(turn.reply)); setCopied(true); window.setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked: nothing to do */ }
  };

  return (
    <article className="ask-turn is-assistant" aria-label="Concierge's answer" aria-busy={!done && turn.status !== 'stopped'}>
      <img className="ask-mark" src={studioMark} alt="" width={32} height={32} />
      <div className="ask-body">
        <Thinking turn={turn} />
        {visible.map((block, i) => {
          const flow: Flow = { active: i === turn.cursor && turn.status === 'streaming', stopped: turn.status === 'stopped', instant, onDone: advance };
          return <BlockView key={i} block={block} flow={flow} onAsk={onAsk} />;
        })}
        {turn.status === 'stopped' && <p className="ask-stopped">You stopped this answer.</p>}
        {(done || turn.status === 'stopped') && (
          <footer className="ask-after">
            {done && turn.reply.basis && <p className="ask-basis"><Icon name="CircleInfo" size="xs" color="var(--color-text-secondary)" /> {turn.reply.basis}</p>}
            <div className="ask-actions">
              <IconButton iconName="Copy" size="mini" aria-label="Copy answer" onClick={copy} />
              <IconButton iconName="Refresh" size="mini" aria-label="Regenerate answer" onClick={() => onRegenerate(turn.id)} />
              <IconButton iconName={turn.vote === 'up' ? 'Actions/UpvoteFilled' : 'Actions/Upvote'} size="mini" aria-label="Good answer" aria-pressed={turn.vote === 'up'} active={turn.vote === 'up'} onClick={() => onVote(turn.id, 'up')} />
              <IconButton iconName={turn.vote === 'down' ? 'Actions/DownvoteFilled' : 'Actions/Downvote'} size="mini" aria-label="Bad answer" aria-pressed={turn.vote === 'down'} active={turn.vote === 'down'} onClick={() => onVote(turn.id, 'down')} />
              {copied && <small className="ask-thanks" role="status">Copied</small>}
              {turn.vote && !copied && <small className="ask-thanks">Thanks, that helps Concierge improve.</small>}
            </div>
            {latest && done && turn.reply.followups.length > 0 && (
              <div className="ask-followups" aria-label="Suggested follow-ups">
                {turn.reply.followups.map((f) => <TextButton key={f} variant="secondary" size="mini" onClick={() => onAsk(f)}>{f}</TextButton>)}
              </div>
            )}
          </footer>
        )}
      </div>
    </article>
  );
}

/* ---------- The thread ---------- */

/**
 * `first` is asked as soon as the thread opens. `history` is drawn first, already answered, so a saved chat picks up where it left off.
 * `respond` answers a question (the Overview's engine by default). `onSave` gets the thread whenever a turn is added, replaced or voted on.
 * `onExit` shows Back to Overview. `actions` sits at the right of the top bar.
 */
export default function Conversation({ first, onExit, history, respond = answer, onSave, actions, placeholder = 'Ask a follow-up or explore another insight...', intro, starters, empty, context }: {
  first?: string; placeholder?: string; intro?: ReactNode; starters?: string[]; /** Replaces the intro and starters with a page's own empty state; it gets the function that asks a question. */ empty?: (ask: (q: string) => void) => ReactNode;
  /** An element picked on the page. It shows as a chip in the box, and the question is asked about it. */
  context?: { label: string; text: string; onClear: () => void }; onExit?: () => void; history?: SavedTurn[]; actions?: ReactNode;
  respond?: (question: string, ctx: Context) => Reply; onSave?: (turns: SavedTurn[]) => void;
}) {
  const reduced = !!useReducedMotion();
  const [turns, setTurns] = useState<Turn[]>(() => (history ?? []).map((h) => ({
    id: ++seq, question: h.question, reply: h.reply, status: 'done', step: 0, cursor: h.reply.blocks.length - 1, ms: 0, vote: h.vote, restored: true,
  })));
  const ctx = useRef<Context>((() => {
    const last = history?.[history.length - 1]?.reply;
    const scope = [...(history ?? [])].reverse().find((h) => h.reply.scope)?.reply.scope;
    return last ? { last: { intent: last.intent, page: 1 }, scope } : {};
  })());
  const started = useRef<Record<number, number>>({});
  const lastQ = useRef<HTMLDivElement>(null);
  const busy = turns.some((t) => t.status === 'thinking' || t.status === 'streaming');

  const ask = useCallback((question: string, replaceId?: number) => {
    const reply = respond(question, ctx.current);
    if (reply.scope) ctx.current = { ...ctx.current, scope: reply.scope };
    if (reply.intent !== 'fallback' && reply.intent !== 'greeting') {
      const prev = ctx.current.last;
      const page = /^(next|more|show more|next page|continue)\b/i.test(question.trim()) && prev ? prev.page + 1 : 1;
      ctx.current = { ...ctx.current, last: { intent: reply.intent === 'tickets-by-group' && prev?.intent === 'tickets' ? 'tickets' : reply.intent, page } };
    }
    const id = ++seq;
    started.current[id] = Date.now();
    const turn: Turn = { id, question, reply, status: reply.steps.length ? 'thinking' : 'streaming', step: 0, cursor: 0, ms: 0 };
    setTurns((ts) => (replaceId ? ts.map((t) => (t.id === replaceId ? turn : t)) : [...ts.filter((t) => t.status !== 'thinking' && t.status !== 'streaming'), turn]));
  }, [respond]);

  /* The first question comes from the Overview's own box, or from a follow-up typed in the search. */
  const once = useRef(false);
  useEffect(() => { if (!once.current) { once.current = true; if (first) ask(first); } }, [ask, first]);

  /* Save when the thread changes in a way worth keeping: a turn added or replaced, or a vote. Not on every streamed word. */
  const saved = useRef(JSON.stringify((history ?? []).map((h) => [h.question, h.reply.intent, h.vote ?? ''])));
  useEffect(() => {
    if (!onSave) return;
    const sig = JSON.stringify(turns.map((t) => [t.question, t.reply.intent, t.vote ?? '']));
    if (sig === saved.current) return;
    saved.current = sig;
    onSave(turns.map((t) => ({ question: t.question, reply: t.reply, vote: t.vote })));
  }, [turns, onSave]);

  /* Thinking: one step at a time, then start streaming. */
  const thinking = turns.find((t) => t.status === 'thinking');
  useEffect(() => {
    if (!thinking) return;
    const lastStep = thinking.step >= thinking.reply.steps.length - 1;
    const wait = reduced ? 80 : thinking.step === 0 ? 450 : 520 + ((thinking.step * 137) % 260);
    const t = window.setTimeout(() => {
      setTurns((ts) => ts.map((x) => (x.id !== thinking.id ? x : lastStep
        ? { ...x, status: 'streaming', ms: Date.now() - (started.current[x.id] ?? Date.now()) }
        : { ...x, step: x.step + 1 })));
    }, wait);
    return () => window.clearTimeout(t);
  }, [thinking, reduced]);

  const advance = useCallback((id: number) => {
    setTurns((ts) => ts.map((t) => {
      if (t.id !== id || t.status !== 'streaming') return t;
      return t.cursor >= t.reply.blocks.length - 1 ? { ...t, status: 'done' } : { ...t, cursor: t.cursor + 1 };
    }));
  }, []);
  const stop = () => setTurns((ts) => ts.map((t) => (t.status === 'thinking' || t.status === 'streaming' ? { ...t, status: 'stopped' } : t)));
  const regenerate = (id: number) => { const t = turns.find((x) => x.id === id); if (t && !busy) ask(t.question, id); };
  const vote = (id: number, v: 'up' | 'down') => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, vote: t.vote === v ? undefined : v } : t)));
  const followUp = (q: string) => { if (!busy) ask(q); };

  /* A new question scrolls to the top of the reading area, so the answer grows below it, the way chat apps do. */
  const count = turns.length;
  useEffect(() => {
    lastQ.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }, [count, reduced]);

  return (
    <div className="ask">
      {onExit || actions ? (
        <div className="ask-topbar">
          {onExit ? <TextButton variant="link" size="mini" prefixIcon="ArrowLeft" onClick={onExit}>Back to Overview</TextButton> : <span />}
          {actions}
        </div>
      ) : <div />}

      <div className="ask-thread" aria-live="off">
        {turns.length === 0 && empty ? empty(followUp) : null}
        {turns.length === 0 && !empty && (intro || starters?.length) ? (
          <div className="ask-empty">
            {intro}
            {starters?.length ? (
              <div className="ask-starters" role="group" aria-label="Suggested prompts">
                {starters.map((q) => <TextButton key={q} variant="secondary" size="mini" onClick={() => followUp(q)}>{q}</TextButton>)}
              </div>
            ) : null}
          </div>
        ) : null}
        {turns.map((turn, i) => (
          <div key={turn.id} className="ask-pair" ref={i === turns.length - 1 ? lastQ : undefined}>
            <div className="ask-turn is-user">
              <p className="ask-bubble">{turn.question}</p>
              <small>few secs ago</small>
            </div>
            <AssistantTurn turn={turn} instant={reduced || !!turn.restored} latest={i === turns.length - 1}
              onAdvance={advance} onAsk={followUp} onRegenerate={regenerate} onVote={vote} />
          </div>
        ))}
        {/* Room below the last answer, so a new question can scroll to the top of the view. */}
        <div className="ask-spacer" aria-hidden="true" />
      </div>

      <div className="ask-dock">
        <Composer variant="dock" busy={busy} autoFocus onStop={stop}
          chip={context ? { label: context.label, onRemove: context.onClear } : undefined}
          onSend={(q) => { followUp(context ? `About ${context.label} (${context.text}): ${q}` : q); context?.onClear(); }}
          placeholder={context ? 'Ask about this...' : placeholder} />
      </div>
    </div>
  );
}
