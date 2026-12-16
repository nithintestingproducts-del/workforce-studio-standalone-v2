// Rubric scores on Performance: the quality rubric saved in the Rubric builder, broken down for a flow, a topic or
// one ticket. Read only: this file never writes the rubric. Scores are example data, spread around the item score
// using the rubric weights, so the categories always average back to the score shown on the card.
import { groupLabel } from './sample'
import { useStored } from '../state/app'
import { DEFAULT, clampScope, readQa, type QCategory, type QRubric, type QaState } from '../rubric/qa'
import { usePlan } from '../rubric/plan'
import { PATHS, TICKETS, type Chain, type Kind, type Ticket, type TypeId } from './data'

const hash = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 1000) / 1000 }
const clamp = (n: number) => Math.max(1, Math.min(5, n))
const wavg = (xs: { s: number; w: number }[]) => { const w = xs.reduce((a, x) => a + x.w, 0); return xs.length ? (w ? xs.reduce((a, x) => a + x.s * x.w, 0) / w : xs.reduce((a, x) => a + x.s, 0) / xs.length) : NaN }

/** The saved rubric for the work on screen: Tickets for requester work (conversations included), Knowledge for articles. */
export function useRubric(kind: Kind) {
  const [raw] = useStored<QaState | null>('rubric.qa.v1', null)
  const st = readQa(raw)
  const cfg = st ? st.saved : DEFAULT
  const cats = cfg.areas[kind === 'knowledge' ? 'knowledge' : 'tickets'].filter((c) => c.rubrics.length)
  return { cats, area: kind === 'knowledge' ? 'Knowledge' : 'Tickets', savedAt: st?.savedAt }
}

export interface RScore { r: QRubric; s: number }
export interface CScore { c: QCategory; s: number; w: number; rs: RScore[] }
/** A score split across the categories and rubrics. The weighted mean of the rubrics is the score itself. */
export function spread(cats: QCategory[], s: number, seed: string): CScore[] {
  const all = cats.flatMap((c) => c.rubrics), W = all.reduce((a, r) => a + r.weight, 0) || 1
  const off = new Map(all.map((r) => [r.id, (hash(seed + r.id) - 0.5) * 1.4]))
  const mid = all.reduce((a, r) => a + off.get(r.id)! * r.weight, 0) / W
  return cats.map((c) => {
    const rs = c.rubrics.map((r) => ({ r, s: clamp(s + off.get(r.id)! - mid) }))
    return { c, rs, w: rs.reduce((a, x) => a + x.r.weight, 0), s: wavg(rs.map((x) => ({ s: x.s, w: x.r.weight }))) }
  })
}

// ---------- groups ----------
/** The groups (teams) in the workspace, with their share of the items and how far each runs from the overall score. Example data. */
const GROUPS: { n: string; share: number; off: number }[] = [
  { n: 'Service Desk', share: 0.22, off: 0.2 }, { n: 'Endpoint', share: 0.15, off: -0.35 }, { n: 'Apps', share: 0.11, off: 0.25 }, { n: 'Network', share: 0.1, off: -0.1 },
  { n: 'Identity and Access', share: 0.09, off: 0.3 }, { n: 'HR Systems', share: 0.07, off: 0.1 }, { n: 'Facilities IT', share: 0.06, off: -0.45 }, { n: 'Finance Systems', share: 0.06, off: 0.15 },
  { n: 'Security Ops', share: 0.05, off: -0.2 }, { n: 'Procurement', share: 0.04, off: -0.3 }, { n: 'Onboarding', share: 0.03, off: 0.4 }, { n: 'Field Support', share: 0.02, off: -0.55 },
]
/** The group names, for lists that need them without the scores. */
export const GROUP_NAMES = GROUPS.map((g) => g.n)
export interface GScore { n: string; v: number; s: number; cats: CScore[] }
/** One score split by group. Offsets are re-centred on the item shares, so the groups average back to the score shown, and each group's categories average back to its own. */
export function groupSplit(cats: QCategory[], s: number, v: number, seed: string): GScore[] {
  const mid = GROUPS.reduce((a, g) => a + g.share * g.off, 0)
  return GROUPS.map((g, i) => {
    const gs = clamp(s + g.off - mid)
    return { n: groupLabel(g.n, i), v: Math.round(v * g.share), s: gs, cats: spread(cats, gs, `${seed}.${g.n}`) }
  })
}

