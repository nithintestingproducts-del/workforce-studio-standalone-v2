// Live: what the Digit Workers are doing right now. Mock, generated in the browser, nothing leaves it.
import type { ActorId, WorkerId } from '../overview/data'

export type LiveState = 'running' | 'slowed' | 'paused' | 'down'
export const STATE: Record<LiveState, { glyph: string; label: string; tone: 'ok' | 'warn' | 'muted' | 'bad' }> = {
  running: { glyph: '●', label: 'Running', tone: 'ok' },
  slowed: { glyph: '◐', label: 'Slowed', tone: 'warn' },
  paused: { glyph: '❚❚', label: 'Paused', tone: 'muted' },
  down: { glyph: '✕', label: 'Down', tone: 'bad' },
}

export interface Tool { n: string; p50: number; fail: number; st: 'ok' | 'slow' | 'down' }
export interface LiveWorker {
  id: WorkerId
  st: LiveState
  /** Why it is not running normally. */
  why?: string
  since?: string
  /** In progress, finished in the last hour, median handle time (min), error rate (%). */
  inp: number; hr: number; ht: number | null; err: number | null
  /** Finished per 5 minutes over the last hour. */
  spark: number[]
  tools: Tool[]
  /** Channels it listens on. */
  channels: string[]
}

export const WORKERS: LiveWorker[] = [
  { id: 'wc', st: 'running', inp: 31, hr: 64, ht: 1.4, err: 0.3, spark: [6, 7, 6, 8, 9, 8, 10, 11, 9, 10, 12, 11], channels: ['Teams', 'Slack', 'Portal', 'Email'],
    tools: [{ n: 'Freshservice', p50: 0.4, fail: 0.1, st: 'ok' }, { n: 'Knowledge search', p50: 0.8, fail: 0.2, st: 'ok' }] },
  { id: 'tr', st: 'running', inp: 6, hr: 27, ht: 8.2, err: 1.1, spark: [3, 2, 3, 3, 4, 2, 3, 4, 3, 2, 3, 3], channels: ['Freshservice'],
    tools: [{ n: 'Freshservice', p50: 0.4, fail: 0.1, st: 'ok' }, { n: 'Intune', p50: 1.6, fail: 0.9, st: 'ok' }, { n: 'Network monitor', p50: 0.9, fail: 0.4, st: 'ok' }] },
  { id: 'sh', st: 'slowed', why: 'Okta calls are taking 6.2 s, so 9 requests are held', since: '10:31', inp: 9, hr: 14, ht: 11.6, err: 4.8, spark: [3, 3, 2, 3, 2, 2, 1, 1, 1, 0, 1, 1], channels: ['Freshservice'],
    tools: [{ n: 'Okta', p50: 6.2, fail: 7.5, st: 'slow' }, { n: 'Freshservice', p50: 0.4, fail: 0.1, st: 'ok' }, { n: 'License manager', p50: 1.1, fail: 0.3, st: 'ok' }] },
  { id: 'hh', st: 'running', inp: 3, hr: 8, ht: 6.0, err: 0, spark: [1, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 1], channels: ['Freshservice'],
    tools: [{ n: 'Asset inventory', p50: 0.7, fail: 0, st: 'ok' }, { n: 'Freshservice', p50: 0.4, fail: 0.1, st: 'ok' }] },
  { id: 'kc', st: 'paused', why: 'Paused by Priya: article review backlog', since: '10:47', inp: 0, hr: 5, ht: null, err: null, spark: [1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0], channels: ['Knowledge base'],
    tools: [{ n: 'Knowledge base', p50: 0.5, fail: 0, st: 'ok' }] },
]

export type NeedKind = 'rule' | 'handover' | 'approval' | 'tool' | 'stuck'
export const NEED: Record<NeedKind, { glyph: string; tone: 'bad' | 'warn' | 'info'; act: string; done: string }> = {
  rule: { glyph: '⛔', tone: 'bad', act: 'Review', done: 'Marked as reviewed. The owner has the details.' },
  handover: { glyph: '▲', tone: 'warn', act: 'Take it', done: 'Assigned to you' },
  approval: { glyph: '▲', tone: 'warn', act: 'Approve', done: 'Approved. The Worker carries on.' },
  tool: { glyph: '◐', tone: 'warn', act: 'See tool', done: '' },
  stuck: { glyph: '●', tone: 'info', act: 'Open', done: '' },
}

