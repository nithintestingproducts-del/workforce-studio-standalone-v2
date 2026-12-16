import type { WorkerId } from './types';

/**
 * What each worker's Overview says about it before its first deploy. The bio is the only part the Overview shows
 * for now; the hero line and the example numbers are kept, not deleted.
 */
export type WorkerOverview = {
  /** Two short sentences for the top of the Overview: the work, and what it is for. */
  bio: string;
  starts: string;
  audience: string;
  impactTitle: string;
  /** The hero on the Overview: where to start, in one line and a sentence. */
  hero: { title: string; body: string };
  impact: [string, string][];
  extras: { tag: string; text: string; to?: string }[];
};

export const WORKER_OVERVIEW: Record<WorkerId, WorkerOverview> = {
  wc: {
    bio: 'The front door for IT help. It understands what employees ask and sends each request to the right worker, so nobody has to know who to ask.',
    hero: { title: 'Start where employees already ask.', body: 'Concierge answers in Slack, Teams and the portal, and sends the rest to the right worker with a summary of what was asked.' },
    starts: 'when an employee sends a message in Slack, Teams, the portal or email', audience: 'Everyone', impactTitle: 'What it could take off your plate',
    impact: [['62%', 'of employee questions answered or routed without a person'], ['< 1 min', 'to a first reply, in any channel'], ['4', 'channels, one conversation per employee']], extras: [],
  },
  tr: {
    bio: 'Diagnoses and fixes everyday IT problems like VPN, passwords, MFA and access, so your agents only pick up the tickets that need a person.',
    hero: { title: 'Start with the tickets you see every day.', body: 'VPN, password, MFA and access tickets are fixed through your connectors, within policy, before an agent has to pick them up.' },
    starts: 'when a new ticket comes in: VPN, password, MFA and access', audience: 'IT pilot · 42 people', impactTitle: 'What it could take off your plate',
    impact: [['38%', 'of VPN, password and MFA tickets resolved without an agent'], ['11 h', 'of agent time back each week'], ['4 min', 'median time from ticket to fix']],
    extras: [{ tag: 'Add-on', text: 'Human assist: Freshservice AI help for your agents, switched on in Freshworker.', to: '/discover/agents/my-concierge/jobs' }],
  },
  sh: {
    bio: 'Handles software requests from check to install, so people get the apps they need without waiting in a queue.',
    hero: { title: 'Start with the software people ask for most.', body: 'Each request is checked against policy and licences, installed through your workflows and verified before it closes.' },
    starts: 'when a software request comes in, from Concierge or the catalog', audience: 'Everyone', impactTitle: 'What it could take off your plate',
    impact: [['45%', 'of software requests fulfilled end to end'], ['18 min', 'from request to a verified install'], ['Every', 'install checked before the request closes']],
    extras: [{ tag: 'Add-on', text: 'Human assist: Freshservice AI help for your agents, switched on in Freshworker.', to: '/discover/agents/my-concierge/jobs' }, { tag: 'Coming soon', text: 'Remove access and reclaim licences.' }],
  },
  hh: {
    bio: 'Handles device requests, from a new laptop to a replacement, so people get the hardware they need without the back and forth.',
    hero: { title: 'Start with laptops and the devices people need.', body: 'Each device request is checked for entitlement, reserved from stock and matched to its delivery before it closes.' },
    starts: 'when a device request comes in, from Concierge or the catalog', audience: 'Everyone', impactTitle: 'What it could take off your plate',
    impact: [['30%', 'of device requests fulfilled without a person'], ['1 day', 'faster from request to allocation'], ['Every', 'delivery matched to its order']],
    extras: [{ tag: 'Add-on', text: 'Human assist: Freshservice AI help for your agents, switched on in Freshworker.', to: '/discover/agents/my-concierge/jobs' }, { tag: 'Coming soon', text: 'Recover returned assets.' }],
  },
  kc: {
    bio: 'Keeps your knowledge base accurate. It drafts articles from resolved tickets and flags what is out of date.',
    hero: { title: 'Start with the articles you already have.', body: 'It drafts what is missing from resolved tickets, flags what is stale, and never publishes anything without you.' },
    starts: 'when a ticket is resolved, or on a schedule, in the folders it covers', audience: '3 folders', impactTitle: 'What it could do for your knowledge',
    impact: [['40', 'draft articles from resolved tickets'], ['15', 'duplicates and contradictions found']], extras: [],
  },
  mc: {
    bio: 'Helps your agents inside the tickets they already work in, with better replies, faster context and less busywork, so they spend their time on the problem.',
    hero: { title: 'Start with the help your agents want most.', body: 'Switch on replies, summaries or notes for the workers and agents you choose. Everything is off until you do.' },
    starts: 'when an agent opens a ticket, where you have switched it on', audience: 'Your agents', impactTitle: 'What it could give your agents back',
    impact: [['14', 'ways to help an agent inside a ticket'], ['Off', 'until you switch each one on'], ['3', 'workers and your human agents, each chosen on its own']], extras: [],
  },
  aa: {
    bio: 'It spots work your agents keep repeating and writes the steps as an SOP. You check it, then it builds the Freshservice workflow.',
    hero: { title: 'Find the work that should not need a person.', body: 'It reads your last 90 days of tickets, finds what repeats, sizes the time it would give back, and drafts the process as an SOP. You edit it, then generate the workflow.' },
    starts: 'when you turn it on, then every week, across your last 90 days of tickets', audience: 'Your tickets, last 90 days', impactTitle: 'What it could find for you',
    impact: [['24', 'recommendations from a typical quarter'], ['3 to 5', 'hours of agent time saved a week, once the best ones are in'], ['0', 'changes made without you']], extras: [],
  },
  if: {
    bio: 'Finds what is changing in your service data and tells the right person: a spike, a drop, a target at risk, and what is behind it.',
    hero: { title: 'Hear about the change before anyone reports it.', body: 'It watches resolution time, satisfaction, ticket volume and SLA, works out the cause, and sends it to the team that owns it.' },
    starts: 'when you turn it on, then every week and month, across your service data', audience: 'Your service data, last 90 days', impactTitle: 'What it could find for you',
    impact: [['10', 'insights from a typical quarter'], ['4', 'metrics watched: resolution time, satisfaction, volume and SLA'], ['0', 'changes made without a person']], extras: [],
  },
};
