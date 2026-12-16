import { workerById, workerPath, type WorkerId } from '../../../../../lib/studio';
import { PERIOD_META, crewView, delta, fmtDuration, shapeFor, type EcoPeriod, type Scenario } from '../../../value/ecoData';
import type { Drill } from '../../../../../prototype/lib/economics/records';
import { designerFor, type DRow } from './designer';
import { fixesFor, jobUsage, perfSummary, valueSummary } from '../data';
import { midFte, predict, type Insight } from '../../../improve/logic';
import { WORKFLOW_INSIGHTS, finderOf, isArticle } from '../../../../../prototype/routes/discover/improve/workflows/data';
import { fteOf } from '../../../improve/fte';

/*
  What the live Overview shows, for one worker or for the whole crew. Nothing here makes a number of its own: every figure is read
  from the same modules Value, Monitor and Improve use (through ../data), or is a share of two of their figures. Freshworker is
  not measured by those pages yet, so it has its own small set of example numbers below.
*/

/** One of the three numbers a customer looks for first: how much came in, how much people solved themselves, how much got resolved. */
export type Kpi = { key: 'volume' | 'self' | 'resolution'; label: string; value: string; sub: string; change: string; down: boolean; series: number[]; /** Selecting the tile opens the items behind it. */ drill?: Drill; /** A two-part share drawn as a bar under the figure: the first part's percentage, and what each part is called. */ split?: { pct: number; first: string; second: string }; /** A second reading on the same card, for a wide card that tells one story with two figures. */ pair?: { value: string; change: string; down: boolean; sub: string }; wide?: boolean; /** What the figure is made of, shown inside the same tile: a share each (drawn as a bar), or a plain value each. */ parts?: { label: string; value: string; pct?: number; tone?: string }[]; /** The parts are plain figures here; "See details" opens them in a pop-up, as Capacity created does on Value. */ details?: boolean; /** With details: the total the pop-up opens with, since the card itself shows only one share. */ total?: string; /** Where "See details" sits: beside the title (default) or at the bottom of the card. */ detailsAt?: 'bottom'; /** Counts only and a plain link: Workplace Concierge's two cards. */ plain?: boolean; };
/** What a recommendation is about, shown as its own mark: the worker it switches on, or the app it touches. */
export type StepIcon = { kind: 'worker'; id: WorkerId } | { kind: 'figma' } | { kind: 'app'; name: string } | { kind: 'dew'; name: string };
export type Step = { id: string; title: string; why: string; fte: number; to: string; action: string; icon: StepIcon; /** Set when the step is an Improve fix: a worker's own Overview opens it in place instead of going to Improve. */ insight?: string; /** Shown in place of the gain when a card has something better to say, such as how many tickets it was seen in. */ note?: string };

/** Automation Architect's recommendations, the workflow insights from the designer's build, most time saved first. The Overview's three and the Recommendations page's list both come from here. */
/** Each recommendation gets an icon of its own, for what it is about: the Figma mark, a device, a wrench, a lock. */
export const AA_ICON: Record<string, StepIcon> = {
  figma: { kind: 'figma' },
  O14: { kind: 'dew', name: 'AllDevices' },
  O13: { kind: 'dew', name: 'Inventory' },
  O15: { kind: 'dew', name: 'SettingWrench' },
  O8: { kind: 'dew', name: 'Lock' },
  O16: { kind: 'dew', name: 'ContactAddOnboarding' },
  O17: { kind: 'dew', name: 'ContactRemoveOffboarding' },
  O18: { kind: 'dew', name: 'Unlock' },
  L1: { kind: 'dew', name: 'PasswordsKey' },
  L3: { kind: 'dew', name: 'Handshake' },
  L2: { kind: 'dew', name: 'Calendar' },
  K1: { kind: 'dew', name: 'AuthenticatorMobile' },
  K2: { kind: 'dew', name: 'GlobalInternet' },
  K3: { kind: 'dew', name: 'Article' },
};

/** The icon that says what an insight is about: a laptop, a lock, a calendar. Articles with none of their own get the article icon. */
export const insightIcon = (id: string): StepIcon => AA_ICON[id] ?? { kind: 'dew', name: 'Article' };

export function aaSteps(): Step[] {
  // Only the workflows Automation Architect found: the articles in the same list are Knowledge Curator's.
  return WORKFLOW_INSIGHTS.filter((insight) => finderOf(insight) === 'aa' && !isArticle(insight)).map((insight) => ({
    id: insight.id, title: insight.title, why: insight.short, fte: Math.round(((fteOf(insight)[0] + fteOf(insight)[1]) / 2) * 10) / 10,
    to: `/discover/agents/architect/improve?insight=${insight.id}`, action: 'Review fix', icon: AA_ICON[insight.id] ?? { kind: 'worker' as const, id: 'aa' as const },
  })).sort((a, b) => b.fte - a.fte);
}

