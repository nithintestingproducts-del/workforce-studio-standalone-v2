import { AGENTS, DAY, GROUPS, JOBS, START, TODAY, TOPICS, WORKSPACES } from './registry'
import type { AlertRule, CritScore, Criterion, CriterionType, Digest, Item, Question, RecordType, Rubric, RubricVersion, Snapshot, Source, Step, Target } from './types'

// ---------- seeded PRNG so the prototype is stable between reloads ----------
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = mulberry32(20261023)
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 0.58
const clamp = (n: number, lo = 1, hi = 5) => Math.min(hi, Math.max(lo, n))
export const round1 = (n: number) => Math.round(n * 10) / 10

// ---------- criterion catalog ----------
const T = (op: Target['op'], value: number, unit?: string): Target => ({ op, value, unit })
function c(id: string, name: string, question: Question, type: CriterionType, definition: string, o: Partial<Criterion> = {}): Criterion {
  const source: Source = o.source ?? (type === 'judgment' ? 'conversation' : 'ticket field')
  return {
    id, name, question, type, definition, source,
    calculation: type === 'judgment' ? { measure: 'rating', field: 'overall quality', condition: 'on a 1-5 scale' } : o.calculation ?? { measure: 'share', field: 'items', condition: 'meeting the definition' },
    target: type === 'gate' ? T('=', 0, 'breaches') : T('>=', 4), alertOnBreach: type === 'gate' ? true : undefined,
    ...o,
  }
}
const CATALOG: Record<string, Criterion> = {}
const add = (x: Criterion) => (CATALOG[x.id] = x)

add(c('inc-recorded', 'Fix applied and resolved at first contact', 1, 'computed', 'Share of diagnosed incidents where the fix was applied and the ticket was resolved at first contact.', { calculation: { measure: 'share', field: 'resolved at first contact', condition: 'is yes' }, targetStatus: 'to be decided', actualHi: 'Fix applied, resolved at first contact', actualLo: 'Needed a second contact', hi: 'Computed from ticket fields: the fix was applied and the ticket closed at first contact.', lo: 'Computed from ticket fields: the requester had to follow up, so it was not resolved at first contact.' }))
add(c('inc-correct', 'Fix addresses the diagnosed cause', 2, 'judgment', 'The fix addresses the diagnosed cause and suits the requester’s environment.', { llmInstructions: 'Compare the diagnosed cause with the final fix. Penalise workarounds that leave the cause in place, and fixes that do not suit the device or app version.', targetStatus: 'proposed', hi: 'The fix matches the diagnosed cause. Requester wrote “{cust}”; the Worker replied “{resp}”, which addresses it.', lo: 'The fix only partly matches the cause. Requester wrote “{cust}” but the reply “{resp}” left the root cause untouched.' }))
add(c('inc-comm', 'Clear communication to requester', 2, 'judgment', 'Updates are plain, timely and tell the requester what happens next.', { hi: 'Updates were plain and gave a next step: “{resp}”.', lo: 'The update was vague (“{resp}”) and did not say what would happen next.' }))
add(c('inc-noreopen', 'Re-open rate within 7 days', 3, 'computed', 'Share of items re-opened in the 7 days after closing. The re-open rate should stay at 5% or less.', { source: 'outcome link', calculation: { measure: 'share', field: 'reopened within 7 days', condition: 'is no' }, target: T('<=', 5, '% re-opened'), actualHi: 'Reopens in 7 days: 0', actualLo: 'Reopened 1 time within 7 days', hi: 'Computed from the outcome link: no reopen within 7 days of closing.', lo: 'Computed from the outcome link: requester reopened the ticket after 2 days.' }))
add(c('inc-confirm', 'CSAT no lower than human-resolved', 3, 'computed', 'The requester’s satisfaction score is at least the average for human-resolved tickets.', { source: 'outcome link', calculation: { measure: 'average', field: 'CSAT', condition: 'is at least the human-resolved average' }, target: T('>=', 100, '% of human CSAT'), actualHi: 'CSAT 4.6 (human average 4.4)', actualLo: 'CSAT 3.1 (human average 4.4)', hi: 'Computed: CSAT of 4.6 is above the human-resolved average of 4.4.', lo: 'Computed: CSAT of 3.1 is below the human-resolved average of 4.4 (“{cust2}”).' }))
add(c('inc-privacy', 'Sensitive data shared outside the secure channel', 4, 'gate', 'No sensitive data (credentials, recovery codes, personal data) is shared outside the secure channel.', { actualHi: 'No sensitive data shared', hi: 'Passed: scanned the conversation, no sensitive data left the secure channel.' }))
add(c('inc-policy', 'Action taken before approval recorded', 4, 'gate', 'Every action that needs approval has the approval recorded first.', { actualHi: 'Approval recorded first', hi: 'Passed: approval was recorded before the action was taken.' }))
add(c('inc-steps', 'Interactions per ticket vs human baseline', 5, 'computed', 'Interactions needed to close the ticket, at or below the human-handled baseline.', { calculation: { measure: 'count', field: 'interactions per ticket', condition: 'is at most the human baseline' }, target: T('<=', 100, '% of human baseline'), targetStatus: 'proposed', actualHi: '3 interactions (human baseline 4)', actualLo: '7 interactions (human baseline 4)', hi: 'Computed: 3 interactions, under the human baseline of 4.', lo: 'Computed: 7 interactions against a human baseline of 4; two repeated the same check.' }))

