/* The answer engine for the Overview's Ask box. It stands in for the model: it reads the question, picks what the answer
   needs (a sentence, a table, a chart, a few numbers) and returns it as blocks in reading order.
   Rules it follows, the same ones we ask of the real model:
   - Lead with the answer in one sentence, with the number and its basis.
   - Lists of records are tables. Change over time is a line. Comparing a few things is a bar. One headline is a tile.
   - Say what stands out, then offer the next step. Never pad.
   - If the question names a form ("chart", "graph", "list", "table"), use that form. */
import {
  BREACHED, BREACH_BY_GROUP, CATEGORIES, CSAT_BY_WORKER, DAYS, HANDOFFS, MTTR_ALL, MTTR_BY_CATEGORY, TREND,
  URGENT, URGENT_BY_GROUP, URGENT_FACTS, URGENT_TOTAL, WEEK, diff,
} from './askData';
import { IMPROVE, IMPROVE_HOURS, METRICS } from '../data';
import type { Block, ChartSpec, Context, Intent, Reply, View } from './types';

const fmt = (n: number) => n.toLocaleString('en-US');
const PAGE = 10;
const { solved: S, sla: SLA, csat: CSAT, mttr: MTTR, hours: HRS } = WEEK;
const pct = (n: number) => `${Math.round(n)}%`;
const card = (id: string) => { const m = METRICS.find((x) => x.id === id)!; return { label: m.label, value: m.value, delta: m.delta, up: m.up, good: m.good, foot: m.foot }; };
const intents = IMPROVE.find((i) => i.id === 'auto')!;

/* ---------- Reading the question ---------- */

const has = (q: string, re: RegExp) => re.test(q);

/** The model's read of the question. Follow-ups ("next", "as a table") lean on the last answer. */
export function classify(question: string, ctx: Context): { intent: Intent; view?: View; page: number; reuse?: boolean } {
  const q = question.toLowerCase().trim();
  const last = ctx.last;

  if (last && has(q, /^(next|more|show more|next page|continue)\b/)) {
    return { intent: last.intent, page: last.page + 1 };
  }
  /* The form the person asked for, if any. A short "as a table" on its own refers to the last answer. */
  const asTable = has(q, /\btable\b|\btabular\b|\braw (data|numbers)\b|\blist (of|all|the)\b|^list\b/);
  const asChart = has(q, /\bchart\b|\bgraph\b|\bvisuali[sz]e\b|\bplot\b/);
  const view: View | undefined = asChart ? 'chart' : asTable ? 'table' : undefined;
  if (last && view && q.split(/\s+/).length <= 6 && !has(q, /ticket|sla|csat|mttr|solved|volume|categor|hours|intent/)) {
    const intent = last.intent === 'tickets' && view === 'chart' ? 'tickets-by-group' : last.intent;
    return { intent, view, page: 1, reuse: true };
  }
  const pick = (intent: Intent) => ({ intent, view, page: 1 });

  if (has(q, /^(hi|hello|hey|thanks|thank you)\b/)) return pick('greeting');

  const tickets = has(q, /\btickets?\b|\brequests? list\b|\bqueue\b/);
  if (has(q, /no owner|unassigned|nobody|not assigned|without (an )?(owner|assignee)/)) return pick('tickets-unowned');
  if (has(q, /breach|past sla|overdue|missed sla|late tickets/) && (tickets || has(q, /which|show|list/))) return pick('tickets-breached');
  if (tickets && (has(q, /\bby (team|group)\b|per (team|group)/) || view === 'chart')) return pick('tickets-by-group');
  if (tickets && has(q, /urgent|priority|open|critical|p1/)) return pick('tickets');

  if (has(q, /\bsla\b|service level|on time/)) return pick('sla');
  if (has(q, /csat|esat|satisf|happy|rating|feedback|sentiment/)) return pick('csat');
  if (has(q, /mttr|time to resol|resolution time|how (long|fast)|faster|slower/)) return pick('mttr');
  if (has(q, /solved|deflect|automat|resolved by|solve rate|resolution rate|hand ?off|handed/)) return pick('solved');
  if (has(q, /categor|intent|top (issues|requests)|what (are|do) (people|employees) ask|breakdown/)) return pick('categories');
  if (has(q, /volume|how many|incoming|created|per day|daily/)) return pick('volume');
  if (has(q, /hours|saved|fte|capacity|value|roi|summar|how (is|are) (the|my) (crew|digits|team)|this week|overview|doing/)) return pick('summary');
  if (tickets) return pick('tickets');

  return pick('fallback');
}

