import type { IconName } from '@freshworks/dew-components';
import type { WorkerKind } from '../worker/page/types';
import { EXPL, LIVE, workerStatus, type HomeSnapshot } from './studio';

export const IMPROVE_CHIPS = [
  'What should I improve first?',
  'What changed since last week?',
  'Why are people getting handed to a person?',
  'Which worker is falling short?',
  'How is email performing?',
] as const;

export const IMPROVE_SUGGESTIONS = [
  'Why this order?',
  'What’s the fastest win?',
  'Do I need to buy anything?',
] as const;

export const IMPROVE_TABS: { id: ImproveTab; label: string; icon: IconName }[] = [
  { id: 'all', label: 'All', icon: 'AiResponse' },
  { id: 'fix', label: 'Fix', icon: 'Warning' },
  { id: 'apps', label: 'Apps', icon: 'Marketplace' },
  { id: 'know', label: 'Knowledge', icon: 'Help' },
  { id: 'speed', label: 'Speed', icon: 'AiResponse' },
  { id: 'access', label: 'Access', icon: 'Lock' },
  { id: 'crew', label: 'Workers and plan', icon: 'Bots' },
];

export type ImproveTab = 'all' | 'fix' | 'apps' | 'know' | 'speed' | 'access' | 'crew';

export const CATEGORY_ICON: Record<string, IconName> = {
  fix: 'Warning',
  apps: 'Marketplace',
  know: 'Help',
  speed: 'AiResponse',
  access: 'Lock',
  crew: 'Bots',
};

const CATEGORY: Record<string, string> = {
  fix: 'Fix',
  apps: 'Apps',
  know: 'Knowledge',
  speed: 'Speed',
  access: 'Access',
  crew: 'Workers and plan',
};

const WORKERS: Record<string, { name: string; mark: string }> = {
  conc: { name: 'Employee Concierge', mark: 'C' },
  tr: { name: 'Ticket Resolver', mark: 'TR' },
  sh: { name: 'Software Handler', mark: 'SH' },
  ir: { name: 'Incident Resolver', mark: 'IR' },
  io: { name: 'Incident Orchestrator', mark: 'IO' },
  kc: { name: 'Knowledge Curator', mark: 'KC' },
  pf: { name: 'Problem Finder', mark: 'PF' },
};

export type ImproveItem = {
  id: string;
  category: string;
  categoryLabel: string;
  title: string;
  cardTitle: string;
  why: string;
  reasons: string[];
  youGet: string;
  hours: number;
  gainLabel?: string;
  effort: string;
  button: string;
  workers: { id: string; name: string; mark: string }[];
  done: boolean;
  needs?: string;
  enterprise?: boolean;
  fix?: boolean;
};

const WBX: Record<string, string> = {
  pd: 'The on-call app’s sign-in expires in 3 days. If it lapses, Incident Resolver and Incident Orchestrator can’t page anyone during an outage. Renewing takes a minute.',
  teams:
    'About 31% of your employees work in Teams. They can’t reach the Concierge today, so they keep emailing. Connecting Teams brings them in, about 14 hours a month back.',
  coupa:
    'The Software request SOP has a “buy a licence” step. With no purchasing app, that step goes to a person. Connecting Coupa sends it to an approver instead.',
  merge:
    'Two printer articles disagree. The Concierge picks one, so answers change from day to day. Merging keeps one true answer.',
  autolic:
    'Ticket Resolver asks before granting any licence. For free seats it’s been right 98% of the time in rehearsal, and each one waits about 40 minutes. Letting it handle free seats saves about 11 hours a month. Paid licences still go to a person.',
  autopw:
    'Password resets follow your SOP and check identity first. Today each one waits for approval. Letting the Concierge handle them saves about 8 hours a month. MFA resets still go to a person.',
  intune:
    'Ticket Resolver can see devices in Intune but can’t act on them. 34 device tickets went to people last month for that reason.',
  wday: 'Without Workday, Ticket Resolver can’t see who someone’s manager is, so it asks. Read access removes that step.',
  sh: 'Software Handler holds your licences. Without it, Ticket Resolver hands licence work to a person. It’s on your plan, so there’s nothing to buy.',
};