/** One live item: a conversation or ticket that is in flight now. */
export interface Step { a: ActorId; what: string; at: string; done: boolean }
export interface LiveItem { id: string; title: string; kind: 'conversation' | 'incident' | 'request'; w: ActorId; step: string; mins: number; steps: Step[]; sla?: number }
export interface Need { id: string; k: NeedKind; title: string; item?: string; w: WorkerId; mins: number; note: string }

export const ITEMS: LiveItem[] = [
  { id: 'REQ-2048', title: 'Adobe Acrobat Pro licence', kind: 'request', w: 'sh', step: 'Fulfil', mins: 12, steps: [
    { a: 'wc', what: 'Understood the request and created the ticket', at: '10:36', done: true },
    { a: 'sh', what: 'Checked eligibility: requester in Finance', at: '10:38', done: true },
    { a: 'sh', what: 'Granted the licence without manager approval (rule: approval needed above $200)', at: '10:42', done: true },
    { a: 'hu', what: 'Waiting for the owner to review', at: 'now', done: false }] },
  { id: 'INC-1112', title: 'VPN drops after the update', kind: 'incident', w: 'hu', step: 'Hand over to a person', mins: 18, sla: 22, steps: [
    { a: 'wc', what: 'Captured the problem in Teams and created the ticket', at: '10:29', done: true },
    { a: 'tr', what: 'Triaged: Network, P2', at: '10:31', done: true },
    { a: 'tr', what: 'Found the cause: client update breaks split tunnel on older docks', at: '10:44', done: true },
    { a: 'tr', what: 'Handed to Service Desk: needs a site visit', at: '10:49', done: true },
    { a: 'hu', what: 'Waiting for someone in Service Desk to take it', at: 'now', done: false }] },
  { id: 'REQ-2051', title: 'MacBook Pro for a new hire', kind: 'request', w: 'hh', step: 'Check eligibility', mins: 9, steps: [
    { a: 'wc', what: 'Understood the request in the portal', at: '10:45', done: true },
    { a: 'hh', what: 'Found a device in stock in Bengaluru', at: '10:49', done: true },
    { a: 'hh', what: 'Asked the hiring manager for approval', at: '10:51', done: true },
    { a: 'hu', what: 'Waiting for approval', at: 'now', done: false }] },
  { id: 'REQ-2039', title: 'Access to the Finance SharePoint', kind: 'request', w: 'sh', step: 'Pick the workflow', mins: 25, steps: [
    { a: 'wc', what: 'Understood the request in Slack', at: '10:28', done: true },
    { a: 'sh', what: 'Checked eligibility', at: '10:30', done: true },
    { a: 'sh', what: 'Picking the workflow: waiting on Okta for the group list', at: 'now', done: false }] },
  { id: 'INC-1120', title: 'Printer on floor 3 not printing', kind: 'incident', w: 'hu', step: 'Hand over to a person', mins: 6, steps: [
    { a: 'wc', what: 'Captured the problem and created the ticket', at: '10:48', done: true },
    { a: 'tr', what: 'Tried a remote restart, still offline', at: '10:52', done: true },
    { a: 'hu', what: 'Waiting for Endpoint to take it', at: 'now', done: false }] },
  { id: 'REQ-2055', title: 'Second monitor', kind: 'request', w: 'hh', step: 'Check eligibility', mins: 4, steps: [
    { a: 'wc', what: 'Understood the request', at: '10:50', done: true },
    { a: 'hh', what: 'Asked the manager for approval', at: '10:53', done: true },
    { a: 'hu', what: 'Waiting for approval', at: 'now', done: false }] },
]
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)

