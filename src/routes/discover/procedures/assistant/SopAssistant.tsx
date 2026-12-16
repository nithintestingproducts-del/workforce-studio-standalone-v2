import { useEffect, useRef, useState } from 'react';
import { Icon, IconButton, TextButton } from '@freshworks/dew-components';
import { ChainList } from '../../../../components/chain/ChainRow';
import { HeadButton, Sparkle, Words, useStream } from '../../try/TryPane';
import { Composer, UserMessage } from '../../try/parts';
import { useLocation } from 'react-router-dom';
import { choose, deleteChat, followUp, newChat, sendUser, setMode, switchChat, toggleRun, useChats, useSop, type Ctx, type Msg } from './sopChat';
import { pageOf } from './tools';
import { hasPage } from '../../../../lib/studio';
import minimizeIcon from '../../../../assets/discover/sidebar-right.svg';
import suggestIcon from '../../../../assets/try/suggest.svg';
import '../../try/try.css';
import '../../try/tryPane.css';

/*
  The procedure assistant, built from the Test pane's own pieces so the two are one experience: the same header, the same empty state with
  its starting prompts, the same grey bubble for what you sent (files and all), the same "working" block, the same answer card, and the
  same box to type in (attach on the left, send on the right). What is the assistant's own is what it does: the chain of what it changed,
  the questions it asks, Plan and Auto-approve, and its recent chats. In the procedure editor it is always open; from the floating
  button on every other page it opens in the shell's dock.
*/

/** What it is doing, as Test shows it: the AI mark, a shining label while it works, then a summary that opens the rail of steps. */
function RunBlock({ storeKey, msg }: { storeKey: string; msg: Extract<Msg, { role: 'run' }> }) {
  const running = msg.endedAt === null;
  const rows = running ? msg.events.slice(0, msg.done + 1) : msg.events;
  const open = running || msg.open;
  return (
    <div className="tr-run tp-run">
      <button type="button" className="tp-run-head" aria-expanded={open} disabled={running} onClick={() => toggleRun(storeKey, msg.id)}>
        <span className="tp-ai" aria-hidden="true"><Sparkle lit size={16} /></span>
        <span role="status" className="tp-run-label">{running ? <span className="tp-shine">Working</span> : <span>Worked through {msg.events.length} step{msg.events.length === 1 ? '' : 's'}</span>}</span>
        <span className={`tp-run-chev${open ? ' is-open' : ''}`} aria-hidden="true"><Icon name="ChevronRight" size="xs" color="currentColor" /></span>
      </button>
      <div className={`tr-trace${open ? ' is-open' : ''}`}><div><ChainList variant="rail" events={rows} runningIndex={running ? msg.done : -1} label="What it did" /></div></div>
    </div>
  );
}

/** The reply, in Test's answer card: the first sentence in semibold, the rest in plain text, written a word at a time. */
function Bot({ storeKey, msg, ctx, last, busy }: { storeKey: string; msg: Extract<Msg, { role: 'bot' }>; ctx: Ctx; last: boolean; busy: boolean }) {
  const { shown, done } = useStream(msg.id, msg.text);
  const cut = msg.text.search(/[.!?](\s|$)/);
  const head = cut > 0 ? cut + 1 : msg.text.length;
  const lead = shown.slice(0, head);
  const rest = shown.slice(head).trimStart();
  return (
    <div className="tp-bot">
      <section className="tp-answer" aria-label={msg.text} aria-busy={!done}>
        <p className="tp-headline"><Words text={lead} /></p>
        {rest ? <p className="tp-rest"><Words text={rest} /></p> : null}
        {done && msg.outline?.length ? <ol className="pr-outline">{msg.outline.map((line) => <li key={line}>{line}</li>)}</ol> : null}
        {done && msg.diff?.length ? <dl className="pr-diff" aria-label="What changed">{msg.diff.map((d) => <div key={d.label}><dt>{d.label}</dt><dd><s>{d.before}</s><i aria-hidden="true">→</i><b>{d.after}</b></dd></div>)}</dl> : null}
      </section>
      {done && last && !busy && msg.followUps.length ? (
        <div className="tr-actions">{msg.followUps.map((f) => <TextButton key={f.label} variant="secondary" size="default" prefixIcon="Forward" type="button" onClick={() => void followUp(storeKey, f.action, f.label, ctx)}>{f.label}</TextButton>)}</div>
      ) : null}
    </div>
  );
}

