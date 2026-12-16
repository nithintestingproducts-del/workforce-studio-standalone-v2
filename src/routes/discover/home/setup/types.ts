/** Types for the Setup (before go-live) Overview. Data lives in mock.ts, logic in derive.ts, state in store.ts. */

export type WorkerKey = 'tr' | 'sh' | 'hh' | 'kc' | 'conc';

export interface Worker {
  id: WorkerKey;
  name: string;
  initials: string;
  /** Avatar background (white initials). */
  color: string;
  tagline: string;
}

export interface ReplayStep {
  label: string;
  at: string;
}

export interface ReplayTicket {
  id: string;
  title: string;
  who: string;
  worker: WorkerKey;
  teamTime: string;
  workerTime: string;
  teamSteps: ReplayStep[];
  workerSteps: ReplayStep[];
  result: 'resolved' | 'handover';
  used: string[];
}

export interface ReplaySummary {
  total: number;
  solved: number;
  solvedPct: number;
  toTeam: number;
  needInfo: number;
}

export type ConfigId = 'conc' | 'tr' | 'hand';

export interface ConfigItem {
  id: ConfigId;
  /** The crew member this belongs to. 'handoff' is shared by every worker. */
  worker: WorkerKey | 'handoff';
  workerName: string;
  title: string;
  body: string;
  tags: string[];
  /** An estimate, in minutes. */
  minutes: number;
}

export type ReplayRun = 'idle' | 'running' | 'done';

export interface SetupState {
  ticketIndex: number;
  replayRun: ReplayRun;
  /** Starts at 0 (no animation). Goes up on every pickTicket: use it as a React key to replay the staged timeline. */
  replayKey: number;
  config: Record<ConfigId, boolean>;
}

export type LoadState = 'loading' | 'ready' | 'error';

/** What the store holds: the page state plus the simulated load and the toast. */
export interface SetupSnapshot {
  state: SetupState;
  loadState: LoadState;
  toast: string | null;
}

export type DataLabelKey = 'example' | 'estimate' | 'replay';

export interface Fact {
  icon: 'swap' | 'shield' | 'user';
  title: string;
  body: string;
}

export interface HeroCopy {
  pill: string;
  title: string;
  lead: string;
}

export interface DemoCopy {
  ariaLabel: string;
  ask: { label: string; text: string };
  worker: { worker: WorkerKey; steps: string[] };
  done: { label: string; title: string; alt: string };
}

/** One kind of repeat ticket. Counts and waits are data; barPct is the count as a whole percent of the biggest row. */
export interface ProblemRow {
  id: string;
  label: string;
  /** What an employee types, with curly quotes. */
  example: string;
  /** Tickets in the last 30 days. */
  tickets: number;
  /** The team's average wait today, in minutes. */
  waitMinutes: number;
  /** The same wait, written out: "2 h 10 min". */
  wait: string;
  barPct: number;
}

/** Chapter 1, the problem card. Every number in `title` and `lead` is computed from `rows` and `allTickets`. */
export interface ProblemData {
  /** The chapter h2: "Every month, 521 VPN, password and MFA tickets reach your team. ..." */
  title: string;
  lead: string;
  rows: ProblemRow[];
  /** Sum of the rows: 521. */
  total: number;
  /** `total` as a whole percent of `allTickets`: 26. */
  sharePct: number;
  /** All tickets last month, every kind: 2040 (mock data). */
  allTickets: number;
  /** The average wait across the rows, in whole hours: 2. */
  waitHours: number;
  /** The right-hand box: the worker that takes these tickets. */
  whoTakes: { eyebrow: string; worker: WorkerKey; body: string; action: string };
}

export interface RelayStep {
  /** 'you' is the employee asking. */
  actor: WorkerKey | 'you';
  n: number;
  title: string;
  body: string;
}

/** Chapter 3: a worker to add once Ticket Resolver is live. */
export interface MoreCard {
  workerKey: WorkerKey;
  name: string;
  /** The count that makes the case: "424 requests a month for software access and installs". */
  headline: string;
  wait: string;
  body: string;
  /** The button label. */
  action: string;
}