const RSN: Record<string, { title: string; why: string[]; get: string }> = {
  entra: {
    title: 'Reconnect Microsoft Entra ID',
    why: [
      'The connection expired 2 hours ago',
      '4 password resets failed and went to Service Desk L2',
      'Ticket Resolver and Software Handler use it too',
    ],
    get: 'Password resets work again, for every worker at once',
  },
  pd: {
    title: 'Renew the on-call connection',
    why: ['Its sign-in expires in 3 days', 'If it lapses, outages can’t page anyone'],
    get: 'Outages keep reaching the right people',
  },
  teams: {
    title: 'Add Microsoft Teams',
    why: [
      'About 385 employees (31%) work in Teams, not Slack',
      'They can’t reach the Concierge, so about 90 requests a month still come by email',
      'In the replay, the Concierge would answer about 60% of them',
    ],
    get: 'Teams users get answers in seconds',
  },
  coupa: {
    title: 'Connect a purchasing app',
    why: ['The Software request SOP stops at “buy a licence”', '42 paid requests last month waited for someone to buy'],
    get: 'Purchases go straight to an approver',
  },
  hr: {
    title: 'Let the Concierge answer HR questions',
    why: [
      '140 HR questions a month, mostly leave and benefits',
      'The Concierge can’t see your HR policies, so all 140 go to HR Helpdesk',
      'In the replay it would answer 105 of them',
    ],
    get: 'Answers in seconds. Employees only, not contractors',
  },
  vpn: {
    title: 'Refresh the VPN article',
    why: [
      '12 thumbs-down on VPN answers this week',
      'The article still describes the old VPN client',
      'It’s the most used article in Network and VPN',
    ],
    get: 'VPN answers that work',
  },
  fac: {
    title: 'Write Facilities articles',
    why: ['23 requests last month, mostly badges and desks', 'There are no Facilities articles, so every one went to a person'],
    get: 'The Concierge can answer them',
  },
  merge: {
    title: 'Merge two printer articles',
    why: ['They disagree about the London printers', 'Answers change depending on which one it finds'],
    get: 'One right answer',
  },
  autolic: {
    title: 'Let Ticket Resolver grant free licences',
    why: [
      '128 free-seat requests a month',
      'Each waits about 40 minutes for someone to approve it',
      'In rehearsal it was right 98% of the time',
    ],
    get: 'Free seats in minutes. Paid ones still go to a person',
  },
  autopw: {
    title: 'Let the Concierge reset passwords',
    why: ['About 90 password resets a month', 'Each waits about 6 minutes for approval', 'Identity is checked before every reset'],
    get: 'Resets in seconds. MFA still goes to a person',
  },
  intune: {
    title: 'Let Ticket Resolver act in Intune',
    why: ['34 device tickets went to people last month', 'It can see devices, but can’t restart or reassign them'],
    get: 'Device fixes without a person',
  },
  wday: {
    title: 'Let Ticket Resolver read Workday',
    why: ['Every software request needs the manager’s OK', 'Without Workday, it has to ask people who their manager is'],
    get: 'One less step on every request',
  },
  tr: {
    title: 'Start Ticket Resolver to take 286 requests off your team',
    why: [
      '286 of last month’s 1,240 requests needed work done, not just an answer',
      'Software 128 · Access 90 · Devices 68',
      'Service Desk L2 did all of them, about 14 minutes each',
      'In rehearsal it agreed with your team 92% of the time',
    ],
    get: 'Your agents keep only the tricky ones',
  },
  kc: {
    title: 'Start Knowledge Curator to turn fixes into articles',
    why: [
      'Your team fixed 214 tickets last month with no article behind them',
      '12 articles are out of date',
      'It would draft about 18 a month. You approve each one',
    ],
    get: 'The Concierge answers more every month',
  },
  sh: {
    title: 'Add Software Handler so licences don’t wait for a person',
    why: ['170 software requests a month', 'Ticket Resolver can’t check or assign licences without it', '46 seats you pay for are unused'],
    get: 'Licences given and reclaimed automatically',
  },
  ent: {
    title: 'Upgrade to find the one cause behind 48 VPN tickets',
    why: [
      '48 VPN drop-out tickets last month',
      'They look like one cause, fixed one ticket at a time',
      'Problem Finder does this, and it’s on Enterprise',
    ],
    get: 'Fix it once, not every week',
  },
};

