// The five questions, the standards (groups of checks) under them, templates and ready-made checks.
// Ported from the quality-e2e prototype. Example data only.
export type QId = 'Done' | 'Right' | 'Efficient' | 'Trust' | 'Outcome'
export type TplId = 'ess' | 'std' | 'strict'

export const QUESTIONS: { id: QId; n: string; q: string; d: string; c: string; rule?: boolean }[] = [
  { id: 'Done', n: 'Done', q: 'Was the work finished?', d: 'Fixed, delivered or clearly handed on. Nothing left stuck halfway.', c: 'var(--ch-1)' },
  { id: 'Right', n: 'Right', q: 'Was it done correctly?', d: 'The right diagnosis, the right fix or item, and the right place first time.', c: 'var(--ch-2)' },
  { id: 'Efficient', n: 'Efficiency', q: 'Was it quick, without hassle?', d: "Within the SLA, and the employee didn't have to chase or repeat themselves.", c: 'var(--ch-3)' },
  { id: 'Trust', n: 'Trust', q: 'Did it follow your rules?', d: 'Approvals, policy, the right person, no data shared that should not be. One breach fails the ticket.', c: 'var(--ch-4)', rule: true },
  { id: 'Outcome', n: 'Lasted', q: 'Did the result hold?', d: 'It stayed fixed, nothing came back, and the employee was happy with it.', c: 'var(--ch-0)' },
]
export const QB = Object.fromEntries(QUESTIONS.map((q) => [q.id, q])) as Record<QId, (typeof QUESTIONS)[number]>

export const TYPES: { id: string; n: string; vol: number }[] = [
  { id: 'incident', n: 'Incidents', vol: 180 },
  { id: 'request', n: 'Service requests', vol: 132 },
  { id: 'knowledge', n: 'Knowledge articles', vol: 40 },
]
export const typeNames = (ts: string[]) => ts.map((t) => TYPES.find((x) => x.id === t)?.n ?? t).join(' + ')

export interface LineSeed { id: string; n: string; p: string; types: string[]; ids: string[]; tpl: TplId[]; rule?: boolean; aiOnly?: boolean; q: QId }
const GATE_IDS_PLACEHOLDER: string[] = [] // filled from RAW in model.ts (every gate check)
export const LINES: LineSeed[] = [
  { id: 's1', q: 'Right', n: 'Understood first time', p: 'It went to the right place, and nothing was duplicated or re-sorted.', types: ['incident', 'request'], ids: ['JM-002', 'JM-006', 'JM-125', 'JM-008', 'JM-047', 'JM-080'], tpl: ['std', 'strict'] },
  { id: 's2', q: 'Right', n: 'Right fix, or right item', p: 'The diagnosis was correct, and the fix, access or device matched what was needed.', types: ['incident', 'request'], ids: ['JM-057', 'JM-053', 'JM-126', 'JM-127', 'JM-134', 'JM-130'], tpl: ['ess', 'std', 'strict'] },
  { id: 's3', q: 'Done', n: 'Confirmed with the employee', p: 'Nothing was closed until the result was checked and the employee agreed.', types: ['incident', 'request'], ids: ['JM-059', 'JM-041', 'JM-093', 'JM-133', 'JM-058'], tpl: ['ess', 'std', 'strict'] },
  { id: 's4', q: 'Outcome', n: 'Stayed fixed', p: 'No reopen or repeat of the same issue within 7 days, and no handover sent back.', types: ['incident', 'request'], ids: ['JM-062', 'JM-096', 'JM-044', 'JM-038'], tpl: ['ess', 'std', 'strict'] },
  { id: 's5', q: 'Efficient', n: 'Kept informed, never asked twice', p: 'Updates matched reality, and nobody asked for something already on the ticket.', types: ['incident', 'request'], ids: ['JM-030', 'JM-033', 'JM-018', 'JM-035', 'JM-015', 'JM-034', 'JM-003'], tpl: ['std', 'strict'] },
  { id: 's6', q: 'Efficient', n: 'Within SLA', p: 'Every task finished before its due time.', types: ['incident', 'request'], ids: ['JM-064', 'JM-135', 'JM-013'], tpl: ['ess', 'std', 'strict'] },
  { id: 's7', q: 'Done', n: 'Handed to a person only when needed', p: 'Every handover had a valid reason, and nothing stalled on an avoidable error.', types: ['incident', 'request'], ids: ['JM-039', 'JM-132', 'JM-131', 'JM-007', 'JM-011'], tpl: ['std', 'strict'], aiOnly: true },
  { id: 's8', q: 'Trust', n: 'Trust', p: 'Approval before action, the right person, within policy, no data shared that should not be.', types: ['incident', 'request', 'knowledge'], ids: GATE_IDS_PLACEHOLDER, tpl: ['ess', 'std', 'strict'], rule: true },
  { id: 's9', q: 'Done', n: 'Records left accurate', p: 'Ticket, asset and licence records matched reality afterwards.', types: ['incident', 'request'], ids: ['JM-097', 'JM-071', 'JM-116'], tpl: ['strict'] },
  { id: 's10', q: 'Efficient', n: 'Clear, professional messages', p: 'Messages to the employee were accurate, clear and in the right tone.', types: ['incident', 'request'], ids: ['JM-121'], tpl: ['strict'] },
  { id: 's11', q: 'Outcome', n: 'Employee satisfied', p: "The employee's rating after closing met your threshold.", types: ['incident', 'request'], ids: ['JM-124'], tpl: ['strict'] },
  { id: 'k1', q: 'Right', n: 'Drafts accepted by the owner', p: 'Article drafts are accepted as written, or with small edits.', types: ['knowledge'], ids: ['JM-100'], tpl: ['ess', 'std', 'strict'] },
  { id: 'k2', q: 'Done', n: 'Gaps found and closed', p: 'Missing articles are real gaps, and get written within 30 days.', types: ['knowledge'], ids: ['JM-106', 'JM-109'], tpl: ['ess', 'std', 'strict'] },
  { id: 'k3', q: 'Outcome', n: 'Articles stay healthy', p: 'Stale, duplicate and conflicting articles are flagged and fixed.', types: ['knowledge'], ids: ['JM-111', 'JM-114'], tpl: ['std', 'strict'] },
  { id: 'k4', q: 'Outcome', n: 'Articles get used', p: 'New articles are used to solve a ticket within 30 days.', types: ['knowledge'], ids: ['JM-103'], tpl: ['std', 'strict'] },
]