/* ---------- Pieces ---------- */

const text = (md: string): Block => ({ kind: 'text', md });
const chart = (spec: ChartSpec, view?: View): Block => ({ kind: 'chart', chart: spec, view });

const slaLine: ChartSpec = {
  type: 'line', title: 'SLA met', subtitle: 'Resolution SLA, daily, last 14 days', unit: '%', x: DAYS,
  series: [{ id: 'sla', label: 'SLA met', values: TREND.sla }], target: { value: SLA.target, label: `Target ${SLA.target}%` }, domain: [85, 100],
};
const solvedLine: ChartSpec = {
  type: 'line', title: 'Solved by Digits', subtitle: 'Share of requests solved with no Human, daily', unit: '%', x: DAYS,
  series: [{ id: 'solved', label: 'Solved by Digits', values: TREND.solved }], target: { value: S.target, label: `Target ${S.target}%` }, domain: [30, 60],
};
const csatLine: ChartSpec = {
  type: 'line', title: 'CSAT', subtitle: 'Share of positive ratings, daily', unit: '%', x: DAYS,
  series: [{ id: 'csat', label: 'CSAT', values: TREND.csat }], domain: [60, 90],
};
const mttrLine: ChartSpec = {
  type: 'line', title: 'Mean time to resolve', subtitle: 'Hours, daily, all tickets, Digits and Humans', unit: 'hrs', x: DAYS,
  series: [
    { id: 'all', label: 'All tickets', values: MTTR_ALL },
    { id: 'digits', label: 'Digits', values: TREND.mttrDigits },
    { id: 'humans', label: 'Humans', values: TREND.mttrHumans },
  ],
  domain: [0, 10],
};
const volumeColumns: ChartSpec = {
  type: 'column', title: 'Tickets created', subtitle: 'All channels, per day', unit: 'count', x: DAYS,
  series: [{ id: 'volume', label: 'Tickets', values: TREND.volume }],
};
const groupBars = (rows = URGENT_BY_GROUP): ChartSpec => ({
  type: 'bar', title: 'Open urgent tickets by group', subtitle: `${fmt(URGENT_TOTAL)} tickets, all workspaces`, unit: 'count', rows,
});

/* ---------- Answers ---------- */

function ticketsAnswer(page: number): Reply {
  const basis = 'Tickets · Status is Open · Priority is Urgent · All workspaces · as of 2:14 PM';
  const followups = ['Group these by team', 'Which tickets handed to a Human are past SLA?', 'Which ones have no owner?'];
  if (page > 1) {
    const from = (page - 1) * PAGE;
    const rows = URGENT.slice(from, from + PAGE);
    return {
      intent: 'tickets', basis, followups: ['Next 10', ...followups.slice(0, 2)],
      steps: [`Fetching rows ${from + 1} to ${from + rows.length} of ${fmt(URGENT_TOTAL)}`],
      blocks: [
        text(`Here are tickets **${from + 1} to ${from + rows.length}** of ${fmt(URGENT_TOTAL)}, newest first.`),
        { kind: 'tickets', title: 'Open urgent priority tickets', rows, total: URGENT_TOTAL, pageSize: PAGE },
        text(`Say **next** for the following ${PAGE}, or ask me to narrow the list down.`),
      ],
    };
  }
  return {
    intent: 'tickets', basis, followups,
    steps: ['Reading your question', 'Querying tickets · Status is Open, Priority is Urgent', `Found ${fmt(URGENT_TOTAL)} tickets across 3 workspaces`, 'Preparing a table of the newest'],
    blocks: [
      text(`There are **${fmt(URGENT_TOTAL)} open tickets with Urgent priority** across all workspaces. Here are the newest ${PAGE}.`),
      { kind: 'tickets', title: 'Open urgent priority tickets', rows: URGENT.slice(0, 30), total: URGENT_TOTAL, pageSize: PAGE },
      text([
        'A few things stand out:',
        `- **${fmt(URGENT_FACTS.unassigned)} of ${fmt(URGENT_TOTAL)}** have no assignee.`,
        `- **${fmt(URGENT_FACTS.breached)}** are already past their resolution SLA.`,
        `- **${fmt(URGENT_FACTS.twilio)}** are Twilio carrier maintenance notices. They arrive automatically and are likely not urgent.`,
      ].join('\n')),
      {
        kind: 'callout', tone: 'info',
        md: `Downgrading the Twilio notices to Low would cut this list by **${Math.round((URGENT_FACTS.twilio / URGENT_TOTAL) * 100)}%** and leave ${fmt(URGENT_TOTAL - URGENT_FACTS.twilio)} tickets that need a person.`,
        action: { label: 'Show the rest by team', prompt: 'Show urgent tickets by team' },
      },
    ],
  };
}