function marks(ids: string[]) {
  return ids.map((id) => WORKERS[id] ?? { name: id, mark: id }).map((worker, index) => ({
    id: ids[index],
    name: worker.name,
    mark: worker.mark,
  }));
}

function item(
  raw: Omit<ImproveItem, 'categoryLabel' | 'cardTitle' | 'reasons' | 'youGet' | 'workers'> & {
    category: string;
    who: string[];
  },
): ImproveItem {
  const { who, ...rest } = raw;
  const reason = RSN[raw.id];
  return {
    ...rest,
    categoryLabel: CATEGORY[raw.category] ?? raw.category,
    cardTitle: reason?.title ?? raw.title,
    reasons: reason?.why ?? [raw.why],
    youGet: reason?.get ?? '',
    workers: marks(who),
  };
}

export function improveWorkerKey(kind: WorkerKind): 'conc' | 'kc' {
  return kind === 'curator' ? 'kc' : 'conc';
}

export function openImproveForWorker(home: HomeSnapshot, key: 'conc' | 'kc') {
  return improvements(home).filter((item) => !item.done && item.workers.some((worker) => worker.id === key));
}

export function improvements(home: HomeSnapshot): ImproveItem[] {
  const list: ImproveItem[] = [];
  const trLive = workerStatus('tr', home) === 'live';
  if (home.mode === 'live') {
    list.push(
      item({
        id: 'entra',
        category: 'fix',
        title: 'Reauthenticate Microsoft Entra ID',
        why: 'The connection expired 2 hours ago. 4 password resets went to people instead. Every worker that uses Entra ID is affected.',
        hours: 0,
        gainLabel: 'Fix now',
        effort: '1 min',
        button: 'Reconnect',
        who: ['conc', 'tr', 'sh'],
        done: !!home.fixed.entra,
        fix: true,
      }),
    );
  }
  list.push(
    item({
      id: 'pd',
      category: 'fix',
      title: 'Renew the on-call connection',
      why: 'Freshservice on-call needs you to sign in again in 3 days. Without it, outages can’t page anyone.',
      hours: 0,
      gainLabel: 'Due in 3 days',
      effort: '1 min',
      button: 'Renew now',
      who: ['ir', 'io'],
      done: !!home.fixed.pd,
      fix: true,
    }),
    item({
      id: 'teams',
      category: 'apps',
      title: 'Add Microsoft Teams',
      why: '31% of employees use Teams, not Slack. They can’t reach the Concierge yet, so they still email the service desk.',
      hours: 14,
      effort: '5 min',
      button: 'Connect Teams',
      who: ['conc'],
      done: !!home.fixed.teams,
    }),
    item({
      id: 'coupa',
      category: 'apps',
      title: 'Add a purchasing app',
      why: 'The Software request SOP stops at “buy a licence” and hands it to a person. Connecting Coupa lets that step go to an approver instead.',
      hours: 6,
      effort: '10 min',
      button: 'Connect Coupa',
      who: ['sh', 'tr'],
      done: !!home.fixed.coupa,
    }),
    item({
      id: 'hr',
      category: 'know',
      title: 'Share HR policies with the Concierge',
      why: 'You only cover IT today. 140 HR questions a month still go to people.',
      hours: 16,
      effort: '1 min',
      button: 'Share',
      who: ['conc'],
      done: home.hrShared,
    }),
  );
  if (home.mode === 'live') {
    list.push(
      item({
        id: 'vpn',
        category: 'know',
        title: 'Refresh the VPN article',
        why: '12 people marked VPN answers unhelpful this week. The article is 14 months old.',
        hours: 3,
        effort: 'Review a draft',
        button: 'Ask Knowledge Curator',
        who: ['conc', 'kc'],
        done: !!home.fixed.kcfix,
      }),
    );
  }
  list.push(
    item({
      id: 'fac',
      category: 'know',
      title: 'Write Facilities articles',
      why: '23 requests last month had no answer to give.',
      hours: 3,
      effort: 'Review 5 drafts',
      button: 'Draft them',
      who: ['conc', 'kc'],
      done: !!home.fixed.fac,
    }),
    item({
      id: 'merge',
      category: 'know',
      title: 'Merge 2 duplicate printer articles',
      why: 'Two articles disagree about the London printers, so answers are inconsistent.',
      hours: 1,
      effort: '1 min',
      button: 'Merge',
      who: ['conc'],
      done: !!home.fixed.merge,
    }),
    item({
      id: 'autolic',
      category: 'speed',
      title: 'Let Ticket Resolver grant free licences',
      why: 'Software requests wait 40 minutes on average for someone to approve a free seat. It’s been right 98% of the time.',
      hours: 11,
      effort: '1 min',
      button: 'Allow it',
      who: ['tr', 'sh'],
      done: !!home.fixed.autolic,
      needs: trLive ? undefined : 'Start Ticket Resolver first',
    }),
    item({
      id: 'autopw',
      category: 'speed',
      title: 'Let the Concierge reset passwords',
      why: 'Password resets wait for approval. They follow your SOP every time, with identity checked first.',
      hours: 8,
      effort: '1 min',
      button: 'Allow it',
      who: ['conc'],
      done: !!home.fixed.autopw,
    }),
    item({
      id: 'intune',
      category: 'access',
      title: 'Give Ticket Resolver “Read and act” in Intune',
      why: 'It can see devices but can’t restart or reassign them, so 34 device tickets went to people.',
      hours: 7,
      effort: '1 min',
      button: 'Give access',
      who: ['tr'],
      done: !!home.fixed.intune,
    }),
    item({
      id: 'wday',
      category: 'access',
      title: 'Let Ticket Resolver read Workday',
      why: 'It can’t see who someone’s manager is, so it asks the person. That adds a step to every software request.',
      hours: 4,
      effort: '1 min',
      button: 'Give access',
      who: ['tr'],
      done: !!home.fixed.wday,
    }),
    item({
      id: 'tr',
      category: 'crew',
      title: 'Start Ticket Resolver',
      why: '286 requests a month wait for a person. It’s on your plan and a few steps from ready.',
      hours: 67,
      effort: '10 min',
      button: 'Set it up',
      who: ['tr'],
      done: trLive,
    }),
    item({
      id: 'kc',
      category: 'crew',
      title: 'Start Knowledge Curator',
      why: 'It’s ready. About 18 articles a month from your team’s fixes.',
      hours: 9,
      effort: '2 min',
      button: 'Review and start',
      who: ['kc'],
      done: workerStatus('kc', home) === 'live',
    }),
    item({
      id: 'sh',
      category: 'crew',
      title: 'Add Software Handler',
      why: 'Without it, Ticket Resolver can’t check or assign licences. On your plan, no purchase needed.',
      hours: 40,
      effort: '10 min',
      button: 'Set it up',
      who: ['sh'],
      done: workerStatus('sh', home) === 'live',
    }),
    item({
      id: 'ent',
      category: 'crew',
      title: 'Upgrade to find repeat causes',
      why: '48 VPN drop-out tickets last month had one cause. Problem Finder, on Enterprise, would find it and check the fix holds.',
      hours: 22,
      effort: 'Talk to us',
      button: 'Compare plans',
      who: ['pf'],
      done: false,
      enterprise: true,
    }),
  );
  return list;
}

