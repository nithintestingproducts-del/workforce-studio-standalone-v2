import type { WorkerId } from './types';

/**
 * For Knowledge Curator the ticket is not a request to answer: it is what it learns from, so nobody is waiting on it.
 *
 * Example requests the How it works section plays, one worker at a time: where a request arrives, the ticket opened for the
 * person who asked, the jobs it passes through (a job it skips stays dim), and how it ends. All of it is example data, and the
 * page says so. Job numbers are the worker's own jobs, so the story and the Jobs page never disagree.
 */

export type RunEnd = 'resolved' | 'worker' | 'person';
export type RunSource = { key: string; label: string; app?: string; worker?: WorkerId };
export type Run = {
  id: string;
  /** What the person asked, in their words. */
  ask: string;
  who: string;
  team: string;
  /** The source it arrived from, by key. */
  from: string;
  ticket: string;
  steps: { job: number; note: string }[];
  end: RunEnd;
  /** The worker it is passed to, for an end of `worker`. */
  to?: WorkerId;
  /** What happened, in one line. The handover group is added by the page. */
  outcome: string;
  time: string;
};

export const RUN_SOURCES: Record<WorkerId, RunSource[]> = {
  wc: [{ key: 'slack', label: 'Slack', app: 'Slack' }, { key: 'teams', label: 'Teams', app: 'Microsoft Teams' }, { key: 'portal', label: 'Portal', app: 'Employee portal' }],
  // Ticket Resolver takes its tickets from Concierge, not straight from the portal or email.
  tr: [{ key: 'wc', label: 'Employee Concierge', worker: 'wc' }],
  sh: [{ key: 'wc', label: 'Employee Concierge', worker: 'wc' }, { key: 'catalog', label: 'Catalog', app: 'FS Service Catalog' }, { key: 'portal', label: 'Portal', app: 'Employee portal' }],
  hh: [{ key: 'wc', label: 'Employee Concierge', worker: 'wc' }, { key: 'catalog', label: 'Catalog', app: 'FS Service Catalog' }, { key: 'hr', label: 'New starter', app: 'Workday' }],
  kc: [{ key: 'tickets', label: 'Resolved', app: 'Freshservice' }, { key: 'unhelpful', label: 'Feedback', worker: 'wc' }, { key: 'schedule', label: 'Schedule', app: 'Freshservice knowledge base' }],
  mc: [{ key: 'ticket', label: 'A ticket', app: 'Freshservice' }],
  aa: [{ key: 'tickets', label: 'Tickets', app: 'Freshservice' }, { key: 'schedule', label: 'Schedule', app: 'Freshservice' }],
  if: [{ key: 'data', label: 'Service data', app: 'Freshservice' }, { key: 'refresh', label: 'Refresh', app: 'Freshservice' }],
};

/** The ends each worker can reach, top to bottom. Only Concierge passes work to another worker. */
export const RUN_ENDS: Record<WorkerId, RunEnd[]> = { wc: ['resolved', 'worker', 'person'], tr: ['resolved', 'person'], sh: ['resolved', 'person'], hh: ['resolved', 'person'], kc: ['resolved', 'person'], mc: ['resolved'], aa: ['resolved', 'person'], if: ['resolved', 'person'] };

/** What "resolved" is called for each worker. */
export const RESOLVED_LABEL: Record<WorkerId, { title: string; sub: string }> = {
  wc: { title: 'Answered', sub: 'In chat' },
  tr: { title: 'Fixed', sub: 'And resolved' },
  sh: { title: 'Installed', sub: 'And checked' },
  hh: { title: 'Delivered', sub: 'And matched' },
  kc: { title: 'Published', sub: 'In your knowledge base' },
  mc: { title: 'Used', sub: 'By the agent' },
  aa: { title: 'Recommended', sub: 'In Improve' },
  if: { title: 'Reported', sub: 'To the owning team' },
};