export type Overview9 = {
  /** Where See all goes, when it is not the Improve page as a whole (Automation Architect opens its own list). */
  recoLink?: string;
  scope: 'worker' | 'crew';
  name: string;
  period: EcoPeriod;
  periodLabel: string;
  hours: number;
  hoursChange: string;
  hoursDown: boolean;
  /** The same figure for the period before, and what that period is called ("7 days before"). */
  prevHours: number;
  prevLabel: string;
  people: number;
  series: { label: string; value: number }[];
  kpis: Kpi[];
  who: { digitalPct: number; teamPct: number; digitalTime: string; teamTime: string; timeLabel: string; breakdown: { label: string; count: number }[]; teamShareChange: number; since: string; unit: string; sentence?: string };
  went: { cameIn: number; channels: { label: string; value: number }[]; ai: number; person: number; passedOver: number; helpedAlong: number };
  level: { today: number; goal: number; steps: Step[]; total: number };
  /** Wording that differs for a worker whose "work" is not a request (Automation Architect finds and recommends). */
  /** Automation Architect counts what it could give back in agent hours a week (time saved), not in people, so its Recommendations show hours. */
  recoHours?: boolean;
  words?: { whoTitle: string; whoSub: string; left: string; right: string; wentTitle: string; wentWhen: string; came: string; done: string; rest: string; restNote: string };
  /** The one sentence read first: the period, who, what it gave back and what that equals. Values are emphasised. */
  summary: SummaryPart[];
  /** What the work was about: topics sized by the hours they gave back. */
  topics?: { title: string; unit: string; items: DRow[] };
  /** Incidents (or requests) by flow, for the workers that have one. */
  flow?: { title: string; items: DRow[] };
  /** Service requests by type, for the two Handlers. */
  donuts?: { title: string; rows: DRow[] }[];
  /** Jobs usage: the share of the digit's work each of its jobs handled. */
  jobs?: (DRow & { prev: number })[];
  /** Concierge only: how often each of its four job categories ran (illustrative until per-category usage exists). */
  stages?: (DRow & { prev: number })[];
  example: boolean;
};

/** A piece of the summary sentence: plain words, or a value shown in the brand colour (it rolls into place). */
export type SummaryPart = string | { v: string };

/**
 * The summary framework, one sentence for every overview:
 *   [When], [who] [what it did], [what that equals].
 * When is the period ("In the last 7 days"), who is the worker or "your digital workers", what it did is the headline number
 * (digital capacity in hours) and what that equals turns it into people (FTEs). Numbers are the only emphasis.
 */
