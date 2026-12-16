import { useState, type ReactNode } from 'react';
import {
  BREACHED, FACTS, HOURS, OUTCOMES, READY_INTENTS, SOLVED_DAYS, SOLVED_SERIES, SOLVED_SERIES_ISSUE, SOLVED_TARGET, SUGGESTIONS, crewFor,
  type Nudge, type Scenario,
} from './data';

export type ChoiceOption = { id: string; title: string; hint: string };
export type Reply = {
  lead: string;
  body?: ReactNode;
  note?: string;
  suggest?: string[];
  choice?: { question: string; options: ChoiceOption[] };
};

export function Pill({ tone, children }: { tone: 'ok' | 'warn' | 'bad'; children: ReactNode }) {
  return <span className={`shp-pill shp-pill-${tone}`}>{children}</span>;
}

export function Block({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <div className="shp-block">
      <div className="shp-block-h">{title}{meta ? <span>{meta}</span> : null}</div>
      {children}
    </div>
  );
}

export function Table({ head, rows, right = [], limit }: { head: string[]; rows: ReactNode[][]; right?: number[]; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = limit && !all ? rows.slice(0, limit) : rows;
  return (
    <>
      <table className="shp-table">
        <thead><tr>{head.map((h, i) => <th key={h} className={right.includes(i) ? 'r' : undefined}>{h}</th>)}</tr></thead>
        <tbody>{shown.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c} className={right.includes(c) ? 'r num' : undefined}>{cell}</td>)}</tr>)}</tbody>
      </table>
      {limit && !all && rows.length > limit ? <button type="button" className="shp-more" onClick={() => setAll(true)}>Show all {rows.length}</button> : null}
    </>
  );
}

function SolvedChart({ data, target, days }: { data: number[]; target: number; days: Record<number, string> }) {
  const px = (i: number) => 36 + (i / (data.length - 1)) * 672;
  const py = (v: number) => 12 + (1 - (v - 30) / 30) * 162;
  const last = data.length - 1;
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
  return (
    <div className="shp-chart">
      <svg viewBox="0 0 720 200" role="img" aria-label={`Solved by digital workers fell from ${data[0]}% to ${data[last]}% over ${data.length} days, still above the ${target}% target`}>
        {[30, 40, 50, 60].map((v) => (
          <g key={v}>
            <line x1={36} x2={708} y1={py(v)} y2={py(v)} className="shp-grid" />
            <text x={28} y={py(v) + 4} textAnchor="end" className="shp-axis">{v}%</text>
          </g>
        ))}
        <line x1={36} x2={708} y1={py(target)} y2={py(target)} className="shp-target" />
        <path d={d} className="shp-series" />
        <circle cx={px(last)} cy={py(data[last]!)} r="5" className="shp-series-dot" />
        <text x={px(last) - 8} y={py(data[last]!) - 10} textAnchor="end" className="shp-end">{data[last]}%</text>
        {Object.entries(days).map(([i, label]) => <text key={i} x={px(Number(i))} y={194} textAnchor="middle" className="shp-axis">{label}</text>)}
      </svg>
      <div className="shp-legend"><span><i /> Solved by digital workers</span><span><i className="t" /> Target {target}%</span></div>
    </div>
  );
}

function OutcomeBar({ scenario }: { scenario: Scenario }) {
  const oc = FACTS[scenario].outcome;
  const rows = OUTCOMES.map((r) => ({ ...r, pct: r.id === 'solved' ? oc.solved : r.id === 'passed' ? oc.passed : r.id === 'human' ? oc.human : oc.none }));
  return (
    <div>
      <div className="shp-bar" role="img" aria-label={rows.map((o) => `${o.label} ${o.pct}%`).join(', ')}>
        {rows.map((o) => <i key={o.id} style={{ width: `${o.pct}%`, background: `var(--shp-ch-${o.slot})` }} />)}
      </div>
      <div className="shp-bar-leg">
        {rows.map((o) => <span key={o.id}><i style={{ background: `var(--shp-ch-${o.slot})` }} />{o.label} <b className="num">{o.pct}%</b></span>)}
      </div>
    </div>
  );
}

const has = (re: RegExp, text: string) => re.test(text.toLowerCase());