/** A question with answers to pick from, in the same answer card. */
function Ask({ storeKey, msg, ctx, busy }: { storeKey: string; msg: Extract<Msg, { role: 'ask' }>; ctx: Ctx; busy: boolean }) {
  return (
    <div className="tp-bot">
      <section className="tp-answer" aria-label="A question from the assistant">
        <p className="tp-headline">{msg.question}</p>
        <div role="group" aria-label={msg.question} className="pr-ask-opts">
          {msg.options.map((o) => (
            <button key={o.value} type="button" className={msg.picked === o.value ? 'is-picked' : ''} disabled={msg.picked !== null || busy} onClick={() => void choose(storeKey, msg.id, o.value, ctx)}>{o.label}</button>
          ))}
        </div>
        {msg.picked === null ? <p className="tp-rest">Or type your own answer below.</p> : null}
      </section>
    </div>
  );
}

/** Only the workers that have a Knowledge page read knowledge sources, so only they are offered one. */
const readsKnowledge = (worker: Parameters<typeof hasPage>[0]) => hasPage(worker, true, 'knowledge') || hasPage(worker, false, 'knowledge');

const SUGGESTIONS = ['When an employee cannot sign in, check who they are and unlock their account.', 'When someone asks for a laptop, check what they have and send it for approval.'];