// ---------- one ticket ----------
export interface Crit { t: string; fail: boolean; ok: boolean }
export interface TRubric extends RScore { crits: Crit[]; why: string }
export interface TCat { c: QCategory; s: number; w: number; rs: TRubric[] }

/** What a rubric that met everything sounds like, for the rubrics the builder starts with. */
const MET: Record<string, string> = {
  'r-correct': 'The fix solved it and the employee confirmed it works.', 'r-note': 'Root cause and the steps taken are recorded in order.',
  'r-clear': 'Plain language, and the next step was stated.', 'r-tone': 'Acknowledged that this was blocking the employee’s work.',
  'r-first': 'First reply in 4 minutes.', 'r-sla': 'Closed 6 hours before the SLA was due.', 'r-hand': 'Reached the right team first time.',
  'r-policy': 'Links to the current policy.', 'r-steps': 'Each step has an expected result.', 'r-follow': 'Short steps with screenshots.', 'r-review': 'Owner and review date shown.',
}
/** What happened on the ticket when a good sign was missing or a red flag was seen, for the builder's starting criteria. */
const SAW: Record<string, string> = {
  'Steps match a knowledge article or known fix': 'The steps taken do not match any known fix or article.',
  'Employee confirms it works': 'Closed without the employee confirming it works.',
  'A workaround is given as the fix': 'A workaround was given as the fix. The cause is still there.',
  'Reopened within 7 days': 'The employee reopened it 3 days later.',
  'Root cause recorded': 'The note says what was done, but not what caused it.',
  'Steps listed in order': 'The steps in the note are out of order.',
  'Note is empty or one line': 'The resolution note is one line.',
  'Plain language, no jargon': 'Replies used terms like “MDM profile” without explaining them.',
  'Next step stated': 'The last reply did not say what happens next.',
  'Asks the employee to repeat details': 'Asked the employee for the device model already in the ticket.',
  'Acknowledges the impact': 'Did not acknowledge that this was blocking the employee’s work.',
  'Blames the employee': 'Told the employee they had set it up wrong.',
  'Replied within 15 minutes': 'First reply came after 2 hours.',
  'No reply within business hours': 'No reply until the next business day.',
  'Closed before the SLA due time': 'Closed 3 hours after the SLA was due.',
  'SLA breached': 'The SLA was breached by 3 hours.',
  'Two or fewer reassignments': 'Reassigned three times before it reached the right team.',
  'Sent back to the same group twice': 'Sent back to the Service Desk twice.',
  'Links to the current policy': 'Does not link to the current policy.',
  'States a retired process': 'Describes a process that was retired last year.',
  'Each step has an expected result': 'Two steps do not say what the employee should see.',
  'Missing a required step': 'Leaves out signing out and back in, so the fix does not work on its own.',
  'Short steps with screenshots': 'Long paragraphs and no screenshots.',
  'Written for IT staff only': 'Written for IT staff, with terms an employee would not know.',
  'Owner and review date shown': 'No review date is shown.',
  'No owner': 'The article has no owner.',
}

/** A rubric on one ticket: which good signs were seen and which red flags, and a reason built from exactly those. */
function rubricOf(r: QRubric, s: number, seed: string): TRubric {
  const order = r.meet.map((t, i) => ({ t, k: hash(seed + r.id + i) })).sort((a, b) => a.k - b.k)
  const met = Math.max(0, Math.min(r.meet.length, Math.round(r.meet.length * ((s - 1.6) / 2.8))))
  const okSet = new Set(order.slice(0, met).map((x) => x.t))
  const hit = s < 2.4 ? r.fail[0] : undefined
  const crits: Crit[] = [...r.meet.map((t) => ({ t, fail: false, ok: okSet.has(t) })), ...r.fail.map((t) => ({ t, fail: true, ok: t !== hit }))]
  // Red flags first: they explain a low score more than a missing good sign.
  const missed = crits.filter((c) => !c.ok).sort((a, b) => Number(b.fail) - Number(a.fail)).slice(0, 1)
  const why = !missed.length ? (MET[r.id] ?? 'Looked good on every line, nothing fell short.')
    : missed.map((c) => SAW[c.t] ?? (c.fail ? `Fell short: “${c.t}”.` : `Not found: “${c.t}”.`)).join(' ')
  return { r, s, crits, why }
}

/** The ticket split by category, rubric and criterion, with a reason on every rubric. A broken rule scores the whole
 *  ticket 1 whatever its rubrics say, so it is reported on its own rather than inside a rubric. */
