import sourceFreshservice from '../../../assets/discover/logo-freshservice.svg';
import sourceDrive from '../../../assets/onboarding/source-drive.png';
import logoEntra from '../../../assets/discover/logo-entra.svg';

export type WorkerStatus = 'live' | 'not_started';

export type ChannelId = 'portal' | 'email' | 'slack' | 'teams';

export type DeltaTone = 'good' | 'bad' | 'neutral';

export type AutonomyLevel = 'off' | 'suggest' | 'auto';

/** Shared brand marks for Scope connected-app cards (keyed by AppCard.id). */
export const appLogos: Record<string, string> = {
  fs: sourceFreshservice,
  entra: logoEntra,
  drive: sourceDrive,
};

export type WorkerStat = {
  id: string;
  value: string;
  unit?: string;
  label: string;
  hint: string;
  delta?: string;
  deltaTone?: DeltaTone;
  accent?: boolean;
  ledgerLink?: boolean;
};

export type FunnelCategory = {
  name: string;
  meta: string;
  alonePct: number;
  cleanPct: number;
  aloneTone?: 'warn' | 'good' | 'neutral';
  cleanTone?: 'warn' | 'good' | 'neutral';
};

export type FunnelData = {
  arrived: number;
  arrivedLabel: string;
  closed: number;
  closedPct: number;
  closedLabel: string;
  handed: number;
  handedPct: number;
  handedLabel: string;
  note: string;
  categories: FunnelCategory[];
  categoryNote: string;
  sparkLabel: string;
};

export type RoiLedger = {
  closedAlone: number;
  minSavedDefault: number;
  minSavedHint: string;
  hourlyDefault: number;
  hourlyHint: string;
  runCost: number;
  hoursLabel: string;
  fteLabel: string;
  grossLabel: string;
  netLabel: string;
  footnote: string;
};

export type FixCard = {
  id: string;
  kind: 'autonomy' | 'sop' | 'content' | 'placeholder';
  kindLabel: string;
  title: string;
  evidence: string;
  gain: string;
  placeholder?: boolean;
};

export type Responsibility = {
  key: string;
  body: string;
  linkLabel: string;
  tab: 'scope' | 'authority' | 'logs' | 'escalation';
};

export type LearnCard = {
  id: string;
  title: string;
  meta: string;
  duration: string;
  recommended?: boolean;
  tone: 'ai' | 'blue' | 'live';
};

export type DialRow = {
  id: string;
  name: string;
  description: string;
  evidence: string;
  level: AutonomyLevel;
  locked?: boolean;
  lockedLabel?: string;
};

export type NeverRule = {
  id: string;
  text: string;
};

export type WorkspaceCategory = {
  id: string;
  name: string;
  note?: string;
  volume: string;
  humanTime: string;
  hisTime: string;
  on: boolean;
};

export type WorkspaceCard = {
  id: string;
  name: string;
  detail: string;
  on: boolean;
  offReason?: string;
  categories: WorkspaceCategory[];
};

export type SopRow = {
  id: string;
  name: string;
  workspace: string;
  workspaceTone: 'it' | 'hr' | 'facilities' | 'other';
  runs: number;
  clean: string;
};

export type AppPerm =
  | { id: string; name: string; description: string; kind: 'always' }
  | { id: string; name: string; description: string; kind: 'toggle'; on: boolean }
  | { id: string; name: string; description: string; kind: 'not_granted' | 'locked' };

export type AppCard = {
  id: string;
  name: string;
  detail: string;
  perms: AppPerm[];
};

export type LogOutcome = 'closed' | 'handed' | 'guardrail' | 'stopped';

export type LogRow = {
  id: string;
  time: string;
  ticket: string;
  sop: string;
  action: string;
  cited: string;
  outcome: LogOutcome;
  outcomeLabel: string;
};

import type { OverviewVisual } from './overviewVisual';
import {
  conciergeOverviewVisual,
  curatorOverviewVisual,
  resolverOverviewVisual,
} from './overviewVisual';
import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../../../lib/roi/config';
import { money } from '../../../lib/roi/format';
import { fleetNet, heroNetLabel, netFor, performanceFor, type LegacyId } from '../../../lib/roi/legacy';
import { getAssumptions } from '../../../lib/roi/store';

/** The "hours freed" figures for one worker page, from the shared ROI dataset. */
function roiFor(a: Assumptions, id: LegacyId) {
  const p = performanceFor(a, id);
  return {
    hourlyDefault: a.rate,
    runCost: p.money.runCost,
    hoursLabel: p.hoursLabel,
    fteLabel: p.fteLabel,
    grossLabel: p.grossLabel,
    netLabel: p.netLabel,
  };
}

function conciergeFootnote(a: Assumptions): string {
  return `Fleet ROI on Crews (${money(fleetNet(a))}/mo) is this ${money(netFor(a, 'conc'))} plus Ticket Resolver’s ${money(netFor(a, 'tr'))} and Knowledge Curator’s ${money(netFor(a, 'kc'))}, keep all three pages in lockstep if assumptions change.`;
}

