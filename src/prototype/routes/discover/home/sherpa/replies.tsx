import type { ReactNode } from 'react';
import type { NudgeDef, NudgeId } from '../overview/types';
import { CREW, ESCALATIONS, HOURS, INTENTS, SOLVED_DAYS, SOLVED_SERIES, SOLVED_TARGET, SUGGESTIONS } from './data';
import { Block, DataTable, LineChart, Pill, SplitBar, type ChoiceOption } from './parts';

/*
  Scripted answers for the conversation. Each one is a lead line, a few components
  (table, chart, split bar) and a choice. Swap `answer` for an API call later; the
  page only renders what it returns.
*/

export type Reply = {
  lead: string;
  body?: ReactNode;
  note?: string;
  choice?: { question: string; options: ChoiceOption[] };
  /** Starter questions, for an answer that did not understand. */
  suggest?: string[];
};

/** What happens after a pick. `nudge` runs the real Home action; `to` offers a link. */
export type Outcome = { text: string; undo?: boolean; to?: { label: string; href: string }; nudge?: NudgeId };

export const OUTCOMES: Record<string, Outcome> = {
  assign: { text: 'Assigned 4 tickets: 2 to Dana, 1 to Marcus, 1 to Priya. Each carries the worker’s brief and the owner has been told.', undo: true },
  nudge: { text: 'Reminders sent to 6 owners.' },
  rules: { text: 'Handoff rules are where after-hours owners and backups are set.', to: { label: 'Open Handoff', href: '/discover/escalation' } },
  sla: { text: 'The 10 breached tickets are in Monitor.', to: { label: 'Open Monitor', href: '/discover/monitor/live' } },
  see: { text: 'Each trace shows what was received, the intent, the handoff and the update.', to: { label: 'Open Monitor', href: '/discover/monitor' } },
  low: { text: 'The lowest-rated conversations are in Monitor.', to: { label: 'Open Monitor', href: '/discover/monitor' } },
  autoAll: { text: 'Leave request, Service outage and Software install now run on Auto. The change is logged.', undo: true },
  autoOne: { text: 'Leave request is now on Auto. The other two still ask first.', undo: true },
  no: { text: 'No change. Workers keep asking first.' },
  later: { text: 'Okay. I will tell you if it changes.' },
  ask: { text: 'Employee Concierge now asks for a rating after every conversation.', undo: true },
  chan: { text: 'Checked 3 channels. All are connected.' },
  improve: { text: 'Improve has the full ranked list.', to: { label: 'Open Improve', href: '/discover/improve' } },
  value: { text: 'Value shows the crew, then each worker.', to: { label: 'Open Value', href: '/discover/value' } },
};

const asks = (re: RegExp, q: string) => re.test(q.toLowerCase());

