import type { CSSProperties, ReactNode } from 'react';
import './setup-replay.css';
import { ReplayTimeline } from './ReplayTimeline';
import { WorkerMark } from './WorkerMark';
import { tabId, tabPanelId } from './derive';
import type { ReplayTicket, SetupCopy, Worker, WorkerKey } from './types';

export interface ReplayCompareProps {
  tickets: ReplayTicket[];
  workers: Record<WorkerKey, Worker>;
  selectedIndex: number;
  /** state.replayKey. 0 shows every step at once; above 0 the worker's steps appear one after another, restarting on each change. */
  replayKey: number;
  /** COPY.replay */
  copy: SetupCopy['replay'];
}

/**
 * Every ticket's detail sits in one grid cell. The picked one is visible, the
 * rest are invisible ghosts, so the card is always as tall as the tallest
 * ticket and nothing below it moves when the ticket or the steps change.
 */
function Stack({ tickets, selectedIndex, render }: {
  tickets: ReplayTicket[];
  selectedIndex: number;
  render: (ticket: ReplayTicket, ghost: boolean) => ReactNode;
}) {
  return (
    <div className="ps-rp__stack">
      {tickets.map((ticket, index) =>
        index === selectedIndex ? (
          <div key={ticket.id} className="ps-rp__layer">
            {render(ticket, false)}
          </div>
        ) : (
          <div key={ticket.id} className="ps-rp__layer is-ghost" aria-hidden="true">
            {render(ticket, true)}
          </div>
        ),
      )}
    </div>
  );
}

export function ReplayCompare({ tickets, workers, selectedIndex, replayKey, copy }: ReplayCompareProps) {
  const ticket = tickets[selectedIndex] ?? tickets[0];
  const worker = workers[ticket.worker];
  const handover = ticket.result === 'handover';
  const accent = { '--rp-accent': worker.color } as CSSProperties;

  return (
    <div className="ps-rp__cmp" role="tabpanel" id={tabPanelId} aria-labelledby={tabId(tickets.indexOf(ticket))} tabIndex={0}>
      <div className="ps-card ps-rp__col ps-rp__col--team">
        <h4>
          <span>{copy.team.heading}</span>
          <span className="ps-pill">{copy.team.pill}</span>
        </h4>
        <div className="ps-rp__time ps-num">{ticket.teamTime}</div>
        <Stack
          tickets={tickets}
          selectedIndex={selectedIndex}
          render={(t) => (
            <>
              <p className="ps-rp__caption">{t.who}</p>
              <ReplayTimeline steps={t.teamSteps} />
            </>
          )}
        />
      </div>

      <div className="ps-card ps-rp__col ps-rp__col--worker" style={accent}>
        <h4>
          <span className="ps-rp__who-card">
            <WorkerMark worker={worker} size="sm" />
            {copy.withWorker(worker.name)}
          </span>
          <span className={handover ? 'ps-pill ps-pill--warn' : 'ps-pill ps-pill--ok'}>
            {handover ? copy.handoverPill : copy.resolvedPill}
          </span>
        </h4>
        <div className="ps-rp__time ps-num">{ticket.workerTime}</div>
        <Stack
          tickets={tickets}
          selectedIndex={selectedIndex}
          render={(t, ghost) => (
            <>
              <p className="ps-rp__caption">{t.result === 'handover' ? copy.handoverNote : copy.resolvedNote}</p>
              <ReplayTimeline
                key={ghost ? 'ghost' : replayKey}
                steps={t.workerSteps}
                animate={!ghost && replayKey > 0}
                ending={ghost ? undefined : t.result}
              />
              <ul className="ps-rp__used">
                {t.used.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          )}
        />
      </div>
    </div>
  );
}
