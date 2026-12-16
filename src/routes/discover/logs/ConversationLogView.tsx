import { Fragment, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { Badge } from '../../../components/ui/Badge';
import { WORKER_SLUG, workerById } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { ChainList, Citations, CiteMarks } from '../../../components/chain/ChainRow';
import type { ChainEvent } from '../../../lib/studio';
import { chainsOf, citationsOf } from './chain';
import { STATUS_LABEL, workersIn, type ConversationLog, type LogEntry } from './conversations';
import './logs.css';

/*
  One conversation, read top to bottom on a single timeline, everything on the left like a story:

    the channel it came in on (Slack, Teams, Portal)  ->  what the employee sent
    a digital worker                                  ->  what it sent back
    the AI mark                                       ->  the work in between, on one line

  Opening the work shows it the way a person explains what they did: numbered steps, one sentence each, then the tool it used
  and what came back, in small type under it. A handoff to a person is the last step, then one message to the employee, then the end.
*/

/** The Studio's AI mark in its purple: the sign that a line is work the employee did not see. */
const Spark = ({ size = 16 }: { size?: number }) => (
  <svg viewBox="7 7 26 26" width={size} height={size} fill="#BC5BF1" aria-hidden="true">
    <path d="M31.5625 20.2315V19.7704C25.8243 18.6988 21.3016 14.1758 20.231 8.4375H19.77C18.6983 14.1758 14.1756 18.6988 8.4375 19.7695V20.2305C14.1756 21.3012 18.6983 25.8241 19.769 31.5625H20.23C21.3006 25.8241 25.8235 21.3012 31.5614 20.2305L31.5625 20.2315Z" />
    <path d="M30.021 12.9496V12.8335C28.5759 12.5636 27.4369 11.4245 27.1672 9.97932H27.0511C26.7813 11.4245 25.6421 12.5636 24.1969 12.8333V12.9494C25.6421 13.2191 26.7813 14.3582 27.0507 15.8034H27.167C27.4365 14.3582 28.5757 13.2191 30.0208 12.9494L30.021 12.9496Z" />
  </svg>
);

const names = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
/** How many worker tiles the line shows before the rest become a +N tile. */
const CREW_SHOWN = 4;
/** "Ticket Resolver", "A and B worked together on this", "A, B and C worked together on this", and past three: "A, B and 3 more worked together on this". */
export const crewLine = (list: string[]) => (list.length < 2 ? list.join('') : list.length <= 3 ? `${names(list)} worked together on this` : `${list.slice(0, 2).join(', ')} and ${list.length - 2} more worked together on this`);
const CHANNEL_MARK: Record<ConversationLog['channel'], string> = { Slack: 'Slack', Teams: 'Microsoft Teams', Portal: 'Employee portal', Email: 'Email' };

/** The work between two messages: one line on the timeline, which opens to its numbered steps. */
function Working({ entry, events, open, onToggle }: { entry: Extract<LogEntry, { type: 'internal' }>; events: ChainEvent[]; open: boolean; onToggle: () => void }) {
  const who = [...new Set(entry.steps.map((step) => workerById(step.worker).name))];
  const handoff = entry.steps.find((step) => step.handoff)?.handoff;
  const n = events.length;
  return (
    <li className={`lg-node is-work${open ? ' is-open' : ''}`}>
      <span className="lg-dot is-work"><Spark /></span>
      <div className="lg-node-body">
        {/*
          A card that says it opens: who worked, how many steps, where it went, and (closed) the steps themselves as a one-line preview,
          so a reader can tell what is inside before opening it. "Show steps" says what a click does.
        */}
        <button type="button" className="lg-work-line" aria-expanded={open} onClick={onToggle}>
          <span className="lg-work-main">
            <span className="lg-work-text"><b>{names(who)}</b> worked on it · {n} {n === 1 ? 'step' : 'steps'}{handoff ? <> · <em>to {handoff.to}</em></> : null}</span>
            {open ? null : <span className="lg-work-peek">{events.map((event) => event.label).join('  →  ')}</span>}
          </span>
          <span className="lg-work-cta">{open ? 'Hide steps' : 'Show steps'}<i className="lg-caret" aria-hidden="true" /></span>
        </button>
        {open ? <div className="lg-steps"><ChainList events={events} label="What happened" /></div> : null}
      </div>
    </li>
  );
}

export function ConversationLogView({ log }: { log: ConversationLog; /** The top bar's breadcrumb goes back to the list, so the view needs no link of its own. */ logsPath?: string }) {
  const groups = log.entries.map((entry, i) => (entry.type === 'internal' ? i : -1)).filter((i) => i >= 0);
  // An escalated conversation is the one someone opens a log to debug, so the work that led to the handoff starts open. Everything else starts closed.
  const [open, setOpen] = useState<number[]>(() => (log.status === 'escalated' ? groups.filter((i) => { const entry = log.entries[i]!; return entry.type === 'internal' && entry.steps.some((step) => step.handoff); }) : []));
  const allOpen = groups.length > 0 && groups.every((i) => open.includes(i));
  const toggle = (i: number) => setOpen((now) => (now.includes(i) ? now.filter((x) => x !== i) : [...now, i]));
  const crew = workersIn(log);
  const chains = chainsOf(log);

  return (
    <div className="lg-page">
      <header className="lg-head">
        <div className="lg-head-main">
          <h1>{log.title}</h1>
          <p className="lg-head-meta">
            <span>#{log.id}</span>
            <span>{log.requester}</span>
            <span>{log.channel}</span>
            <span>{log.date}, {log.entries[0]?.at}</span>
          </p>
        </div>
        <Badge tone={log.status === 'resolved' ? 'success' : 'info'}>{STATUS_LABEL[log.status]}</Badge>
      </header>

      <div className="lg-bar">
        {/*
          Who was involved: each worker in its own tile, the same tile as on the timeline below, joined by a short link. Not a button,
          so there is no box around the whole line. Up to four tiles show; more become a +N tile, and the sentence names the first two.
        */}
        <span className={`lg-crew${crew.length > 1 ? ' is-team' : ''}`} title={crew.map((id) => workerById(id).name).join(', ')}>
          <span className="lg-crew-icons" aria-hidden="true">
            {crew.slice(0, CREW_SHOWN).map((id, i) => (
              <Fragment key={id}>
                {i > 0 ? <i className="lg-crew-link" /> : null}
                <span className="lg-crew-tile"><WorkerAvatar worker={WORKER_SLUG[id]} size={20} motion="none" /></span>
              </Fragment>
            ))}
            {crew.length > CREW_SHOWN ? <><i className="lg-crew-link" /><span className="lg-crew-tile is-more">+{crew.length - CREW_SHOWN}</span></> : null}
          </span>
          <span>{crewLine(crew.map((id) => workerById(id).name))}</span>
        </span>
        {groups.length ? (
          <TextButton variant="secondary" size="mini" type="button" onClick={() => setOpen(allOpen ? [] : groups)}>{allOpen ? 'Hide the work' : 'Show all the work'}</TextButton>
        ) : null}
      </div>

      <ol className="lg-tl" aria-label="Conversation">
        {log.entries.map((entry, i) => {
          // A time is said once: on the first message, and again only when the clock has moved on.
          const prev = log.entries.slice(0, i).reverse().find((item) => item.type !== 'internal');
          const when = entry.type !== 'internal' && entry.at !== prev?.at ? <time>{entry.at}</time> : null;
          if (entry.type === 'employee') {
            return (
              <li key={i} className="lg-node is-employee">
                {/* Received: the channel it came in on (Slack, Teams, Portal) is the mark, so where it came from reads first. */}
                <span className="lg-dot is-channel"><AppMark app={CHANNEL_MARK[log.channel]} /></span>
                <div className="lg-node-body">
                  <p className="lg-node-head"><b>{log.requester}</b><span>sent on {log.channel}</span>{when}</p>
                  <div className="lg-bubble">{entry.text}</div>
                </div>
              </li>
            );
          }
          if (entry.type === 'worker') {
            return (
              <li key={i} className="lg-node is-worker">
                <span className="lg-dot"><WorkerAvatar worker={WORKER_SLUG[entry.worker]} size={22} motion="none" /></span>
                <div className="lg-node-body">
                  <p className="lg-node-head"><b>{workerById(entry.worker).name}</b><span>replied to {log.requester.split(' ')[0]}</span>{when}</p>
                  <div className="lg-bubble">{entry.text}<CiteMarks count={citationsOf(chains.get(i - 1) ?? []).length} /></div>
                  <Citations items={citationsOf(chains.get(i - 1) ?? [])} />
                </div>
              </li>
            );
          }
          return <Working key={i} entry={entry} events={chains.get(i) ?? []} open={open.includes(i)} onToggle={() => toggle(i)} />;
        })}
        <li className={`lg-node is-end is-${log.status}`}>
          <span className="lg-dot is-end" aria-hidden="true"><i /></span>
          <div className="lg-node-body"><p className="lg-end">Conversation ended · {log.ended}</p></div>
        </li>
      </ol>
    </div>
  );
}