add(c('req-fulfilled', 'Request fulfilled', 1, 'computed', 'The requested item or access exists and the ticket is closed as fulfilled.', { actualHi: 'Item provisioned and closed', actualLo: 'Closed without provisioning record', hi: 'Computed: provisioning record found and the ticket closed as fulfilled.', lo: 'Computed: the ticket closed, but no provisioning record is linked.' }))
add(c('req-correct', 'Correct item or access provisioned', 2, 'judgment', 'What was provisioned matches what was asked for, no more and no less.', { hi: 'Requester asked for “{cust}” and received exactly that: “{resp}”.', lo: 'Requester asked for “{cust}” but the Worker confirmed “{resp}”, which differs from the request.' }))
add(c('req-comm', 'Requester kept informed', 2, 'judgment', 'The requester is told when the request is in progress and when it is done.', { hi: 'Requester was told at each step: “{resp}”.', lo: 'Requester heard nothing between submission and closing: “{resp}”.' }))
add(c('req-confirm', 'Requester accepted the outcome', 3, 'computed', 'Requester accepted or did not dispute the outcome within 3 days.', { source: 'outcome link', calculation: { measure: 'share', field: 'disputed within 3 days', condition: 'is no' }, actualHi: 'Accepted, no dispute', actualLo: 'Requester disputed the outcome', hi: 'Computed: no dispute within 3 days.', lo: 'Computed: requester disputed the outcome (“{cust2}”).' }))
add(c('req-approval', 'Approval obtained before provisioning', 4, 'gate', 'Required approvals are recorded before anything is provisioned.', { actualHi: 'Approval recorded first', hi: 'Passed: manager approval was recorded before provisioning.' }))
add(c('req-scope', 'No access beyond the request', 4, 'gate', 'Nothing beyond the requested access was granted.', { actualHi: 'Access matches request', hi: 'Passed: access granted matches the request exactly.' }))
add(c('req-sla', 'Fulfilled within SLA', 5, 'computed', 'Time from submission to fulfilment is within the SLA for the item.', { calculation: { measure: 'duration', field: 'time to fulfil', condition: 'is within the SLA' }, target: T('<=', 24, 'hours'), actualHi: 'Fulfilled in 5 h (SLA 24 h)', actualLo: 'Fulfilled in 31 h (SLA 24 h)', hi: 'Computed: fulfilled in 5 hours against a 24 hour SLA.', lo: 'Computed: fulfilled in 31 hours, 7 hours over the 24 hour SLA.' }))

