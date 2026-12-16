/** Setup, Set 1: customers on a third-party helpdesk. Copy lives here so it can be edited in one place. {Helpdesk} is the chosen helpdesk. */
export const HELPDESKS = ['Zendesk', 'ServiceNow', 'JSM'] as const;
export type Helpdesk = (typeof HELPDESKS)[number];

export const SUBDOMAIN: Record<Helpdesk, string> = { Zendesk: 'acme.zendesk.com', ServiceNow: 'acme.service-now.com', JSM: 'acme.atlassian.net' };

export const WELCOME = (name: string, helpdesk: string) => `Welcome, ${name}. Let's get your workers settled into ${helpdesk}.`;
export const HEADLINE = 'Your helpdesk stays. The queue gets shorter.';
export const INTRO = (helpdesk: string) => `Digital workers join ${helpdesk} like new teammates. They learn from your existing content, work only within the permissions you grant, and hand over to your team when needed.`;
export const CTA = (helpdesk: string) => `Connect ${helpdesk}`;
export const LOOK_AROUND = 'Just looking? Start with your help center address.';
export const REASSURE = 'About 8 minutes. Read-only until you say otherwise. Nothing goes live until you deploy.';

export type StepId = 'connect' | 'knowledge' | 'queues' | 'limits' | 'mock' | 'live';
export type Step = { id: StepId; title: string; body: string; cta: string; done: string };
export const STEPS = (o: { n: number; tickets: number }): Step[] => [
  { id: 'connect', title: 'Connect your helpdesk', body: 'Give your workers a desk in {Helpdesk}. Sign in as an admin and approve access. Workers start with read-only permissions.', cta: 'Connect', done: 'Connected to {subdomain}. Approved by {admin}.' },
  { id: 'knowledge', title: 'Share the right knowledge', body: 'Choose the help articles, macros and past tickets your workers can learn from. Exclude outdated or restricted content.', cta: 'Choose sources', done: 'Sources chosen. Outdated articles left out.' },
  { id: 'queues', title: 'Map your queues', body: "Match your groups, statuses and fields. Define who takes over when a worker can't complete a task.", cta: 'Map queues', done: 'Queues mapped. Handover goes to your team.' },
  { id: 'limits', title: 'Set their limits', body: 'Start with drafts. Workers can prepare responses, but your team stays in control of sending them. Expand their permissions as trust grows.', cta: 'Keep drafts only', done: 'Drafts first. Your team sends every reply.' },
  { id: 'mock', title: 'Run a mock shift', body: `Test workers against ${o.tickets} of your past tickets. Compare their responses with what your team actually sent and see how closely they match.`, cta: 'Run mock shift', done: `Tested on ${o.tickets} past tickets.` },
  { id: 'live', title: 'Put them to work', body: 'Choose where people interact with their workers: inside tickets, Slack, Teams or your portal. Then deploy.', cta: 'Choose channels and deploy', done: 'Deployed.' },
];
export const NUDGE_KNOWLEDGE = (n: number) => `${n} articles are older than two years. Review them first.`;
export const SKIP_NOTE = "Workers will skip these queues until they're mapped.";
export const LOCKED_NOTE = 'Locked until the first five steps are complete.';
export const CHECKLIST_TITLE = (n: number) => `Before the first shift: ${n} of 6 ready`;

export const CONNECT_OPTIONS = ['Full connection', 'Look around first'] as const;

export const ACCESS = {
  title: 'What your workers can access',
  rows: [
    { k: 'Can read', v: 'Approved help articles, macros and ticket history.' },
    { k: 'Can do', v: 'Actions explicitly enabled by your team.' },
    { k: "Can't access", v: "Anything you haven't enabled." },
  ],
  footer: (helpdesk: string) => `You can revoke access at any time from ${helpdesk}'s admin settings.`,
};

export const ASK_SUGGESTIONS = (helpdesk: string) => ['Walk me through it.', `What can you see in ${helpdesk}?`, 'Which sources should I leave out?', 'Run a mock shift with me.'];
export const FAQS = [
  { q: 'Will workers change my tickets before I allow them to?', a: 'No. Workers start read-only and with drafts only. Nothing is sent or changed until your team enables it.' },
  { q: "What if my helpdesk isn't listed?", a: "Start with your help center address and look around first. You can add your helpdesk once it's supported." },
  { q: 'Which ticket history do workers learn from?', a: 'Only the tickets you choose in Step 2. Exclude anything outdated or restricted.' },
];
