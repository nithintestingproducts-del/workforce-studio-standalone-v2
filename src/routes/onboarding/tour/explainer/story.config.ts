/*
  Every word, name, colour and timing in the explainer lives here.
  Components read from this file and never hardcode story content.

  The story is "Can I get Figma?" (story 1 in the Digital Workers context doc).
  Workers and wording follow that doc: say "worker", never "agent" or "bot".
  Anything that is illustration rather than real data is marked `example`.
*/

export type Actor = {
  id: string;
  name: string;
  /** Short name for tight spots (chips, rails). */
  short: string;
  initials: string;
  /** Accent for this worker: icon tint, glows. */
  color: string;
  role: string;
  /** Copy for the side panel that opens when the node is clicked. */
  about: string;
};

export type Worker = Actor & {
  /** The line this worker adds to the brief when it is done. */
  briefLine: string;
};

export const customer = {
  id: 'customer',
  name: 'Sam',
  initials: 'S',
  team: 'Design team',
  color: '#7aa2ff',
};

export const concierge: Actor = {
  id: 'concierge',
  name: 'Employee Concierge',
  short: 'Concierge',
  initials: 'C',
  color: '#6d5bd0',
  role: 'Your front door',
  about:
    'Talks to employees in Slack, Teams, the portal and email. It works out what they need, answers simple requests itself, and hands the rest to the right worker with a brief. The employee only ever hears from the Concierge.',
};

/** The route, in order. Add a worker here and the graph, brief and return trip follow. */
export const workers: Worker[] = [
  {
    id: 'resolver',
    name: 'Ticket Resolver',
    short: 'Resolver',
    initials: 'TR',
    color: '#0e7a5a',
    role: 'Works a ticket from start to finish',
    about:
      'Sorts every ticket, works out the cause, and applies the fix or hands over what it cannot do. It acts as its own Freshservice user, so every change shows in ticket history. It never closes or deletes tickets.',
    briefLine: 'Sorted: software and licences. Manager approval checked in Workday.',
  },
  {
    id: 'software',
    name: 'Software Handler',
    short: 'Software',
    initials: 'SH',
    color: '#b45309',
    role: 'Apps and licences, given and taken back',
    about:
      'Gives people the apps they are approved for and takes licences back when they are no longer needed.',
    briefLine: 'Figma licence assigned to Sam.',
  },
];

export const ticket = {
  id: '#4821',
  channel: '#it-help',
  time: '9:41',
  message: 'Can I get Figma?',
  pickedUp: 'Concierge picked this up.',
  /** The Concierge's own line at the top of the brief. */
  briefLine: 'Sam, Design team. Wants Figma for work.',
  reply: 'Done, Sam. Figma is assigned to you. Sign in with your work account and it will be there.',
  resolvedBadge: 'Resolved',
  /** Older messages stacked behind Sam's, blurred. Example copy. */
  stacked: ['Printer on 3 is jammed again', 'Can I get access to the Q3 board?', 'VPN keeps dropping'],
  satellites: ['New message in #it-help', 'Ticket #4820 · Closed'],
};

export const intent = {
  chips: [
    { label: 'licence question', locked: false },
    { label: 'software access', locked: true },
    { label: 'password reset', locked: false },
  ],
  confidence: 0.94,
  confidenceNote: 'example',
};

export const resolution = {
  title: 'Resolved',
  body: 'Figma licence assigned to Sam.',
  detail: 'Sign-in steps attached.',
};

export const handedBack = 'Handed back';

/** What scene 4 shows as saved. Example data. */
export const saved = [
  {
    id: 'record',
    title: 'Ticket record',
    rows: [
      ['Ticket', '#4821'],
      ['Requester', 'Sam'],
      ['Channel', 'Slack #it-help'],
    ],
  },
  {
    id: 'brief',
    title: 'The brief',
    rows: [
      ['Who', 'Sam, Design team'],
      ['Needs', 'Figma'],
      ['Checked', 'Manager approval'],
    ],
  },
  {
    id: 'handoffs',
    title: 'Handoff log',
    rows: [
      ['09:41:02', 'Concierge to Ticket Resolver'],
      ['09:41:06', 'Ticket Resolver to Software Handler'],
    ],
  },
  {
    id: 'history',
    title: 'Ticket history',
    rows: [
      ['Ticket Resolver', 'Set category: Software'],
      ['Software Handler', 'Assigned a licence'],
    ],
  },
] as const;

export const savedStamp = 'Saved';
export const exampleLabel = 'Example data';

export type SceneId =
  | 'cold'
  | 'arrival'
  | 'intent'
  | 'traversal'
  | 'saved'
  | 'resolved'
  | 'return'
  | 'handback';