export function summaryLead(periodLabel: string): string {
  return /^last /i.test(periodLabel) ? `In the ${periodLabel.toLowerCase()}` : `Between ${periodLabel.replace(' – ', ' and ')}`;
}
const fteText = (n: number) => `${n.toFixed(1)} ${n.toFixed(1) === '1.0' ? 'FTE' : 'FTEs'}`;
export function capacitySummary(o: { periodLabel: string; who: string; plural?: boolean; hours: number; fte: number; forWhom?: string }): SummaryPart[] {
  const lead = summaryLead(o.periodLabel);
  const has = o.plural ? 'have' : 'has';
  if (o.hours <= 0) return [`${lead}, ${o.who} ${has} not created digital capacity yet.`];
  const parts: SummaryPart[] = [`${lead}, ${o.who} ${has} created `, { v: `${Math.round(o.hours).toLocaleString('en-US')} hrs` }, ` of digital capacity${o.forWhom ? ` ${o.forWhom}` : ''}`];
  if (o.fte >= 0.1) parts.push(', the equivalent of ', { v: fteText(o.fte) });
  parts.push('.');
  return parts;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
/** Two numbers that always add up to 100, however the share rounds. */
const split100 = (part: number, whole: number): [number, number] => {
  const a = whole > 0 ? Math.round((part / whole) * 100) : 0;
  return [a, 100 - a];
};
/** A gentle trend for a small card: the period's shape, nudged a little so no two cards draw the same line. */
const trend = (shape: number[], seed: number) => shape.map((s, i) => s * (1 + ((((i + seed) * 7) % 5) - 2) * 0.03));
const arrow = (down: boolean) => (down ? '▼' : '▲');

const VOLUME: Record<WorkerId, string> = { wc: 'Conversations', tr: 'Incidents', sh: 'Requests', hh: 'Requests', kc: 'Articles drafted', mc: 'Tickets assisted', aa: 'Tickets reviewed', if: 'Signals checked' };
const UNIT: Record<WorkerId, string> = { wc: 'conversations', tr: 'incidents', sh: 'requests', hh: 'requests', kc: 'articles', mc: 'suggestions', aa: 'recommendations', if: 'insights' };

/** Freshworker works inside an agent's ticket. These are example numbers for a week, scaled by the period, until Value measures it. */
const MC_WEEK = { hours: 31, tickets: 268, agents: 42, used: 64 };
/** Automation Architect reads tickets and recommends. A week of example numbers: tickets reviewed, recommendations found, and the hours the ones people applied gave back. */
/** A full-time week, to put a fix's gain in agent hours. */
export const HOURS_PER_FTE = 40;
const AA_WEEK = { hours: 18, tickets: 2140, found: 24, applied: 38 };

/** The mark each Improve fix wears: the app it changes, or the worker that does the work. */
const FIX_ICON: Record<string, StepIcon> = {
  figma: { kind: 'figma' }, mfa: { kind: 'app', name: 'Okta' }, leave: { kind: 'app', name: 'Workday' },
  kb: { kind: 'app', name: 'Confluence' }, fac: { kind: 'app', name: 'Confluence' }, prn: { kind: 'app', name: 'Confluence' },
  vpn: { kind: 'worker', id: 'tr' }, hand: { kind: 'worker', id: 'tr' }, appr: { kind: 'worker', id: 'hh' }, ssp: { kind: 'worker', id: 'sh' }, powerbi: { kind: 'worker', id: 'sh' },
};

function fixStep(i: Insight, fallback: WorkerId): Step {
  return {
    id: i.id, title: i.row.fix, why: i.row.line, fte: round1(midFte(predict(i.row).fte)),
    to: `/discover/improve/${i.id}`, insight: i.id, action: 'Review fix', icon: FIX_ICON[i.id] ?? { kind: 'worker', id: fallback },
  };
}

const openFixes = (workers: WorkerId[], statusOf: (id: string) => string) =>
  [...new Map(workers.flatMap((w) => fixesFor(w).map((i) => [i.id, i] as const))).values()]
    .filter((i) => ['new', 'shadow'].includes(statusOf(i.id)))
    .sort((a, b) => b.ice - a.ice);

/** Every step there is, best first. The page shows the first three and invites the rest, so the goal is what those three add. */
function level(today: number, steps: Step[]): Overview9['level'] {
  const gain = steps.slice(0, 3).reduce((s, x) => s + x.fte, 0);
  return { today: round1(today), goal: round1(today + gain), steps, total: steps.length };
}

/**
 * A few more ways to give time back that are not Improve fixes: a channel to switch on, an app to connect. Example ideas, so every
 * worker has three to show; the fixes Improve found always come first.
 */
const MORE: Partial<Record<WorkerId, Step[]>> = {
  wc: [
    { id: 'wc-teams', title: 'Turn on Microsoft Teams', why: 'A third of your employees ask for help in Teams, where Concierge is not on yet.', fte: 0.2, to: workerPath('wc', 'channels'), action: 'Turn it on', icon: { kind: 'app', name: 'Microsoft Teams' } },
    { id: 'wc-hr', title: 'Connect your HR folder', why: 'Leave and payroll questions still go to HR because Concierge cannot read the policy.', fte: 0.1, to: workerPath('wc', 'knowledge'), action: 'Connect', icon: { kind: 'app', name: 'Workday' } },
  ],
  tr: [
    { id: 'tr-intune', title: 'Connect Intune for device checks', why: 'In 1 of 5 incidents a person checks the laptop before Ticket Resolver can fix it.', fte: 0.2, to: workerPath('tr', 'tools'), action: 'Connect', icon: { kind: 'app', name: 'Intune' } },
  ],
  sh: [
    { id: 'sh-adobe', title: 'Approve Adobe Acrobat from a standing list', why: '42 Acrobat requests last month waited for the same manager yes.', fte: 0.3, to: workerPath('sh', 'settings'), action: 'Set it up', icon: { kind: 'worker', id: 'sh' } },
  ],
  hh: [
    { id: 'hh-intune', title: 'Connect Intune to check warranty', why: 'Every laptop swap starts with a person looking up the warranty by hand.', fte: 0.2, to: workerPath('hh', 'tools'), action: 'Connect', icon: { kind: 'app', name: 'Intune' } },
    { id: 'hh-teams', title: 'Turn on Microsoft Teams for device requests', why: 'Device requests that arrive in Teams still go to the Service Desk queue.', fte: 0.1, to: workerPath('wc', 'channels'), action: 'Turn it on', icon: { kind: 'app', name: 'Microsoft Teams' } },
  ],
  kc: [
    { id: 'kc-drafts', title: 'Review the 6 drafts waiting for you', why: 'Six new articles are written and waiting for a knowledge manager to publish them.', fte: 0.2, to: workerPath('kc', 'improve'), action: 'Review', icon: { kind: 'app', name: 'Confluence' } },
  ],
};

export type Nudge = { worker: WorkerId; title: string; reason: string; fte: number };

/**
 * The workers that are not live yet. The reasons come from what lands on a person's desk today:
 * software access requests (Figma, Adobe) for Software Handler, and incidents for Ticket Resolver.
 */
export const NUDGE_COPY: Partial<Record<WorkerId, { reason: string; fte: number }>> = {
  tr: { reason: 'Password, VPN and email incidents still wait in the queue for a person.', fte: 0.5 },
  sh: { reason: 'Figma, Adobe and other licence requests still reach a person first.', fte: 0.4 },
  hh: { reason: 'Laptop and device requests still reach a person first.', fte: 0.3 },
};

export function nudgesFor(notLive: WorkerId[]): Nudge[] {
  return notLive
    .filter((id) => NUDGE_COPY[id])
    .map((id) => ({ worker: id, title: `Turn on ${workerById(id).name}`, reason: NUDGE_COPY[id]!.reason, fte: NUDGE_COPY[id]!.fte }))
    .sort((a, b) => b.fte - a.fte);
}

const nudgeSteps = (nudges: Nudge[]): Step[] =>
  nudges.map((n) => ({ id: `go-${n.worker}`, title: n.title, why: n.reason, fte: n.fte, to: workerPath(n.worker, 'overview'), action: 'Go to setup', icon: { kind: 'worker', id: n.worker } }));

function baseOverview9(opts: {
  worker: WorkerId | 'crew'; period: EcoPeriod; scn: Scenario; statusOf: (fixId: string) => string; notLive?: WorkerId[];
}): Overview9 {
  const { worker, period, scn, statusOf } = opts;
  const issue = scn === 'issue';
  const meta = PERIOD_META[period];
  const days = meta.days;
  const shape = shapeFor(period);
  const pctChange = issue ? -18 : shape.deltaPct;
  const down = pctChange < 0;
  const view = crewView(period, scn);
  const perDay = (n: number) => Math.max(1, Math.round(n / Math.max(1, days)));
  // The period before, from the same change the line under the number states, so the two always agree.
  const prev = (h: number) => Math.max(0, Math.round(h / (1 + pctChange / 100)));
  const prevLabel = meta.compare.replace(/^vs the /, '').replace(/^./, (c) => c.toUpperCase());
  const hoursText = (h: number) => `${delta(h, pctChange, ' hrs').replace(/ 1 hrs$/, ' 1 hr')} ${meta.compare}`;
  // How your team's share of the work moved against the previous period: down is good (digital workers took more of it).
  const team = { teamShareChange: issue ? 6 : -2, since: meta.compare.replace(/^vs /, ''), timeLabel: 'on average to resolve' };
  const went = (cameIn: number, digitalPct: number, channels: { label: string; value: number }[]) => {
    const ai = Math.round((cameIn * digitalPct) / 100);
    const person = Math.max(0, cameIn - ai);
    const passedOver = Math.round((person * 2) / 3);
    const total = channels.reduce((s, c) => s + c.value, 0);
    return {
      cameIn, ai, person, passedOver, helpedAlong: person - passedOver,
      channels: channels.slice(0, 3).map((c) => ({ label: c.label, value: Math.max(1, Math.round((cameIn * c.value) / Math.max(1, total))) })),
    };
  };

  if (worker === 'crew') {
    const total = view.workHandled;
    const digital = view.flow.deflected + view.flow.auto;
    const [digitalPct, teamPct] = split100(digital, digital + view.flow.handover);
    const concierge = Math.round((view.flow.deflected / Math.max(1, digital + view.flow.handover)) * 100);
    const selfServed = split100(view.flow.deflected, total)[0];
    return {
      scope: 'crew', name: 'Your digital workers', period, periodLabel: meta.label,
      hours: view.crew.hours, hoursChange: hoursText(view.crew.hours), hoursDown: down, prevHours: prev(view.crew.hours), prevLabel, people: round1(view.fte),
      series: view.capacitySeries.map((p) => ({ label: p.label, value: p.total })),
      kpis: [
        { key: 'volume', label: 'Conversations and requests', value: Math.round(total).toLocaleString('en-US'), sub: `${perDay(total)} a day on average`, change: `${arrow(view.workDeltaPct < 0)} ${Math.abs(view.workDeltaPct)}%`, down: view.workDeltaPct < 0, series: trend(shape.shape, 1) },
        { key: 'self', label: 'Employee self-service', value: `${selfServed}%`, sub: `${view.requesters.unique.toLocaleString('en-US')} employees helped themselves`, change: `${arrow(view.requesters.deltaPct < 0)} ${Math.abs(view.requesters.deltaPct)}%`, down: view.requesters.deltaPct < 0, series: trend(shape.shape, 3) },
        { key: 'resolution', label: 'Resolution', value: `${digitalPct}%`, sub: 'resolved without a person', change: issue ? '▼ 4 pts' : '▲ 3 pts', down: issue, series: trend(shape.shape, 5) },
      ],
      who: {
        digitalPct, teamPct, unit: 'conversations', ...team,
        digitalTime: fmtDuration(view.mttr.worker), teamTime: fmtDuration(view.mttr.human),
        breakdown: [{ label: 'Employee Concierge', count: concierge }, { label: 'Other workers', count: digitalPct - concierge }],
      },
      went: went(perDay(total), digitalPct, view.channels.map((c) => ({ label: c.name, value: c.items }))),
      summary: capacitySummary({ periodLabel: meta.label, who: 'your digital workers', plural: true, hours: view.crew.hours, fte: round1(view.fte) }),
      level: level(view.fte, [...nudgeSteps(nudgesFor(opts.notLive ?? [])), ...openFixes(['wc', 'tr', 'sh', 'hh', 'kc'], statusOf).map((i) => fixStep(i, 'wc')), ...(MORE.wc ?? [])]),
      example: true,
    };
  }

  const name = workerById(worker).name;
  if (worker === 'mc') {
    const k = days / 7;
    const hours = Math.round(MC_WEEK.hours * k);
    const tickets = Math.round(MC_WEEK.tickets * k);
    const [usedPct, byHand] = split100(MC_WEEK.used, 100);
    const fte = round1(hours / ((view.crew.hours / view.fte) || 40));
    return {
      scope: 'worker', name, period, periodLabel: meta.label,
      hours, hoursChange: hoursText(hours), hoursDown: down, prevHours: prev(hours), prevLabel, people: fte,
      series: shape.labels.map((label, i) => ({ label, value: hours * shape.shape[i]! })),
      kpis: [
        { key: 'volume', label: VOLUME.mc, value: tickets.toLocaleString('en-US'), sub: `${perDay(tickets)} a day on average`, change: `${arrow(down)} ${Math.abs(pctChange)}%`, down, series: trend(shape.shape, 1) },
        { key: 'self', label: 'Agents helped', value: Math.round(MC_WEEK.agents * Math.min(k, 1.4)).toLocaleString('en-US'), sub: 'agents used a suggestion', change: issue ? '▼ 3%' : '▲ 6%', down: issue, series: trend(shape.shape, 3) },
        { key: 'resolution', label: 'Suggestions used', value: `${usedPct}%`, sub: 'kept by the agent as written', change: issue ? '▼ 5 pts' : '▲ 4 pts', down: issue, series: trend(shape.shape, 5) },
      ],
      who: { digitalPct: usedPct, teamPct: byHand, unit: UNIT.mc, ...team, timeLabel: 'on average per reply', digitalTime: '1.4 min', teamTime: '6.2 min', breakdown: [{ label: name, count: usedPct }] },
      went: went(perDay(tickets), usedPct, [{ label: 'Ticket view', value: 6 }, { label: 'Reply box', value: 3 }, { label: 'Side panel', value: 1 }]),
      summary: capacitySummary({ periodLabel: meta.label, who: name, hours, fte, forWhom: 'for your agents' }),
      level: level(fte, [
        { id: 'mc-jobs', title: 'Turn on Reply suggester for every agent', why: 'Only 3 of 9 agent groups see reply suggestions today.', fte: 0.2, to: workerPath('mc', 'jobs'), action: 'Turn it on', icon: { kind: 'worker', id: 'mc' } },
        { id: 'mc-kb', title: 'Connect your HR folder', why: 'Agents answer leave and payroll questions from memory.', fte: 0.1, to: workerPath('mc', 'knowledge'), action: 'Connect', icon: { kind: 'app', name: 'Confluence' } },
      ]),
      example: true,
    };
  }

  if (worker === 'aa' || worker === 'if') {
    const finder = worker === 'if';
    const k = days / 7;
    const hours = Math.round(AA_WEEK.hours * k);
    const tickets = Math.round(AA_WEEK.tickets * k);
    const found = Math.round(AA_WEEK.found * Math.max(1, k * 0.6));
    const [appliedPct, notYet] = split100(AA_WEEK.applied, 100);
    const fte = round1(hours / ((view.crew.hours / view.fte) || 40));
    const cameIn = perDay(found);
    const ai = Math.round((cameIn * appliedPct) / 100);
    const person = Math.max(0, cameIn - ai);
    return {
      scope: 'worker', name, period, periodLabel: meta.label,
      hours, hoursChange: hoursText(hours), hoursDown: down, prevHours: prev(hours), prevLabel, people: fte,
      series: shape.labels.map((label, i) => ({ label, value: hours * shape.shape[i]! })),
      kpis: [
        { key: 'volume', label: finder ? 'Signals checked' : 'Tickets reviewed', value: tickets.toLocaleString('en-US'), sub: `${perDay(tickets)} a day on average`, change: `${arrow(down)} ${Math.abs(pctChange)}%`, down, series: trend(shape.shape, 1) },
        { key: 'self', label: finder ? 'Insights found' : 'Recommendations found', value: String(found), sub: finder ? 'changes worth knowing about' : 'ways to give time back', change: issue ? '▼ 2' : '▲ 6', down: issue, series: trend(shape.shape, 3) },
        { key: 'resolution', label: finder ? 'Insights acted on' : 'Insights used', value: `${appliedPct}%`, sub: finder ? 'of insights a team acted on' : 'of recommendations acted on', change: issue ? '▼ 3 pts' : '▲ 5 pts', down: issue, series: trend(shape.shape, 5) },
      ],
      who: { digitalPct: appliedPct, teamPct: notYet, unit: finder ? 'insights' : 'recommendations', ...team, timeLabel: 'from found to decided', digitalTime: '2 days', teamTime: '9 days', sentence: 'Recommendations that get acted on are decided in about 2 days. The rest are waiting for you in Improve.', breakdown: [{ label: name, count: appliedPct }] },
      went: { cameIn: Math.max(cameIn, 1), channels: [{ label: 'Freshservice', value: 6 }, { label: 'Slack', value: 3 }, { label: 'Teams', value: 1 }], ai, person, passedOver: Math.round(person / 2), helpedAlong: person - Math.round(person / 2), },
      summary: hours > 0
        ? [`${summaryLead(meta.label)}, ${name} found `, { v: `${found} ${finder ? 'insights' : 'recommendations'}` }, ', and the ones you acted on created ', { v: `${hours.toLocaleString('en-US')} hrs` }, ' of digital capacity.']
        : [`${summaryLead(meta.label)}, ${name} found `, { v: `${found} ${finder ? 'insights' : 'recommendations'}` }, '. None have been acted on yet.'],
      // Automation Architect's recommendations are the workflow insights from the designer's build: Review fix opens the full page for one.
      level: level(fte, finder ? openFixes(['wc', 'tr', 'sh', 'hh', 'kc'], statusOf).map((i) => fixStep(i, worker)) : aaSteps()),
      recoLink: '/discover/agents/architect/improve',
      recoHours: !finder,
      words: { whoTitle: 'Insight usage', whoSub: `Out of every 100 ${finder ? 'insights' : 'recommendations'}`, left: 'Acted on', right: 'Still to decide', wentTitle: 'Where its insights went', wentWhen: 'Last 7 days', came: 'Found', done: 'Acted on', rest: 'Still to decide', restNote: 'waiting in Improve' },
      example: true,
    };
  }

  const value = valueSummary(worker, period, scn);
  const perf = perfSummary(worker, period, scn);
  const hours = value?.capacity.hours ?? 0;
  const delivered = value?.delivered;
  const rate = Math.round(delivered?.rate ?? 0);
  const total = delivered && delivered.rate ? Math.round(delivered.value / (delivered.rate / 100)) : delivered?.value ?? 0;
  const employees = Math.round((view.requesters.unique * total) / Math.max(1, view.workHandled));
  const [digitalPct, teamPct] = worker === 'wc'
    ? split100(view.flow.deflected + view.flow.auto, view.workHandled)
    : [rate, 100 - rate];
  const concierge = worker === 'wc' ? Math.round((view.flow.deflected / Math.max(1, view.workHandled)) * 100) : digitalPct;
  const selfPct = worker === 'kc' ? Math.round((delivered?.value ?? 0) * 3.4) : employees;
  return {
    scope: 'worker', name, period, periodLabel: meta.label,
    hours, hoursChange: hoursText(hours), hoursDown: down, prevHours: prev(hours), prevLabel, people: round1(value?.capacity.fte ?? 0),
    series: shape.labels.map((label, i) => ({ label, value: hours * shape.shape[i]! })),
    kpis: [
      { key: 'volume', label: VOLUME[worker], value: Math.round(worker === 'kc' ? delivered?.value ?? 0 : total).toLocaleString('en-US'), sub: `${perDay(worker === 'kc' ? delivered?.value ?? 0 : total)} a day on average ${summaryLead(meta.label).replace(/^./, (c) => c.toLowerCase())}`, change: `${arrow(down)} ${Math.abs(pctChange)}%`, down, series: trend(shape.shape, 1) },
      worker === 'kc'
        ? { key: 'self', label: 'Used in tickets', value: selfPct.toLocaleString('en-US'), sub: 'times an article answered a request', change: issue ? '▼ 5%' : '▲ 5%', down: issue, series: trend(shape.shape, 3) }
        : { key: 'self', label: 'Employee self-service', value: employees.toLocaleString('en-US'), sub: 'employees helped without waiting', change: issue ? '▼ 5%' : '▲ 5%', down: issue, series: trend(shape.shape, 3) },
      { key: 'resolution', label: worker === 'kc' ? 'Published' : 'Resolution', value: `${rate}%`, sub: worker === 'kc' ? 'of drafts published' : worker === 'sh' || worker === 'hh' ? 'fulfilled without a person' : 'resolved without a person', change: issue ? '▼ 4 pts' : '▲ 3 pts', down: issue, series: trend(shape.shape, 5) },
    ],
    who: {
      digitalPct, teamPct, unit: UNIT[worker], ...team,
      digitalTime: perf?.mttr ? perf.mttr.worker : fmtDuration(view.mttr.worker),
      teamTime: perf?.mttr ? perf.mttr.human : fmtDuration(view.mttr.human),
      breakdown: worker === 'wc' ? [{ label: 'Employee Concierge', count: concierge }, { label: 'Other workers', count: digitalPct - concierge }] : [{ label: name, count: digitalPct }],
    },
    went: went(perDay(total), digitalPct, value?.sources.channels ?? []),
    summary: capacitySummary({ periodLabel: meta.label, who: name, hours, fte: round1(value?.capacity.fte ?? 0) }),
    level: level(value?.capacity.fte ?? 0, [...openFixes([worker], statusOf).map((i) => fixStep(i, worker)), ...(MORE[worker] ?? [])]),
    example: true,
  };
}

/**
 * The data points each digit shows (3 or 4 in the strip), picked from what the base builder and the other designer's build know.
 * A role is a row here: adding a digit, or changing which points it shows, is editing its row. Nothing else decides it.
 */
type Point = { from: 'designer'; label: RegExp; as?: string; sub?: string } | { from: 'base'; key: Kpi['key'] } | { from: 'views' } | { from: 'mttr' } | { from: 'flow' } | { from: 'channels' } | { from: 'used' } | { from: 'stats' };
const MTTR: Point = { from: 'mttr' };
const D = (label: RegExp, as?: string, sub?: string): Point => ({ from: 'designer', label, as, sub });
const PROFILE: Partial<Record<WorkerId, Point[]>> = {
  wc: [{ from: 'flow' }, { from: 'channels' }],
  tr: [D(/Total incidents/, 'Incidents', 'created in the period'), MTTR, D(/First response/, 'First response time (MTTA)', 'average time to the first reply'), D(/SLA breached/, 'SLA breached', 'incidents past their resolution SLA')],
  sh: [D(/Total service requests/, 'Service requests', 'in the period'), MTTR, D(/First response/, 'First response time (MTTA)', 'average time to the first reply'), D(/SLA breached/, 'SLA breached', 'requests past their SLA')],
  hh: [D(/Total service requests/, 'Service requests', 'in the period'), D(/MTTR|Fulfilment/, 'Average resolution time (MTTR)', 'average, request to delivery'), D(/First response/, 'First response time (MTTA)', 'average time to the first reply'), D(/SLA breached/, 'SLA breached', 'requests past their SLA')],
  kc: [D(/Articles drafted/, 'Articles drafted', 'by the Curator'), D(/Articles published/, 'Articles published', 'drafts that went live'), { from: 'used' }, { from: 'stats' }],
  mc: [D(/Work handled/, 'Work handled', 'items an agent worked with it'), D(/Acceptance/, 'Acceptance rate', 'suggestions kept as shown')],
};

/** The tiles' tints alternate blue and light blue; the share of work finished without a person is green. */
const share = (rows: { label: string; value: number }[]) => { const t = rows.reduce((n, r) => n + r.value, 0); return { t, parts: rows.map((r, i) => ({ label: r.label, value: r.value.toLocaleString('en-US'), pct: t > 0 ? Math.round((r.value / t) * 100) : 0, tone: ['deflected', 'auto', 'human'][i] })) }; };
const KEYS: Kpi['key'][] = ['volume', 'self', 'volume', 'self'];

export function overview9(opts: Parameters<typeof baseOverview9>[0]): Overview9 {
  const base = baseOverview9(opts);
  if (opts.worker === 'crew') return base;
  const worker = opts.worker;
  const dd = designerFor(worker, opts.period);
  const out: Overview9 = { ...base };
  const usage = jobUsage(worker, opts.scn);
  if (usage.length) { const k = base.hours > 0 ? base.prevHours / base.hours : 1; out.jobs = usage.map((u) => ({ ...u, prev: Math.round(u.value * k) })); }
  if (usage.length && worker === 'wc') {
    const total = usage.reduce((n, u) => n + u.value, 0); const k = base.hours > 0 ? base.prevHours / base.hours : 1;
    const part: [string, number][] = [['Requester Engagement', 0.97], ['Intent Understanding', 1], ['Context Retrieval', 0.86], ['Worker Orchestration', 0.58]];
    out.stages = part.map(([label, f]) => ({ label, value: Math.round(total * f), prev: Math.round(total * f * k) })).sort((a, b) => b.value - a.value);
  }
  if (dd) {
    out.topics = dd.topics;
    if (dd.donuts && (worker === 'sh' || worker === 'hh')) out.donuts = dd.donuts;
    if (dd.flow && (worker === 'tr' || worker === 'sh' || worker === 'hh')) out.flow = { title: worker === 'tr' ? 'Incidents by flow' : 'Requests by flow', items: dd.flow };
    const points = PROFILE[worker];
    if (points) {
      const kpis: Kpi[] = points.flatMap((pt, i): Kpi[] => {
        if (pt.from === 'base') { const k = base.kpis.find((x) => x.key === pt.key); return k ? [{ ...k, key: pt.key === 'resolution' ? 'resolution' : KEYS[i]! }] : []; }
        if (pt.from === 'mttr') {
          const b = dd.blended;
          if (!b) return [];
          const mins = b.minutes;
          const value = mins >= 90 ? `${(mins / 60).toFixed(1)} hrs` : `${Math.round(mins)} min`;
          return [{ key: KEYS[i]!, label: 'Average resolution time (MTTR)', value, sub: '', split: { pct: b.pctResolved, first: 'Resolved by the digit', second: 'Assisted' }, change: b.change ? `${b.change < 0 ? '▼' : '▲'} ${Math.abs(b.change)}%` : '', down: b.change > 0, series: [], drill: dd.drillKey ? { worker: dd.drillKey } : undefined }];
        }
        if (pt.from === 'flow' || pt.from === 'channels') {
          const rows = pt.from === 'flow' ? dd.flow : dd.channels;
          if (!rows?.length) return [];
          const { t, parts: base } = share(rows);
          // Flow: the conversations solved without a person went to the three workers (EXAMPLE split, so the rows add up to the total); the rest went to a person.
          let parts = base;
          if (pt.from === 'flow') {
            const solved = rows[0]!.value;
            const tr = Math.round(solved * 0.6), sh = Math.round(solved * 0.27);
            const list = [{ label: 'Ticket Resolver', value: tr, tone: 'auto' }, { label: 'Software Handler', value: sh, tone: 'auto' }, { label: 'Hardware Handler', value: Math.max(0, solved - tr - sh), tone: 'auto' }, { label: 'Routed to human', value: rows[1]?.value ?? 0, tone: 'human' }];
            parts = list.map((x) => ({ label: x.label, value: x.value.toLocaleString('en-US'), pct: t > 0 ? Math.round((x.value / t) * 100) : 0, tone: x.tone }));
          }
          // The card shows one count; the parts and the total are in the pop-up. Flow: conversations solved with no person (the first part). Channel: conversations that came in through chat apps (the first two channels).
          const lead = pt.from === 'flow' ? rows[0]!.value : (rows[0]?.value ?? 0) + (rows[1]?.value ?? 0);
          return [{ key: KEYS[i]!, label: pt.from === 'flow' ? 'Conversations by flow' : 'Conversations by channel', value: lead.toLocaleString('en-US'), sub: pt.from === 'flow' ? 'conversations solved without a person' : 'conversations came in through chat apps', change: '', down: false, series: [], parts, details: true, detailsAt: 'bottom', plain: true, drill: pt.from === 'flow' ? { flow: 'deflected' } : dd.drillKey ? { worker: dd.drillKey } : undefined, total: `${t.toLocaleString('en-US')} conversations` }];
        }
        if (pt.from === 'used') return [{ key: KEYS[i]!, label: 'Articles used in tickets', value: base.kpis.find((x) => x.key === 'self')?.value ?? '0', sub: 'times an article answered a request', change: base.kpis.find((x) => x.key === 'self')?.change ?? '', down: base.kpis.find((x) => x.key === 'self')?.down ?? false, series: [] }];
        if (pt.from === 'stats') {
          const parts = [dd.views !== undefined ? { label: 'Views', value: dd.views.toLocaleString('en-US') } : null, dd.helpful !== undefined ? { label: 'Helpful', value: dd.helpful.toLocaleString('en-US') } : null].filter((x): x is { label: string; value: string } => !!x);
          return parts.length ? [{ key: KEYS[i]!, label: 'Article statistics', value: '', sub: '', change: '', down: false, series: [], parts }] : [];
        }
        if (pt.from === 'views') return dd.views === undefined ? [] : [{ key: KEYS[i]!, label: 'Views', value: dd.views.toLocaleString('en-US'), sub: 'of its articles', change: '', down: false, series: [] }];
        const k = dd.kpis.find((x) => pt.label.test(x.label));
        return k ? [{ key: KEYS[i]!, label: pt.as ?? k.label, value: `${k.value}${k.unit ? (k.unit === '%' ? '%' : ` ${k.unit}`) : ''}`, sub: pt.sub ?? k.note ?? '', change: k.delta ?? '', down: k.bad, series: [] }] : [];
      });
      // Every number opens the items behind it, and the two speed figures carry their trend.
      for (const k of kpis) {
        if (!k.drill && !k.details && dd.drillKey) k.drill = { worker: dd.drillKey };
        // The count of incidents or requests carries its split inside the same tile: deflected, resolved autonomously, human-assisted.
        if (dd.flow && worker !== 'wc' && /^(Incidents|Service requests)$/.test(k.label)) { const f = share(dd.flow); k.parts = f.parts; k.details = true; k.detailsAt = 'bottom'; k.total = `${f.t.toLocaleString('en-US')} ${worker === 'tr' ? 'incidents' : 'service requests'} handled`; }
        if (/MTTR|MTTA/.test(k.label)) k.series = base.kpis[0]?.series ?? [];
      }
      if (kpis.length) out.kpis = kpis;
    }
  } else if (worker === 'aa' || worker === 'if') {
    // Only what Improve holds is real for these two: the fixes they found and how many were acted on, and the time still on the table.
    const still = Math.max(0, base.level.goal - base.level.today);
    out.kpis = [
      worker === 'aa'
        ? { key: 'volume', label: 'Capacity still open', value: `+${Math.round(still * HOURS_PER_FTE)} hrs`, sub: 'a week, if the top three are used', change: '', down: false, series: [] }
        : { key: 'volume', label: 'Still possible', value: `+${still.toFixed(1)} FTE`, sub: 'if the top three go live', change: '', down: false, series: [] },
      ...base.kpis.filter((k) => k.key !== 'volume'),
    ];
  }
  return out;
}