export function ticketRubric(cats: QCategory[], t: Ticket): { cats: TCat[]; s: number; gateWhy?: string; lowWhy?: string } {
  const g = t.steps.find((x) => x.gate), low = t.steps.find((x) => x.low)
  // Without the broken rule, the ticket would have scored around its other steps.
  const base = g ? Math.max(2, t.steps.filter((x) => !x.gate).reduce((a, x) => a + x.s, 0) / Math.max(1, t.steps.length - 1)) : t.s
  const rows = spread(cats, base, t.id).map((c) => ({ ...c, rs: c.rs.map((x) => rubricOf(x.r, x.s, t.id)) }))
  return { cats: rows, s: g ? 1 : t.s, gateWhy: g?.why, lowWhy: low?.why }
}

// ---------- which tickets ----------
export type WorkTab = 'all' | 'incident' | 'request' | 'conversation'
export const WORK_TABS: { id: WorkTab; n: string }[] = [
  { id: 'all', n: 'All requester work' }, { id: 'incident', n: 'Incidents' }, { id: 'request', n: 'Service requests' }, { id: 'conversation', n: 'Conversations' },
]
export const tabTypes = (kind: Kind, wt: WorkTab): TypeId[] => (kind === 'knowledge' ? ['knowledge'] : wt === 'all' ? ['incident', 'request', 'conversation'] : [wt])
/** Tickets for a flow (or every Digit Worker flow when fl is null) and the kinds of work on screen, lowest first. */
export function ticketsFor(types: TypeId[], fl: number | null, visible: (c: Chain) => boolean) {
  return TICKETS.filter((t) => visible(t.chain) && types.includes(t.type) && (fl === null ? t.chain.p !== 2 : t.chain.p === fl))
}
export const flowName = (fl: number | null) => (fl === null ? 'All Digit Worker flows' : PATHS[fl])
/** The same flow, tab and Worker always spread the same way, so a card and its drawer agree. */
export const rubricSeed = (fl: number | null, wt: WorkTab, kind: Kind, w?: string) => `${fl ?? 'a'}.${wt}.${kind}.${w ?? ''}`

/** One or two short sentences that say why a ticket scored what it did: the broken rule, or its weakest rubrics. */
export function ticketSummary(r: ReturnType<typeof ticketRubric>) {
  if (r.gateWhy) return `Broke a rule, so it fails whatever the rubric says: ${r.gateWhy.replace(/^Gate failed:\s*/i, '').replace(/^./, (c) => c.toLowerCase())}`
  const weak = r.cats.flatMap((c) => c.rs).filter((x) => x.s < 3.5).sort((a, b) => a.s - b.s).slice(0, 2)
  return weak.length ? weak.map((x) => x.why).join(' ') : 'Did well across the rubric.'
}

/** What ?rc= points at: flow (a = every Digit Worker flow), tab, optional category, optional @worker. */
export function rcScope(raw: string, kind: Kind) {
  const [key, w] = raw.split('@')
  const [f, tabId, cat] = key.split('.')
  const fl = f === 'a' || f === undefined || f === '' ? null : Number(f)
  const wt = WORK_TABS.find((x) => x.id === tabId)?.id ?? 'all'
  return { fl, wt, cat: cat || undefined, w: w || undefined, types: tabTypes(kind, wt) }
}
/** The tickets behind a ?rc= scope, worst first by one category (or by the whole ticket). The drawer lists them in this order, and the ticket view steps through them in it. */
export function rcTickets(sc: ReturnType<typeof rcScope>, cats: QCategory[], visible: (c: Chain) => boolean, catId?: string) {
  return ticketsFor(sc.types, sc.fl, visible).filter((t) => !sc.w || t.steps.some((x) => x.a === sc.w))
    .map((t) => { const r = ticketRubric(cats, t); return { t, r, s: catId ? r.cats.find((x) => x.c.id === catId)?.s ?? t.s : t.s } })
    .sort((a, b) => Number(b.t.gate) - Number(a.t.gate) || a.s - b.s)
}

/** The saved data scope: how often scoring runs. Read only. */
export function useSavedScope() {
  const [raw] = useStored<QaState | null>('rubric.qa.v1', null)
  const [plan] = usePlan()
  return clampScope((readQa(raw) ?? { saved: DEFAULT }).saved.scope, plan)
}
