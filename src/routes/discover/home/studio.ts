import { DEFAULT_ASSUMPTIONS } from '../../../lib/roi/config';
import { money } from '../../../lib/roi/format';
import { getAssumptions } from '../../../lib/roi/store';
import { workerValue } from '../../../lib/roi/value';

export type HomeMode = 'pre' | 'live';
export type WorkerStatus = 'live' | 'ready' | 'setup' | 'off';

const LIVE_DAYS = 14;

export const LIVE = {
  days: LIVE_DAYS,
  conv: 612,
  solved: 401,
  handed: 186,
  /** The Concierge's hours over the live window: its 30-day hours from the shared dataset, scaled to the days live. */
  hrs: Math.round((workerValue('conc', '30', DEFAULT_ASSUMPTIONS).hours * LIVE_DAYS) / 30),
  csat: 91,
  daily: [22, 31, 38, 41, 36, 18, 15, 44, 49, 52, 47, 51, 24, 19],
};

export const STATUS_LABEL: Record<WorkerStatus, string> = {
  live: 'Live',
  ready: 'Ready to start',
  setup: 'Setting up',
  off: 'Not set up',
};

export const CREW = [
  { id: 'conc', name: 'Employee Concierge', line: 'The front door. Answers, then hands work on.', hrs: 78 },
  { id: 'kc', name: 'Knowledge Curator', line: 'Writes what’s missing. Retires what’s stale.', hrs: 9 },
  { id: 'tr', name: 'Ticket Resolver', line: 'Fixes the tickets it can. Asks before the rest.', hrs: 67 },
  { id: 'sh', name: 'Software Handler', line: 'Licences and access, asked for and given back.', hrs: 40 },
  { id: 'hh', name: 'Hardware Handler', line: 'Laptops and devices, in and out.', hrs: 18 },
] as const;

export const HOME_CHIPS = [
  'What should I do next?',
  'How much have we saved?',
  'How do I expand to HR?',
] as const;

export const HOME_SUGGESTIONS = [
  'What should I do next?',
  'What does “Answer HR questions too” mean?',
  'How much have we saved?',
] as const;

export const EXPL: Record<string, string> = {
  deploy:
    'The Concierge is the front door. Until it’s live, no one can reach your crew. Starting it for your IT team first means the people who know the answers see it before anyone else does.',
  entra:
    'Your workers reach Entra ID to reset passwords. The connection expired, so the Concierge couldn’t finish 4 resets and handed them to Service Desk L2. Reconnecting takes about a minute and fixes it for every worker at once.',
  hr: 'Last month, 140 requests were HR questions, like leave and benefits. The Concierge can’t see your HR policies, so it hands every one to the HR Helpdesk. Sharing HR policies lets it answer about 105 of them, roughly 16 hours a month. Only employees get these answers, not contractors.',
  tr: 'When a request needs work done, like granting software, the Concierge passes it on. Today no live worker can take it, so a person does. Ticket Resolver would take about 286 of these a month and follow your SOPs. It asks before changing anything, unless you allow it.',
  vpn: '12 people marked VPN answers as unhelpful. They all came from one article that still describes the old VPN client. The Knowledge Curator can draft an update for you to approve.',
  kc: 'The Knowledge Curator reads what your team fixes and drafts articles from it. You approve each one. More articles means the Concierge answers more on its own next month.',
  fac: 'Facilities requests, like badges and desks, have no articles. So the Concierge can’t help and hands them all to Workplace Services.',
  ent: 'Enterprise adds four workers. Problem Finder alone would look at repeat tickets, like the 48 VPN drop-outs last month, and find the one cause behind them.',
};

export type Insight = {
  id: string;
  title: string;
  why: string;
  hours: number;
  gainLabel?: string;
  button: string;
  done: boolean;
};

export type HomeSnapshot = {
  mode: HomeMode;
  status: Partial<Record<string, WorkerStatus>>;
  fixed: Partial<Record<string, boolean>>;
  hrShared: boolean;
};

export function workerStatus(id: string, home: HomeSnapshot): WorkerStatus {
  const override = home.status[id];
  if (override) return override;
  if (home.mode === 'pre') {
    if (id === 'conc') return 'ready';
    if (id === 'tr' || id === 'kc') return 'setup';
    return 'off';
  }
  if (id === 'conc') return 'live';
  if (id === 'kc') return 'ready';
  if (id === 'tr') return 'setup';
  return 'off';
}

export function concLive(home: HomeSnapshot) {
  return workerStatus('conc', home) === 'live';
}