export type Scene = {
  id: SceneId;
  /** Label on the scrubber tick. */
  label: string;
  /** Serif caption. Wrap one word in {braces} to accent it. */
  caption: string;
  /** Sans sub-caption: what is technically happening. */
  sub: string;
  durationMs: number;
  /** Scene 7 only: the caption shown before the closing card. */
  leadCaption?: string;
};

export const scenes: Scene[] = [
  {
    id: 'cold',
    label: 'Open',
    caption: 'Every request finds its way {home}.',
    sub: 'How one request travels through your crew of digital workers.',
    durationMs: 4000,
  },
  {
    id: 'arrival',
    label: 'Arrives',
    caption: 'It starts with a {message}.',
    sub: 'A Slack message becomes a ticket: #4821',
    durationMs: 6000,
  },
  {
    id: 'intent',
    label: 'Intent',
    caption: 'First, it works out what Sam {needs}.',
    sub: 'Intent detected, matched to Ticket Resolver',
    durationMs: 7000,
  },
  {
    id: 'traversal',
    label: 'Travels',
    caption: 'Then it passes from worker to {worker}.',
    sub: 'Each worker adds a line to the brief, so nobody asks Sam again.',
    durationMs: 10000,
  },
  {
    id: 'saved',
    label: 'Saved',
    caption: 'Nothing is {lost} along the way.',
    sub: 'Every handoff is checkpointed, so nothing is lost mid-route.',
    durationMs: 7000,
  },
  {
    id: 'resolved',
    label: 'Resolved',
    caption: 'The work gets {done}.',
    sub: 'Software Handler assigns the licence and marks it resolved.',
    durationMs: 5000,
  },
  {
    id: 'return',
    label: 'Returns',
    caption: 'Then it comes back the {same} way.',
    sub: 'Same route back, so the full context returns with the answer.',
    durationMs: 9000,
  },
  {
    id: 'handback',
    label: 'Handback',
    caption: 'In through Slack. Through the whole crew. Out with the answer. Your crew does the {heavy lifting}.',
    leadCaption: '{Back} to Sam, in the same thread.',
    sub: 'Sam only ever talks to the Concierge. The crew handles the rest.',
    durationMs: 10000,
  },
];

/** Scene 7 switches to the closing card at this point of its progress. */
export const handbackCloseAt = 0.5;

/*
  The opening and closing cards are kinetic type: big centred words with real
  UI pieces set in among them (a round arrow button, an input pill with a
  caret, a toggle that switches on, worker art), and one underline drawn under
  the last word. Each line is a list of parts, read left to right.
*/
export type KineticPart =
  | { kind: 'text'; text: string; underline?: boolean }
  | { kind: 'arrow'; direction: 'forward' | 'return' }
  | { kind: 'pill'; text: string }
  | { kind: 'toggle' }
  | { kind: 'art'; actor: 'concierge' };

export const openingType: KineticPart[][] = [
  [{ kind: 'text', text: 'Every' }, { kind: 'arrow', direction: 'forward' }, { kind: 'text', text: 'request' }],
  [{ kind: 'art', actor: 'concierge' }, { kind: 'pill', text: 'finds its way' }],
  [{ kind: 'toggle' }, { kind: 'text', text: 'home.', underline: true }],
];

export const closingType: KineticPart[][] = [
  [{ kind: 'text', text: 'In' }, { kind: 'arrow', direction: 'forward' }, { kind: 'text', text: 'through Slack.' }],
  [{ kind: 'pill', text: 'Through the whole crew' }],
  [{ kind: 'text', text: 'Out' }, { kind: 'arrow', direction: 'return' }, { kind: 'text', text: 'with the answer.' }],
  [{ kind: 'text', text: 'Your crew does' }],
  [{ kind: 'toggle' }, { kind: 'text', text: 'the heavy lifting.', underline: true }],
];

export const palette = {
  ink: '#12344d',
  inkSoft: '#3f566a',
  inkMuted: '#5d7083',
  card: 'rgba(255, 255, 255, 0.66)',
  cardSolid: '#ffffff',
  cardBorder: 'rgba(255, 255, 255, 0.6)',
  shadow: 'rgba(58, 44, 120, 0.22)',
  forward: '#6d5bd0',
  forwardSoft: '#7aa2ff',
  return: '#ff7a59',
  returnText: '#b4400f',
  success: '#15803d',
  successGlow: '#34d399',
  blush: '#fbdde3',
  lilac: '#e8ddf8',
  sky: '#d4e8fa',
  /** The opening and closing cards: a quiet lavender-grey, so the type and its UI pieces carry the colour. */
  quiet: '#f1eff6',
};

export const fonts = {
  // 'Inter Variable' is the standalone package; inside Studio, Dew registers Inter as InterVariable.
  sans: "'Inter Variable', InterVariable, Inter, system-ui, sans-serif",
};

/** Stage is laid out at this size and scaled to fit. */
export const stage = { width: 1280, height: 720 };