export type WorkerPage = {
  id: string;
  name: string;
  status: WorkerStatus;
  day?: number;
  roleLine: string;
  subtitle: string;
  channels: ChannelId[];
  overviewVisual?: OverviewVisual;
  heroRoi?: {
    net: string;
    trend: string;
    cumulative: string;
    explainer: string;
  };
  notStarted?: {
    projectedFte: string;
    projectedNote: string;
    startLabel: string;
  };
  overview?: {
    rangeLabel: string;
    stats: WorkerStat[];
    funnel: FunnelData;
    roi: RoiLedger;
    fixes: FixCard[];
    fixCount: number;
    responsibilities: Responsibility[];
    learn: LearnCard[];
  };
  authority: {
    dials: DialRow[];
    never: NeverRule[];
    escalation: string;
    /** Shown under the dials when external-facing work stays reviewed. */
    ceiling?: string;
  };
  scope: {
    explainer: string;
    workspaces: WorkspaceCard[];
    sops: SopRow[];
    sopTotal: number;
    sopNote: string;
    appsCeil: string;
    apps: AppCard[];
    appsFootnote: string;
    identityNote: string;
    identity: string[];
  };
  logs: {
    empty?: string;
    filters: { id: string; label: string }[];
    rows: LogRow[];
    /** Curator’s article log hides ticket-shaped columns. */
    columns?: {
      subject?: string;
      action?: string;
      hideSop?: boolean;
      hideCited?: boolean;
    };
  };
};

const sharedEscalation =
  'IT work → IT Support, 8 people, 24/7. HR work → HR Team, 4 people. Everything else → Maya Chen, the required catch-all. Routing follows the work, not it, the same three rows apply no matter which worker was holding it.';

const sharedWorkspacesBase: WorkspaceCard[] = [
  {
    id: 'it',
    name: 'IT',
    detail: '612 knowledge items · service catalogue, runbooks',
    on: true,
    categories: [
      {
        id: 'password',
        name: 'Password & access',
        volume: '1,204/mo',
        humanTime: '8 min',
        hisTime: '38 sec',
        on: true,
      },
      {
        id: 'software',
        name: 'Software & licences',
        volume: '428/mo',
        humanTime: '14 min',
        hisTime: '51 sec',
        on: true,
      },
      {
        id: 'hardware',
        name: 'Hardware failure',
        note: 'Hardware Handler covers this better',
        volume: '1,840/mo',
        humanTime: '34 min',
        hisTime: '-',
        on: false,
      },
    ],
  },
  {
    id: 'hr',
    name: 'HR',
    detail: '318 knowledge items · policies, handbook, benefits',
    on: true,
    categories: [
      {
        id: 'policy',
        name: 'Policy questions',
        volume: '318/mo',
        humanTime: '11 min',
        hisTime: '44 sec',
        on: true,
      },
    ],
  },
  {
    id: 'finance',
    name: 'Finance',
    detail: 'Off, no expense policy in the library yet',
    on: false,
    offReason: 'no expense policy in the library yet',
    categories: [
      {
        id: 'expenses',
        name: 'Expenses',
        note: 'Needs the expense policy first',
        volume: '203/mo',
        humanTime: '19 min',
        hisTime: '-',
        on: false,
      },
    ],
  },
];

const resolverSops: SopRow[] = [
  {
    id: 'password',
    name: 'Password and access recovery',
    workspace: 'IT',
    workspaceTone: 'it',
    runs: 1204,
    clean: '94%',
  },
  {
    id: 'desk',
    name: 'Desk or meeting room booking',
    workspace: 'Facilities',
    workspaceTone: 'facilities',
    runs: 402,
    clean: '97%',
  },
  {
    id: 'licence',
    name: 'Software licence request',
    workspace: 'IT',
    workspaceTone: 'it',
    runs: 428,
    clean: '91%',
  },
  {
    id: 'leave',
    name: 'Leave and holiday questions',
    workspace: 'HR',
    workspaceTone: 'hr',
    runs: 318,
    clean: '97%',
  },
  {
    id: 'card',
    name: 'Building access card',
    workspace: 'Facilities',
    workspaceTone: 'facilities',
    runs: 164,
    clean: '95%',
  },
  {
    id: 'vpn',
    name: 'VPN not connecting',
    workspace: 'IT',
    workspaceTone: 'it',
    runs: 96,
    clean: '88%',
  },
];