export const NEEDS: Need[] = [
  { id: 'n1', k: 'rule', title: 'Rule broken: licence granted without manager approval', item: 'REQ-2048', w: 'sh', mins: 12, note: 'Software Handler' },
  { id: 'n2', k: 'handover', title: 'Handover waiting: VPN drops after the update', item: 'INC-1112', w: 'tr', mins: 18, note: 'Ticket Resolver → Service Desk · SLA in 22 min' },
  { id: 'n3', k: 'approval', title: 'Approval needed: MacBook Pro for a new hire', item: 'REQ-2051', w: 'hh', mins: 9, note: 'Hardware Handler' },
  { id: 'n4', k: 'tool', title: 'Okta calls slow (p50 6.2 s)', w: 'sh', mins: 23, note: 'Software Handler · 9 requests held' },
  { id: 'n5', k: 'stuck', title: 'Stuck in one step for 25 min: Pick the workflow', item: 'REQ-2039', w: 'sh', mins: 25, note: 'Software Handler' },
  { id: 'n6', k: 'handover', title: 'Handover waiting: printer on floor 3', item: 'INC-1120', w: 'tr', mins: 6, note: 'Ticket Resolver → Endpoint' },
  { id: 'n7', k: 'approval', title: 'Approval needed: second monitor', item: 'REQ-2055', w: 'hh', mins: 4, note: 'Hardware Handler' },
]

/** Where the items handed on from the Concierge are: working, or waiting on a person or tool. */
export const LANES: { a: ActorId; work: number; wait: number }[] = [
  { a: 'tr', work: 4, wait: 2 }, { a: 'sh', work: 2, wait: 7 }, { a: 'hh', work: 2, wait: 1 }, { a: 'hu', work: 2, wait: 4 },
]
/** Concierge conversations in flight, and how many will likely end without a ticket. */
export const FRONT = { inConv: 31, noTicket: 19 }

export interface Event { t: string; a: WorkerId; text: string; item?: string; bad?: boolean }
export const FEED: Event[] = [
  { t: '10:54', a: 'wc', text: 'Resolved “Reset my MFA” in the conversation, no ticket' },
  { t: '10:54', a: 'tr', text: 'Triaged INC-1118: Network, P3', item: 'INC-1118' },
  { t: '10:53', a: 'sh', text: 'Okta call timed out on REQ-2052, retrying' },
  { t: '10:53', a: 'hh', text: 'Asked for manager approval on REQ-2055', item: 'REQ-2055' },
  { t: '10:52', a: 'wc', text: 'Handed REQ-2051 to the Hardware Handler', item: 'REQ-2051' },
  { t: '10:52', a: 'tr', text: 'Tried a remote restart on INC-1120, still offline', item: 'INC-1120' },
  { t: '10:51', a: 'hh', text: 'Asked for manager approval on REQ-2051', item: 'REQ-2051' },
  { t: '10:49', a: 'tr', text: 'Handed INC-1112 to Service Desk: needs a site visit', item: 'INC-1112' },
  { t: '10:47', a: 'kc', text: 'Paused by Priya: article review backlog' },
  { t: '10:42', a: 'sh', text: 'Granted a licence on REQ-2048 without approval. Owner told', item: 'REQ-2048', bad: true },
]
/** New events the simulation adds while the page is open. */
export const MORE: Omit<Event, 't'>[] = [
  { a: 'wc', text: 'Resolved “How do I share my calendar?” in the conversation, no ticket' },
  { a: 'tr', text: 'Closed INC-1101: VPN profile reinstalled, employee confirmed' },
  { a: 'wc', text: 'Answered a question about the expense policy from the knowledge base' },
  { a: 'hh', text: 'Reserved a loaner laptop for REQ-2049' },
  { a: 'sh', text: 'Okta responded in 5.8 s on REQ-2052, carried on' },
  { a: 'wc', text: 'Created INC-1121 for “Outlook keeps crashing” and handed it to the Ticket Resolver' },
  { a: 'tr', text: 'Triaged INC-1121: Software, P3' },
  { a: 'wc', text: 'Resolved “Wi-Fi password for guests” in the conversation, no ticket' },
]

/** Right now in 24-hour time, for new feed rows. */
export const clock = (d = new Date()) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
