/* The AI Assistant search. It reads a query the way a person types it ("How are tickets performing this month?", "billing",
   "Omar Diallo", "open urgent tickets"), finds what matches across tickets, workflows, agents, topics and insights, and, when
   there are enough tickets to say something, computes an AI Overview from them. Every number in the overview is counted from
   TICKETS here, so the summary, the chart and the list always agree.
   windowReply() answers the same kind of question inside a chat, as blocks the Conversation thread already knows how to draw. */
import { answer } from '../overview-ai/ask/engine';
import type { Block, ChartSpec, Context, Reply, TicketRow, View } from '../overview-ai/ask/types';
import {
  AGENTS, AS_OF, DAYS, TICKETS, TOPICS, TOPIC_WORDS, WINDOW, WORKFLOWS, axisLabel, isOpen, longLabel,
  type Priority, type SearchTicket, type Topic, type Workflow,
} from './searchData';

const fmt = (n: number) => n.toLocaleString('en-US');
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = (q: string, w: string) => new RegExp(`(^|[^a-z0-9])${escapeRe(w)}($|[^a-z0-9])`).test(q);

/* ---------- Reading the query ---------- */

export type Parsed = {
  raw: string;
  /** 7, 14 or 30 when the query names a period, else null. The overview then uses the last 30 days. */
  period: number | null;
  /** The query asks how things are going, not for a record: "how are", "performing", "trend", "this month". */
  analytic: boolean;
  topics: Topic[];
  agents: string[];
  status: 'open' | 'resolved' | null;
  priority: Priority | null;
  escalated: boolean;
  id: string | null;
  /** Words left once the filters and the filler are taken out. Tickets must contain every one of them. */
  words: string[];
};

const STOP = new Set([
  'a', 'about', 'all', 'an', 'and', 'any', 'are', 'been', 'by', 'can', 'do', 'does', 'doing', 'far', 'for', 'from', 'give', 'going',
  'has', 'have', 'how', 'in', 'is', 'it', 'its', 'last', 'list', 'many', 'me', 'month', 'much', 'my', 'of', 'on', 'or', 'our', 'over',
  'past', 'perform', 'performing', 'performance', 'please', 'raised', 'created', 'show', 'so', 'tell', 'the', 'their', 'there', 'these',
  'this', 'those', 'ticket', 'tickets', 'to', 'trend', 'trending', 'trends', 'us', 'volume', 'was', 'week', 'were', 'what', 'whats',
  'which', 'who', 'with', 'you', 'days', 'day', 'overview', 'summary', 'summarise', 'summarize', 'health', 'healthy', 'status', 'today',
  'priority', 'agent', 'agents', 'assigned', 'handled', 'handling', 'look', 'looking', 'like', 'up', 'down', 'now', 'currently', 'lately',
  'recent', 'recently', 'new', 'number', 'count', 'still', 'getting', 'get', 'we', 'i', 'topic', 'topics', 'quarter', 'year', 'compared',
]);

const ANALYTIC = /\b(how (are|is|have|has|many|much)|perform\w*|trend\w*|doing|going|volume|health\w*|overview|summar\w*|this (month|week)|last \d+ days|past (month|week)|month|week)\b/;