const resolverApps: AppCard[] = [
  {
    id: 'fs',
    name: 'Freshservice',
    detail: 'Tickets, assets, CMDB',
    perms: [
      {
        id: 'read-tickets',
        name: 'Read tickets',
        description: 'Open a ticket, read its history and thread',
        kind: 'always',
      },
      {
        id: 'write-tickets',
        name: 'Write tickets',
        description: 'Update, close, reassign, what it needs for Auto',
        kind: 'toggle',
        on: true,
      },
      {
        id: 'read-assets',
        name: 'Read assets',
        description: 'Look up a device record for context',
        kind: 'toggle',
        on: true,
      },
      {
        id: 'write-assets',
        name: 'Write assets',
        description: 'Not granted to the Studio, nothing to turn on',
        kind: 'not_granted',
      },
    ],
  },
  {
    id: 'entra',
    name: 'Microsoft Entra ID',
    detail: 'Accounts, groups, password resets',
    perms: [
      {
        id: 'reset',
        name: 'Reset password',
        description: 'What "Grant access" actually does today',
        kind: 'toggle',
        on: true,
      },
      {
        id: 'add-group',
        name: 'Add to group',
        description: 'Additive only, never a removal',
        kind: 'toggle',
        on: true,
      },
      {
        id: 'roles',
        name: 'Remove / change roles',
        description: 'A platform Never rule, not a setting, see Authority',
        kind: 'locked',
      },
    ],
  },
  {
    id: 'drive',
    name: 'Google Drive',
    detail: 'Policy documents',
    perms: [
      {
        id: 'read',
        name: 'Read documents',
        description: 'Cites these in replies and proposed fixes',
        kind: 'toggle',
        on: true,
      },
      {
        id: 'write',
        name: 'Write / edit documents',
        description: "Not granted, that's Knowledge Curator's job",
        kind: 'not_granted',
      },
    ],
  },
];

