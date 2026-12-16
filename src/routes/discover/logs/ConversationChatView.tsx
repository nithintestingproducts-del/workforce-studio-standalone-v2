import { useState } from 'react';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { Badge } from '../../../components/ui/Badge';
import { WORKER_SLUG, workerById } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { ChainList, Citations, CiteMarks } from '../../../components/chain/ChainRow';
import type { ChainEvent } from '../../../lib/studio';
import { chainsOf, citationsOf } from './chain';
import { STATUS_LABEL, type ConversationLog, type LogEntry } from './conversations';
import './logs.css';

/*
  The chat view of a conversation log: only the messages, the way the employee saw them. The work that led to a reply is not a
  step of its own: it sits as a small pill under that reply ("How it got here · 3 steps") and opens in place. Open, it says only
  what is needed to follow it: each step in a sentence, who did it, the tool it used and what came back. Jobs, internal or external,
  and tool actions are left out.
*/

const Spark = () => (
  <svg viewBox="7 7 26 26" width="12" height="12" fill="#BC5BF1" aria-hidden="true">
    <path d="M31.5625 20.2315V19.7704C25.8243 18.6988 21.3016 14.1758 20.231 8.4375H19.77C18.6983 14.1758 14.1756 18.6988 8.4375 19.7695V20.2305C14.1756 21.3012 18.6983 25.8241 19.769 31.5625H20.23C21.3006 25.8241 25.8235 21.3012 31.5614 20.2305L31.5625 20.2315Z" />
    <path d="M30.021 12.9496V12.8335C28.5759 12.5636 27.4369 11.4245 27.1672 9.97932H27.0511C26.7813 11.4245 25.6421 12.5636 24.1969 12.8333V12.9494C25.6421 13.2191 26.7813 14.3582 27.0507 15.8034H27.167C27.4365 14.3582 28.5757 13.2191 30.0208 12.9494L30.021 12.9496Z" />
  </svg>
);
const CHANNEL_MARK: Record<ConversationLog['channel'], string> = { Slack: 'Slack', Teams: 'Microsoft Teams', Portal: 'Employee portal', Email: 'Email' };

type Message = Exclude<LogEntry, { type: 'internal' }>;

/**
 * Each message, with the work that led to it. Work is attached to the next worker reply; work after the last reply (closing the
 * ticket, say) is attached to that last reply.
 */
function messagesWithWork(log: ConversationLog): { message: Message; work: ChainEvent[] }[] {
  const out: { message: Message; work: ChainEvent[] }[] = [];
  const chains = chainsOf(log);
  let pending: ChainEvent[] = [];
  for (const [i, entry] of log.entries.entries()) {
    if (entry.type === 'internal') { pending = [...pending, ...(chains.get(i) ?? [])]; continue; }
    if (entry.type === 'worker') { out.push({ message: entry, work: pending }); pending = []; } else out.push({ message: entry, work: [] });
  }
  if (pending.length) {
    const last = [...out].reverse().find((item) => item.message.type === 'worker');
    if (last) last.work = [...last.work, ...pending];
  }
  return out;
}

/** The pill under a reply, and what it opens to. */
function HowItGotHere({ steps, defaultOpen }: { steps: ChainEvent[]; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`cv-how${open ? ' is-open' : ''}`}>
      <button type="button" className="cv-pill" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Spark />
        How it got here · {steps.length} {steps.length === 1 ? 'step' : 'steps'}
        <i className="lg-caret" aria-hidden="true" />
      </button>
      {open ? <ChainList events={steps} label="What happened" /> : null}
    </div>
  );
}

export function ConversationChatView({ log }: { log: ConversationLog; /** The top bar's breadcrumb goes back to the list, so the view needs no link of its own. */ logsPath?: string }) {
  const items = messagesWithWork(log);
  const first = log.requester.split(' ')[0];
  return (
    <div className="lg-page cv-page">
      <header className="lg-head">
        <div className="lg-head-main">
          <h1>{log.title}</h1>
          <p className="lg-head-meta">
            <span>{log.requester}</span>
            <span>{log.channel}</span>
            <span>{log.date}, {log.entries[0]?.at}</span>
          </p>
        </div>
        <Badge tone={log.status === 'resolved' ? 'success' : 'info'}>{STATUS_LABEL[log.status]}</Badge>
      </header>

      <ol className="cv-thread" aria-label="Conversation">
        {items.map(({ message, work }, i) => {
          if (message.type === 'employee') {
            return (
              <li key={i} className="cv-msg is-employee">
                <span className="cv-mark"><AppMark app={CHANNEL_MARK[log.channel]} /></span>
                <div className="cv-body">
                  <p className="cv-who"><b>{log.requester}</b><time>{message.at}</time></p>
                  <div className="lg-bubble cv-bubble">{message.text}</div>
                </div>
              </li>
            );
          }
          // Escalated conversations open the work behind the handoff, which is what someone opens the log to see.
          const handoff = work.some((event) => event.kind === 'handoff');
          return (
            <li key={i} className="cv-msg is-worker">
              <span className="cv-mark"><WorkerAvatar worker={WORKER_SLUG[message.worker]} size={22} motion="none" /></span>
              <div className="cv-body">
                <p className="cv-who"><b>{workerById(message.worker).name}</b><span>to {first}</span><time>{message.at}</time></p>
                <div className="lg-bubble cv-bubble">{message.text}<CiteMarks count={citationsOf(work).length} /></div>
                <Citations items={citationsOf(work)} />
                {work.length ? <HowItGotHere steps={work} defaultOpen={log.status === 'escalated' && handoff} /> : null}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="cv-end">Conversation ended · {log.ended}</p>
    </div>
  );
}