export function parse(raw: string): Parsed {
  let q = ` ${raw.toLowerCase().replace(/[“”"?!.,;:()]/g, ' ').replace(/\s+/g, ' ')} `;
  const take = (re: RegExp) => { const hit = re.test(q); if (hit) q = q.replace(re, ' '); return hit; };

  let period: number | null = null;
  if (take(/\b(this week|last week|past week|last 7 days|past 7 days|7 days)\b/g)) period = 7;
  else if (take(/\b(last 14 days|past 14 days|two weeks|2 weeks|fortnight)\b/g)) period = 14;
  else if (take(/\b(this month|last month|past month|last 30 days|past 30 days|30 days)\b/g)) period = 30;
  const analytic = period !== null || ANALYTIC.test(raw.toLowerCase());

  const id = q.match(/\b#?fs-?(\d{1,4})\b/)?.[1];
  if (id) take(/\b#?fs-?\d{1,4}\b/g);

  /* Topics: their own name, or a word people use for them. Longer phrases first, so "sign in" wins over "sign". */
  const topics: Topic[] = [];
  for (const topic of TOPICS) {
    const names = [topic.toLowerCase(), ...topic.toLowerCase().split(/ & | /).filter((w) => w.length > 3), ...TOPIC_WORDS[topic]]
      .sort((a, b) => b.length - a.length);
    for (const n of names) {
      if (word(q, n)) { if (!topics.includes(topic)) topics.push(topic); q = q.replace(new RegExp(`(^|[^a-z0-9])${escapeRe(n)}(?=$|[^a-z0-9])`, 'g'), '$1 '); }
    }
  }

  const agents = AGENTS.filter((a) => a.toLowerCase().split(' ').some((part) => word(q, part)));
  for (const a of agents) for (const part of a.toLowerCase().split(' ')) q = q.replace(new RegExp(`\\b${part}\\b`, 'g'), ' ');

  const status = take(/\b(still open|open|unresolved|outstanding|backlog|in progress|pending)\b/g) ? 'open'
    : take(/\b(resolved|closed|done|fixed)\b/g) ? 'resolved' : null;
  const priority: Priority | null = take(/\burgent\b/g) ? 'Urgent'
    : take(/\bhigh priority\b/g) ? 'High' : take(/\bmedium priority\b/g) ? 'Medium' : take(/\blow priority\b/g) ? 'Low' : null;
  const escalated = take(/\bescalat\w*\b/g);

  const words = q.split(/[^a-z0-9&'-]+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
  return { raw, period, analytic, topics, agents, status, priority, escalated, id: id ? `FS-${Number(id)}` : null, words };
}

const hasFilter = (p: Parsed) => p.topics.length > 0 || p.agents.length > 0 || p.status !== null || p.priority !== null || p.escalated || p.id !== null || p.words.length > 0;

function matches(t: SearchTicket, p: Parsed): boolean {
  if (p.id && t.id !== p.id) return false;
  if (p.topics.length && !p.topics.includes(t.topic)) return false;
  if (p.agents.length && !p.agents.includes(t.agent)) return false;
  if (p.status === 'open' && !isOpen(t)) return false;
  if (p.status === 'resolved' && isOpen(t)) return false;
  if (p.priority && t.priority !== p.priority) return false;
  if (p.escalated && !t.escalated) return false;
  if (p.words.length) {
    const hay = `${t.subject} ${t.requester} ${t.topic} ${t.type}`.toLowerCase();
    if (!p.words.every((w) => hay.includes(w))) return false;
  }
  return true;
}

/* ---------- Counting ---------- */

const inDays = (t: SearchTicket, from: number, to: number) => t.day >= from && t.day <= to;
const pctChange = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : null);

export type Band = 'healthy' | 'at risk' | 'critical';

export type WindowStats = {
  days: number;
  start: number;
  /** Tickets raised in the window, newest first, and in the same number of days before it. */
  now: SearchTicket[];
  before: SearchTicket[];
  change: number | null;
  open: SearchTicket[];
  oldestOpenDays: number;
  perDay: number[];
  labels: string[];
  health: number;
  band: Band;
  /** The points health lost, and why. */
  penalties: { label: string; points: number }[];
  topicRows: { topic: Topic; now: number; before: number; change: number | null }[];
  agentRows: { agent: string; now: number; open: number }[];
};

export function windowStats(p: Parsed): WindowStats {
  const days = Math.min(p.period ?? WINDOW, WINDOW);
  const start = DAYS - days;
  const set = TICKETS.filter((t) => matches(t, p));
  const now = set.filter((t) => inDays(t, start, DAYS - 1)).sort((a, b) => a.hoursAgo - b.hoursAgo);
  const before = set.filter((t) => inDays(t, start - days, start - 1));
  const open = now.filter(isOpen);
  const oldestOpenDays = open.length ? Math.floor(Math.max(...open.map((t) => t.hoursAgo)) / 24) : 0;
  const perDay = Array.from({ length: days }, (_, i) => now.filter((t) => t.day === start + i).length);
  const change = pctChange(now.length, before.length);

  /* Health starts at 100 and loses points for growth, for the share still open, and for how long the oldest has waited. */
  const growth = Math.min(30, Math.max(0, (change ?? 0) / 10));
  const openShare = now.length ? (open.length / now.length) * 60 : 0;
  const waiting = Math.min(15, oldestOpenDays / 2);
  const health = Math.max(0, Math.round(100 - growth - openShare - waiting));
  const band: Band = health >= 70 ? 'healthy' : health >= 50 ? 'at risk' : 'critical';
  const penalties = [
    { label: change !== null && change > 0 ? `Volume is up ${change}% on the ${days} days before` : 'Volume is not growing', points: Math.round(growth) },
    { label: `${now.length ? Math.round((open.length / now.length) * 100) : 0}% of tickets raised are still open`, points: Math.round(openShare) },
    { label: open.length ? `The oldest open ticket has waited ${oldestOpenDays} days` : 'Nothing is waiting', points: Math.round(waiting) },
  ];

  const topicRows = TOPICS.map((topic) => {
    const n = now.filter((t) => t.topic === topic).length;
    const b = before.filter((t) => t.topic === topic).length;
    return { topic, now: n, before: b, change: pctChange(n, b) };
  }).filter((r) => r.now > 0).sort((a, b) => b.now - a.now);
  const agentRows = AGENTS.map((agent) => ({ agent, now: now.filter((t) => t.agent === agent).length, open: open.filter((t) => t.agent === agent).length }))
    .filter((r) => r.now > 0).sort((a, b) => b.now - a.now);

  return { days, start, now, before, change, open, oldestOpenDays, perDay, labels: perDay.map((_, i) => axisLabel(start + i)), health, band, penalties, topicRows, agentRows };
}

/* ---------- Words ---------- */

const periodText = (days: number) => `the last ${days} days`;
const changeText = (s: WindowStats) => (s.change === null ? `none were raised in the ${s.days} days before`
  : s.change === 0 ? `level with the ${s.days} days before`
  : `${s.change > 0 ? 'up' : 'down'} ${fmt(Math.abs(s.change))}% on the ${s.days} days before`);
const trendText = (change: number | null) => (change === null ? 'all of it new this period' : `${change >= 0 ? 'up' : 'down'} ${fmt(Math.abs(change))}% on last period`);

/** "Billing & Payments tickets", "Omar Diallo's tickets", or just "tickets". */
function setName(p: Parsed): string {
  const bits: string[] = [];
  if (p.status === 'open') bits.push('open');
  if (p.status === 'resolved') bits.push('resolved');
  if (p.priority) bits.push(p.priority);
  if (p.escalated) bits.push('escalated');
  if (p.topics.length === 1) bits.push(p.topics[0]!);
  const base = `${bits.join(' ')}${bits.length ? ' ' : ''}tickets`;
  return p.agents.length === 1 ? `${base} for ${p.agents[0]}` : base;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** The overview's one paragraph: the count and its change, what is still open, health, and what is driving it. */
export function summaryMd(p: Parsed, s: WindowStats): string {
  const n = s.now.length;
  const name = setName(p);
  const lead = `**${fmt(n)} ${n === 1 ? name.replace(/tickets/, 'ticket') : name}** in ${periodText(s.days)}, ${changeText(s)}`;
  const open = p.status === 'open' ? '' : s.open.length ? `, and **${fmt(s.open.length)} ${plural(s.open.length, 'is', 'are')} still open**` : ', and none are still open';
  const health = s.open.length
    ? `Health is **${s.health}** (${s.band}), and the oldest open one has waited ${s.oldestOpenDays} ${plural(s.oldestOpenDays, 'day', 'days')}.`
    : `Health is **${s.health}** (${s.band}).`;
  let driver = '';
  const top = s.topicRows[0];
  if (s.topicRows.length > 1 && top) {
    driver = ` ${top.topic} is absorbing ${Math.round((top.now / n) * 100)}% of it, ${trendText(top.change)}.`;
  } else if (s.agentRows.length > 1 && p.agents.length !== 1) {
    const a = s.agentRows[0]!;
    driver = ` ${a.agent} is handling ${Math.round((a.now / n) * 100)}% of them.`;
  }
  return `${lead}${open}. ${health}${driver}`;
}

export function basisText(p: Parsed, s: WindowStats): string {
  return `Based on ${longLabel(s.start)} – ${longLabel(DAYS - 1)} · vs the ${s.days} days before · ${fmt(s.now.length)} ${plural(s.now.length, 'ticket', 'tickets')}`
    + (hasFilter(p) ? ` · ${setName(p).replace(/ ?tickets ?/, ' ').trim() || 'filtered'}` : '');
}

export const chartTitle = (p: Parsed, s: WindowStats) => `${setName(p).replace(/^t/, 'T')} raised per day · ${periodText(s.days)}`;

/* ---------- Search ---------- */

export type AgentHit = { name: string; tickets: number; open: number };
export type TopicHit = { topic: Topic; tickets: number; change: number | null };
export type Insight = { id: string; title: string; detail: string; tone: 'danger' | 'warning' | 'info' };
export type Overview = { parsed: Parsed; stats: WindowStats; md: string; basis: string; title: string };

export type SearchResult = {
  query: string;
  parsed: Parsed;
  overview: Overview | null;
  tickets: SearchTicket[];
  /** "Raised in this window" when the query asks about a period, else "Matching tickets". */
  ticketsTitle: string;
  workflows: Workflow[];
  agents: AgentHit[];
  topics: TopicHit[];
  insights: Insight[];
};

function insightsFor(p: Parsed, s: WindowStats): Insight[] {
  if (!p.topics.length && !p.agents.length) return [];
  const out: Insight[] = [];
  const name = setName(p);
  if (s.change !== null && s.change >= 50) {
    out.push({ id: 'growth', title: `${name.replace(/^t/, 'T')} are ${trendText(s.change)}`, detail: `${fmt(s.now.length)} in ${periodText(s.days)} against ${fmt(s.before.length)} before`, tone: s.change >= 150 ? 'danger' : 'warning' });
  }
  if (s.open.length) {
    out.push({ id: 'open', title: `${fmt(s.open.length)} ${name} still open`, detail: `The oldest has waited ${s.oldestOpenDays} days · ${fmt(s.open.filter((t) => t.escalated).length)} escalated`, tone: s.oldestOpenDays >= 14 ? 'danger' : 'info' });
  }
  const top = s.agentRows[0];
  if (top && p.agents.length !== 1 && s.agentRows.length > 1) {
    out.push({ id: 'load', title: `${top.agent} carries the most of them`, detail: `${fmt(top.now)} raised, ${fmt(top.open)} still open`, tone: 'info' });
  }
  return out;
}

export function search(query: string): SearchResult {
  const p = parse(query);
  const filtered = hasFilter(p);
  const empty: SearchResult = { query, parsed: p, overview: null, tickets: [], ticketsTitle: 'Matching tickets', workflows: [], agents: [], topics: [], insights: [] };
  if (!query.trim() || (!filtered && !p.analytic)) return empty;

  const stats = windowStats(p);
  const windowed = p.analytic || p.period !== null;
  const tickets = windowed ? stats.now : TICKETS.filter((t) => matches(t, p)).sort((a, b) => a.hoursAgo - b.hoursAgo);
  const overview = stats.now.length >= 3
    ? { parsed: p, stats, md: summaryMd(p, stats), basis: basisText(p, stats), title: chartTitle(p, stats) }
    : null;

  const workflows = WORKFLOWS.filter((w) => p.topics.includes(w.topic) || p.words.some((x) => `${w.name} ${w.detail}`.toLowerCase().includes(x)));
  const agents = p.agents.map((name) => ({ name, tickets: TICKETS.filter((t) => t.agent === name && inDays(t, stats.start, DAYS - 1)).length, open: TICKETS.filter((t) => t.agent === name && isOpen(t)).length }));
  const topics = p.topics.map((topic) => {
    const row = windowStats({ ...p, topics: [topic], agents: [], status: null, priority: null, escalated: false, words: [], id: null });
    return { topic, tickets: row.now.length, change: row.change };
  });

  return { query, parsed: p, overview, tickets, ticketsTitle: windowed ? 'Raised in this window' : 'Matching tickets', workflows, agents, topics, insights: insightsFor(p, stats) };
}

/** Things to try when the field is empty. */
export const SEARCH_STARTERS = [
  'How are tickets performing this month?',
  'Billing & Payments tickets this week',
  'Open urgent tickets',
  'Omar Diallo',
];

/* ---------- Relative time, shared by the list and the tables ---------- */

export function raisedAgo(hours: number): string {
  if (hours < 1) return 'less than an hour ago';
  if (hours < 24) { const h = Math.round(hours); return `about ${h} ${plural(h, 'hour', 'hours')} ago`; }
  const d = Math.floor(hours / 24);
  return d === 1 ? 'a day ago' : `${d} days ago`;
}
const short = (hours: number) => (hours < 1 ? `${Math.max(1, Math.round(hours * 60))}m` : hours < 24 ? `${Math.round(hours)}h` : `${Math.floor(hours / 24)}d`);

export function toRow(t: SearchTicket): TicketRow {
  const open = isOpen(t);
  const sla = !open ? 'ok' : t.hoursAgo > 72 ? 'breached' : t.hoursAgo > 48 ? 'due' : 'ok';
  const slaText = !open ? t.status : sla === 'breached' ? `Overdue ${short(t.hoursAgo - 72)}` : `Due in ${short(72 - t.hoursAgo)}`;
  return { id: t.id, subject: t.subject, type: t.type, group: t.topic, requester: t.requester, assignee: t.agent, age: short(t.hoursAgo), sla, slaText };
}

/* ---------- Replies for the chat ---------- */

const text = (md: string): Block => ({ kind: 'text', md });

function lineSpec(o: Overview): ChartSpec {
  const hi = Math.max(...o.stats.perDay, 1);
  const step = Math.max(5, Math.ceil(hi / 4 / 5) * 5);
  return {
    type: 'line', title: o.title, subtitle: `Tickets created per day, ${periodText(o.stats.days)}`, unit: 'count', x: o.stats.labels,
    series: [{ id: 'raised', label: 'Tickets raised', values: o.stats.perDay }], domain: [0, step * 4],
  };
}

const span = (o: Overview) => `${longLabel(o.stats.start)} to ${longLabel(DAYS - 1)}`;

function followupsFor(o: Overview): string[] {
  const out: string[] = [];
  if (o.stats.topicRows.length > 1) out.push('Which topics are growing fastest?');
  if (o.stats.open.length && o.parsed.status !== 'open') out.push(`Show the ${fmt(o.stats.open.length)} open tickets`);
  out.push(`Why is health ${o.stats.band}?`);
  return out;
}

/** The AI Overview as a chat answer: the same paragraph and chart the search showed, so the chat picks up where the search left off. */
export function overviewReply(o: Overview, view?: View): Reply {
  return {
    intent: 'window-overview',
    scope: o.parsed.raw,
    basis: `${o.basis} · as of ${AS_OF}`,
    steps: ['Reading your question', `Querying tickets · created ${span(o)}`, `Comparing with the ${o.stats.days} days before`, 'Scoring ticket health'],
    followups: followupsFor(o),
    blocks: [text(o.md), { kind: 'chart', chart: lineSpec(o), view }],
  };
}

function topicsReply(o: Overview, view?: View): Reply {
  const s = o.stats;
  const grown = s.topicRows.filter((r) => r.before >= 5 && r.change !== null).sort((a, b) => (b.change ?? 0) - (a.change ?? 0));
  const fast = grown[0] ?? s.topicRows[0]!;
  const second = grown[1];
  return {
    intent: 'window-topics',
    scope: o.parsed.raw,
    basis: `Tickets · created ${span(o)} · grouped by topic · vs the ${s.days} days before`,
    steps: ['Reading your question', `Grouping ${fmt(s.now.length)} tickets by topic`, `Comparing each with the ${s.days} days before`],
    followups: [`Show the ${fmt(s.open.length)} open tickets`, `Why is health ${s.band}?`, 'Show it as a table'],
    blocks: [
      text(`**${fast.topic}** grew fastest, from **${fmt(fast.before)} to ${fmt(fast.now)}** tickets (${trendText(fast.change)}).${second ? ` ${second.topic} is next, ${trendText(second.change)}.` : ''}`),
      { kind: 'chart', view, chart: {
        type: 'bar', title: 'Tickets by topic', subtitle: `${fmt(s.now.length)} tickets, ${periodText(s.days)}`, unit: 'count',
        rows: s.topicRows.map((r) => ({ label: r.topic, value: r.now, note: trendText(r.change) })),
      } },
      text(`Every topic grew, so this is a rise in volume across the board, not one queue. ${fast.topic} is the one to look at first: it has the biggest share and the steepest climb.`),
    ],
  };
}

function openReply(o: Overview): Reply {
  const s = o.stats;
  const rows = s.open.map(toRow);
  const escalated = s.open.filter((t) => t.escalated).length;
  const urgent = s.open.filter((t) => t.priority === 'Urgent').length;
  const oldest = [...s.open].sort((a, b) => b.hoursAgo - a.hoursAgo)[0];
  const blocks: Block[] = [
    text(`**${fmt(s.open.length)} ${setName(o.parsed).replace(/^open /, '')}** raised in ${periodText(s.days)} ${plural(s.open.length, 'is', 'are')} still open. **${fmt(escalated)}** ${plural(escalated, 'is', 'are')} escalated and **${fmt(urgent)}** ${plural(urgent, 'is', 'are')} Urgent.`),
    { kind: 'tickets', title: 'Still open', rows, total: rows.length, pageSize: 10 },
  ];
  if (oldest) {
    blocks.push({ kind: 'callout', tone: 'warning', md: `The oldest, **#${oldest.id}** (${oldest.subject}), has waited **${s.oldestOpenDays} days** with ${oldest.agent}. It is the one to pick up first.`, action: { label: `Why is health ${s.band}?`, prompt: `Why is health ${s.band}?` } });
  }
  return {
    intent: 'window-open',
    scope: o.parsed.raw,
    basis: `Tickets · created ${span(o)} · status is Open, In progress or Pending · as of ${AS_OF}`,
    steps: ['Reading your question', `Querying tickets created ${span(o)}`, 'Filtering to the ones still open', 'Sorting newest first'],
    followups: ['Which topics are growing fastest?', `Why is health ${s.band}?`],
    blocks,
  };
}

function healthReply(o: Overview): Reply {
  const s = o.stats;
  const lost = s.penalties.filter((x) => x.points > 0).sort((a, b) => b.points - a.points);
  return {
    intent: 'window-health',
    scope: o.parsed.raw,
    basis: `Health score · tickets created ${span(o)} · vs the ${s.days} days before`,
    steps: ['Reading your question', 'Recomputing the health score', 'Ranking what took points off'],
    followups: ['Which topics are growing fastest?', `Show the ${fmt(s.open.length)} open tickets`],
    blocks: [
      text(`Health is **${s.health}** out of 100, which is **${s.band}**${s.band === 'healthy' ? '' : ' (under 50 is critical, 50 to 69 is at risk)'}. It starts at 100 and loses points for three things:`),
      { kind: 'metrics', items: [
        { label: 'Health', value: String(s.health), foot: s.band, good: s.band === 'healthy' ? true : s.band === 'critical' ? false : null },
        { label: 'Volume change', value: s.change === null ? 'New' : `${s.change > 0 ? '+' : ''}${fmt(s.change)}%`, foot: `${fmt(s.now.length)} vs ${fmt(s.before.length)}` },
        { label: 'Still open', value: fmt(s.open.length), foot: `of ${fmt(s.now.length)} raised` },
        { label: 'Oldest open', value: `${s.oldestOpenDays} days`, foot: 'waiting' },
      ] },
      text(lost.map((x) => `- **${x.label}:** minus ${x.points}`).join('\n')),
      { kind: 'callout', tone: 'info', md: `Volume costs the most. Clearing the open tickets older than 7 days would add about **${Math.round(Math.min(15, s.oldestOpenDays / 2) - 3.5)} points** straight away, since the oldest would then be a week old.`, action: { label: 'Show the open tickets', prompt: `Show the ${fmt(s.open.length)} open tickets` } },
    ],
  };
}

/** The search's AI Overview for a query, or null if too few tickets match to say anything. */
export function overviewFor(query: string): Overview | null {
  return search(query).overview;
}

const WINDOW_INTENTS = new Set(['window-overview', 'window-topics', 'window-open', 'window-health']);

/**
 * Answers a chat question about tickets raised in a window, or returns null so the Overview's engine answers it instead.
 * A follow-up with no filters of its own ("Why is health critical?") keeps the scope of the question before it.
 */
export function windowReply(question: string, ctx: Context): Reply | null {
  const q = question.toLowerCase().trim();
  const fromWindow = !!ctx.last && WINDOW_INTENTS.has(ctx.last.intent);
  /* Questions the Overview's engine owns: SLA, CSAT, MTTR, the Digits, urgent queue, owners. */
  if (/\b(sla|csat|mttr|digits?|solved|no owner|unassigned|intents?|fte|capacity|hours given)\b/.test(q)) return null;

  const own = parse(question);
  const scoped = own.topics.length || own.agents.length || own.priority || own.escalated || own.id;
  const scope = scoped || !ctx.scope ? question : ctx.scope;
  const base = parse(scope);
  const p: Parsed = { ...base, period: own.period ?? base.period, status: null };
  const o = (() => { const s = windowStats(p); return s.now.length ? { parsed: p, stats: s, md: summaryMd(p, s), basis: basisText(p, s), title: chartTitle(p, s) } : null; })();
  if (!o) return null;

  const view: View | undefined = /\btable\b/.test(q) ? 'table' : /\b(chart|graph)\b/.test(q) ? 'chart' : undefined;
  if (fromWindow && view && q.split(/\s+/).length <= 6) {
    if (ctx.last!.intent === 'window-topics') return topicsReply(o, view);
    if (ctx.last!.intent === 'window-overview') return overviewReply(o, view);
  }
  if (fromWindow && /^(why|how come|what changed|explain|tell me more|more detail|go on|and\b)/.test(q)) return healthReply(o);
  if (/\bhealth\b|\bcritical\b|\bat risk\b/.test(q)) return healthReply(o);
  if (/\btopics?\b|growing|fastest|absorbing|driving|breakdown|where .* coming from/.test(q)) return topicsReply(o);
  if (/\b(still open|open tickets|the open|backlog|oldest|waiting|unresolved|outstanding)\b/.test(q) || (/\bopen\b/.test(q) && (fromWindow || /\btickets?\b/.test(q)))) return openReply(o);
  if (own.analytic && (/\btickets?\b/.test(q) || scoped)) return overviewReply(o);
  if (fromWindow && scoped) return overviewReply(o);
  return null;
}

/** The chat's answer: tickets in a window from the search engine, everything else from the Overview's engine. */
export function chatAnswer(question: string, ctx: Context): Reply {
  return windowReply(question, ctx) ?? answer(question, ctx);
}