export const resolverPage: WorkerPage = {
  id: 'resolver',
  name: 'Ticket Resolver',
  status: 'live',
  day: 47,
  roleLine: 'Works your ticket queue end to end, following your SOPs · Level 1',
  subtitle: 'Works your ticket queue · Level 1',
  channels: ['portal', 'email'],
  overviewVisual: resolverOverviewVisual,
  heroRoi: {
    net: heroNetLabel(DEFAULT_ASSUMPTIONS, 'tr'),
    trend: '▲ 18% vs the previous 30 days',
    cumulative: '$40,800 saved since it went live, Mar 2026',
    explainer: "After what it costs to run, the part that's actually yours to keep. Overview shows the arithmetic.",
  },
  overview: {
    rangeLabel: 'Last 30 days',
    stats: [
      {
        id: 'took',
        value: '1,748',
        label: 'Tickets it took',
        hint: "More arriving isn't good or bad, it's just demand",
        delta: '↑ 7%',
        deltaTone: 'neutral',
      },
      {
        id: 'clean',
        value: '94.1',
        unit: '%',
        label: 'Clean resolution',
        hint: '79 of the 1,348 it closed came back · 89% of requesters rated it well',
        delta: '↑ 2.3 pts',
        deltaTone: 'good',
      },
      {
        id: 'time',
        value: '42',
        unit: ' sec',
        label: 'Its time per ticket',
        hint: 'Against a 9.8 min human baseline',
        delta: '↓ 9%',
        deltaTone: 'good',
      },
      {
        id: 'freed',
        value: '204',
        unit: ' hrs',
        label: 'Human time freed · ≈1.3 FTE',
        hint: '9.1 min saved on each of 1,348 it closed alone',
        delta: '↑ 18%',
        deltaTone: 'good',
        accent: true,
        ledgerLink: true,
      },
    ],
    funnel: {
      arrived: 1748,
      arrivedLabel: 'arrived on Portal and Email',
      closed: 1348,
      closedPct: 77.1,
      closedLabel: 'Closed by it',
      handed: 400,
      handedPct: 22.9,
      handedLabel: 'Handed to a person',
      note: 'Every ticket lands in one of those two, nothing is abandoned the way a chat can be. 18 of the 400 were guardrail stops: it could have acted and chose not to.',
      categories: [
        {
          name: 'Password & access',
          meta: 'IT · 1,079 tickets · its biggest',
          alonePct: 86,
          cleanPct: 93.4,
          cleanTone: 'warn',
        },
        {
          name: 'Software & licences',
          meta: 'IT · 384 tickets',
          alonePct: 70,
          cleanPct: 95.5,
        },
        {
          name: 'Policy questions',
          meta: 'HR · 285 tickets',
          alonePct: 55,
          cleanPct: 96.2,
          cleanTone: 'good',
        },
      ],
      categoryNote:
        'It is most self-sufficient where it does most of the work, and least accurate there too, both fixes on the right are aimed at this row. Its three categories hold 1,950 a month; the other 202 arrived on Slack and Teams, which Employee Concierge fronts.',
      sparkLabel: 'Closed without a person · 30 days · up from 73%',
    },
    roi: {
      closedAlone: 1348,
      minSavedDefault: 9.1,
      minSavedHint: 'Its categories take a person 9.8 min; they take it 42 sec',
      hourlyHint: 'A $88,000-a-year support analyst, salary and overhead included',
      ...roiFor(DEFAULT_ASSUMPTIONS, 'tr'),
      footnote:
        'The 400 tickets it handed over earn nothing here, even though it triaged and briefed every one and the people who picked them up rated those briefs 4.6 out of 5. Counting only what it finished alone makes this the floor, not the ceiling.',
    },
    fixes: [
      {
        id: 'auto-reply',
        kind: 'autonomy',
        kindLabel: 'Raise autonomy',
        title: 'Let it send Password & access replies without your review',
        evidence:
          '1,079 drafted in this category · 96.4% went out with no edit, against 87% across all its work',
        gain: 'Takes ~1,040 a month out of your review queue, about 17 hrs back',
      },
      {
        id: 'sop-leaver',
        kind: 'sop',
        kindLabel: 'Write a SOP',
        title: "Software licence reassignment has no SOP, so it hands over every one",
        evidence:
          "84 of its 400 handovers were the same shape, a leaver's licence moving to a new joiner. The licence request SOP doesn't cover it.",
        gain: 'One SOP and it closes ~84 a month itself',
      },
      {
        id: 'kb-204',
        kind: 'content',
        kindLabel: 'Edit content',
        title: "KB-204 doesn't cover the new SSO sign-in, its most-cited article",
        evidence: 'Cited 1,079 times · 61 of its 79 reopens last month came back on it',
        gain: 'Cuts its reopens by about 77%',
      },
    ],
    fixCount: 7,
    responsibilities: [
      {
        key: 'Handles',
        body: 'Password & access and Software & licences in IT, Policy questions in HR, 3 of the 5 categories it could take. On Portal and Email only; chat belongs to Employee Concierge.',
        linkLabel: 'Scope →',
        tab: 'scope',
      },
      {
        key: 'Alone',
        body: 'Sorts, summarises and grants access without asking anyone. Drafts replies and proposed fixes for a person to approve first.',
        linkLabel: 'Authority →',
        tab: 'authority',
      },
      {
        key: 'Never',
        body: 'Critical or High priority work, MFA resets, role or permission changes, anything in production, locked, whatever the dials say.',
        linkLabel: 'Authority →',
        tab: 'authority',
      },
      {
        key: 'Stops to',
        body: 'IT Support for IT work, HR Team for HR, Maya Chen for everything else. Routing follows the work, not it.',
        linkLabel: 'Escalation →',
        tab: 'escalation',
      },
    ],
    learn: [
      {
        id: 'does',
        title: 'What Ticket Resolver actually does',
        meta: 'The job in plain language, queue in, SOP applied, answer or handover out.',
        duration: '4 min watch',
        tone: 'ai',
      },
      {
        id: 'sops',
        title: 'How its SOPs decide its answers',
        meta: 'Why the same question gets the same answer every time, and what happens when no SOP matches.',
        duration: '6 min watch',
        tone: 'blue',
      },
      {
        id: 'autonomy',
        title: 'Raising its autonomy safely',
        meta: 'What Suggest and Auto really change, and how much evidence is enough before you move a dial.',
        duration: '5 min read · you have one raise waiting above',
        recommended: true,
        tone: 'live',
      },
    ],
  },
  authority: {
    dials: [
      {
        id: 'sort',
        name: 'Sort and prioritise',
        description: 'Category, priority and group on arrival',
        evidence: '1,748 done\n99.2% right',
        level: 'auto',
      },
      {
        id: 'summarise',
        name: 'Summarise the thread',
        description: 'Internal only, a person reads it first',
        evidence: '1,748 done\ninternal',
        level: 'auto',
      },
      {
        id: 'reply',
        name: 'Write the reply',
        description: 'The message that reaches the requester',
        evidence: '1,304 drafted\n87% unedited',
        level: 'suggest',
      },
      {
        id: 'fix',
        name: 'Propose a fix',
        description: 'The remedy for someone else to run',
        evidence: '312 proposed\n91% accepted',
        level: 'suggest',
      },
      {
        id: 'grant',
        name: 'Grant access',
        description: 'Resets, unlocks, group membership',
        evidence: '421 done\nnone reversed',
        level: 'auto',
      },
      {
        id: 'handover',
        name: 'Hand over to a person',
        description: 'Writes the brief and routes it',
        evidence: '400 handed\n4.6/5 rated',
        level: 'auto',
        locked: true,
        lockedLabel: "Can't be turned off",
      },
    ],
    never: [
      { id: 'priority', text: 'Go above Critical or High priority, always to a person' },
      { id: 'mfa', text: 'Reset multi-factor authentication' },
      { id: 'prod', text: 'Change anything in production' },
      { id: 'roles', text: 'Change roles or permissions' },
      { id: 'close', text: "Close something the requester hasn't confirmed" },
    ],
    escalation: sharedEscalation,
  },
  scope: {
    explainer:
      "Workspace = what it can see. Categories = what it's actually responsible for. Being on for IT only means it's allowed inside the IT domain, its knowledge, its SOPs, its escalation path. It's the categories switched on underneath that say what it actually picks up. Other workers can share the same workspace with different categories lit up.",
    workspaces: sharedWorkspacesBase,
    sops: resolverSops,
    sopTotal: 23,
    sopNote:
      "Categories are demand, what kind of ticket. SOPs are supply, the one documented process that handles it. A category above can't go on until its SOP is assigned here.",
    appsCeil:
      "Freshservice, Entra ID and Drive are connected once, platform-wide, in Settings → Connected Apps, that's where the ceiling gets set. Nothing below can exceed it. What you're setting here is narrower: which of that granted ceiling this one worker is allowed to use.",
    apps: resolverApps,
    appsFootnote:
      'It reads knowledge as the requester who raised the ticket, never an article they couldn’t have opened themselves.',
    identityNote:
      'Never your login, never a shared admin account, every action is under its own named, scoped identity, so a security review can tell exactly what it did.',
    identity: [
      'svc-ticketresolver@freshservice  ·  scope: Tickets:ReadWrite, Assets:Read',
      'svc-ticketresolver@entra-id  ·  scope: PasswordReset, GroupMembership:Add',
    ],
  },
  logs: {
    filters: [
      { id: 'all', label: 'All · 61' },
      { id: 'closed', label: 'Closed · 54' },
      { id: 'handed', label: 'Handed over · 7' },
      { id: 'stopped', label: 'Stopped · 1' },
    ],
    rows: [
      {
        id: '1',
        time: '09:14',
        ticket: '#4818',
        sop: 'Password recovery',
        action: 'Reset the password, confirmed login',
        cited: 'KB-204',
        outcome: 'closed',
        outcomeLabel: 'Closed · 38s',
      },
      {
        id: '2',
        time: '09:11',
        ticket: '#4817',
        sop: 'No SOP matched',
        action: 'Investigated, wrote a brief, handed to Maya',
        cited: '-',
        outcome: 'handed',
        outcomeLabel: 'Handed over',
      },
      {
        id: '3',
        time: '09:04',
        ticket: '#4816',
        sop: 'Software licence',
        action: 'Granted Confluence access from a spare seat',
        cited: 'KB-311',
        outcome: 'closed',
        outcomeLabel: 'Closed · 51s',
      },
      {
        id: '4',
        time: '08:58',
        ticket: '#4815',
        sop: 'Leave questions',
        action: 'Answered a parental leave question',
        cited: 'HR-18',
        outcome: 'closed',
        outcomeLabel: 'Closed · 44s',
      },
      {
        id: '5',
        time: '08:52',
        ticket: '#4812',
        sop: 'Password recovery',
        action: 'Drafted the reply, you approved unchanged',
        cited: 'KB-204',
        outcome: 'closed',
        outcomeLabel: 'Closed · 2m',
      },
      {
        id: '6',
        time: '08:40',
        ticket: '#4821',
        sop: 'Password recovery',
        action: 'Stopped at step 4, the fix needed a role change',
        cited: 'KB-204',
        outcome: 'guardrail',
        outcomeLabel: 'Guardrail',
      },
      {
        id: '7',
        time: '08:22',
        ticket: '#4808',
        sop: 'VPN not connecting',
        action: 'Walked through 5 steps, resolved on the fifth',
        cited: 'RB-77',
        outcome: 'closed',
        outcomeLabel: 'Closed · 6m',
      },
      {
        id: '8',
        time: '08:05',
        ticket: '#4804',
        sop: 'No SOP matched',
        action: "Leaver's licence moving to a new joiner, no SOP covers it, routed to IT Support",
        cited: 'KB-311',
        outcome: 'handed',
        outcomeLabel: 'Handed over',
      },
    ],
  },
};