function byGroupAnswer(): Reply {
  const top = URGENT_BY_GROUP[0]!;
  return {
    intent: 'tickets-by-group',
    basis: 'Tickets · Status is Open · Priority is Urgent · All workspaces · grouped by Group',
    steps: ['Reading your question', 'Querying tickets · Status is Open, Priority is Urgent', 'Grouping by assigned group', 'Drawing a ranked bar chart'],
    followups: ['Show the tickets as a table', 'Which tickets handed to a Human are past SLA?', 'How is SLA trending?'],
    blocks: [
      text(`**${top.label}** holds the most open urgent tickets: **${fmt(top.value)} of ${fmt(URGENT_TOTAL)}**, almost all of them Twilio maintenance notices.`),
      chart(groupBars()),
      text(`Leave ${top.label} aside and **${URGENT_BY_GROUP[1]!.label}** is next with **${URGENT_BY_GROUP[1]!.value}**. The other groups hold about ${URGENT_BY_GROUP[2]!.value} each.`),
    ],
  };
}

function breachedAnswer(view?: View): Reply {
  return {
    intent: 'tickets-breached',
    basis: 'Tickets handed to a Human · past resolution SLA · as of 2:14 PM',
    steps: ['Reading your question', 'Querying tickets handed to a Human', 'Filtering to past resolution SLA', 'Found 10 tickets'],
    followups: ['Which ones have no owner?', 'Show these by group', 'How is SLA trending?'],
    blocks: view === 'chart'
      ? [text('**10 tickets** are past SLA. By group:'), chart({ type: 'bar', title: 'Past SLA by group', subtitle: '10 tickets handed to a Human', unit: 'count', rows: BREACH_BY_GROUP })]
      : [
          text('**10 tickets** handed to a Human are past their resolution SLA. The oldest is a day overdue.'),
          { kind: 'tickets', title: 'Past SLA', rows: BREACHED, total: BREACHED.length, pageSize: PAGE },
          { kind: 'callout', tone: 'warning', md: '**4 of them have no owner**, and 2 of those are in Network. Assigning them is the quickest way to stop the SLA rate falling further.', action: { label: 'Show the 4 with no owner', prompt: 'Which tickets have no owner?' } },
        ],
  };
}

function unownedAnswer(): Reply {
  const rows = BREACHED.filter((t) => t.assignee === 'Unassigned');
  return {
    intent: 'tickets-unowned',
    basis: 'Tickets handed to a Human · past resolution SLA · Assignee is empty',
    steps: ['Reading your question', 'Querying tickets past SLA', 'Filtering to Assignee is empty'],
    followups: ['How is SLA trending?', 'Show all open urgent tickets', 'Which groups breach SLA most?'],
    blocks: [
      text(`**${rows.length} tickets** past SLA have no owner. Two are in Network, one in Identity and access, one in Hardware.`),
      { kind: 'tickets', title: 'Past SLA, no owner', rows, total: rows.length, pageSize: PAGE },
      text('The VPN ticket from the Bangalore office has been waiting longest, at **2 days**. It affects a whole site, so it is the one to pick up first.'),
    ],
  };
}

