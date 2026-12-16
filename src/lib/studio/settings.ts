import { workerById } from './content';
import type { WorkerId } from './types';

/**
 * What a person configures about a worker, in one place: who it hands over to, what needs approval, how it behaves.
 * Defaults come from the Freshservice admin prototype, with our own handover team and triggers on top.
 */

export type SettingsTab = 'branding' | 'handover' | 'conversations' | 'approvals' | 'behaviour' | 'about';

export const SETTINGS_TAB_LABEL: Record<SettingsTab, string> = {
  branding: 'Branding', handover: 'Handover', conversations: 'Conversations', approvals: 'Approvals', behaviour: 'Behaviour', about: 'About',
};

const TABS: Record<WorkerId, readonly SettingsTab[]> = {
  // In the order an employee meets it: how it looks in Slack, how a conversation runs, who takes over.
  wc: ['branding', 'conversations', 'handover'],
  /*
    The three working workers show one page and no tabs: the four settings in `core`, plus the group
    that takes a handover. Their approvals, behaviour and about settings are hidden, not deleted,
    so the draft keeps them and they can come back.
  */
  tr: [],
  sh: [],
  hh: [],
  // Knowledge Curator also shows one page and no tabs: how it starts, its batch run, the evidence it needs, its language and who hears about it.
  kc: [],
  // Freshworker has no Settings page for now (it is not in its navigation); its help is switched on on Jobs. Kept so it can come back.
  mc: ['about'],
  aa: [],
  // Insights Finder has no Settings: it is set up by its jobs alone.
  if: [],
};

/** The tabs a worker's Settings page shows, in order. Only the ones that apply to it. */
export const settingsTabs = (worker: WorkerId): SettingsTab[] => [...TABS[worker]];
export const isSettingsTab = (value: string | null | undefined): value is SettingsTab => value !== null && value !== undefined && value in SETTINGS_TAB_LABEL;

/* ---- Shapes ------------------------------------------------------------ */

export type Trigger = { label: string; on: boolean };

export type HandoverSettings = {
  /** The agent group that takes over. */
  group: string;
  /** What the employee is told as it hands over. */
  message: string;
  /** When it hands over. Starts from the content, all on. */
  triggers: Trigger[];
};

export type OfflineBehaviour = 'ticket' | 'wait' | 'tell';
export type BusinessHours = 'business' | 'always';

/* ---- The four settings the working workers share ----------------------- */

/*
  Ticket Resolver, Software Handler and Hardware Handler each do their work inside a ticket, so they
  are set up the same way and from one page: when they work, what happens outside those hours, what
  happens when the employee goes quiet, and what happens when they cannot finish. One shape for all
  three, so a team that learns one has learnt them all.
*/

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export const WEEKDAYS: readonly Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const TIMEZONES: readonly string[] = ['GMT', 'CET', 'EST', 'PST', 'IST', 'SGT', 'AEST'];

