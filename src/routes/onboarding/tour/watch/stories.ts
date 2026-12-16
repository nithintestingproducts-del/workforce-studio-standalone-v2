export type ActorKind = 'emp' | 'wkr' | 'ppl' | 'lib' | 'lrn';

export type Actor = {
  id: string;
  initials: string;
  name: string;
  role: string;
  kind: ActorKind;
};

export type Step = {
  actor: string;
  action: string;
  detail: string;
  status: string;
  tag?: string;
  time: string;
};

export type Story = {
  id: string;
  title: string;
  tag: string;
  ticketId: string;
  channel: string;
  steps: Step[];
  summary: [string, string][];
  workers: string[];
};

export const CONVERSATION_LEAD =
  'It reads like a chat. Every worker says what it did, and you can see exactly when the request is passed on, and when it comes back.';

export const MAP_LEAD =
  'Everyone who touches the request appears once, on the left. The card hops between them, and you can see when it comes back.';

export const ACTORS: Record<string, Actor> = {
  sam: { id: 'sam', initials: 'S', name: 'Sam', role: 'Employee', kind: 'emp' },
  lena: { id: 'lena', initials: 'L', name: 'Lena', role: 'Employee', kind: 'emp' },
  ben: { id: 'ben', initials: 'B', name: 'Ben', role: 'Employee', kind: 'emp' },
  many: { id: 'many', initials: '38', name: '38 people', role: 'Employees', kind: 'emp' },
  conc: { id: 'conc', initials: 'C', name: 'Concierge', role: 'Front door', kind: 'wkr' },
  lib: { id: 'lib', initials: 'L', name: 'Library', role: 'Knowledge', kind: 'lib' },
  tr: { id: 'tr', initials: 'TR', name: 'Ticket Resolver', role: 'Worker', kind: 'wkr' },
  sh: { id: 'sh', initials: 'SH', name: 'Software Handler', role: 'Worker', kind: 'wkr' },
  hh: { id: 'hh', initials: 'HH', name: 'Hardware Handler', role: 'Worker', kind: 'wkr' },
  ir: { id: 'ir', initials: 'IR', name: 'Incident Resolver', role: 'Worker', kind: 'wkr' },
  kc: { id: 'kc', initials: 'KC', name: 'Knowledge Curator', role: 'Worker', kind: 'lrn' },
  asset: { id: 'asset', initials: 'AD', name: 'Asset Desk', role: 'Your people', kind: 'ppl' },
  idt: { id: 'idt', initials: 'ID', name: 'Identity Team', role: 'Your people', kind: 'ppl' },
};

function step(actor: string, action: string, detail: string, status: string, time: string, tag?: string): Step {
  return { actor, action, detail, status, time, tag };
}