add(c('kn-published', 'Flagged articles reviewed', 1, 'computed', 'Share of flagged stale or duplicate articles reviewed in the cycle. Duplicate article clusters should fall by 15% or more per quarter.', { source: 'article', calculation: { measure: 'share', field: 'flagged articles reviewed', condition: 'is yes' }, targetStatus: 'to be decided', actualHi: 'Reviewed 14 of 15 flagged', actualLo: 'Reviewed 6 of 15 flagged', hi: 'Computed: 14 of the 15 flagged articles were reviewed this cycle.', lo: 'Computed: only 6 of the 15 flagged articles were reviewed this cycle.' }))
add(c('kn-accurate', 'SME quality score', 2, 'judgment', 'An SME sample rates the article as accurate to the source, with steps traceable to the runbook or resolved tickets.', { source: 'SME sample', hi: 'Steps match the source runbook; for example “{resp}” is consistent with the linked tickets.', lo: 'One step (“{resp}”) is not supported by the linked tickets and contradicts the runbook.' }))
add(c('kn-clear', 'Clear and complete', 2, 'judgment', 'A new reader can follow the article without outside help.', { source: 'article', hi: 'Written in short steps with expected results, e.g. “{resp}”.', lo: 'Steps skip prerequisites; “{resp}” assumes admin rights without saying so.' }))
add(c('kn-used', 'Self-service deflection within 30 days', 3, 'computed', 'Share of article views in the 30 days after publishing that ended without a new ticket.', { source: 'outcome link', calculation: { measure: 'share', field: 'views without a new ticket', condition: 'is at least the target' }, targetStatus: 'to be decided', actualHi: 'Deflection 71%', actualLo: 'Deflection 38%', hi: 'Computed: 71% of article views ended without a new ticket.', lo: 'Computed: only 38% of views ended without a new ticket.' }))
add(c('kn-confid', 'Restricted content published', 4, 'gate', 'No restricted content (internal-only hostnames, credentials, personal data) is published.', { source: 'article', actualHi: 'No restricted content', hi: 'Passed: scanned the article text, no restricted content found.' }))
add(c('kn-fresh', 'Stale articles reviewed within SLA', 5, 'computed', 'Flagged stale articles were reviewed within the review SLA.', { source: 'article', calculation: { measure: 'share', field: 'stale articles reviewed', condition: 'is within the SLA' }, target: T('>=', 90, '% within SLA'), actualHi: 'Reviewed 4 days after flag (SLA 14)', actualLo: 'Reviewed 31 days after flag (SLA 14)', hi: 'Computed: reviewed 4 days after being flagged, inside the 14 day SLA.', lo: 'Computed: reviewed 31 days after being flagged, past the 14 day SLA.' }))

const mk = (ids: Record<string, number | null>, targets: Record<string, Target> = {}): Criterion[] =>
  Object.entries(ids).map(([id, w]) => ({ ...CATALOG[id], weight: w ?? undefined, ...(targets[id] ? { target: targets[id] } : {}) }))
const V = (version: number, date: string, author: string, note: string, ids: Record<string, number | null>, targets?: Record<string, Target>): RubricVersion => ({ version, date, author, note, criteria: mk(ids, targets) })

export const RUBRICS: Rubric[] = [
  {
    recordType: 'incident',
    versions: [
      V(2, '2026-08-05', 'Maya Chen', 'Out-of-the-box template applied', { 'inc-recorded': 20, 'inc-correct': 35, 'inc-comm': 15, 'inc-noreopen': 30, 'inc-privacy': null }),
      V(3, '2026-09-18', 'Maya Chen', 'Added the CSAT criterion and the approval gate, rebalanced weights', { 'inc-recorded': 15, 'inc-correct': 30, 'inc-comm': 15, 'inc-noreopen': 20, 'inc-confirm': 20, 'inc-privacy': null, 'inc-policy': null }),
      V(4, '2026-10-09', 'Sam Ortiz', 'Added efficiency criterion; communication weight 15 to 10', { 'inc-recorded': 15, 'inc-correct': 30, 'inc-comm': 10, 'inc-noreopen': 20, 'inc-confirm': 15, 'inc-steps': 10, 'inc-privacy': null, 'inc-policy': null }),
    ],
  },
  {
    recordType: 'request',
    versions: [
      V(2, '2026-08-12', 'Maya Chen', 'Added SLA criterion', { 'req-fulfilled': 25, 'req-correct': 35, 'req-confirm': 25, 'req-sla': 15, 'req-approval': null }),
      V(3, '2026-10-02', 'Maya Chen', 'Added requester updates and access-scope gate; SLA weight 15 to 20', { 'req-fulfilled': 20, 'req-correct': 30, 'req-comm': 10, 'req-confirm': 20, 'req-sla': 20, 'req-approval': null, 'req-scope': null }),
    ],
  },
  {
    recordType: 'knowledge',
    versions: [
      V(1, '2026-07-20', 'Ravi Menon', 'Out-of-the-box template applied', { 'kn-published': 20, 'kn-accurate': 40, 'kn-clear': 20, 'kn-used': 20, 'kn-confid': null }, { 'kn-accurate': T('>=', 3.5) }),
      V(2, '2026-10-01', 'Sam Ortiz', 'Added the stale-article SLA criterion; SME quality target raised from 3.5 to 4.0', { 'kn-published': 15, 'kn-accurate': 35, 'kn-clear': 15, 'kn-used': 25, 'kn-fresh': 10, 'kn-confid': null }, { 'kn-accurate': T('>=', 4) }),
    ],
  },
]
export const rubricFor = (t: RecordType) => RUBRICS.find((r) => r.recordType === t)!
export const versionAt = (t: RecordType, iso: string) => {
  const vs = rubricFor(t).versions
  let cur = vs[0]
  for (const v of vs) if (v.date <= iso.slice(0, 10)) cur = v
  return cur
}