/** Every half hour of the day, as the clock reads it. */
export const CLOCK: readonly string[] = Array.from({ length: 48 }, (_item, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

/** What a worker does when the employee stops replying: resolve it after the wait, or hand it to the human handover group. */
export type IdleAction = 'resolve' | 'handover';
/** The waits every worker offers, in hours. One list, so Concierge and the three working workers cannot drift apart. */
export const IDLE_WAIT_HOURS: readonly number[] = [4, 8, 12, 24, 36, 48, 72];
/** What it does when it cannot work out the answer. */
export type Fallback = 'person' | 'ticket';

export type CoreSettings = {
  /** When the worker is on duty. `always` leaves the rest of this unused. */
  hours: { always: boolean; days: Weekday[]; start: string; end: string; timezone: string };
  /** Hidden for now: what happens to a request that arrives off duty. Outside-hours handover is not offered, so this stays at its default. */
  afterHours: OfflineBehaviour;
  /** The inactivity timer: how long it waits for a reply, and what it does when none comes. */
  inactivity: { hours: number; then: IdleAction };
  /** When it cannot finish. Handing to a person is the default; the group is set on `handover`. */
  fallback: Fallback;
};

/** The same starting point for all three, so nothing differs until someone changes it. */
const coreDefaults = (): CoreSettings => ({
  hours: { always: false, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: '09:00', end: '18:00', timezone: 'GMT' },
  afterHours: 'ticket',
  inactivity: { hours: 24, then: 'resolve' },
  fallback: 'person',
});

/** Concierge hands over through one of the three workers, so it also decides when and how. */
export type ConciergeHandover = HandoverSettings & {
  /** The worker that takes hand-overs. */
  via: 'tr' | 'sh' | 'hh';
  hours: BusinessHours;
  offline: OfflineBehaviour;
  offlineMessage: string;
  /** Questions it asks before handing over. */
  questionsBefore: number;
};

export type FeedbackStyle = 'thumbs' | 'stars' | 'faces';

/** A survey from the Survey module. The concierge sends one when a conversation ends. Example data. */
export type Survey = { id: string; name: string; style: FeedbackStyle; question: string; about: string };
export const SURVEYS: Survey[] = [
  { id: 'csat', name: 'Satisfaction (CSAT)', style: 'stars', question: 'How satisfied are you with this answer?', about: 'One to five stars. The score your reports track over time.' },
  { id: 'effort', name: 'Ease of getting help', style: 'faces', question: 'How easy was it to get this sorted?', about: 'Five faces, from hard to easy. Shows where employees struggle.' },
];

/** When the survey goes out. */
export type SurveyWhen = 'resolved' | 'handover' | 'both';
export const SURVEY_WHEN: { value: SurveyWhen; label: string; about: string }[] = [
  { value: 'resolved', label: 'When it resolves the request', about: 'Only conversations the concierge finished on its own.' },
  { value: 'handover', label: 'After a person takes over', about: 'Only conversations that were handed to someone on your team.' },
  { value: 'both', label: 'Both', about: 'Every finished conversation, whoever closed it.' },
];
/** The channels Concierge answers in, and so the ones its previews show. */
export type Channel = 'slack' | 'teams' | 'portal';
export const CHANNELS: readonly { value: Channel; label: string }[] = [{ value: 'slack', label: 'Slack' }, { value: 'teams', label: 'Teams' }, { value: 'portal', label: 'Portal' }];

export type Tone = 'Friendly' | 'Professional' | 'Concise';
export const TONES: readonly Tone[] = ['Friendly', 'Professional', 'Concise'];
export const LANGUAGES: readonly string[] = ['English', 'Español', 'Français', 'Deutsch', 'Italiano', 'Português', 'Nederlands', 'Svenska', '日本語', '中文'];

export type ConciergeSettings = {
  worker: 'wc';
  handover: ConciergeHandover;
  conversations: {
    resumeDays: number;
    idleHours: number;
    feedback: boolean;
    notifyStatus: boolean;
    notifyApproval: boolean;
    notifyComment: boolean;
    showOpen: boolean;
    /** Resolve a conversation on its own when the employee stops replying. */
    autoResolve: boolean;
    /** The wait before it acts, in hours. */
    autoResolveHours: number;
    /** What it does when the wait is over. Same two choices as the working workers. */
    onIdle: IdleAction;
    /** How the employee rates a finished conversation. */
    feedbackStyle: FeedbackStyle;
    feedbackQuestion: string;
    /** A survey from the Survey module on top of the quick feedback: on or off, which one, and when. */
    survey: boolean;
    surveyId: string;
    surveyWhen: SurveyWhen;
  };
  /** How it appears to employees in every channel, plus how it talks. Shown as the Branding tab. */
  profile: {
    name: string;
    intro: string;
    tone: Tone;
    languages: string[];
    context: string;
    /** The app icon, as a data URL. Null uses the Concierge mark. */
    logo: string | null;
    /** The short line under the name on its profile. */
    description: string;
    /** The colour behind its icon, as a hex value. */
    accent: string;
  };
};

export type NeedsPersonItem = { id: string; label: string; on: boolean };
export type TrExpire = 'resolve' | 'remind' | 'open';
export type NoPolicy = 'person' | 'approval';

/**
 * Which tickets Ticket Resolver picks up. The workspace (IT) and the type (Incident) are fixed for it. Everything else is rules a person
 * builds: each rule is conditions that all hold, or any of which holds, and rules join each other with AND or OR. Software Handler and
 * Hardware Handler have theirs set in the backend, so only Ticket Resolver has this.
 */
export type TicketOp = 'is' | 'isNot' | 'contains' | 'startsWith' | 'endsWith';
export type TicketCondition = { id: string; field: string; op: TicketOp; value: string; /** Text fields only: "Billing" and "billing" are different. */ matchCase: boolean };
/** `join` is how this rule connects to the one above it. The first rule has none. */
export type TicketRule = { id: string; match: 'all' | 'any'; join: 'and' | 'or'; conditions: TicketCondition[] };
export type TicketProperty = { id: string; label: string; kind: 'list' | 'text'; values?: readonly string[]; placeholder?: string };
export const TICKET_PROPERTIES: readonly TicketProperty[] = [
  { id: 'category', label: 'Category', kind: 'list', values: ['Access and identity', 'Email', 'Hardware', 'Network', 'Software', 'Other'] },
  { id: 'priority', label: 'Priority', kind: 'list', values: ['Low', 'Medium', 'High', 'Urgent'] },
  { id: 'source', label: 'Source', kind: 'list', values: ['Email', 'Portal', 'Phone', 'Slack', 'Teams', 'Chat'] },
  { id: 'urgency', label: 'Urgency', kind: 'list', values: ['Low', 'Medium', 'High'] },
  { id: 'impact', label: 'Impact', kind: 'list', values: ['Low', 'Medium', 'High'] },
  { id: 'group', label: 'Group', kind: 'list', values: ['Service Desk', 'L1 Service Desk', 'App Support', 'Desktop Support', 'Network Operations'] },
  { id: 'subject', label: 'Subject', kind: 'text', placeholder: 'Password reset' },
  { id: 'email', label: 'Requester email', kind: 'text', placeholder: '@acme.com' },
];
export const ticketPropertyOf = (field: string) => TICKET_PROPERTIES.find((item) => item.id === field);
export const TICKET_OPS: Record<TicketProperty['kind'], readonly { value: TicketOp; label: string }[]> = {
  list: [{ value: 'is', label: 'is' }, { value: 'isNot', label: 'is not' }],
  text: [{ value: 'is', label: 'is' }, { value: 'isNot', label: 'is not' }, { value: 'contains', label: 'contains' }, { value: 'startsWith', label: 'starts with' }, { value: 'endsWith', label: 'ends with' }],
};
export const ticketOpLabel = (op: TicketOp) => TICKET_OPS.text.find((item) => item.value === op)?.label ?? op;
export const ticketConditionComplete = (c: TicketCondition) => Boolean(ticketPropertyOf(c.field)) && c.value.trim() !== '';
export const ticketRulesComplete = (rules: readonly TicketRule[]) => rules.every((r) => r.conditions.length > 0 && r.conditions.every(ticketConditionComplete));

/** One condition in plain words: "category is Hardware", "subject contains VPN (match case)". */
export function ticketConditionSentence(c: TicketCondition): string {
  const p = ticketPropertyOf(c.field);
  if (!p) return 'a property you have not chosen';
  return `${p.label.toLowerCase()} ${ticketOpLabel(c.op)} ${c.value.trim() || '…'}${p.kind === 'text' && c.matchCase ? ' (match case)' : ''}`;
}
/** A rule as a sentence: "Tickets whose category is Hardware and priority is not Low." */
export function ticketRuleSentence(rule: TicketRule): string {
  const ready = rule.conditions.filter((c) => ticketPropertyOf(c.field));
  if (!ready.length) return 'Choose a property to finish this rule.';
  return `Tickets whose ${ready.map(ticketConditionSentence).join(rule.match === 'all' ? ' and ' : ' or ')}.`;
}

let ticketSeq = 0;
const ticketId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(ticketSeq += 1)}`;
export const newTicketCondition = (): TicketCondition => ({ id: ticketId('c'), field: '', op: 'is', value: '', matchCase: false });
export const newTicketRule = (join: TicketRule['join'] = 'and'): TicketRule => ({ id: ticketId('r'), match: 'all', join, conditions: [newTicketCondition()] });

export type ResolverSettings = {
  worker: 'tr';
  handover: HandoverSettings;
  core: CoreSettings;
  /** Which tickets it picks up, beyond the fixed workspace and type. */
  requests: { rules: TicketRule[] };
  approvals: { needsPerson: NeedsPersonItem[] };
  behaviour: {
    /** Hours to wait for an employee's answer. */
    waitHours: number;
    onExpire: TrExpire;
    confirmServiceRequest: boolean;
    /** Hand back to Concierge early when SLA time left drops below this percent. */
    slaHandBackPercent: number;
    /** Hand back as inconclusive when diagnosis confidence is below this percent. */
    inconclusivePercent: number;
  };
};

export type SoftwareSettings = {
  worker: 'sh';
  handover: HandoverSettings;
  core: CoreSettings;
  approvals: { costThreshold: number; noPolicy: NoPolicy };
  behaviour: {
    /** Requests per employee in 90 days. */
    requestLimit: number;
    closeAfterDays: number;
    matchScore: number;
    matchMargin: number;
  };
};

export type HardwareSettings = {
  worker: 'hh';
  handover: HandoverSettings;
  core: CoreSettings;
  approvals: { costThreshold: number; noPolicy: NoPolicy };
  behaviour: {
    requestLimit: number;
    onBehalf: boolean;
    /** Hours before an open handover reminds IT agents. */
    remindHours: number;
    matchScore: number;
    matchMargin: number;
  };
};

export type CuratorSettings = {
  worker: 'kc';
  /** Knowledge bootstrapping: with no knowledge base yet, it reads this many days of tickets and only suggests. */
  bootstrap: { lookbackDays: number };
  /** The language insights are written in, and the fewest supporting tickets (the citation threshold) an insight needs before it is shown. */
  insights: { language: string; citationThreshold: number };
  /** How often it looks across your tickets for new and out-of-date content, in one batch. */
  batch: { frequency: BatchFrequency };
  /** Freshservice account users who are told when something is waiting, by id (see `FS_ACCOUNT_USERS`). */
  notify: { people: string[]; channel: NotifyChannel };
};

/** Where people are told, besides email. */
export type NotifyChannel = 'email' | 'slack' | 'teams';
export const NOTIFY_CHANNELS: { value: NotifyChannel; label: string }[] = [
  { value: 'email', label: 'No, email only' },
  { value: 'slack', label: 'Yes, on Slack' },
  { value: 'teams', label: 'Yes, on Teams' },
];

/** How often the batch run looks for new and out-of-date content. */
export type BatchFrequency = 'weekly' | 'monthly';
export const BATCH_FREQUENCIES: readonly { value: BatchFrequency; label: string }[] = [{ value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }];

/** The lookbacks offered for knowledge bootstrapping. */
export const BOOTSTRAP_LOOKBACK_DAYS: readonly number[] = [30, 60, 90, 180];

/** Freshworker keeps no settings of its own: what it does for agents is switched on its Jobs page. */
export type MyConciergeSettings = { worker: 'mc' };

/** Automation Architect has one setting for now: who is told when a recommendation is waiting, and where. Autonomy, the modules it covers and a cost budget come later. Everything it finds is reviewed in Improve. */
export type ArchitectSettings = { worker: 'aa'; notify: { people: string[]; channel: NotifyChannel } };

/** Insights Finder keeps no settings of its own. */
export type InsightsFinderSettings = { worker: 'if' };

export type WorkerSettings = ConciergeSettings | ResolverSettings | SoftwareSettings | HardwareSettings | CuratorSettings | MyConciergeSettings | ArchitectSettings | InsightsFinderSettings;
export type SettingsOf<W extends WorkerId> = Extract<WorkerSettings, { worker: W }>;

/** A change to one worker's settings: any sections, any fields. Lists (triggers, languages) are replaced whole. */
export type SettingsPatch<W extends WorkerId = WorkerId> = W extends WorkerId
  ? { [S in Exclude<keyof SettingsOf<W>, 'worker'>]?: SettingsOf<W>[S] extends object ? Partial<SettingsOf<W>[S]> : SettingsOf<W>[S] }
  : never;

/* ---- Defaults ---------------------------------------------------------- */

const HANDOVER_MESSAGE = 'I’m bringing in someone from the IT team to pick this up. They’ll have everything we’ve discussed.';

/** The agent groups to choose from: the prototype's, and the teams our content hands over to. */
export const AGENT_GROUPS: readonly string[] = ['Service Desk', 'L1 Service Desk', 'App Support', 'Desktop Support', 'Access and Identity', 'IT Support Tier 2', 'Workplace IT'];

const triggersFor = (worker: WorkerId): Trigger[] => (workerById(worker).handover?.when ?? []).map((label) => ({ label, on: true }));
const teamFor = (worker: WorkerId): string => workerById(worker).handover?.team ?? AGENT_GROUPS[0];
const handoverFor = (worker: WorkerId): HandoverSettings => ({ group: teamFor(worker), message: HANDOVER_MESSAGE, triggers: triggersFor(worker) });

/** What needs a person on Ticket Resolver, whatever else is set. */
const TR_NEEDS_PERSON: NeedsPersonItem[] = [
  { id: 'priority', label: 'Anything above Critical or High priority', on: true },
  { id: 'mfa', label: 'Resetting multi-factor authentication', on: true },
  { id: 'prod', label: 'Changing anything in production', on: true },
  { id: 'roles', label: 'Changing roles or permissions', on: true },
  { id: 'close', label: 'Closing something the requester hasn’t confirmed', on: true },
];

/** A fresh copy every call, so a draft never shares lists with the saved settings. */
export function defaultSettings<W extends WorkerId>(worker: W): SettingsOf<W>;
export function defaultSettings(worker: WorkerId): WorkerSettings {
  switch (worker) {
    case 'wc':
      return {
        worker: 'wc',
        handover: {
          ...handoverFor('wc'), via: 'tr', hours: 'business', offline: 'ticket', questionsBefore: 2,
          message: 'I’m bringing in someone from the IT team to help. They’ll pick this up from here.',
          offlineMessage: 'Our team is offline right now. I’ve noted your request and someone will pick it up when they’re back.',
        },
        conversations: { resumeDays: 7, idleHours: 48, feedback: true, notifyStatus: true, notifyApproval: true, notifyComment: true, showOpen: true, autoResolve: true, autoResolveHours: 24, onIdle: 'resolve', feedbackStyle: 'thumbs', feedbackQuestion: 'Did this solve your problem?', survey: false, surveyId: 'csat', surveyWhen: 'resolved' },
        profile: {
          name: 'Employee Concierge', intro: 'Hi! I’m here to help with IT. What do you need?', tone: 'Friendly', languages: ['English'], context: '',
          logo: null, description: 'Your IT help, wherever you work.', accent: '#2C5CC5',
        },
      };
    case 'tr':
      return {
        worker: 'tr',
        handover: handoverFor('tr'),
        core: coreDefaults(),
        requests: { rules: [] },
        approvals: { needsPerson: TR_NEEDS_PERSON.map((item) => ({ ...item })) },
        behaviour: { waitHours: 24, onExpire: 'remind', confirmServiceRequest: true, slaHandBackPercent: 20, inconclusivePercent: 70 },
      };
    case 'sh':
      return {
        worker: 'sh',
        handover: handoverFor('sh'),
        core: coreDefaults(),
        approvals: { costThreshold: 500, noPolicy: 'person' },
        behaviour: { requestLimit: 5, closeAfterDays: 3, matchScore: 90, matchMargin: 10 },
      };
    case 'hh':
      return {
        worker: 'hh',
        handover: handoverFor('hh'),
        core: coreDefaults(),
        approvals: { costThreshold: 1500, noPolicy: 'person' },
        behaviour: { requestLimit: 3, onBehalf: true, remindHours: 24, matchScore: 90, matchMargin: 10 },
      };
    case 'kc':
      return {
        worker: 'kc',
        bootstrap: { lookbackDays: 90 },
        insights: { language: 'English', citationThreshold: 5 },
        batch: { frequency: 'weekly' },
        notify: { people: [], channel: 'email' },
      };
    case 'mc':
      return { worker: 'mc' };
    case 'aa':
      return { worker: 'aa', notify: { people: [], channel: 'email' } };
    case 'if':
      return { worker: 'if' };
  }
}

export const defaultSettingsAll = (): Record<WorkerId, WorkerSettings> => ({
  wc: defaultSettings('wc'), tr: defaultSettings('tr'), sh: defaultSettings('sh'), hh: defaultSettings('hh'), kc: defaultSettings('kc'), mc: defaultSettings('mc'), aa: defaultSettings('aa'), if: defaultSettings('if'),
});

/** Apply a patch: each section is merged one level deep, so a patch names only the fields it changes. */
export function applySettingsPatch(settings: WorkerSettings, patch: SettingsPatch): WorkerSettings {
  const next: Record<string, unknown> = { ...settings };
  for (const [section, change] of Object.entries(patch as Record<string, unknown>)) {
    const current = next[section];
    next[section] = current && typeof current === 'object' && !Array.isArray(current) && change && typeof change === 'object' && !Array.isArray(change) ? { ...current, ...change } : change;
  }
  return next as WorkerSettings;
}

/** Structural equality for plain settings data (objects, arrays, scalars). */
export function sameSettings(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  return ka.length === kb.length && ka.every((key) => sameSettings((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

/* ---- About ------------------------------------------------------------- */

/** What each worker handles and what it leaves to others. */
export const ABOUT: Record<WorkerId, { handles: string[]; wont: string[] }> = {
  wc: {
    handles: ['Understands the ask and the goal', 'Brings in the right worker', 'Relays questions and updates', 'Hands over to a person when needed'],
    wont: ['Answer questions or fix issues itself', 'Create tickets or service requests'],
  },
  tr: {
    handles: ['VPN and Wi-Fi problems', 'Account access and password resets', 'Email and collaboration issues', 'MFA problems', 'Slow or crashing apps'],
    wont: ['Talk to employees directly', 'Approve its own actions', 'Create service requests'],
  },
  hh: {
    handles: ['New laptops and refresh', 'Monitors, docks and peripherals', 'Mobile devices and tablets', 'Loaners and consumables'],
    wont: ['Hand over the physical item (an agent does)', 'Approve requests', 'Fix device faults (Ticket Resolver does)'],
  },
  sh: {
    handles: ['App access requests', 'Software installs', 'Licences and seats', 'Access changes'],
    wont: ['Grant admin rights (a person does)', 'Buy licences or renew contracts', 'Fix app faults (Ticket Resolver does)'],
  },
  kc: {
    handles: ['Drafts articles from resolved tickets', 'Proposes edits with a visible diff', 'Finds conflicts and duplicates'],
    wont: ['Publish, approve or delete anything on its own', 'Talk to employees or answer their questions', 'Change tickets or build workflows'],
  },
  mc: {
    handles: ['Suggests replies and polishes the writing', 'Summarises tickets and finds similar ones', 'Writes resolution notes and fills in fields', 'Drafts help articles from what you know'],
    wont: ['Send anything without the agent', 'Talk to employees on its own', 'Change a ticket the agent has not approved'],
  },
  aa: {
    handles: ['Reads your recent tickets', 'Finds work that repeats, waits or bounces', 'Recommends one fix for each, with the time it would give back'],
    wont: ['Change a ticket, a workflow or an article', 'Talk to employees', 'Turn a recommendation on without you'],
  },
  if: {
    handles: ['Watches resolution time, satisfaction, ticket volume and SLA', 'Works out what is behind a change', 'Tells the team that owns the area'],
    wont: ['Change a ticket, a workflow or an article', 'Talk to employees', 'Act on a finding without a person'],
  },
};