export const RUNS: Record<WorkerId, Run[]> = {
  wc: [
    { id: 'vpn', ask: 'My VPN keeps dropping', who: 'Priya Raman', team: 'Engineering', from: 'slack', ticket: '#4821',
      steps: [{ job: 0, note: 'Works out she needs VPN help' }, { job: 1, note: 'Sees it dropped twice this week' }, { job: 2, note: 'A known fix, so no worker is needed' }, { job: 3, note: 'Sends the fix from your knowledge' }],
      end: 'resolved', outcome: 'Answered in Slack from your VPN article. Priya fixed it herself.', time: 'About 2 min' },
    { id: 'figma', ask: 'Can I get Figma?', who: 'Daniel Okafor', team: 'Design', from: 'teams', ticket: '#4822',
      steps: [{ job: 0, note: 'A software request, for Figma' }, { job: 1, note: 'Finds his team and his manager' }, { job: 2, note: 'Picks Software Handler' }, { job: 3, note: 'Tells Daniel it is on the way' }],
      end: 'worker', to: 'sh', outcome: 'Software Handler checks the licence and installs it. Concierge keeps Daniel posted until it is done.', time: 'Under a minute' },
    { id: 'laptop', ask: 'My laptop won’t turn on', who: 'Mei Chen', team: 'Finance', from: 'portal', ticket: '#4823',
      steps: [{ job: 0, note: 'A broken device' }, { job: 1, note: 'Finds her laptop record' }, { job: 2, note: 'No worker can fix a dead laptop' }, { job: 3, note: 'Lets Mei know a person is on it' }],
      end: 'person', outcome: 'with a summary: the device, what was tried and who asked. No one starts again.', time: 'Under a minute' },
  ],
  tr: [
    { id: 'vpn', ask: 'My VPN keeps dropping', who: 'Priya Raman', team: 'Engineering', from: 'wc', ticket: '#4821',
      steps: [{ job: 0, note: 'Finds a known fix for this VPN client' }, { job: 1, note: 'Network, medium priority' }, { job: 3, note: 'Resets her VPN profile in Intune' }],
      end: 'resolved', outcome: 'Fixed through your connectors, within policy. Priya hears back in Slack.', time: 'About 4 min' },
    { id: 'email', ask: 'Email isn’t working', who: 'Sam Lee', team: 'Sales', from: 'wc', ticket: '#4830',
      steps: [{ job: 1, note: 'Matches 38 tickets like it' }, { job: 2, note: 'One cause: an expired certificate' }, { job: 3, note: 'Applies one fix for all 38' }],
      end: 'resolved', outcome: 'One fix, 38 tickets. Every requester gets the same update.', time: 'About 12 min' },
    { id: 'mfa', ask: 'Locked out after a new phone', who: 'Ana Souza', team: 'Operations', from: 'wc', ticket: '#4834',
      steps: [{ job: 0, note: 'No safe self-service fix' }, { job: 1, note: 'Identity, high priority' }, { job: 2, note: 'Needs an MFA reset' }],
      end: 'person', outcome: 'because an MFA reset always needs a person. They get what was checked and why.', time: 'About 1 min' },
  ],
  sh: [
    { id: 'figma', ask: 'Can I get Figma?', who: 'Daniel Okafor', team: 'Design', from: 'wc', ticket: '#4822',
      steps: [{ job: 0, note: 'Figma, and a seat is free' }, { job: 1, note: 'Picks your install workflow' }, { job: 2, note: 'Manager approves, then it installs' }, { job: 3, note: 'Checks it opens, then closes' }],
      end: 'resolved', outcome: 'Installed and checked. Daniel can open Figma now.', time: 'About 18 min' },
    { id: 'slack', ask: 'Install Slack on my new Mac', who: 'Mei Chen', team: 'Finance', from: 'catalog', ticket: '#4840',
      steps: [{ job: 0, note: 'Free app, allowed for everyone' }, { job: 1, note: 'Uses the Mac install workflow' }, { job: 2, note: 'Pushes the install' }, { job: 3, note: 'Confirms it is running' }],
      end: 'resolved', outcome: 'Installed without a person touching it.', time: 'About 6 min' },
    { id: 'premiere', ask: 'I need Adobe Premiere', who: 'Tom Baker', team: 'Marketing', from: 'portal', ticket: '#4843',
      steps: [{ job: 0, note: 'A paid licence over your $500 limit' }],
      end: 'person', outcome: 'because paid licences over your limit need a person’s OK.', time: 'Under a minute' },
  ],
  hh: [
    { id: 'battery', ask: 'My laptop battery dies in an hour', who: 'Priya Raman', team: 'Engineering', from: 'wc', ticket: '#4850',
      steps: [{ job: 0, note: 'Due a refresh, so entitled' }, { job: 1, note: 'Picks the replacement workflow' }, { job: 2, note: 'Reserves a laptop from stock' }, { job: 3, note: 'Matches the delivery, then closes' }],
      end: 'resolved', outcome: 'A replacement is reserved and delivered. The old one is booked for return.', time: '1 day' },
    { id: 'starter', ask: 'New starter on Monday', who: 'Ana Souza', team: 'Operations', from: 'hr', ticket: '#4852',
      steps: [{ job: 0, note: 'Standard kit for her role' }, { job: 1, note: 'Uses the joiner workflow' }, { job: 2, note: 'Reserves a laptop and a headset' }, { job: 3, note: 'Ready at her desk on Monday' }],
      end: 'resolved', outcome: 'Kit ready before her first day.', time: '2 days' },
    { id: 'monitor', ask: 'A second monitor for home', who: 'Sam Lee', team: 'Sales', from: 'catalog', ticket: '#4855',
      steps: [{ job: 0, note: 'No policy for home equipment' }],
      end: 'person', outcome: 'because there is no policy for home equipment yet.', time: 'Under a minute' },
  ],
  kc: [
    { id: 'vpnkb', ask: '38 tickets solved the same way', who: 'From 38 tickets', team: 'Network', from: 'tickets', ticket: '38 resolved',
      steps: [{ job: 0, note: 'Drafts one article from the fix' }, { job: 1, note: 'Checks it does not repeat an article' }],
      end: 'resolved', outcome: 'Knowledge managers approved the draft, so it is live for Concierge to use.', time: 'Same day' },
    { id: 'wifi', ask: 'Two Wi-Fi articles disagree', who: 'Weekly check', team: 'Workplace', from: 'schedule', ticket: '2 articles',
      steps: [{ job: 1, note: 'Finds the contradiction' }, { job: 2, note: 'Proposes one fix, with a diff' }],
      end: 'resolved', outcome: 'One article kept, one retired, after approval.', time: 'Same day' },
    { id: 'policy', ask: 'Answer marked unhelpful: parental leave', who: 'From feedback', team: 'People', from: 'unhelpful', ticket: '1 answer',
      steps: [{ job: 2, note: 'The article is out of date' }],
      end: 'person', outcome: 'because it is a policy page, so a person writes it. The gap is noted for them.', time: 'Same day' },
  ],
  mc: [
    { id: 'reply', ask: 'An agent answers a locked-out user', who: 'Dana Whitfield', team: 'Service desk', from: 'ticket', ticket: '#4851',
      steps: [{ job: 0, note: 'Summarises the long thread for the next agent' }, { job: 0, note: 'Suggests a reply in the right tone' }],
      end: 'resolved', outcome: 'The agent edits the reply and sends it. They did not start from a blank page.', time: 'Under a minute' },
    { id: 'notes', ask: 'An agent closes a fixed ticket', who: 'Luis Ortega', team: 'Service desk', from: 'ticket', ticket: '#4852',
      steps: [{ job: 0, note: 'Writes the resolution notes' }, { job: 0, note: 'Fills in the category and cause' }],
      end: 'resolved', outcome: 'The agent checks the notes and closes the ticket. The busywork is done.', time: 'Under a minute' },
    { id: 'article', ask: 'An agent fixes something new', who: 'Priya Nair', team: 'Service desk', from: 'ticket', ticket: '#4853',
      steps: [{ job: 0, note: 'Finds two similar tickets' }, { job: 0, note: 'Drafts a help article from the fix' }],
      end: 'resolved', outcome: 'The agent reviews the draft before it goes anywhere. Nothing is published for them.', time: 'Same day' },
  ],
  aa: [
    { id: 'repeat', ask: 'The same MFA reset, 53 times a month', who: 'Your tickets', team: 'Service desk', from: 'tickets', ticket: '#MFA',
      steps: [{ job: 0, note: 'Reads 90 days of resolved tickets' }, { job: 0, note: 'Finds 53 fixed the same way, 14 minutes each' }, { job: 1, note: 'Recommends a worker resets MFA after an identity check' }],
      end: 'resolved', outcome: 'Recommends letting a worker reset MFA after an identity check. It appears in Improve for you to review.', time: 'Weekly' },
    { id: 'wait', ask: 'Software requests waiting a day for a person', who: 'Your tickets', team: 'Service desk', from: 'tickets', ticket: '#SW',
      steps: [{ job: 0, note: 'Sees 40 requests a month passed to a person first' }, { job: 0, note: 'Counts the wait before anyone picks them up' }, { job: 1, note: 'Recommends routing them to Software Handler' }],
      end: 'resolved', outcome: 'Recommends routing them straight to Software Handler. You decide whether to try it.', time: 'Weekly' },
    { id: 'gap', ask: 'Questions that had no article to answer from', who: 'Your tickets', team: 'Service desk', from: 'tickets', ticket: '#KB',
      steps: [{ job: 0, note: 'Finds 23 requests last month with no answer to give' }, { job: 1, note: 'Recommends five Facilities articles' }],
      end: 'person', outcome: 'Recommends five Facilities articles, and leaves the writing to a person.', time: 'Weekly' },
  ],
  if: [
    { id: 'hardware', ask: 'Hardware tickets are taking longer', who: 'Your service data', team: 'IT Hardware', from: 'data', ticket: '#RES',
      steps: [{ job: 0, note: 'Sees resolution time rise from 1.6 to 2.4 days' }, { job: 1, note: 'Finds most are waiting on a warranty check' }, { job: 2, note: 'Recommends checking warranty first, and tells IT Hardware' }],
      end: 'resolved', outcome: 'Sends the finding to IT Hardware, who own it, with the cause and the next step.', time: 'Weekly' },
    { id: 'csat', ask: 'Satisfaction is falling in one office', who: 'Your service data', team: 'IT Help Desk', from: 'data', ticket: '#CSAT',
      steps: [{ job: 0, note: 'Sees satisfaction fall from 4.4 to 3.6 in Austin' }, { job: 1, note: 'Finds the drop starts the week the VPN changed' }, { job: 2, note: 'Recommends a review of the VPN change' }],
      end: 'resolved', outcome: 'Sends it to IT Help Desk. It also appears in Improve.', time: 'Weekly' },
    { id: 'sla', ask: 'Tickets will miss their target by Friday', who: 'Your service data', team: 'IT Hardware', from: 'data', ticket: '#SLA',
      steps: [{ job: 0, note: 'Counts 14 hardware tickets at risk of missing their target' }, { job: 1, note: 'Cannot tell why from the data alone' }],
      end: 'person', outcome: 'Leaves the diagnosis to the team that owns the queue.', time: 'Weekly' },
  ],
};
