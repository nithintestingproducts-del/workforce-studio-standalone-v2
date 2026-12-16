// Categories, topics and scoring confidence for the Performance overview. All example data, derived from the
// same jobs as the score cards, so a category split always adds up to its type's items and score.
import { HUMAN, JOBS, TICKETS, TYPES, agg, vol, type Job, type Kind, type Ticket, type TypeId } from './data'
import { bandIdx } from './bands'

const clamp = (n: number) => Math.max(1, Math.min(5, n))
export interface Cat { id: string; t: TypeId; n: string; v: number; s: number }

/** [id, name, share of the type's items, score offset]. Offsets are re-centred so the split averages to the type score. */
const CATS: Record<TypeId, [string, string, number, number][]> = {
  incident: [['net', 'Network & VPN', 0.26, 0.2], ['office', 'Email & Office apps', 0.22, 0.1], ['device', 'Laptops & devices', 0.2, -0.5], ['signin', 'Accounts & sign-in', 0.18, 0.3], ['print', 'Printing', 0.14, -0.3]],
  request: [['sw', 'Software & licences', 0.3, 0.1], ['order', 'Hardware orders', 0.24, -0.6], ['access', 'Access & permissions', 0.26, 0.3], ['starter', 'New starter setup', 0.2, -0.1]],
  conversation: [['howto', 'How-to questions', 0.45, 0.1], ['policy', 'Policy questions', 0.3, 0], ['status', 'Status checks', 0.25, -0.2]],
  knowledge: [['guides', 'How-to guides', 0.4, 0.1], ['fixes', 'Troubleshooting', 0.35, -0.2], ['policies', 'Policies', 0.25, 0.1]],
}
export const catName = (id: string) => Object.values(CATS).flat().find((c) => c[0] === id)?.[1] ?? id

export function catsOf(t: TypeId, v: number, s: number): Cat[] {
  const cs = CATS[t], mid = cs.reduce((a, c) => a + c[2] * c[3], 0)
  return cs.map(([id, n, share, off]) => ({ id, t, n, v: Math.round(v * share), s: clamp(s + off - mid) }))
}

/** Items and score per type, optionally for one flow (0 autonomous, 1 assistive, 2 human). */
export function typeMix(js: Job[], sc: number, fl: number | null, withHuman: boolean, kind: Kind): { t: TypeId; v: number; s: number }[] {
  const out = new Map<TypeId, { v: number; sum: number }>()
  const add = (t: TypeId, v: number, s: number) => { const o = out.get(t) ?? { v: 0, sum: 0 }; o.v += v; o.sum += v * s; out.set(t, o) }
  if (fl !== 2) js.forEach((j) => {
    const tot = j.a[0] + j.a[1] + j.a[2] || 1, n = vol(j, sc)
    if (fl === null) add(j.t, n, j.s)
    else if (j.a[fl]) add(j.t, (n * j.a[fl]) / tot, j.s + (fl === 1 ? 0.1 : 0))
  })
  if (fl === 2 && withHuman && kind === 'tickets') Object.entries(HUMAN).forEach(([t, h]) => add(t as TypeId, Math.round(h!.v * sc), h!.s))
  return TYPES.map((x) => x.id).filter((t) => out.get(t)?.v).map((t) => { const o = out.get(t)!; return { t, v: Math.round(o.v), s: o.sum / o.v } })
}
/** The category split behind a flow or the whole page, largest first. */
export const catsFor = (mix: { t: TypeId; v: number; s: number }[]) => mix.flatMap((m) => catsOf(m.t, m.v, m.s)).filter((c) => c.v > 0).sort((a, b) => b.v - a.v)
export const typeScore = (js: Job[], sc: number, t: TypeId) => agg(js.filter((j) => j.t === t), sc)