export function answer(q: string, nudges: NudgeDef[]): Reply {
  const worker = CREW.find((w) => q.toLowerCase().includes(w.name.toLowerCase()));
  if (/tell me about/i.test(q) && worker) {
    return {
      lead: `${worker.name} is ${worker.status}. It handled ${worker.handled.hour} in the last hour and ${worker.handled.day} in the last day.`,
      body: (
        <Block title={worker.name} meta="example data">
          <DataTable head={['Setting', 'Now']} rows={[['Status', worker.status === 'running' ? 'Running' : 'Idle'], ['Handled, last hour', worker.handled.hour], ['Handled, last day', worker.handled.day], ['Closing a ticket', 'Always a Human']]} />
        </Block>
      ),
      choice: { question: 'What would you like to do?', options: [{ id: `open:${worker.href}`, title: `Open ${worker.name}`, hint: 'Overview, Authority, Scope, Knowledge, Logs.' }, { id: 'later', title: 'Not now', hint: '' }] },
    };
  }
  if (asks(/hours|value|saved|give back|gave back|roi/, q)) {
    return {
      lead: `Digit workers gave back about ${HOURS.value} hours this week.`,
      body: (
        <Block title="Hours given back" meta={`${HOURS.solved} solved × ${HOURS.minutes} min · example data`}>
          <DataTable head={['Worker', 'Solved', 'Hours']} right={[1, 2]} rows={[['Ticket Resolver', '32', '6.4']]} />
        </Block>
      ),
      note: 'Employee Concierge is counted in conversations (76), not hours, because it hands most requests to another worker. Knowledge Curator’s value shows up later, as fewer handoffs.',
      choice: { question: 'Next?', options: [{ id: 'value', title: 'Open Value', hint: 'See the crew, then each worker.' }, { id: 'later', title: 'Not now', hint: '' }] },
    };
  }
  if (asks(/improve|better|next step|suggest/, q)) {
    const top = nudges.slice(0, 3);
    return {
      lead: top.length ? `${top.length} changes would help most, ranked by hours gained.` : 'Nothing to improve right now.',
      body: top.length ? (
        <Block title="Improve" meta="ranked · example data">
          <DataTable head={['Change', 'Why', 'Hours / month']} right={[2]} rows={top.map((n) => [n.title, n.why, `~${n.hours}`])} />
        </Block>
      ) : null,
      choice: top.length
        ? { question: `Start with the first one?`, options: [{ id: `nudge:${top[0].id}`, title: top[0].title, hint: top[0].cta }, { id: 'improve', title: 'Open Improve', hint: 'See all suggestions.' }] }
        : undefined,
    };
  }
  if (asks(/sla|escalat|breach|human|waiting/, q)) {
    return {
      lead: '10 tickets handed to a Human have passed their SLA. 4 have no owner, and the oldest has waited 2 days 4 hours.',
      body: (
        <Block title="Past SLA" meta="10 breached · oldest first">
          <DataTable
            head={['Ticket', 'Summary', 'Handed over by', 'Owner', 'Over by']}
            right={[4]}
            limit={5}
            rows={ESCALATIONS.map(([id, summary, owner, over]) => [id, summary, 'Ticket Resolver', owner || <Pill tone="warn">Unassigned</Pill>, <Pill tone="bad">{over}</Pill>])}
          />
        </Block>
      ),
      note: 'Each handoff carries a brief, so whoever picks one up starts with what the worker already found.',
      choice: {
        question: 'What should I do with them?',
        options: [
          { id: 'assign', title: 'Assign the 4 unowned tickets', hint: 'One owner each, by current load. The brief goes with the ticket.' },
          { id: 'nudge', title: 'Nudge all current owners', hint: 'Send a reminder with the ticket and how late it is.' },
          { id: 'rules', title: 'Check my handoff rules', hint: '4 of these came in after hours and had no backup set.' },
        ],
      },
    };
  }
  if (asks(/solved|resol|drop|rate|digit worker/, q)) {
    return {
      lead: 'Digit workers solved 42% of conversations this week, down 13.2 pts, but still above the 35% target.',
      body: (
        <>
          <Block title="Solved by digit workers" meta="daily, last 14 days"><LineChart data={SOLVED_SERIES} target={SOLVED_TARGET} days={SOLVED_DAYS} /></Block>
          <Block title="Where requests ended" meta="76 conversations, last 7 days"><div className="shp-pad"><SplitBar /></div></Block>
        </>
      ),
      note: 'The drop starts Oct 28. Software and access requests arrived with wording Ticket Resolver had no article for. 6 of the 10 conversations handed to a Human were about those two topics.',
      choice: {
        question: 'Want me to fix that?',
        options: [
          { id: 'nudge:kb', title: 'Review the drafts Knowledge Curator wrote', hint: 'Nothing is published until you approve it.' },
          { id: 'see', title: 'Show me those 6 conversations', hint: 'Open the traces: received, intent, handoff, update.' },
          { id: 'later', title: 'Keep watching', hint: 'Tell me if it falls under target.' },
        ],
      },
    };
  }
  if (asks(/intent|autonom|auto\b|own|leave|outage|install/, q)) {
    return {
      lead: '3 intents have been accurate for 30 days. They are ready to move from Suggest to Auto.',
      body: (
        <Block title="Ready for more autonomy" meta="last 30 days · example data">
          <DataTable head={['Intent', 'Worker', 'Handled', 'Accuracy', 'Corrected']} right={[2, 4]} rows={INTENTS.map((i) => [i.name, 'Ticket Resolver', i.handled, <Pill tone="ok">{i.accuracy}%</Pill>, i.corrected])} />
        </Block>
      ),
      note: 'Auto means the worker acts without asking. Closing a ticket stays a Human action either way.',
      choice: {
        question: 'How should I proceed?',
        options: [
          { id: 'autoAll', title: 'Set all 3 to Auto', hint: 'You can see every action in Logs and turn any of them back to Suggest.' },
          { id: 'autoOne', title: 'Start with Leave request only', hint: 'Lowest risk. Review the others next week.' },
          { id: 'no', title: 'Not yet', hint: 'Workers keep asking first.' },
        ],
      },
    };
  }
  if (asks(/csat|satisf|rating/, q)) {
    return {
      lead: 'CSAT is 83%, up 1.9 pts, from 24 responses.',
      note: 'That is a small sample: 24 of 76 conversations were rated. Treat the move as a signal, not a result.',
      choice: { question: 'Next?', options: [{ id: 'low', title: 'Show the lowest-rated conversations', hint: 'Open the traces to see what went wrong.' }, { id: 'ask', title: 'Ask for a rating after every conversation', hint: 'Employee Concierge asks once the request is done.' }] },
    };
  }
  if (asks(/conversation|volume|how many/, q)) {
    return {
      lead: 'Employee Concierge handled 76 conversations in the last 7 days, down 74% from the week before.',
      note: 'Most of the fall is the last 5 days, which sit flat at a low level. That looks like a channel going quiet, not demand dropping.',
      choice: { question: 'Next?', options: [{ id: 'chan', title: 'Check channel connections', hint: 'Confirm chat, email and portal are live.' }, { id: 'later', title: 'Keep watching', hint: 'Tell me if it stays flat tomorrow.' }] },
    };
  }
  if (asks(/health|watch|score|attention/, q)) {
    return {
      lead: 'Health is 72, which is Watch. Two things hold it back.',
      body: (
        <Block title="What moves health" meta="example weights">
          <DataTable head={['Factor', 'Now', 'Effect']} right={[2]} rows={[
            ['Tickets past SLA', '10 breached', <Pill tone="bad">{'−14'}</Pill>],
            ['Solved by digit workers', '42% vs 35% target', <Pill tone="ok">+6</Pill>],
            ['CSAT', '83%', <Pill tone="ok">+3</Pill>],
            ['Intents on Auto', '0 of 3 ready', <Pill tone="warn">{'−3'}</Pill>],
          ]} />
        </Block>
      ),
      choice: { question: 'Start with the biggest one?', options: [{ id: 'sla', title: 'Clear the SLA breaches', hint: 'Largest effect on health.' }, { id: 'later', title: 'Not now', hint: 'I will keep it at the top of Improve.' }] },
    };
  }
  return { lead: 'I can answer that from your workspace data, but I need to be more specific.', note: 'Try one of these, or tell me what to change.', suggest: SUGGESTIONS };
}