export interface ChapterCopy {
  /** The number in the chapter chip. */
  number: number;
  eyebrow: string;
  title: string;
  lead: string;
}

export interface SetupCopy {
  chapter1: ChapterCopy & {
    /** Eyebrow of the problem card: "What your team sees most · last 30 days". */
    cardEyebrow: string;
    /** "tickets", under each count. */
    ticketsUnit: string;
    /** "Wait", before each wait. */
    waitLabel: string;
  };
  /** The replay under the problem card. `title` is its sub heading. */
  replay: {
    title: string;
    lead: string;
    pickerLabel: string;
    team: { heading: string; pill: string };
    withWorker: (name: string) => string;
    resolvedPill: string;
    handoverPill: string;
    resolvedNote: string;
    handoverNote: string;
    /** The trial card heading: "Try it on the whole month". */
    trialTitle: string;
    trialBody: string;
    runLabel: string;
    runningLabel: string;
    reviewLabel: string;
    resultSolved: (pct: number) => string;
    resultToTeam: string;
    resultNeedInfo: string;
    /** Under the trial card: "Replay on example tickets. Nothing was sent." */
    trialNote: string;
  };
  /** "Want this for your team?" */
  ask: { title: string; body: string; action: string };
  chapter2: ChapterCopy & {
    relay: { letter: string; title: string; lead: string; loop: string; youLabel: string };
    config: {
      letter: string;
      title: string;
      lead: string;
      doneLabel: string;
      setUpLabel: string;
      /** Shown when every step is done: a bold lead-in, then the sentence. */
      allSet: { strong: string; body: string };
    };
  };
  chapter3: ChapterCopy;
  endCta: { title: string; body: string; action: string };
  /** Read out while the page loads (a visually hidden status and h1). */
  loadingLabel: string;
}

export interface SetupToasts {
  configDone: (name: string) => string;
  reviewTickets: string;
  addAfter: string;
}

/** Everything the page components may read. Components get plain props from this and never import mock.ts or store.ts. */
export interface OverviewSetup {
  status: LoadState;
  retry: () => void;
  data: {
    workers: Record<WorkerKey, Worker>;
    workerList: Worker[];
    tickets: ReplayTicket[];
    summary: ReplaySummary;
    problem: ProblemData;
    relay: RelayStep[];
    config: ConfigItem[];
    more: MoreCard[];
    hero: HeroCopy;
    facts: Fact[];
    demo: DemoCopy;
    copy: SetupCopy;
    errorCopy: { title: string; body: string; action: string };
    labels: {
      /** { example: 'Example data', estimate: 'estimate', replay: 'Replay, nothing was sent' } */
      names: Record<DataLabelKey, string>;
      /** The exact wording to show for each kind. */
      text: Record<DataLabelKey, string>;
      /** Which kind each block of data is. */
      provenance: Record<string, DataLabelKey>;
    };
  };
  state: SetupState;
  derived: {
    doneCount: number;
    configTotal: number;
    /** Estimated minutes for all three set-up steps: 11. */
    configMinutes: number;
    /** True when every set-up step is done. */
    allSet: boolean;
    progress: string;
    selectedTicket: ReplayTicket;
    /** Null until the replay is done. */
    replaySummary: ReplaySummary | null;
    isConfigDone: (id: ConfigId) => boolean;
  };
  actions: {
    pickTicket: (index: number) => void;
    runReplay: () => void;
    setConfigDone: (id: ConfigId) => void;
    /** Smooth scroll to chapter 2 (reduced-motion aware), then focus its heading. */
    scrollToPath: () => void;
    /** Alias of scrollToPath, for the "Start setup" buttons. */
    startSetup: () => void;
    reviewTickets: () => void;
    /** Toast: "Available after Ticket Resolver is live (demo)". */
    addAfter: () => void;
    restart: () => void;
  };
  toast: {
    message: string | null;
    show: (message: string | null) => void;
  };
}