// ---------- topics: what employees asked about, and how the items in each topic scored ----------
export interface Topic { id: string; n: string; t: TypeId; v: number; s: number }
export const TOPICS: Topic[] = [
  { id: 'vpn', n: 'VPN & remote access', t: 'incident', v: 34, s: 4.1 },
  { id: 'mfa', n: 'Password & MFA', t: 'incident', v: 29, s: 4.3 },
  { id: 'screens', n: 'Laptops & screens', t: 'incident', v: 26, s: 3.0 },
  { id: 'printing', n: 'Printing', t: 'incident', v: 15, s: 3.3 },
  { id: 'licences', n: 'Software licences', t: 'request', v: 38, s: 3.8 },
  { id: 'mailbox', n: 'Mailbox & shared access', t: 'request', v: 31, s: 4.2 },
  { id: 'starters', n: 'New starters', t: 'request', v: 22, s: 3.4 },
  { id: 'hardware', n: 'Hardware orders', t: 'request', v: 27, s: 2.8 },
  { id: 'policy', n: 'Policies & how-to', t: 'conversation', v: 61, s: 4.1 },
  { id: 'kb-how', n: 'How-to articles', t: 'knowledge', v: 17, s: 3.9 },
  { id: 'kb-fix', n: 'Troubleshooting articles', t: 'knowledge', v: 14, s: 3.5 },
  { id: 'kb-policy', n: 'Policy articles', t: 'knowledge', v: 7, s: 3.8 },
]
/** A fixed spread of item scores around the topic score, so the band split follows the bands you set. */
const SPREAD = [-1.3, -0.9, -0.6, -0.4, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8]
export function bandSplit(s: number, n: number, t?: TypeId): [number, number, number] {
  const counts: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < Math.max(1, n); i++) counts[bandIdx(clamp(s + SPREAD[(i * 5) % SPREAD.length]), t)]++
  return counts
}
export const topicSplit = (tp: Topic, sc: number) => bandSplit(tp.s, Math.round(tp.v * sc), tp.t)
export const topicsFor = (kind: Kind) => TOPICS.filter((t) => (kind === 'knowledge' ? t.t === 'knowledge' : t.t !== 'knowledge'))

// ---------- tickets: their category and topic, for the "Why this score" list ----------
const TICKET_TAGS: Record<string, [string, string]> = {
  'VPN drops on every call': ['net', 'vpn'], 'Excel crashes on the finance workbook': ['office', 'licences'], 'Printer on 3rd floor is offline': ['print', 'printing'],
  'Laptop freezes in Teams': ['device', 'screens'], 'Locked out after phone swap': ['signin', 'mfa'], 'Second screen not detected': ['device', 'screens'],
  'Figma editor access': ['sw', 'licences'], 'New starter laptop and accounts': ['starter', 'starters'], 'Second monitor for my desk': ['order', 'hardware'],
  'Shared mailbox access': ['access', 'mailbox'], 'VPN token for a contractor': ['access', 'vpn'], 'Adobe licence': ['sw', 'licences'],
  'How do I reset MFA?': ['howto', 'policy'], 'Where is the VPN guide?': ['howto', 'policy'], 'Guest Wi-Fi password': ['howto', 'policy'],
  'Travel expense policy': ['policy', 'policy'], 'How do I book a desk?': ['howto', 'policy'], 'Holiday calendar for 2027': ['policy', 'policy'],
  'Reset MFA article': ['guides', 'kb-how'], 'VPN setup article': ['guides', 'kb-how'], 'Printer guide': ['fixes', 'kb-fix'], 'Laptop refresh policy': ['policies', 'kb-policy'],
}
export const ticketCat = (t: Ticket) => TICKET_TAGS[t.topic]?.[0] ?? ''
export const ticketTopic = (t: Ticket) => TICKET_TAGS[t.topic]?.[1] ?? ''

// ---------- confidence: items scored with low confidence, and items the scorer could not score ----------
const LOW: Record<TypeId, number> = { incident: 14, request: 9, conversation: 6, knowledge: 4 }
const FAILED_N: Record<TypeId, number> = { incident: 3, request: 2, conversation: 1, knowledge: 1 }
/** Counts for a set of jobs: each job gets its share of its type's low-confidence and failed items. */
export function confidence(js: Job[], sc: number) {
  const tot = (t: TypeId) => JOBS.filter((j) => j.t === t).reduce((a, j) => a + j.v, 0) || 1
  const of = (m: Record<TypeId, number>) => Math.round(js.reduce((a, j) => a + (m[j.t] * sc * j.v) / tot(j.t), 0))
  return { low: of(LOW), failed: js.length ? Math.max(1, of(FAILED_N)) : 0 }
}
/** Items the scorer could not produce a score for. They are left out of every score until they are scored again. */
export const FAILED: { id: string; t: TypeId; topic: string; why: string }[] = [
  { id: 'INC-1131', t: 'incident', topic: 'Teams calls drop on hotel Wi-Fi', why: 'The conversation was too long to read in full. Retrying with the summary.' },
  { id: 'REQ-2077', t: 'request', topic: 'Visio licence for a contractor', why: 'The approval record could not be read from the service desk. Retrying tonight.' },
  { id: 'INC-1142', t: 'incident', topic: 'Outlook search returns nothing', why: 'The scorer timed out. Retrying in the next run.' },
  { id: 'KB-3019', t: 'knowledge', topic: 'Printer driver article', why: 'The source runbook link is broken, so the steps could not be checked.' },
  { id: 'CONV-5133', t: 'conversation', topic: 'Where do I find my payslip?', why: 'The answer linked to a page the scorer cannot open.' },
]
export const lowTickets = (kind: Kind) => TICKETS.filter((t) => t.low && (kind === 'knowledge' ? t.type === 'knowledge' : t.type !== 'knowledge'))