export function insights(home: HomeSnapshot): Insight[] {
  const list: Insight[] = [];
  if (home.mode === 'pre') {
    list.push({
      id: 'deploy',
      title: 'Start the Concierge',
      why: 'Your replay says it would answer 520 requests a month. Start with your IT team. One switch turns it off.',
      hours: 78,
      button: 'Start',
      done: concLive(home),
    });
  }
  if (home.mode === 'live') {
    list.push({
      id: 'entra',
      title: 'Reconnect Entra ID',
      why: 'The connection expired 2 hours ago. 4 password resets went to people instead.',
      hours: 0,
      gainLabel: 'Fix now',
      button: 'Reconnect',
      done: !!home.fixed.entra,
    });
  }
  list.push({
    id: 'hr',
    title: 'Answer HR questions too',
    why: 'You only cover IT today. 140 HR questions a month still go to people. Share HR policies with the Concierge.',
    hours: 16,
    button: 'Share HR policies',
    done: home.hrShared,
  });
  list.push({
    id: 'tr',
    title: 'Start Ticket Resolver',
    why: '286 requests a month wait for a person. It’s a few steps from ready.',
    hours: 67,
    button: 'Set it up',
    done: workerStatus('tr', home) === 'live',
  });
  if (home.mode === 'live') {
    list.push({
      id: 'vpn',
      title: 'Refresh the VPN article',
      why: '12 people marked VPN answers unhelpful this week. The article is 14 months old.',
      hours: 3,
      button: 'Ask Knowledge Curator',
      done: !!home.fixed.kcfix,
    });
  }
  list.push({
    id: 'kc',
    title: 'Start Knowledge Curator',
    why: 'It’s ready. It would write about 18 articles a month from your team’s fixes.',
    hours: 9,
    button: 'Review and start',
    done: workerStatus('kc', home) === 'live',
  });
  list.push({
    id: 'fac',
    title: 'Add Facilities articles',
    why: '23 requests last month had no answer to give.',
    hours: 3,
    button: 'Draft them',
    done: !!home.fixed.fac,
  });
  list.push({
    id: 'ent',
    title: 'Find the cause of repeat tickets',
    why: 'Problem Finder, on Enterprise, would look at 48 VPN drop-out tickets. One cause, one fix.',
    hours: 22,
    button: 'Compare plans',
    done: false,
  });
  return list.filter((item) => !item.done).concat(list.filter((item) => item.done));
}

export function openHours(home: HomeSnapshot) {
  return insights(home)
    .filter((item) => !item.done)
    .reduce((sum, item) => sum + item.hours, 0);
}

export function homeAnswer(question: string, home: HomeSnapshot, focusId?: string) {
  const q = question.toLowerCase();
  const open = insights(home).filter((item) => !item.done);
  const live = concLive(home);

  if (/expand/.test(q) && /hr/.test(q)) {
    return 'You’re live for IT. HR questions can be answered today by sharing HR policies, about 16 hours a month. To do HR work, like updating leave, you need a worker that acts in Workday. That isn’t part of your crew yet. Start with what you can do today: share HR policies.';
  }
  if (/why this order|order\?|skip/.test(q)) {
    const first = open[0];
    return `Anything broken comes first, because it blocks other work. Then the biggest win you can do today, then the next three. Ideas that need a purchase, or that wait on something else, come later.${first?.hours ? ` Skipping ${first.title} leaves about ${first.hours} hours a month on the table.` : ''}`;
  }
  if (/next|should i do/.test(q)) {
    const top = open.slice(0, 3);
    if (!top.length) return 'Nothing is waiting. Your crew is in good shape.';
    const lines = top
      .map((item, index) => `${index + 1}. ${item.title}${item.hours ? ` · about ${item.hours} hours a month` : ''}`)
      .join('\n');
    return `In this order:\n${lines}\nThe first one takes about a minute.`;
  }
  if (/answer hr|hr question/.test(q) || /mean|insight/.test(q)) {
    const id = focusId && EXPL[focusId] ? focusId : 'hr';
    return EXPL[id];
  }
  if (/saved|save|worth|roi|hours/.test(q)) {
    if (home.mode === 'live' && live) {
      return `In ${LIVE.days} days the Concierge gave back ${LIVE.hrs} hours, about ${money(LIVE.hrs * getAssumptions().rate)}. It solved ${LIVE.solved} of ${LIVE.conv} with no ticket. Sharing HR policies and starting Ticket Resolver would add about 83 hours a month.`;
    }
    if (live) return 'It just started, so there’s nothing to count yet. Your replay expects about 78 hours a month.';
    return 'Nothing yet, because nothing is live. Your replay says the Concierge alone would give back about 78 hours a month.';
  }
  if (/enterprise|plan/.test(q)) {
    return 'Enterprise adds 4 workers and 32 more jobs. Based on last month, about 40 more hours a month.';
  }
  return 'I can explain any insight, what a worker does, or what to do next. Try a question below.';
}