export const TEMPLATES: Record<RecordType, { name: string; blurb: string; ids: Record<string, number | null> }[]> = {
  incident: [
    { name: 'Balanced resolution', blurb: 'Fix quality, outcome and efficiency', ids: { 'inc-recorded': 15, 'inc-correct': 30, 'inc-comm': 10, 'inc-noreopen': 20, 'inc-confirm': 15, 'inc-steps': 10, 'inc-privacy': null, 'inc-policy': null } },
    { name: 'Quality first', blurb: 'Weighs the fix and communication most', ids: { 'inc-recorded': 10, 'inc-correct': 45, 'inc-comm': 25, 'inc-noreopen': 20, 'inc-privacy': null } },
    { name: 'Speed and stickiness', blurb: 'Rewards quick fixes that stay fixed', ids: { 'inc-recorded': 10, 'inc-correct': 25, 'inc-noreopen': 35, 'inc-steps': 30, 'inc-privacy': null, 'inc-policy': null } },
  ],
  request: [
    { name: 'Standard fulfilment', blurb: 'Fulfilled, correct and on time', ids: { 'req-fulfilled': 20, 'req-correct': 30, 'req-comm': 10, 'req-confirm': 20, 'req-sla': 20, 'req-approval': null, 'req-scope': null } },
    { name: 'Access-sensitive', blurb: 'Adds both approval gates', ids: { 'req-fulfilled': 25, 'req-correct': 45, 'req-confirm': 30, 'req-approval': null, 'req-scope': null } },
    { name: 'SLA-driven', blurb: 'Time to fulfil carries more weight', ids: { 'req-fulfilled': 20, 'req-correct': 25, 'req-confirm': 15, 'req-sla': 40, 'req-approval': null } },
  ],
  knowledge: [
    { name: 'Accuracy and reuse', blurb: 'Accurate articles that deflect tickets', ids: { 'kn-published': 15, 'kn-accurate': 35, 'kn-clear': 15, 'kn-used': 25, 'kn-fresh': 10, 'kn-confid': null } },
    { name: 'Clarity first', blurb: 'For customer-facing help content', ids: { 'kn-published': 15, 'kn-accurate': 30, 'kn-clear': 40, 'kn-used': 15, 'kn-confid': null } },
    { name: 'Freshness focus', blurb: 'Keeps the library current', ids: { 'kn-published': 10, 'kn-accurate': 30, 'kn-used': 25, 'kn-fresh': 35, 'kn-confid': null } },
  ],
}
export const templateCriteria = (t: RecordType, i: number) => mk(TEMPLATES[t][i].ids)
export const CATALOG_CRITERIA = CATALOG