/** Sherpa's canned replies, matched on the words of the question. Same rules and order as the build. */
export function reply(text: string, nudges: Nudge[], scenario: Scenario = 'live'): Reply {
  const issue = scenario === 'issue';
  const F = FACTS[scenario];
  const worker = crewFor(scenario).find((w) => text.toLowerCase().includes(w.name.toLowerCase()));
  if (/tell me about/i.test(text) && worker) {
    const state = worker.status === 'running' ? 'Running' : worker.status === 'slipping' ? 'Slipping' : 'Idle';
    return {
      lead: `${worker.name} is ${worker.status}${worker.status === 'slipping' ? ', and its solved rate and quality are falling' : ''}. It handled ${worker.handled.hour} in the last hour and ${worker.handled.day} in the last day.`,
      body: (
        <Block title={worker.name} meta="example data">
          <Table head={['Setting', 'Now']} rows={[['Status', state], ['Handled, last hour', worker.handled.hour], ['Handled, last day', worker.handled.day], ['Closing a ticket', 'Always a Human']]} />
        </Block>
      ),
      choice: {
        question: 'What would you like to do?',
        options: [
          { id: `open:${worker.href}`, title: `Open ${worker.name}`, hint: 'Overview, Authority, Scope, Knowledge, Logs.' },
          { id: 'later', title: 'Not now', hint: '' },
        ],
      },
    };
  }
  if (has(/hours|value|saved|give back|gave back|roi/, text)) {
    return {
      lead: `Digital workers gave back about ${F.hours} hours this week.`,
      body: (
        <Block title="Hours given back" meta={`${F.hoursSolved} solved × ${HOURS.minutes} min · example data`}>
          <Table head={['Worker', 'Solved', 'Hours']} right={[1, 2]} rows={[['Ticket Resolver', String(F.hoursSolved), F.hours]]} />
        </Block>
      ),
      note: 'Employee Concierge is counted in conversations (76), not hours, because it hands most requests to another worker. Knowledge Curator’s value shows up later, as fewer handoffs.',
      choice: { question: 'Next?', options: [{ id: 'value', title: 'Open Value', hint: 'See the crew, then each worker.' }, { id: 'later', title: 'Not now', hint: '' }] },
    };
  }
  if (has(/improve|better|next step|suggest/, text)) {
    const top = nudges.slice(0, 3);
    return {
      lead: top.length ? `${top.length} changes would help most, ranked by hours gained.` : 'Nothing to improve right now.',
      body: top.length ? (
        <Block title="Improve" meta="ranked · example data">
          <Table head={['Change', 'Why', 'Hours / month']} right={[2]} rows={top.map((n) => [n.title, n.why, `~${n.hours}`])} />
        </Block>
      ) : null,
      choice: top.length
        ? { question: 'Start with the first one?', options: [{ id: `nudge:${top[0]!.id}`, title: top[0]!.title, hint: top[0]!.cta }, { id: 'improve', title: 'Open Improve', hint: 'See all suggestions.' }] }
        : undefined,
    };
  }
  if (has(/sla|escalat|breach|human|waiting/, text)) {
    return {
      lead: `${F.pastSla} tickets handed to a Human have passed their SLA. ${F.unowned} have no owner, and the oldest has waited 2 days 4 hours.`,
      body: (
        <Block title="Past SLA" meta="10 breached · oldest first">
          <Table
            head={['Ticket', 'Summary', 'Handed over by', 'Owner', 'Over by']}
            right={[4]}
            limit={5}
            rows={BREACHED.map(([id, summary, owner, over]) => [id, summary, 'Ticket Resolver', owner || <Pill tone="warn">Unassigned</Pill>, <Pill tone="bad">{over}</Pill>])}
          />
        </Block>
      ),
      note: 'Each handoff carries a brief, so whoever picks one up starts with what the worker already found.',
      choice: {
        question: 'What should I do with them?',
        options: [
          { id: 'assign', title: `Assign the ${F.unowned} unowned tickets`, hint: 'One owner each, by current load. The brief goes with the ticket.' },
          { id: 'nudge', title: 'Nudge all current owners', hint: 'Send a reminder with the ticket and how late it is.' },
          { id: 'rules', title: 'Check my handoff rules', hint: issue ? 'Many of these came in after hours and had no backup set.' : '4 of these came in after hours and had no backup set.' },
        ],
      },
    };
  }
  if (has(/solved|resol|drop|rate|digital worker/, text)) {
    return {
      lead: issue ? 'Digital workers solved 31% of conversations this week, down 11 pts and under the 35% target.' : 'Digital workers solved 42% of conversations this week, down 13.2 pts, but still above the 35% target.',
      body: (
        <>
          <Block title="Solved by digital workers" meta="daily, last 14 days"><SolvedChart data={issue ? SOLVED_SERIES_ISSUE : SOLVED_SERIES} target={SOLVED_TARGET} days={SOLVED_DAYS} /></Block>
          <Block title="Where requests ended" meta="76 conversations, last 7 days"><div className="shp-pad"><OutcomeBar scenario={scenario} /></div></Block>
        </>
      ),
      note: issue ? 'The slide starts Oct 28 and is steepest on Ticket Resolver. Software and access requests arrived with wording it had no article for, and more of them now go to a Human.' : 'The drop starts Oct 28. Software and access requests arrived with wording Ticket Resolver had no article for. 6 of the 10 conversations handed to a Human were about those two topics.',
      choice: {
        question: 'Want me to fix that?',
        options: [
          { id: 'nudge:kb', title: 'Review the drafts Knowledge Curator wrote', hint: 'Nothing is published until you approve it.' },
          { id: 'see', title: issue ? 'Show me those conversations' : 'Show me those 6 conversations', hint: 'Open the traces: received, intent, handoff, update.' },
          { id: 'later', title: 'Keep watching', hint: 'Tell me if it falls under target.' },
        ],
      },
    };
  }
  if (has(/intent|autonom|auto\b|own|leave|outage|install/, text)) {
    if (issue) {
      return {
        lead: 'No intents are ready to move from Suggest to Auto right now.',
        note: 'Ticket Resolver is slipping and more work is landing on a Human, so every intent keeps asking first until its solved rate recovers.',
        choice: { question: 'Next?', options: [{ id: 'improve', title: 'Open Improve', hint: 'See what would help most.' }, { id: 'no', title: 'Not yet', hint: 'Workers keep asking first.' }] },
      };
    }
    return {
      lead: '3 intents have been accurate for 30 days. They are ready to move from Suggest to Auto.',
      body: (
        <Block title="Ready for more autonomy" meta="last 30 days · example data">
          <Table head={['Intent', 'Worker', 'Handled', 'Accuracy', 'Corrected']} right={[2, 4]} rows={READY_INTENTS.map((r) => [r.name, 'Ticket Resolver', r.handled, <Pill tone="ok">{r.accuracy}%</Pill>, r.corrected])} />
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
  if (has(/csat|satisf|rating/, text)) {
    return {
      lead: `CSAT is ${F.csat}%, ${F.csatMove}, from 24 responses.`,
      note: 'That is a small sample: 24 of 76 conversations were rated. Treat the move as a signal, not a result.',
      choice: {
        question: 'Next?',
        options: [
          { id: 'low', title: 'Show the lowest-rated conversations', hint: 'Open the traces to see what went wrong.' },
          { id: 'ask', title: 'Ask for a rating after every conversation', hint: 'Employee Concierge asks once the request is done.' },
        ],
      },
    };
  }
  if (has(/conversation|volume|how many/, text)) {
    return {
      lead: 'Employee Concierge handled 76 conversations in the last 7 days, down 74% from the week before.',
      note: 'Most of the fall is the last 5 days, which sit flat at a low level. That looks like a channel going quiet, not demand dropping.',
      choice: {
        question: 'Next?',
        options: [
          { id: 'chan', title: 'Check channel connections', hint: 'Confirm chat, email and portal are live.' },
          { id: 'later', title: 'Keep watching', hint: 'Tell me if it stays flat tomorrow.' },
        ],
      },
    };
  }
  if (has(/health|watch|score|attention/, text)) {
    return {
      lead: issue ? 'Health is 54, which is At risk. Four things hold it back.' : 'Health is 72, which is Watch. Two things hold it back.',
      body: (
        <Block title="What moves health" meta="example weights">
          <Table
            head={['Factor', 'Now', 'Effect']}
            right={[2]}
            rows={[
              ['Tickets past SLA', '10 breached', <Pill tone="bad">{'−14'}</Pill>],
              ['Solved by digital workers', '42% vs 35% target', <Pill tone="ok">+6</Pill>],
              ['CSAT', '83%', <Pill tone="ok">+3</Pill>],
              ['Intents on Auto', '0 of 3 ready', <Pill tone="warn">{'−3'}</Pill>],
            ]}
          />
        </Block>
      ),
      choice: {
        question: 'Start with the biggest one?',
        options: [
          { id: 'sla', title: 'Clear the SLA breaches', hint: 'Largest effect on health.' },
          { id: 'later', title: 'Not now', hint: 'I will keep it at the top of Improve.' },
        ],
      },
    };
  }
  return { lead: 'I can answer that from your workspace data, but I need to be more specific.', note: 'Try one of these, or tell me what to change.', suggest: SUGGESTIONS };
}