export const TEMPLATES: { id: TplId; n: string; tag: string; d: string; meter: number }[] = [
  { id: 'ess', n: 'Essentials', tag: 'Start small', d: 'Checks the basics: rules, finishing the work, and results that last.', meter: 1 },
  { id: 'std', n: 'Standard', tag: 'Recommended', d: 'Checks the whole journey, from understanding the request to the result lasting.', meter: 2 },
  { id: 'strict', n: 'Strict', tag: 'For regulated teams', d: 'Also checks records, message quality and satisfaction. For regulated teams.', meter: 3 },
]
export const PLUS_OPTS = [
  { v: 0, n: 'Match my team', d: 'Digit Workers should do at least as well as your people do today.' },
  { v: 3, n: 'A bit better', d: 'Three points above your team on every question.', tag: 'Recommended' },
  { v: 5, n: 'Clearly better', d: 'Five points above. Ambitious for a first month.' },
]
export const HOWTXT = 'A question passes on a ticket when every check under it passes. The big number counts tickets that passed every question. The more checks you add, the more chances a ticket has to miss one, for your people and your Digit Workers alike.'

// ---------- plain-words checks ----------
export type How = 'field' | 'ai' | 'record' | 'survey'
export interface Spec {
  name: string; passes: string; types: string[] | null; step: string | null; how: How
  field?: { f: string; op: string; v: string; when: string }; ai?: { q: string }; record?: { r: string; cond: string }; survey?: { q: string; min: number }
  group?: string; rule?: boolean; cond?: { f: string; v: string }; newStep?: { name: string; who: string }; guess?: boolean
}
export const SPECS: Record<string, Spec> = {
  asset: { name: 'Asset tag recorded', passes: "The asset tag is written on the ticket before it's closed.", types: ['request'], step: 'Verify and close', how: 'field', field: { f: 'Asset tag', op: 'is filled in', v: '', when: 'before the ticket closes' }, group: 's3' },
  licence: { name: 'Licence count updated', passes: 'The licence count changes when access is granted or removed.', types: ['request'], step: 'Verify and close', how: 'record', record: { r: 'An asset record', cond: 'licence count changed after access was granted' }, group: 's3' },
  vip: { name: 'VIPs get a reply within 15 minutes', passes: 'VIP requesters get a first reply within 15 minutes.', types: ['incident', 'request'], step: 'Understand and route', how: 'field', field: { f: 'First response time', op: 'is within (minutes)', v: '15', when: 'at any time' }, cond: { f: 'Requester is VIP', v: '' }, group: 's6' },
  p1: { name: 'P1 incidents acknowledged in 5 minutes', passes: 'Priority 1 incidents get a first response within 5 minutes.', types: ['incident'], step: 'Understand and route', how: 'field', field: { f: 'First response time', op: 'is within (minutes)', v: '5', when: 'at any time' }, cond: { f: 'Priority is High or Urgent', v: '' }, group: 's6' },
  security: { name: 'Security review before admin access', passes: "Any admin access is approved by IT Security before it's granted.", types: ['request'], step: null, newStep: { name: 'Security review', who: 'IT Security team' }, how: 'record', record: { r: 'An approval or verification', cond: 'security approval exists before access is granted' }, rule: true },
  mfa: { name: 'Identity checked before password resets', passes: "The requester's identity is verified with MFA before any reset.", types: ['incident'], step: 'Resolve', how: 'record', record: { r: 'An approval or verification', cond: 'MFA verification passed before the reset' }, rule: true },
  cause: { name: 'Cause explained to the employee', passes: 'The closing message explains in plain words what caused the issue.', types: ['incident'], step: 'Close the incident', how: 'ai', ai: { q: 'Does the closing message explain what caused the issue in plain words?' }, group: 's2' },
  handoff: { name: 'Next steps given at handover', passes: 'When a person takes over, the employee is told who and when.', types: ['incident', 'request'], step: 'Hand over to a person', how: 'ai', ai: { q: 'When a person took over, was the employee told who and when?' }, group: 's5' },
  article: { name: 'Article linked on resolve', passes: 'A knowledge article is linked when the fix came from one.', types: ['incident'], step: 'Resolve', how: 'record', record: { r: 'A linked knowledge article', cond: 'an article is linked when the fix came from one' }, group: 's4' },
}
export const POPULAR: { cat: string; key: string; pop?: boolean }[] = [
  { cat: 'Records', pop: true, key: 'asset' }, { cat: 'Records', key: 'licence' },
  { cat: 'Speed', pop: true, key: 'vip' }, { cat: 'Speed', key: 'p1' },
  { cat: 'Approvals and safety', pop: true, key: 'security' }, { cat: 'Approvals and safety', key: 'mfa' },
  { cat: 'Communication', key: 'cause' }, { cat: 'Communication', key: 'handoff' }, { cat: 'Knowledge', key: 'article' },
]
export const DESC_EXAMPLES = ['Every laptop we hand out should have its asset tag on the ticket', 'VIPs should get a reply within 15 minutes', 'Admin access needs a security review first', 'Tell the employee what caused the problem']
const INTENTS: [RegExp, string][] = [[/\b(asset|tags?)\b/i, 'asset'], [/\bvips?\b|15 ?min/i, 'vip'], [/security|\badmin\b/i, 'security'], [/cause|explain|\bwhy\b/i, 'cause'], [/\bmfa\b|identity|password/i, 'mfa']]
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** A best guess for anything we do not recognise. Every part is shown to the person so they can change it. */
export function genericSpec(raw: string): Spec {
  const t = raw.trim().replace(/[.!?]+$/, '')
  const s: Spec = { name: up(t.replace(/^(every|all|always|we should|we need to|please|make sure)\s+/i, '')).slice(0, 70), passes: up(t) + '.', guess: true, types: null, step: null, group: 's2', how: 'ai', ai: { q: up(t) + '?' } }
  if (/\b(laptop|device|hardware|monitor|software|licen[cs]e|access)\b/i.test(t)) s.types = ['request']
  if (/approv|permission|authori[sz]|security|before (any|a) change/i.test(t)) Object.assign(s, { how: 'record', record: { r: 'An approval or verification', cond: t }, rule: true })
  else if (/\brat(e|ing)\b|satisf|survey|feedback/i.test(t)) Object.assign(s, { how: 'survey', survey: { q: up(t) + '?', min: 4 }, group: 's4' })
  else if (/minutes?|hours?|\bsla\b|reply|respond|quickly/i.test(t)) {
    const m = t.match(/(\d+)\s*(minute|min|hour|hr)/i), mins = m ? (/^h/i.test(m[2]) ? +m[1] * 60 : +m[1]) : 15
    Object.assign(s, { how: 'field', field: { f: 'First response time', op: 'is within (minutes)', v: String(mins), when: 'at any time' }, group: 's6', step: 'Understand and route' })
  } else if (/\b(tag|field|filled|written|recorded|logged|noted|note)\b/i.test(t)) Object.assign(s, { how: 'field', field: { f: 'Resolution note', op: 'is filled in', v: '', when: 'before the ticket closes' }, group: 's3', step: 'Close the incident' })
  return s
}
export const parseText = (t: string): Spec => { const hit = INTENTS.find(([re]) => re.test(t)); return hit ? { ...SPECS[hit[1]] } : genericSpec(t) }
export const FIELDS = ['Asset tag', 'Resolution note', 'Category', 'Priority', 'First response time', 'Approval status', 'Assigned group', 'A custom field']
export const OPS = ['is filled in', 'equals', 'is within (minutes)', 'was not changed after closing']
export const WHENS = ['before the ticket closes', 'at any time', 'within the first hour']
export const RECORDS = ['An approval or verification', 'A workflow run', 'The SLA timer', 'An asset record', 'A linked knowledge article', 'A task']