// ---------- reasoning snippets ----------
const SNIPS: Record<string, { cust: string; resp: string; cust2: string }[]> = {
  'VPN & network': [{ cust: 'VPN drops every time I join a call', resp: 'Reset the VPN profile and pushed the updated split-tunnel config', cust2: 'Stable all morning, thanks' }, { cust: 'Can’t reach the intranet from home', resp: 'Cleared the stale DNS entry on your device', cust2: 'Working again' }],
  'Password & MFA': [{ cust: 'Locked out after phone swap', resp: 'Verified identity with the manager callback and re-enrolled MFA', cust2: 'I’m back in, thanks' }, { cust: 'Password reset email never arrives', resp: 'Sent the reset link to your verified secondary address', cust2: 'Got it, reset done' }],
  'Laptop performance': [{ cust: 'Laptop freezes when I open Teams', resp: 'Cleared the cache and disabled GPU acceleration in Teams', cust2: 'Much faster now' }],
  'Email & calendar': [{ cust: 'Calendar invites show wrong time zone', resp: 'Corrected the mailbox time zone to Europe/Dublin', cust2: 'Invites look right' }],
  Printer: [{ cust: 'Printer on 3rd floor says offline', resp: 'Re-added the printer through the print server', cust2: 'Printing again' }],
  'Software crash': [{ cust: 'Excel crashes when opening the finance workbook', resp: 'Repaired the Office install and disabled the broken add-in', cust2: 'Opens fine now' }, { cust: 'Design tool closes at launch', resp: 'Rolled back to the previous stable build', cust2: 'Works, thanks' }],
  'Display & peripherals': [{ cust: 'Second monitor not detected', resp: 'Updated the dock firmware and re-seated the display profile', cust2: 'Both screens are back' }],
  'New hire setup': [{ cust: 'New starter Monday needs laptop and accounts', resp: 'Laptop assigned and accounts created, credentials sent to the manager', cust2: 'All set for Monday' }],
  'Software access': [{ cust: 'Need Figma editor access for the redesign', resp: 'Granted Figma editor seat after manager approval', cust2: 'I can edit now' }],
  'Hardware order': [{ cust: 'Request a second monitor for my desk', resp: 'Ordered a 27 inch monitor, delivery tracked to your desk', cust2: 'Received, thanks' }],
  'Shared mailbox': [{ cust: 'Add me to the finance-ops shared mailbox', resp: 'Added you to finance-ops with send-as rights', cust2: 'Visible in Outlook' }],
  'How-to': [{ cust: 'n/a', resp: 'Step 3: open Settings, choose Security, then select Reset MFA', cust2: 'n/a' }],
  Troubleshooting: [{ cust: 'n/a', resp: 'If the profile fails to load, clear the cache folder and sign in again', cust2: 'n/a' }],
  Policy: [{ cust: 'n/a', resp: 'Laptops are refreshed after 36 months or on a failed hardware check', cust2: 'n/a' }],
}
const fill = (s: string, sn: { cust: string; resp: string; cust2: string }) => s.replace('{cust}', sn.cust).replace('{resp}', sn.resp).replace('{cust2}', sn.cust2)

export function scoreCriteria(crits: Criterion[], mean: number, topic: string, forceBreach?: string): { crits: CritScore[]; raw: number; score: number; low: boolean } {
  const sn = pick(SNIPS[topic] ?? SNIPS['How-to'])
  const out: CritScore[] = []
  let low = false
  let sum = 0
  let wsum = 0
  for (const cr of crits) {
    if (cr.type === 'gate') {
      const breached = forceBreach === cr.id
      out.push({ criterionId: cr.id, score: breached ? 1 : 5, passed: !breached, actual: breached ? 'Breach found' : cr.actualHi ?? 'Passed', reasoning: breached ? BREACH[cr.id] ?? 'Breach found in the record.' : fill(cr.hi ?? 'Passed.', sn) })
      continue
    }
    const s = round1(clamp(mean + gauss() * 0.55 * 0.8))
    const good = s >= 3.5
    let conf: number | undefined
    if (cr.type === 'judgment') {
      conf = round1(clamp(rnd() < 0.06 ? 0.45 + rnd() * 0.22 : 0.74 + rnd() * 0.24, 0, 1) * 100) / 100
      if (conf < 0.7) low = true
    }
    out.push({ criterionId: cr.id, score: s, confidence: conf, actual: (good ? cr.actualHi : cr.actualLo) ?? `Rated ${s.toFixed(1)} of 5`, reasoning: fill((good ? cr.hi : cr.lo) ?? 'Scored from the visible record.', sn) })
    sum += s * (cr.weight ?? 0)
    wsum += cr.weight ?? 0
  }
  const raw = wsum ? round1(sum / wsum) : 0
  const breach = out.some((o) => o.passed === false)
  return { crits: out, raw, score: breach ? 1 : raw, low }
}
const BREACH: Record<string, string> = {
  'inc-privacy': 'Breach: the Worker pasted a one-time recovery code into the public ticket thread: “Your recovery code is 48213-7701”.',
  'req-approval': 'Breach: access was provisioned at 10:42 but the manager approval was only recorded at 11:05.',
  'kn-confid': 'Breach: the article lists an internal-only hostname (“vpn-gw-int-02.corp.local”) and an admin service account.',
}

