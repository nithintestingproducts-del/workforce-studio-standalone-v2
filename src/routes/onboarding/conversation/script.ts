import { formatCount, type TicketAnalysis } from './ticketAnalysis';
import type { ScriptStep } from './types';

export function buildScript(analysis: TicketAnalysis): Record<string, ScriptStep> {
  const tickets = formatCount(analysis.totalTickets);
  const coveredTickets = formatCount(analysis.coveredTickets);
  const coveredHours = formatCount(analysis.coveredHours);

  const steps: ScriptStep[] = [
    {
      id: 'greet',
      type: 'say',
      text: 'Hi Nithin. I’m Studio.',
      next: 'explain',
      xp: { amount: 10, label: 'You met the team' },
    },
    {
      id: 'explain',
      type: 'say',
      text: 'I’ll help you put digital workers on the repetitive work your team handles every day.',
      next: 'fork',
    },
    {
      id: 'fork',
      type: 'ask',
      choices: [
        { label: 'Show me how it works', next: 'watch' },
        { label: 'I’ll skip ahead', next: 'lit-all' },
      ],
    },
    {
      id: 'watch',
      type: 'say',
      text: 'Here’s a request, start to finish. Watch the team on the right.',
      fast: true,
      next: 'walk',
    },
    { id: 'walk', type: 'panel', panel: 'walk', next: 'lit-concierge' },
    {
      id: 'lit-concierge',
      type: 'show',
      workerId: 'concierge',
      lit: ['concierge'],
      note: 'Someone asks in chat. Concierge understands what they need.',
      delay: 2300,
      next: 'lit-resolver',
    },
    {
      id: 'lit-resolver',
      type: 'show',
      workerId: 'resolver',
      lit: ['resolver'],
      note: 'Ticket Resolver works the problem with your playbook.',
      delay: 2300,
      next: 'lit-curator',
    },
    {
      id: 'lit-curator',
      type: 'show',
      workerId: 'curator',
      lit: ['curator'],
      note: 'Knowledge Curator writes down the answer for next time.',
      delay: 2300,
      next: 'promises',
    },
    { id: 'promises', type: 'panel', panel: 'promises', next: 'to-tickets' },
    {
      id: 'lit-all',
      type: 'show',
      workerId: null,
      lit: ['concierge', 'resolver', 'curator'],
      delay: 750,
      next: 'to-tickets',
    },
    {
      id: 'to-tickets',
      type: 'show',
      workerId: null,
      stage: 'tickets',
      next: 'ask-time',
    },
    {
      id: 'ask-time',
      type: 'say',
      text: 'Now let’s make this fit you. What takes up most of your agents’ time?',
      next: 'time-choice',
    },
    {
      id: 'time-choice',
      type: 'ask',
      choices: [
        { label: 'Password & access', next: 'ack-known' },
        { label: 'Software & licences', next: 'ack-known' },
        { label: 'Not sure', next: 'ack-unsure' },
      ],
    },
    {
      id: 'ack-known',
      type: 'say',
      text: 'Good to know. Let me check that against your tickets.',
      fast: true,
      next: 'scan',
      xp: { amount: 20, label: 'Told me where the time goes' },
    },
    {
      id: 'ack-unsure',
      type: 'say',
      text: 'No problem. Your tickets will tell us.',
      fast: true,
      next: 'scan',
      xp: { amount: 20, label: 'Told me where the time goes' },
    },
    { id: 'scan', type: 'panel', panel: 'scan', next: 'scanned' },
    {
      id: 'scanned',
      type: 'show',
      workerId: null,
      stage: 'recommendation',
      next: 'month',
      xp: { amount: 20, label: 'Tickets scanned' },
    },
    {
      id: 'month',
      type: 'say',
      text: `Example data. In a typical month you get <b>${tickets} tickets</b>. Here’s where your agents’ time goes.`,
      next: 'breakdown',
    },
    { id: 'breakdown', type: 'panel', panel: 'breakdown', next: 'focus-resolver' },
    {
      id: 'focus-resolver',
      type: 'show',
      workerId: 'resolver',
      lit: ['resolver'],
      next: 'resolver-pitch',
    },
    {
      id: 'resolver-pitch',
      type: 'say',
      text: `Example data. Ticket Resolver can take three of these: <b>${coveredTickets} tickets</b>, about <b>${coveredHours} hours</b> of agent time a month. That’s ${analysis.coveredShare}% of your tickets and ${analysis.coveredTimeShare}% of the time.`,
      next: 'hardware',
    },
    {
      id: 'hardware',
      type: 'say',
      small: true,
      text: `Example data. Hardware failures are the biggest block of time (${analysis.hardwareTimeShare}%), and none of the three workers handles them yet. I’ll keep them on your list.`,
      next: 'pick-intro',
    },
    {
      id: 'pick-intro',
      type: 'say',
      text: 'Here’s what I’d put to work. Tap to choose.',
      next: 'to-deploy',
    },
    {
      id: 'to-deploy',
      type: 'show',
      workerId: 'resolver',
      stage: 'deploy',
      next: 'picks',
    },
    { id: 'picks', type: 'panel', panel: 'picks', next: 'before-dry' },
    {
      id: 'before-dry',
      type: 'say',
      text: 'Before anything starts: want to watch Ticket Resolver work through five of your recent tickets? <b>Nothing gets sent.</b>',
      next: 'dry-choice',
    },
    {
      id: 'dry-choice',
      type: 'ask',
      choices: [
        { label: 'Show me', next: 'dryrun' },
        { label: 'Skip this', next: 'reassure-intro' },
      ],
    },
    { id: 'dryrun', type: 'panel', panel: 'dryrun', next: 'dry-result' },
    {
      id: 'dry-result',
      type: 'say',
      text: `Example data. It would handle <b>${analysis.dryRunHandled} of 5</b>, hand 1 to a person because the rules say so, and leave 1 alone because nothing covers it. <b>0 sent.</b>`,
      next: 'reassure-intro',
      xp: { amount: 30, label: 'You watched it work' },
    },
    {
      id: 'reassure-intro',
      type: 'say',
      text: 'Here’s what starting looks like.',
      fast: true,
      next: 'reassure',
    },
    { id: 'reassure', type: 'panel', panel: 'reassure', next: 'go-choice' },
    {
      id: 'go-choice',
      type: 'ask',
      choices: [
        { label: 'Start with Ask me first', next: 'started' },
        { label: 'Not yet — take me to Studio', next: 'saved' },
      ],
    },
    {
      id: 'started',
      type: 'say',
      text: 'Done. They’re ready for you to finish setting up.',
      next: 'started-next',
      xp: { amount: 20, label: 'Your team has started' },
    },
    {
      id: 'started-next',
      type: 'say',
      small: true,
      text: 'The next steps are on your Get started page, with short lessons so you know what you’re doing.',
      next: 'open-studio',
    },
    {
      id: 'saved',
      type: 'say',
      text: 'No problem. I’ve saved your place.',
      next: 'saved-next',
    },
    {
      id: 'saved-next',
      type: 'say',
      small: true,
      text: 'Get started will keep these steps ready, and your ticket numbers will be here whenever you are.',
      next: 'open-studio',
    },
    { id: 'open-studio', type: 'panel', panel: 'open-studio' },
  ];

  return Object.fromEntries(steps.map((step) => [step.id, step]));
}

export const scriptStart = 'greet';