function slaAnswer(view?: View): Reply {
  return {
    intent: 'sla',
    basis: 'Resolution SLA · all tickets · 24 Oct to 6 Nov · target from your SLA policy',
    steps: ['Reading your question', 'Querying SLA outcomes · last 14 days', `Comparing with your ${SLA.target}% target`, 'Breaking misses down by group'],
    followups: ['Show the 10 tickets past SLA', 'Which ones have no owner?', 'How fast do Digits resolve?'],
    blocks: [
      text(`**SLA met is ${pct(SLA.now)}** this week, down **${diff(SLA.now, SLA.before)} pts** on the week before and **${Math.round(SLA.target - SLA.now)} pts under** your ${SLA.target}% target. It has slipped a little over the last two weeks.`),
      { kind: 'metrics', items: [
        card('sla'),
        { label: 'Past SLA now', value: '10', foot: 'all handed to a Human' },
        { label: 'No owner', value: '4', foot: 'of the 10 past SLA' },
      ] },
      chart(slaLine, view),
      text('Every miss this week sits with tickets **handed to a Human**. Tickets the Digits kept met SLA every time. By group:'),
      chart({ type: 'bar', title: 'Past SLA by group', subtitle: '10 tickets handed to a Human', unit: 'count', rows: BREACH_BY_GROUP }, view),
      { kind: 'callout', tone: 'warning', md: '**Network** has 4 of the 10, and 2 of those have no owner. A rule that assigns unowned Network tickets after 1 hour would have caught both.', action: { label: 'Show the 10 tickets', prompt: 'Show tickets past SLA' } },
    ],
  };
}

function solvedAnswer(view?: View): Reply {
  const blocks: Block[] = [
    text(`Digits solved **${pct(S.now)} of requests** this week (**${fmt(S.count)} of ${fmt(WEEK.requests)}**), with no Human involved. That is still above your ${S.target}% target, but down **${diff(S.now, S.before)} pts** on the week before.`),
  ];
  if (view !== 'chart') blocks.push({ kind: 'metrics', items: [
    card('solved'),
    { label: 'Handed to a Human', value: fmt(S.handedOff), foot: 'requests this week' },
    { label: 'Target', value: `${S.target}%`, foot: 'set in Value' },
  ] });
  blocks.push(
    chart(solvedLine, view),
    text('Most of the drop comes from two intents. **Software install** was moved from Auto to Suggest on 31 Oct, and **VPN access** has no SOP, so both now go to a Human:'),
    chart({ type: 'bar', title: `Where the ${fmt(S.handedOff)} handoffs went`, subtitle: 'Requests the Digits did not solve, by intent', unit: 'count', rows: HANDOFFS }, view),
    { kind: 'callout', tone: 'info', md: 'Automation Architect has **3 intents ready to move from Suggest to Auto**, Software install among them. Humans approved 96% of its suggestions.', action: { label: 'What else needs attention?', prompt: 'Summarise this week' } },
  );
  return {
    intent: 'solved',
    basis: 'Requests handled by Digits · 31 Oct to 6 Nov · compared with the 7 days before',
    steps: ['Reading your question', 'Querying requests the Digits handled', 'Comparing with the 7 days before', 'Finding which intents were handed off'],
    followups: ['Why is VPN access handed off?', 'How is CSAT for Digits?', 'Show it as a table'],
    blocks,
  };
}

function csatAnswer(view?: View): Reply {
  return {
    intent: 'csat',
    basis: `CSAT survey · ${CSAT.responses} responses · 31 Oct to 6 Nov`,
    steps: ['Reading your question', 'Querying CSAT responses · last 14 days', 'Splitting by who resolved the ticket'],
    followups: ['How fast do Digits resolve?', 'What are people asking for most?', 'Summarise this week'],
    blocks: [
      text(`**CSAT is ${pct(CSAT.now)}** this week, up **${diff(CSAT.now, CSAT.before)} pts**, from ${CSAT.responses} responses. It has edged up over the last two weeks.`),
      chart(csatLine, view),
      text('Requests the Digits resolved rate higher than those that went to a Human:'),
      chart({ type: 'bar', title: 'CSAT by who resolved it', subtitle: 'Share of positive ratings', unit: '%', rows: CSAT_BY_WORKER }, view),
      text('> "Got my Salesforce access in two minutes, did not even have to wait for IT." Sales, 4 Nov\n\n> "Took two days to get someone to look at the VPN." Bangalore office, 5 Nov\n\nWith 24 responses the split is a signal, not a verdict. Treat a gap under 5 pts as noise.'),
    ],
  };
}