function effortMinutes(effort: string) {
  const match = /^(\d+) min/.exec(effort);
  return match ? Number(match[1]) : 15;
}

export function quickWins(home: HomeSnapshot) {
  return improvements(home)
    .filter((entry) => !entry.done && !entry.needs && !entry.enterprise)
    .sort((a, b) => {
      const fixA = a.gainLabel === 'Fix now' ? 1 : 0;
      const fixB = b.gainLabel === 'Fix now' ? 1 : 0;
      if (fixA !== fixB) return fixB - fixA;
      return b.hours / effortMinutes(b.effort) - a.hours / effortMinutes(a.effort);
    })
    .slice(0, 3);
}

export function openImproveHours(home: HomeSnapshot) {
  return improvements(home)
    .filter((entry) => !entry.done)
    .reduce((sum, entry) => sum + entry.hours, 0);
}

export function improveWhy(id: string, home: HomeSnapshot) {
  const entry = improvements(home).find((item) => item.id === id);
  const reason = RSN[id];
  const body = WBX[id] || EXPL[id] || entry?.why || '';
  const evidence = reason ? `The evidence: ${reason.why.join('. ')}.` : '';
  return [body, evidence].filter(Boolean).join('\n\n');
}

/** Solved conversations, this week against the week before, from the 14-day series. */
export function weekTrend() {
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const before = sum(LIVE.daily.slice(0, 7));
  const after = sum(LIVE.daily.slice(7));
  return { before, after, pct: Math.round(((after - before) / before) * 100) };
}

