/* Example fixes for the Live Improve page. Illustrative figures for our crew. */

export type FixKind = 'Workflow' | 'Article' | 'Skill' | 'Connection';
export type FixStatus = 'new' | 'shadow' | 'live' | 'dismissed' | 'archived';
export type FixOwner = 'wc' | 'tr' | 'sh' | 'hh' | 'kc';
export type Confidence = 'High confidence' | 'Very high confidence';

export type Fix = {
  id: string;
  kind: FixKind;
  confidence: Confidence;
  title: string;
  why: string;
  /** What it would change, shown when the card is opened. */
  change: string;
  low: number;
  high: number;
  tickets: number;
  owner: FixOwner;
  status: FixStatus;
  note?: string;
};

export const FIXES: Fix[] = [
  { id: 'figma', kind: 'Workflow', confidence: 'High confidence', title: 'Grant Figma access the moment a manager approves', why: 'The manager’s 5 h stays. The 35 min of queue and work after it goes.', change: 'Software Handler grants the seat as soon as the approval lands, and tells the requester in the same thread.', low: 2.1, high: 2.5, tickets: 934, owner: 'sh', status: 'new' },
  { id: 'ssp', kind: 'Workflow', confidence: 'Very high confidence', title: 'Grant Analytics SSP access as the request arrives', why: '1 h 52 min waiting for pickup, 18 min of work. All of it avoidable.', change: 'The request is checked against the access policy and granted on arrival. Anything outside policy still goes to a Human.', low: 0.3, high: 0.4, tickets: 119, owner: 'sh', status: 'new' },
  { id: 'vpn', kind: 'Workflow', confidence: 'Very high confidence', title: 'Fix the one cause behind 48 VPN drop-outs', why: '48 tickets last month look like one gateway time-out.', change: 'Ticket Resolver links the 48 tickets to one problem record and sends the same fix to each requester.', low: 0.4, high: 0.6, tickets: 48, owner: 'tr', status: 'new' },
  { id: 'vpn-kb', kind: 'Article', confidence: 'High confidence', title: 'Refresh the VPN setup article (KB-106)', why: '11 conversations used a guide for a retired client.', change: 'Knowledge Curator drafts the update for the current client and sends it for review before it is published.', low: 0.1, high: 0.2, tickets: 44, owner: 'kc', status: 'new' },
  { id: 'leave', kind: 'Skill', confidence: 'High confidence', title: 'Answer leave balance questions from the HR policy', why: '2 h 40 min waiting for HR, 4 min to answer.', change: 'Employee Concierge answers from the HR policy and the person’s own balance, and hands over anything that needs a decision.', low: 0.3, high: 0.4, tickets: 140, owner: 'wc', status: 'new' },
  { id: 'fac', kind: 'Article', confidence: 'High confidence', title: 'Write 5 Facilities articles', why: '23 requests last month had no answer to give.', change: 'Knowledge Curator drafts five articles from the resolved Facilities tickets, ready for an SME to review.', low: 0.1, high: 0.2, tickets: 23, owner: 'kc', status: 'new' },
  { id: 'printer', kind: 'Article', confidence: 'High confidence', title: 'Merge 2 duplicate printer articles', why: 'The London printer guides disagree, so answers vary.', change: 'Knowledge Curator merges the two guides into one and keeps the steps that worked.', low: 0, high: 0.1, tickets: 31, owner: 'kc', status: 'new' },
  { id: 'mfa', kind: 'Connection', confidence: 'High confidence', title: 'Let the worker reset MFA after an identity check', why: '1 h 36 min waiting for an agent, 14 min of work.', change: 'Ticket Resolver resets MFA once the identity provider confirms the person. It needs a connection to the identity provider.', low: 0.2, high: 0.3, tickets: 53, owner: 'tr', status: 'new', note: 'Archives in 5 days' },
  { id: 'lock', kind: 'Workflow', confidence: 'High confidence', title: 'Unlock accounts after a push approval', why: 'Locked-account tickets wait 1 h 10 min for pickup and take 6 min.', change: 'Ticket Resolver unlocks the account when the person approves on their phone.', low: 0.4, high: 0.6, tickets: 120, owner: 'tr', status: 'shadow' },
  { id: 'parking', kind: 'Skill', confidence: 'Very high confidence', title: 'Answer parking permit questions', why: 'The answer is always in the Facilities guide, but a person replies.', change: 'Employee Concierge answers from the guide and only records what it would have said.', low: 0.3, high: 0.5, tickets: 95, owner: 'wc', status: 'shadow' },
  { id: 'printfault', kind: 'Workflow', confidence: 'Very high confidence', title: 'Send printer faults straight to Hardware Handler', why: 'Printer tickets used to wait in the general queue first.', change: 'Printer faults are routed to Hardware Handler on arrival.', low: 0.7, high: 1.0, tickets: 210, owner: 'hh', status: 'live' },
];

export const OWNERS: { id: FixOwner; name: string }[] = [
  { id: 'wc', name: 'Employee Concierge' },
  { id: 'tr', name: 'Ticket Resolver' },
  { id: 'sh', name: 'Software Handler' },
  { id: 'hh', name: 'Hardware Handler' },
  { id: 'kc', name: 'Knowledge Curator' },
];

export const STATUSES: { id: FixStatus; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'shadow', label: 'Shadow mode' },
  { id: 'live', label: 'Live' },
  { id: 'dismissed', label: 'Dismissed' },
  { id: 'archived', label: 'Archived' },
];

/** The FTE range of a set of fixes, as "4.2–5.8". */
export function fteRange(list: Pick<Fix, 'low' | 'high'>[]) {
  const low = list.reduce((sum, f) => sum + f.low, 0);
  const high = list.reduce((sum, f) => sum + f.high, 0);
  return { low, high, text: `${low.toFixed(1)}–${high.toFixed(1)}` };
}

export const fte = (fix: Pick<Fix, 'low' | 'high'>) => `${fix.low.toFixed(1)}–${fix.high.toFixed(1)}`;