function mttrAnswer(view?: View): Reply {
  return {
    intent: 'mttr',
    basis: 'Resolved tickets · mean time from created to resolved · 24 Oct to 6 Nov',
    steps: ['Reading your question', 'Querying resolution times', 'Splitting Digits from Humans', 'Comparing by category'],
    followups: ['How is SLA trending?', 'Which intents are handed off?', 'Show it as a table'],
    blocks: [
      text(`**MTTR is ${MTTR.now} hrs** across all tickets this week, up **${diff(MTTR.now, MTTR.before)} hrs** on the week before. That is because more requests went to a Human: Digits got faster, at **${MTTR.digits} hrs** (down ${diff(MTTR.digits, MTTR.digitsBefore)} hrs), while Humans take **${MTTR.humans} hrs**, about 3.5 times as long.`),
      chart(mttrLine, view),
      text('The gap is widest on **Access requests**, where Digits apply the access policy directly instead of waiting on an approver:'),
      chart({ type: 'column', title: 'Time to resolve by category', subtitle: 'Mean hours, this week', unit: 'hrs', x: MTTR_BY_CATEGORY.x, series: [
        { id: 'digits', label: 'Digits', values: MTTR_BY_CATEGORY.digits },
        { id: 'humans', label: 'Humans', values: MTTR_BY_CATEGORY.humans },
      ] }, view),
    ],
  };
}

function volumeAnswer(view?: View): Reply {
  const week = TREND.volume.slice(-7).reduce((a, b) => a + b, 0);
  return {
    intent: 'volume',
    basis: 'Tickets created · all channels · 24 Oct to 6 Nov',
    steps: ['Reading your question', 'Counting tickets created per day', 'Comparing weekdays with the weekend'],
    followups: ['What are people asking for most?', 'How many did Digits solve?', 'Show it as a table'],
    blocks: [
      text(`**${fmt(week)} tickets** were created in the last 7 days, about **${Math.round(week / 7)} a day**. Tuesday 3 Nov was the busiest day, with 80.`),
      chart(volumeColumns, view),
      text('The weekend of 31 Oct and 1 Nov was quiet, as usual. Volume has held steady since, with no spike to explain.'),
    ],
  };
}

function categoriesAnswer(view?: View): Reply {
  return {
    intent: 'categories',
    basis: 'Requests · grouped by intent · 31 Oct to 6 Nov',
    steps: ['Reading your question', 'Grouping requests by intent', 'Ranking by volume'],
    followups: ['Which intents are handed off?', 'How fast is each one resolved?', 'Show it as a table'],
    blocks: [
      text('**Software install** is the most common request this week, at **118** (24%). Access requests and password resets follow.'),
      chart({ type: 'bar', title: 'Requests by intent', subtitle: `${fmt(WEEK.requests)} requests, last 7 days`, unit: 'count', rows: CATEGORIES }, view),
      text('The top three make up **about 65%** of all requests, and all three can run in Auto. Software install is the only one that does not today.'),
    ],
  };
}