export const STORIES: Story[] = [
  {
    id: 'figma',
    title: '“Can I get Figma?”',
    tag: 'Done by a worker',
    ticketId: '#4821',
    channel: 'Slack · #it-help',
    workers: ['conc', 'tr', 'sh'],
    summary: [
      ['4 min', 'start to finish'],
      ['0', 'people from your team'],
      ['3', 'workers'],
    ],
    steps: [
      step('sam', 'Asks in Slack', '“Can I get Figma?”', 'New', '0:00'),
      step('conc', 'Understands it', 'A software request. 94% sure.', 'Open', '0:02', 'Software request'),
      step('tr', 'Takes the ticket', 'Checks Sam’s manager in Workday.', 'In progress', '0:41', 'Manager approved'),
      step('sh', 'Finds a licence', '3 free seats. Assigns one.', 'In progress', '2:10', 'Licence assigned'),
      step('tr', 'Checks it worked', 'Sam can sign in.', 'Resolved', '3:35', 'Checked'),
      step('conc', 'Tells Sam', '“Figma is on your account.”', 'Closed', '3:52', 'Sam told'),
    ],
  },
  {
    id: 'vpn',
    title: '“How do I connect to the VPN?”',
    tag: 'Answered in chat',
    ticketId: 'No ticket',
    channel: 'Portal · Help',
    workers: ['conc', 'lib'],
    summary: [
      ['8 sec', 'to answer'],
      ['0', 'tickets created'],
      ['1', 'worker'],
    ],
    steps: [
      step('lena', 'Asks in the portal', '“How do I connect to the VPN?”', 'Question', '0:00'),
      step('conc', 'Understands it', 'A how-to question. 97% sure.', 'Question', '0:01', 'How-to'),
      step('lib', 'Finds the answer', '“Connect to the VPN”, updated last week.', 'Question', '0:05', 'Article found'),
      step('conc', 'Answers Lena', 'The steps, with the article.', 'Answered', '0:08', 'Answered in chat'),
    ],
  },
  {
    id: 'laptop',
    title: '“My laptop won’t turn on.”',
    tag: 'Handed to a person',
    ticketId: '#4825',
    channel: 'Teams · IT Help',
    workers: ['conc', 'tr', 'hh', 'asset'],
    summary: [
      ['3 min', 'to reach a person'],
      ['1', 'team involved'],
      ['0', 'questions repeated'],
    ],
    steps: [
      step('sam', 'Asks in Teams', '“My laptop won’t turn on.”', 'New', '0:00'),
      step('conc', 'Assigns it', 'To Ticket Resolver.', 'Open', '0:03', 'Device problem'),
      step('tr', 'Finds the cause', 'Last seen 2 days ago. Likely hardware.', 'In progress', '1:05', 'Likely hardware'),
      step('hh', 'Checks for a spare', 'None in London.', 'In progress', '1:40', 'No spare'),
      step('asset', 'Takes it over', 'With a brief: what’s checked, what’s missing.', 'With your team', '2:55', 'Brief written'),
      step('conc', 'Tells Sam', '“The Asset Desk has it. You’ll hear today.”', 'With your team', '3:01', 'Sam told'),
    ],
  },
  {
    id: 'lockout',
    title: '“I’m locked out. New phone.”',
    tag: 'Always a person',
    ticketId: '#4826',
    channel: 'Slack · #it-help',
    workers: ['conc', 'idt'],
    summary: [
      ['1 min', 'to reach a person'],
      ['1', 'team involved'],
      ['0', 'questions repeated'],
    ],
    steps: [
      step('ben', 'Asks in Slack', '“I’m locked out. New phone.”', 'New', '0:00'),
      step('conc', 'Understands it', 'An MFA reset. These always go to a person.', 'Open', '0:02', 'MFA reset'),
      step('idt', 'Joins the chat', 'Sees everything so far. Resets MFA.', 'Resolved', '0:58', 'Reset by a person'),
    ],
  },
  {
    id: 'email',
    title: '“Email isn’t working.”',
    tag: 'One fix, 38 tickets',
    ticketId: '38 tickets',
    channel: 'Email · it@acme',
    workers: ['conc', 'tr', 'ir', 'kc'],
    summary: [
      ['22 min', 'to fix'],
      ['38', 'tickets closed'],
      ['1', 'approval'],
    ],
    steps: [
      step('many', 'Write in', '“Email isn’t working.” 38 times in 10 minutes.', 'New', '0:00'),
      step('conc', 'Spots the pattern', '38 of the same.', 'Open', '0:30', '38 linked'),
      step('tr', 'Links them', 'All 38 to one outage.', 'In progress', '1:10', 'One outage'),
      step('ir', 'Finds the cause', 'Expired mail certificate. A person approves the fix.', 'Fixing', '6:40', 'Fix approved'),
      step('conc', 'Tells everyone', '“Email is back.”', 'Closed', '21:50', 'All 38 closed'),
      step('kc', 'Writes it up', 'An article for next time.', 'Closed', '22:30', 'Article drafted'),
    ],
  },
];

export function storyById(id: string) {
  const story = STORIES.find((item) => item.id === id);
  if (!story) throw new Error(`Unknown story ${id}`);
  return story;
}

export function actorById(id: string) {
  const actor = ACTORS[id];
  if (!actor) throw new Error(`Unknown actor ${id}`);
  return actor;
}