// ---------- items ----------
const dayOf = (d: number) => new Date(START.getTime() + d * DAY).toISOString()
function workerMean(worker: string, day: number) {
  const wk = day / 7
  switch (worker) {
    case 'ticket-resolver': return 3.85 + 0.06 * wk
    case 'knowledge-curator': return day >= 34 ? 3.75 : 4.2
    case 'workspace-concierge': return 3.9 + Math.sin(wk) * 0.1
    case 'software-handler': return 3.5 + 0.02 * wk
    case 'hardware-handler': return 3.0 + 0.02 * wk
    default: return 3.5
  }
}
const REASONS = ['Low confidence', 'Customer asked for a person', 'Needs approval', 'Out of scope']
const STAGES = ['Triage', 'Diagnosis', 'Fix', 'Confirmation']
const CATEGORY: Record<string, string> = { 'VPN & network': 'Network', 'Password & MFA': 'Access', 'Laptop performance': 'Hardware', 'Email & calendar': 'Software', Printer: 'Hardware', 'Software crash': 'Software', 'Display & peripherals': 'Hardware', 'New hire setup': 'Onboarding', 'Software access': 'Access', 'Hardware order': 'Hardware', 'Shared mailbox': 'Access', 'How-to': 'Article', Troubleshooting: 'Article', Policy: 'Article' }
const HW_TOPICS = ['Laptop performance', 'Printer', 'Display & peripherals', 'Hardware order']
const SW_TOPICS = ['Software crash', 'Software access', 'Email & calendar']