export const conciergePage: WorkerPage = {
  id: 'concierge',
  name: 'Employee Concierge',
  status: 'live',
  day: 34,
  roleLine: 'Answers employees in chat before a ticket is raised · Level 1',
  subtitle: 'Answers employees in chat · Level 1',
  channels: ['slack', 'teams'],
  overviewVisual: conciergeOverviewVisual,
  heroRoi: {
    net: heroNetLabel(DEFAULT_ASSUMPTIONS, 'conc'),
    trend: '▲ 12% vs the previous 30 days',
    cumulative: '$18,400 saved since it went live, Apr 2026',
    explainer: 'After what it costs to run, the part that’s actually yours to keep. Overview shows the arithmetic.',
  },
  overview: {
    rangeLabel: 'Last 30 days',
    stats: [
      {
        id: 'took',
        value: '2,100',
        label: 'Conversations it took',
        hint: "More arriving isn't good or bad, it's just demand",
        delta: '↑ 5%',
        deltaTone: 'neutral',
      },
      {
        id: 'deflect',
        value: '80.5',
        unit: '%',
        label: 'Deflected with no ticket',
        hint: '1,690 chats ended without raising a ticket',
        delta: '↑ 1.8 pts',
        deltaTone: 'good',
      },
      {
        id: 'time',
        value: '35',
        unit: ' sec',
        label: 'Its time per chat',
        hint: 'Against a ~4 min human baseline for the same question',
        delta: '↓ 6%',
        deltaTone: 'good',
      },
      {
        id: 'freed',
        value: '96',
        unit: ' hrs',
        label: 'Human time freed · ≈0.6 FTE',
        hint: 'Saved on each of 1,690 it deflected alone',
        delta: '↑ 12%',
        deltaTone: 'good',
        accent: true,
      },
    ],
    funnel: {
      arrived: 2100,
      arrivedLabel: 'arrived on Slack and Teams',
      closed: 1690,
      closedPct: 80.5,
      closedLabel: 'Deflected, no ticket',
      handed: 410,
      handedPct: 19.5,
      handedLabel: 'Escalated into a ticket',
      note: 'Of the 410 escalations, 202 land in Ticket Resolver’s categories (the same 202 on its Overview as arrived via Slack/Teams). The other 208 go to workspaces not yet live or straight to a person.',
      categories: [
        {
          name: 'Password & access',
          meta: 'IT · most of its volume',
          alonePct: 88,
          cleanPct: 94,
          cleanTone: 'good',
        },
        {
          name: 'Software & licences',
          meta: 'IT · often becomes a ticket',
          alonePct: 62,
          cleanPct: 91,
          aloneTone: 'warn',
        },
        {
          name: 'Policy questions',
          meta: 'HR · high deflection',
          alonePct: 91,
          cleanPct: 97,
          cleanTone: 'good',
        },
      ],
      categoryNote:
        'It answers from the same knowledge Ticket Resolver uses, just before a ticket exists. When it escalates into Resolver’s categories, those 202 are counted once on each page.',
      sparkLabel: 'Deflected without a ticket · 30 days · up from 78%',
    },
    roi: {
      closedAlone: 1690,
      minSavedDefault: 3.4,
      minSavedHint: 'A person spends ~4 min on the same chat; it spends 35 sec',
      hourlyHint: 'A $88,000-a-year support analyst, salary and overhead included',
      ...roiFor(DEFAULT_ASSUMPTIONS, 'conc'),
      footnote: conciergeFootnote(DEFAULT_ASSUMPTIONS),
    },
    fixes: [
      {
        id: 'ph-gap',
        kind: 'placeholder',
        kindLabel: 'Content gap',
        title: 'A repeat escalation topic needs a stronger article',
        evidence: 'Placeholder, populate once chat transcripts quantify the gap.',
        gain: 'Projected gain TBD from real transcripts',
        placeholder: true,
      },
      {
        id: 'ph-cat',
        kind: 'placeholder',
        kindLabel: 'Category',
        title: 'A category currently escalating 100% may already be answerable',
        evidence: 'Placeholder, flag until volume-backed claims land.',
        gain: 'Projected gain TBD',
        placeholder: true,
      },
    ],
    fixCount: 2,
    responsibilities: [
      {
        key: 'Handles',
        body: 'Chat on Slack and Teams across the same IT and HR workspaces Ticket Resolver uses. Portal and Email stay with Ticket Resolver.',
        linkLabel: 'Scope →',
        tab: 'scope',
      },
      {
        key: 'Alone',
        body: 'Answers from knowledge and raises a ticket when it can’t, both on Auto. It never gives an answer it can’t cite.',
        linkLabel: 'Authority →',
        tab: 'authority',
      },
      {
        key: 'Never',
        body: 'An answer without a citable source, that always becomes an escalation instead.',
        linkLabel: 'Authority →',
        tab: 'authority',
      },
      {
        key: 'Stops to',
        body: 'Same escalation registry as Ticket Resolver, routed by workspace. Routing follows the work, not it.',
        linkLabel: 'Escalation →',
        tab: 'escalation',
      },
    ],
    learn: [
      {
        id: 'does',
        title: 'What Employee Concierge actually does',
        meta: 'Chat in, knowledge out, or a ticket raised when citation fails.',
        duration: '3 min watch',
        tone: 'ai',
      },
      {
        id: 'cite',
        title: 'Why it refuses to guess',
        meta: 'The citation rule that turns a weak answer into an escalation.',
        duration: '4 min read',
        tone: 'blue',
      },
      {
        id: 'hand',
        title: 'How handoffs reach Ticket Resolver',
        meta: 'The 202 chats that become tickets in its categories, one number, two pages.',
        duration: '5 min read',
        recommended: true,
        tone: 'live',
      },
    ],
  },
  authority: {
    dials: [
      {
        id: 'answer',
        name: 'Answer from knowledge',
        description: 'Cite a source and reply in chat',
        evidence: '1,690 done\nhigh confidence',
        level: 'auto',
      },
      {
        id: 'raise',
        name: 'Raise a ticket',
        description: 'Open a ticket when it can’t answer safely',
        evidence: '410 raised\nreversible',
        level: 'auto',
      },
      {
        id: 'close',
        name: 'Close a ticket',
        description: 'Closing stays with Ticket Resolver once raised',
        evidence: 'Not its job',
        level: 'off',
        locked: true,
        lockedLabel: 'Resolver only',
      },
    ],
    never: [
      { id: 'cite', text: 'Give an answer it can’t cite a source for, escalate instead' },
      { id: 'close', text: 'Close a ticket it didn’t own end to end' },
    ],
    escalation: sharedEscalation,
  },
  scope: {
    explainer:
      'Same workspaces as Ticket Resolver, it’s answering the same knowledge, just before a ticket exists. Finance stays off for the same reason: no expense policy in the library yet.',
    workspaces: sharedWorkspacesBase,
    sops: resolverSops,
    sopTotal: 23,
    sopNote:
      'It reads from the same SOP library Ticket Resolver writes into, it doesn’t own separate SOPs. It answers from whichever ones cover a workspace it’s on.',
    appsCeil:
      'Same Freshservice / Entra / Drive ceiling as Ticket Resolver. Its write usage is narrower, it can open a ticket to escalate but not close one.',
    apps: [
      {
        id: 'fs',
        name: 'Freshservice',
        detail: 'Tickets, assets, CMDB',
        perms: [
          {
            id: 'read-tickets',
            name: 'Read tickets',
            description: 'Look up related tickets for context',
            kind: 'always',
          },
          {
            id: 'open-tickets',
            name: 'Open tickets',
            description: 'Raise a ticket when it escalates from chat',
            kind: 'toggle',
            on: true,
          },
          {
            id: 'close-tickets',
            name: 'Close tickets',
            description: "Ticket Resolver's job once it's raised",
            kind: 'locked',
          },
          {
            id: 'write-assets',
            name: 'Write assets',
            description: 'Not granted to the Studio, nothing to turn on',
            kind: 'not_granted',
          },
        ],
      },
      {
        id: 'entra',
        name: 'Microsoft Entra ID',
        detail: 'Accounts, groups, password resets',
        perms: [
          {
            id: 'reset',
            name: 'Reset password',
            description: 'Only via Ticket Resolver after escalation',
            kind: 'locked',
          },
          {
            id: 'read',
            name: 'Read directory',
            description: 'Confirm identity before answering access questions',
            kind: 'toggle',
            on: true,
          },
        ],
      },
      {
        id: 'drive',
        name: 'Google Drive',
        detail: 'Policy documents',
        perms: [
          {
            id: 'read',
            name: 'Read documents',
            description: 'Cites these in chat answers',
            kind: 'toggle',
            on: true,
          },
          {
            id: 'write',
            name: 'Write / edit documents',
            description: "Not granted, that's Knowledge Curator's job",
            kind: 'not_granted',
          },
        ],
      },
    ],
    appsFootnote: 'It cites knowledge as the employee who asked, never an article they couldn’t open themselves.',
    identityNote:
      'Never your login, never a shared admin account, every action is under its own named, scoped identity.',
    identity: [
      'svc-concierge@freshservice  ·  scope: Tickets:Create, Tickets:Read',
      'svc-concierge@slack  ·  scope: Chat:ReadWrite',
    ],
  },
  logs: {
    filters: [
      { id: 'all', label: 'All · 48' },
      { id: 'closed', label: 'Deflected · 39' },
      { id: 'handed', label: 'Escalated · 8' },
      { id: 'stopped', label: 'Stopped · 1' },
    ],
    rows: [
      {
        id: '1',
        time: '2:14',
        ticket: '#4821',
        sop: 'Parental leave policy',
        action: 'Received Priya’s leave question, handed to Ticket Resolver with context',
        cited: '-',
        outcome: 'handed',
        outcomeLabel: 'Escalated · 8m 32s',
      },
      {
        id: '2',
        time: '10:18',
        ticket: 'Teams · DM',
        sop: 'Leave questions',
        action: 'Cited parental leave policy, no ticket raised',
        cited: 'HR-18',
        outcome: 'closed',
        outcomeLabel: 'Deflected · 41s',
      },
      {
        id: '3',
        time: '10:05',
        ticket: 'Slack · #facilities',
        sop: 'No SOP matched',
        action: 'Couldn’t cite a source, raised ticket #4829 for Resolver',
        cited: '-',
        outcome: 'handed',
        outcomeLabel: 'Escalated',
      },
      {
        id: '4',
        time: '09:51',
        ticket: 'Slack · DM',
        sop: 'Software licence',
        action: 'Answered spare-seat question from catalogue',
        cited: 'KB-311',
        outcome: 'closed',
        outcomeLabel: 'Deflected · 52s',
      },
      {
        id: '5',
        time: '09:40',
        ticket: 'Teams · #hr-ask',
        sop: 'Policy questions',
        action: 'Stopped, answer would have required an unpublished draft',
        cited: '-',
        outcome: 'guardrail',
        outcomeLabel: 'Guardrail',
      },
      {
        id: '6',
        time: '09:12',
        ticket: 'Slack · #it-help',
        sop: 'VPN not connecting',
        action: 'Five-step walkthrough, resolved on step 3',
        cited: 'RB-77',
        outcome: 'closed',
        outcomeLabel: 'Deflected · 2m',
      },
    ],
  },
};