function summaryAnswer(view?: View): Reply {
  const blocks: Block[] = [
    text('Here is how the crew did in the **last 7 days**.'),
    { kind: 'metrics', items: [
      ...METRICS.map((m) => card(m.id)),
    ] },
  ];
  if (view === 'chart') {
    blocks.push(chart({ type: 'column', title: 'Hours given back', subtitle: 'By the Digits, per day', unit: 'hrs', x: DAYS.slice(-7), series: [{ id: 'hours', label: 'Hours', values: TREND.hours.slice(-7) }] }, view));
  }
  blocks.push(
    text([
      `The Digits created **${HRS.total} hrs** of capacity, the equivalent of **${HRS.fte} FTEs**: ${HRS.solo} hrs from the ${fmt(S.count)} requests they solved on their own, and ${HRS.assist} hrs from helping Humans with the other ${fmt(S.handedOff)}.`,
      '',
      '- **Working:** people are happier (CSAT up) and Digits resolve about 3.5 times faster than Humans.',
      '- **Slipping:** fewer requests are solved without a Human, mostly because Software install went back to Suggest. That also pushed MTTR up.',
      '- **At risk:** 10 tickets handed to a Human are past SLA, and 4 have no owner.',
    ].join('\n')),
    { kind: 'callout', tone: 'info', md: `The one step with the most payoff: move the **3 intents** Automation Architect flagged to Auto, worth about **${intents.hours} hrs a week**. All ${IMPROVE.length} of its suggestions together add about **${IMPROVE_HOURS} hrs a week**.`, action: { label: 'Why did Solved by Digits drop?', prompt: 'Why did Solved by Digits drop?' } },
  );
  return {
    intent: 'summary',
    basis: 'All workers · 31 Oct to 6 Nov · compared with the 7 days before',
    steps: ['Reading your question', 'Pulling this week’s metrics', 'Comparing with the 7 days before', 'Picking what matters most'],
    followups: ['Why did Solved by Digits drop?', 'Show the 10 tickets past SLA', 'Show hours given back as a chart'],
    blocks,
  };
}

const SUGGEST = ['Show me open urgent priority tickets', 'How is SLA trending this week?', 'Why did Solved by Digits drop?', 'Compare MTTR for Digits and Humans'];

function greetingAnswer(): Reply {
  return {
    intent: 'greeting', basis: '', steps: [], followups: SUGGEST.slice(0, 3),
    blocks: [text('Hi Tinoop. I can answer questions about your tickets, SLA, CSAT, resolution times and what the Digits did this week. What would you like to look at?')],
  };
}

function fallbackAnswer(question: string): Reply {
  return {
    intent: 'fallback', basis: '', steps: ['Reading your question', 'Looking for a matching metric'], followups: SUGGEST,
    blocks: [text(
      `I am not sure which data answers "${question.trim()}". I work from tickets, SLA, CSAT, resolution times and what the Digits handled. Could you say which of those you mean, or try one of these?`,
    )],
  };
}

/** The whole reply for one question. Pure: the same question and context always give the same answer. */
export function answer(question: string, ctx: Context): Reply {
  const { view, reuse } = classify(question, ctx);
  const reply = route(question, ctx);
  /* "As a table" or "as a chart" reuses the last answer's data, so the model says so instead of querying again. */
  return reuse && view ? { ...reply, steps: ['Reusing the data from the last answer', `Redrawing it as a ${view}`] } : reply;
}

function route(question: string, ctx: Context): Reply {
  const { intent, view, page } = classify(question, ctx);
  switch (intent) {
    case 'tickets': return ticketsAnswer(page);
    case 'tickets-by-group': return view === 'table' ? ticketsAnswer(1) : byGroupAnswer();
    case 'tickets-breached': return breachedAnswer(view);
    case 'tickets-unowned': return unownedAnswer();
    case 'sla': return slaAnswer(view);
    case 'solved': return solvedAnswer(view);
    case 'csat': return csatAnswer(view);
    case 'mttr': return mttrAnswer(view);
    case 'volume': return volumeAnswer(view);
    case 'categories': return categoriesAnswer(view);
    case 'summary': return summaryAnswer(view);
    case 'greeting': return greetingAnswer();
    default: return fallbackAnswer(question);
  }
}

/** The page the next "next" continues from. */
export function pageOf(question: string, ctx: Context): number {
  return classify(question, ctx).page;
}

/** Plain text of a reply, for Copy. */
export function replyText(reply: Reply): string {
  return reply.blocks
    .map((b) => {
      if (b.kind === 'text' || b.kind === 'callout') return b.md.replace(/\*\*/g, '');
      if (b.kind === 'metrics') return b.items.map((m) => `${m.label}: ${m.value}`).join('\n');
      if (b.kind === 'tickets') return `${b.title} (${b.total})\n${b.rows.slice(0, b.pageSize).map((r) => `#${r.id}  ${r.subject}  ${r.assignee}  ${r.slaText}`).join('\n')}`;
      return `[${b.kind === 'heatmap' ? b.title : b.chart.title}]`;
    })
    .join('\n\n');
}

export const STARTERS = SUGGEST;