/** The empty state, the same as Test's: a mark, a line, and the prompts to start from. */
function Start({ storeKey, ctx }: { storeKey: string; ctx: Ctx }) {
  const { pathname, search } = useLocation();
  const here = pageOf(pathname, search);
  const tries = ctx.doc ? ['Add an if / else on priority', 'Assign the ticket to the service desk']
    : here.area === 'insight' ? ['Tell me more about this insight', 'Save this one for later', 'Undo my last change']
    : here.area === 'improve' ? ['What should I fix first?', 'Tell me about the laptop requests insight', 'What did you change?']
    : here.area === 'knowledge' ? ['Add Confluence as a knowledge source', 'Add the service catalog', 'Undo my last change']
    : here.area === 'logs' ? ['How are the conversations going?', 'Why were some handed to a person?']
    : [...(here.worker && !readsKnowledge(here.worker) ? [] : ['Add Confluence as a knowledge source']), 'What should I fix first?', ...SUGGESTIONS.slice(0, 1)];
  return (
    <div className="tp-start">
      <div className="tp-hero">
        <span className="tp-hero-mark"><Sparkle lit size={48} /></span>
        <div className="tp-hero-t">
          <h2>{ctx.doc ? 'What should we change?' : 'What can I do for you?'}</h2>
          <p>Ask about an insight, add knowledge, change a setting, build a skill, or put something back. I will say what I changed.</p>
        </div>
      </div>
      <ul className="tp-suggest">
        {tries.map((text) => (
          <li key={text}>
            <button type="button" onClick={() => void sendUser(storeKey, text, ctx)}>
              <img src={suggestIcon} alt="" width={14} height={12} />
              <span>{text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssistantTab({ storeKey, ctx }: { storeKey: string; ctx: Ctx }) {
  const thread = useSop(storeKey);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [thread.msgs]);
  useEffect(() => { if (!thread.busy) input.current?.focus({ preventScroll: true }); }, [thread.busy]);
  const lastBot = [...thread.msgs].reverse().find((m) => m.role === 'bot')?.id;

  return (
    <>
      <div className="tr-log" ref={log} aria-live="polite">
        {thread.msgs.length === 0 ? (
          <Start storeKey={storeKey} ctx={ctx} />
        ) : thread.msgs.map((msg) => {
          if (msg.role === 'user') return <UserMessage key={msg.id} msg={msg} />;
          if (msg.role === 'run') return <RunBlock key={msg.id} storeKey={storeKey} msg={msg} />;
          if (msg.role === 'ask') return <Ask key={msg.id} storeKey={storeKey} msg={msg} ctx={ctx} busy={thread.busy} />;
          return <Bot key={msg.id} storeKey={storeKey} msg={msg} ctx={ctx} last={msg.id === lastBot} busy={thread.busy} />;
        })}
      </div>
      {/* Test's box, as it is: the attachments inside, Attach on the left and Send on the right. Plan and Auto-approve sit beside Attach. */}
      <Composer
        key={storeKey}
        busy={thread.busy}
        input={input}
        label="Message the assistant"
        onSend={(text, files) => void sendUser(storeKey, text, ctx, files)}
        leading={(
          <span className="pr-modes">
            <button type="button" className="pr-mode" aria-pressed={thread.plan} title="Plan first: I write a plan and wait for your approval before changing anything" onClick={() => setMode(storeKey, { plan: !thread.plan })}>Plan</button>
            <button type="button" className="pr-mode" aria-pressed={thread.approval === 'auto'} title="Auto-approve: I do not stop to ask before changing shared things. I still never publish or delete." onClick={() => setMode(storeKey, { approval: thread.approval === 'auto' ? 'ask' : 'auto' })}>{thread.approval === 'auto' ? 'Auto-approve' : 'Ask first'}</button>
          </span>
        )}
      />
    </>
  );
}


const ago = (at: number) => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };

/** Everything you have asked this assistant, newest first. Open one to carry on, or start another: a chat keeps working while you read a different one. */
function Recent({ base, onClose }: { base: string; onClose: () => void }) {
  const chats = useChats(base);
  return (
    <section className="pr-recent" aria-label="Recent chats">
      <header><b>Recent chats</b><TextButton variant="link" size="mini" type="button" prefixIcon="Plus" onClick={() => { newChat(base); onClose(); }}>New chat</TextButton></header>
      <ul>
        {chats.list.map((c) => (
          <li key={c.id}>
            <button type="button" className={`pr-recent-row${c.id === chats.active ? ' is-on' : ''}`} onClick={() => { switchChat(base, c.id); onClose(); }}>
              <span className="pr-recent-t">{c.title}</span>
              <small>{c.busy ? <em className="pr-recent-busy">Working…</em> : c.said ? `${c.said} ${c.said === 1 ? 'message' : 'messages'} · ${ago(c.at)}` : 'Nothing said yet'}</small>
            </button>
            {chats.list.length > 1 ? <IconButton className="pr-recent-x" iconName="CrossSmall" size="mini" aria-label={`Delete chat: ${c.title}`} onClick={() => deleteChat(base, c.id)} /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Test's header: the name on the left, the quiet icon buttons on the right with Minimize last, as in Test. How wide it is belongs to the grip on its edge, not to a button here. */
export function SopAssistant({ storeKey, ctx, onClose }: {
  storeKey: string; ctx: Ctx; onClose?: () => void;
}) {
  const chats = useChats(storeKey);
  const [recent, setRecent] = useState(false);
  const working = chats.list.filter((c) => c.busy && c.id !== chats.active).length;
  return (
    <aside className="dsc-assistant tr-pane tp-pane pr-assistant" aria-label="Assistant">
      <header className="tr-head tp-head">
        <span className="tr-id">
          <span className="tr-settle"><Sparkle lit size={16} /><b>Assistant</b></span>
        </span>
        <span className="tr-head-actions">
          <span className="pr-recent-wrap"><HeadButton tip={working ? `Recent chats. ${working} still working` : 'Recent chats'}><IconButton iconName="Recent" withBackground={false} aria-label="Recent chats" aria-pressed={recent} onClick={() => setRecent((v) => !v)} /></HeadButton>{working ? <i className="pr-chat-dot" aria-hidden="true" /> : null}</span>
          <HeadButton tip="New chat"><IconButton iconName="Plus" withBackground={false} aria-label="New chat" onClick={() => { newChat(storeKey); setRecent(false); }} /></HeadButton>
          {onClose ? <HeadButton tip="Minimize. The conversation is kept."><IconButton iconName="custom" iconSrc={minimizeIcon} withBackground={false} aria-label="Minimize" onClick={onClose} /></HeadButton> : null}
        </span>
      </header>
      <div className="pr-apanel">
        {recent ? <Recent base={storeKey} onClose={() => setRecent(false)} /> : <AssistantTab storeKey={chats.key} ctx={ctx} />}
      </div>
    </aside>
  );
}