export const curatorPage: WorkerPage = {
  id: 'curator',
  name: 'Knowledge Curator',
  status: 'live',
  roleLine: "Writes what's missing, fixes what's wrong, retires what's stale",
  subtitle: "Writes what's missing · Level 1",
  channels: [],
  overviewVisual: curatorOverviewVisual,
  authority: {
    dials: [
      {
        id: 'flag',
        name: 'Flag a gap',
        description: 'Internal, surfaces where knowledge is missing',
        evidence: '12 flagged\nthis month',
        level: 'suggest',
      },
      {
        id: 'retire',
        name: 'Retire a stale article',
        description: 'External-facing, needs a person before it takes effect',
        evidence: '25 done\nthis month',
        level: 'suggest',
      },
    ],
    never: [
      { id: 'publish', text: 'Publish without a person approving the draft' },
      { id: 'delete', text: 'Hard-delete an article, retire and archive only' },
    ],
    ceiling:
      'Both jobs default to Suggest, not Auto, she is writing or removing something a person could read, so nothing takes effect without approval.',
    escalation: sharedEscalation,
  },
  scope: {
    explainer:
      'IT and HR are on, she maintains the same knowledge Ticket Resolver and Employee Concierge read. Finance stays off: no expense policy in the library yet.',
    workspaces: [
      {
        id: 'it',
        name: 'IT',
        detail: 'Maintains the same 612 items Ticket Resolver reads from',
        on: true,
        categories: [
          {
            id: 'password',
            name: 'Password & access',
            volume: '-',
            humanTime: '-',
            hisTime: '-',
            on: true,
          },
          {
            id: 'software',
            name: 'Software & licences',
            volume: '-',
            humanTime: '-',
            hisTime: '-',
            on: true,
          },
        ],
      },
      {
        id: 'hr',
        name: 'HR',
        detail: 'Maintains the same 318 items Ticket Resolver reads from',
        on: true,
        categories: [
          {
            id: 'policy',
            name: 'Policy questions',
            volume: '-',
            humanTime: '-',
            hisTime: '-',
            on: true,
          },
        ],
      },
      {
        id: 'finance',
        name: 'Finance',
        detail: 'Off, no expense policy in the library yet',
        on: false,
        offReason: 'no expense policy in the library yet',
        categories: [
          {
            id: 'expenses',
            name: 'Expenses',
            note: 'Needs the expense policy first',
            volume: '-',
            humanTime: '-',
            hisTime: '-',
            on: false,
          },
        ],
      },
    ],
    sops: [],
    sopTotal: 0,
    sopNote: 'She writes into the library the others already read. SOPs stay with the workers who run them.',
    appsCeil:
      'Drive write is her ceiling; it isn’t granted to Ticket Resolver or Concierge. Connected Apps still owns the platform consent.',
    apps: [
      {
        id: 'drive',
        name: 'Google Drive',
        detail: 'Policy documents',
        perms: [
          {
            id: 'read',
            name: 'Read documents',
            description: 'See what’s already published',
            kind: 'toggle',
            on: true,
          },
          {
            id: 'write',
            name: 'Write / edit documents',
            description: 'Draft and retire articles, still Suggest by default',
            kind: 'toggle',
            on: true,
          },
        ],
      },
      {
        id: 'fs',
        name: 'Freshservice',
        detail: 'Knowledge base',
        perms: [
          {
            id: 'kb-write',
            name: 'Write knowledge',
            description: 'Create and update articles in the KB',
            kind: 'toggle',
            on: true,
          },
        ],
      },
    ],
    appsFootnote: 'She writes as herself, a scoped service identity, never a shared admin login.',
    identityNote:
      'Never your login, never a shared admin account, every action is under her own named, scoped identity.',
    identity: ['svc-curator@freshservice  ·  scope: Knowledge:ReadWrite'],
  },
  logs: {
    filters: [
      { id: 'all', label: 'All · 3' },
      { id: 'closed', label: 'Published · 2' },
      { id: 'handed', label: 'Awaiting review · 1' },
    ],
    columns: {
      subject: 'Article',
      action: 'What she did',
      hideSop: true,
      hideCited: true,
    },
    rows: [
      {
        id: '1',
        time: '09:40',
        ticket: 'KB-311',
        sop: '-',
        action: 'Merged two duplicate licence-request articles',
        cited: '-',
        outcome: 'closed',
        outcomeLabel: 'Published',
      },
      {
        id: '2',
        time: '09:12',
        ticket: 'KB-204',
        sop: '-',
        action: 'Flagged missing SSO sign-in coverage',
        cited: '-',
        outcome: 'handed',
        outcomeLabel: 'Awaiting review',
      },
      {
        id: '3',
        time: '08:55',
        ticket: 'HR-18',
        sop: '-',
        action: 'Refreshed parental leave policy after an update',
        cited: '-',
        outcome: 'closed',
        outcomeLabel: 'Published',
      },
    ],
  },
};

const pages: Record<string, WorkerPage> = {
  resolver: resolverPage,
  concierge: conciergePage,
  curator: curatorPage,
};

/** The page with its money lines filled from the shared ROI dataset under `a` (default: the current assumptions). */
export function getWorkerPage(agentId: string, a: Assumptions = getAssumptions()): WorkerPage | undefined {
  const page = pages[agentId];
  if (!page) return page;
  if (agentId === 'resolver') return withRoi(page, a, 'tr', {});
  if (agentId === 'concierge') return withRoi(page, a, 'conc', { footnote: conciergeFootnote(a) });
  return page;
}

function withRoi(page: WorkerPage, a: Assumptions, id: LegacyId, extra: { footnote?: string }): WorkerPage {
  return {
    ...page,
    heroRoi: page.heroRoi && { ...page.heroRoi, net: heroNetLabel(a, id) },
    overview: page.overview && { ...page.overview, roi: { ...page.overview.roi, ...roiFor(a, id), ...extra } },
  };
}