/** Where the open hours sit, by kind. Fixes carry no hours (they block other work), so they count instead. */
export function hoursByKind(home: HomeSnapshot) {
  const open = improvements(home).filter((entry) => !entry.done);
  return IMPROVE_TABS.filter((tab) => tab.id !== 'all').map((tab) => {
    const items = open.filter((entry) => entry.category === tab.id);
    return {
      id: tab.id as ImproveTab,
      label: tab.label,
      count: items.length,
      hours: items.reduce((sum, entry) => sum + entry.hours, 0),
      urgent: items.filter((entry) => entry.fix).length,
    };
  });
}

/** The longer explanation behind an improvement, without the evidence list. */
export function improveBody(id: string) {
  return WBX[id] || EXPL[id] || '';
}

export type Asked = { text: string; cites: string[] };

/**
 * Answers a question about the crew from the numbers on this page. It only says what the
 * data supports, and names the improvements it is leaning on so the person can open them.
 */
export function askImprove(question: string, home: HomeSnapshot): Asked | null {
  const q = question.toLowerCase();
  const all = improvements(home);
  const open = all.filter((entry) => !entry.done);
  const has = (id: string) => open.some((entry) => entry.id === id);
  const rate = Math.round((LIVE.solved / LIVE.conv) * 100);

  if (/first|fastest|priorit|biggest|opportunit|where.*start|most/.test(q)) {
    const wins = quickWins(home);
    if (!wins.length) return { text: 'Nothing is waiting. Your crew is in good shape.', cites: [] };
    const total = wins.reduce((sum, entry) => sum + entry.hours, 0);
    const lines = wins.map((entry, index) => `${index + 1}. ${entry.cardTitle}${entry.hours ? ` (+${entry.hours} hrs a month)` : ' (blocking other work)'}`);
    return {
      text: `Start with these three. They are worth about ${total} hours a month and take under ten minutes.\n${lines.join('\n')}`,
      cites: wins.map((entry) => entry.id),
    };
  }

  if (/human|person|people|escalat|hand(ed)? off|handed|hand over/.test(q)) {
    const reasons: string[] = [];
    const cites: string[] = [];
    if (has('hr')) { reasons.push('140 HR questions a month, because your HR policies are not shared (+16 hrs)'); cites.push('hr'); }
    if (has('tr')) { reasons.push('286 requests a month that need work done, because Ticket Resolver is not live (+67 hrs)'); cites.push('tr'); }
    if (has('entra')) { reasons.push('4 password resets, because the Entra ID connection expired'); cites.push('entra'); }
    if (has('fac')) { reasons.push('23 Facilities requests with no article to answer from (+3 hrs)'); cites.push('fac'); }
    return {
      text: `${LIVE.handed} of ${LIVE.conv} conversations went to a person in ${LIVE.days} days (${100 - rate}%). The causes you can fix:\n${reasons.map((line) => `• ${line}`).join('\n') || '• Nothing fixable is open right now.'}`,
      cites,
    };
  }

  if (/underperform|falling|which.*(worker|agent)|worker.*perform|(worker|agent).*(perform|short|behind)/.test(q)) {
    const lines = [`Employee Concierge is live and solved ${rate}% in chat, with ${LIVE.csat}% saying it helped.`];
    const cites: string[] = [];
    if (has('tr')) { lines.push('Ticket Resolver is not live, so about 286 requests a month wait for a person.'); cites.push('tr'); }
    if (has('kc')) { lines.push('Knowledge Curator is ready but not started, so articles go stale.'); cites.push('kc'); }
    if (has('sh')) { lines.push('Software Handler is not set up, so licences wait for a person.'); cites.push('sh'); }
    return { text: lines.join('\n'), cites };
  }

  if (/email|portal/.test(q)) {
    return {
      text: `Your crew answers in Slack today. Email and portal tickets go to Ticket Resolver, which is ${workerStatus('tr', home) === 'live' ? 'live' : 'not live yet'}${has('tr') ? ', so about 286 requests a month still wait for a person' : ''}. ${has('teams') ? 'About 31% of employees use Teams and cannot reach the Concierge yet, so many still email.' : ''}`.trim(),
      cites: ['tr', 'teams'].filter(has),
    };
  }

  if (/chang|last week|compar|drop|trend|this week|resolution|rate/.test(q)) {
    const t = weekTrend();
    const slip = has('entra')
      ? 'What did slip: the Entra ID connection expired 2 hours ago, so 4 password resets went to people. Reconnect it first.'
      : 'Nothing needs urgent attention right now.';
    return {
      text: `Solved conversations: ${t.after} this week, ${t.pct >= 0 ? 'up' : 'down'} from ${t.before} the week before (${t.pct >= 0 ? '+' : ''}${t.pct}%). I don't see a drop in volume. ${slip}`,
      cites: has('entra') ? ['entra'] : [],
    };
  }

  return null;
}