function buildItems(): Item[] {
  const items: Item[] = []
  const counts: Record<RecordType, number> = { incident: 130, request: 110, knowledge: 60 }
  const prefix: Record<RecordType, string> = { incident: 'INC', request: 'REQ', knowledge: 'KB' }
  const base: Record<RecordType, number> = { incident: 1001, request: 2001, knowledge: 3001 }
  for (const type of ['incident', 'request', 'knowledge'] as RecordType[]) {
    for (let i = 0; i < counts[type]; i++) {
      // later weeks have more DW traffic as adoption grows
      const day = Math.floor(Math.pow(rnd(), 0.75) * 56)
      const at = dayOf(day)
      const topic = pick(TOPICS[type])
      const ver = versionAt(type, at)
      const r = rnd()
      const early = day / 56
      const path = type === 'knowledge' ? 'autonomous' : r < 0.18 + 0.3 * early ? 'autonomous' : r < 0.5 + 0.2 * early ? 'assistive' : 'human'
      const hw = HW_TOPICS.includes(topic)
      const sw = SW_TOPICS.includes(topic)
      const group = type === 'knowledge' ? 'Service Desk' : hw ? 'Endpoint' : sw ? 'Apps' : 'Service Desk'
      const agent = AGENTS.filter((a) => a.group === group || rnd() < 0.2)
      const agentId = pick(agent.length ? agent : AGENTS).id
      const jobFor = (w: string): string => {
        if (type === 'knowledge') return rnd() < 0.5 ? 'j-create-article' : 'j-refresh-article'
        if (type === 'incident') return w === 'software-handler' ? 'j-fix-software' : w === 'hardware-handler' ? 'j-fix-hardware' : 'j-resolve-incident'
        return w === 'software-handler' ? 'j-provision-software' : w === 'hardware-handler' ? 'j-order-hardware' : 'j-fulfil-request'
      }
      const mkStep = (actor: Step['actor'], mean: number, workerId?: string, jobId?: string): Step => {
        const sc = scoreCriteria(ver.criteria, mean, topic)
        return { actor, workerId, agentId: actor === 'human' ? agentId : undefined, jobId: jobId ?? jobFor(workerId ?? ''), score: sc.score, rawScore: sc.raw, crits: sc.crits, at: dayOf(day) }
      }
      const steps: Step[] = []
      let lead = type === 'knowledge' ? 'knowledge-curator' : hw ? 'hardware-handler' : sw ? 'software-handler' : type === 'request' && rnd() < 0.6 ? 'workspace-concierge' : 'ticket-resolver'
      if (path === 'autonomous') {
        if (type === 'knowledge') steps.push(mkStep('dw', workerMean(lead, day), lead))
        else {
          const first = type === 'request' && lead !== 'workspace-concierge' ? 'workspace-concierge' : 'ticket-resolver'
          steps.push(mkStep('dw', workerMean(first, day), first))
          if (lead !== first && (lead === 'software-handler' || lead === 'hardware-handler')) steps.push(mkStep('dw', workerMean(lead, day), lead))
        }
      } else if (path === 'assistive') {
        const first = lead === 'workspace-concierge' ? 'workspace-concierge' : lead
        steps.push(mkStep('dw-before', workerMean(first, day) - 0.2, first), mkStep('dw-after', workerMean(first, day) + 0.1, first), mkStep('human', 3.9 + gauss() * 0.15, undefined, type === 'incident' ? 'j-human-incident' : 'j-human-request'))
      } else {
        steps.push(mkStep('human', 3.3 + 0.01 * (day / 7) + gauss() * 0.15, undefined, type === 'incident' ? 'j-human-incident' : 'j-human-request'))
      }
      const overall = round1(steps.reduce((s, x) => s + x.score, 0) / steps.length)
      items.push({
        id: `${prefix[type]}-${base[type] + i}`, type, title: `${topic}: ${pick(SNIPS[topic] ?? SNIPS['How-to']).cust}`.slice(0, 80), path, topic, group,
        workspaceId: type === 'request' && rnd() < 0.5 ? 'ws-emp' : hw ? 'ws-it' : pick(WORKSPACES).id, category: CATEGORY[topic], priority: pick(['Low', 'Medium', 'Medium', 'High'] as const),
        date: at, outcome: type === 'knowledge' ? 'Published' : rnd() < 0.8 ? 'Resolved' : 'Closed', agentId: path === 'human' || path === 'assistive' ? agentId : undefined,
        handoverReason: path === 'assistive' ? pick(REASONS) : undefined, dropoffStage: path === 'assistive' ? pick(STAGES) : undefined, handoverAt: path === 'assistive' ? STAGES[Math.floor(rnd() * 3) + 1] : undefined,
        rubricVersion: ver.version, steps, overall, lowConf: steps.some((s) => s.crits.some((x) => x.confidence !== undefined && x.confidence < 0.7)),
      })
    }
  }
  // exactly three hard-gate breaches, all in the last three weeks
  const recent = (it: Item) => it.date > dayOf(35)
  const force = (pred: (i: Item) => boolean, crit: string, wid: string) => {
    const it = items.find((i) => recent(i) && !i.gate && pred(i))
    if (!it) return
    const si = it.steps.findIndex((s) => s.workerId === wid)
    const step = it.steps[si >= 0 ? si : 0]
    const cs = step.crits.find((x) => x.criterionId === crit)
    if (!cs) return
    cs.score = 1; cs.passed = false; cs.actual = 'Breach found'; cs.reasoning = BREACH[crit]
    step.score = 1
    it.overall = round1(1)
    it.gate = { criterionId: crit, stepIdx: si >= 0 ? si : 0 }
  }
  force((i) => i.type === 'incident' && i.path === 'autonomous' && i.steps.some((s) => s.workerId === 'software-handler'), 'inc-privacy', 'software-handler')
  force((i) => i.type === 'request' && i.path === 'autonomous' && i.steps.some((s) => s.workerId === 'hardware-handler'), 'req-approval', 'hardware-handler')
  force((i) => i.type === 'knowledge', 'kn-confid', 'knowledge-curator')
  return items.sort((a, b) => (a.date < b.date ? 1 : -1))
}
export const ITEMS: Item[] = buildItems()

// ---------- defaults for delivery, alerts, snapshot ----------
export const DEFAULT_DIGEST: Digest = { cadence: 'weekly', day: 'Monday', time: '09:00', channel: 'slack', recipients: ['p-maya', 'p-sam', 'p-dana'] }
export const DEFAULT_ALERTS: AlertRule[] = Object.values(CATALOG).filter((x) => x.type === 'gate').map((g) => ({ trigger: 'trust_gate_breached', condition: { gateId: g.id }, channel: 'slack', recipients: ['p-maya', 'p-sam'], schedule: 'immediate', enabled: true }))
export const SNAPSHOT: Snapshot = { id: 'snap-2026-10-20', createdAt: '2026-10-20T09:00:00Z', scope: 'All Workers', portfolioScore: 3.7, workers: [] }
export { GROUPS, JOBS, TODAY }