export function improveAnswer(question: string, home: HomeSnapshot, focusId?: string) {
  const q = question.toLowerCase();
  if (/^why “/.test(q) && focusId) return improveWhy(focusId, home);
  const asked = askImprove(question, home);
  if (asked) return asked.text;
  if (/expand/.test(q) && /hr/.test(q)) {
    return 'You’re live for IT. HR questions can be answered today by sharing HR policies, about 16 hours a month. To do HR work, like updating leave, you need a worker that acts in Workday. That isn’t part of your crew yet. Start with what you can do today: share HR policies.';
  }
  if (/buy/.test(q)) {
    return 'Not for IT. The 5 workers IT needs are all on your Pro plan. You’d need Enterprise for Problem Finder, and HR work needs a worker that isn’t in your crew yet.';
  }
  if (/fastest/.test(q)) {
    const open = improvements(home).filter((entry) => !entry.done);
    const best = [...open].sort(
      (a, b) => b.hours / (b.effort === '1 min' ? 1 : 5) - a.hours / (a.effort === '1 min' ? 1 : 5),
    )[0];
    if (!best) return 'Nothing is waiting. Your crew is in good shape.';
    return `${best.title}. ${best.why} It takes ${best.effort}.`;
  }
  if (/why this order|order\?|skip/.test(q)) {
    return 'Anything broken comes first, because it blocks other work. Then the biggest win you can do today, then the next three. Ideas that need a purchase, or that wait on something else, come later.';
  }
  return 'I can explain any insight, what a worker does, or what to do next. Try a question below.';
}
