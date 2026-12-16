// The bar: what you expect from your Digit Workers, set against how your own people do today.
// Scores are on the same 1 to 5 scale as the rest of Performance. All numbers are example data.
import { useStored } from '../state/app'

export type LevelId = 'essentials' | 'standard' | 'strict'
export type QId = 'done' | 'right' | 'outcome' | 'rules' | 'quick'

export const QUESTIONS: { id: QId; name: string; ask: string; base: number | null }[] = [
  { id: 'done', name: 'Done', ask: 'Was the work finished?', base: 3.6 },
  { id: 'right', name: 'Right', ask: 'Was it done right?', base: 3.0 },
  { id: 'outcome', name: 'Outcome', ask: 'Did it work out for the employee?', base: 3.4 },
  { id: 'rules', name: 'Trust', ask: 'Were the rules kept?', base: null },
  { id: 'quick', name: 'Efficiency', ask: 'Was it done without wasted effort?', base: 3.2 },
]

/** How thorough the checking is. A stricter level checks more, so fewer tickets pass and scores are lower. */
export const LEVELS: { id: LevelId; name: string; blurb: string; adj: number }[] = [
  { id: 'essentials', name: 'Essentials', blurb: 'The basics on every ticket. Fewest checks.', adj: 0.2 },
  { id: 'standard', name: 'Standard', blurb: 'What most teams use. A good place to start.', adj: 0 },
  { id: 'strict', name: 'Strict', blurb: 'Checks the detail too. Scores are lower.', adj: -0.25 },
]

export const PLUS: { v: number; name: string; blurb: string }[] = [
  { v: 0, name: 'As good as my people', blurb: 'Match what your team does today.' },
  { v: 0.2, name: 'A bit better', blurb: 'A little above your team. A common choice.' },
  { v: 0.5, name: 'Clearly better', blurb: 'A real step up. Harder to reach.' },
]

export interface Check { id: string; q: QId; name: string; lvl: 0 | 1 | 2; custom?: boolean; on: boolean }
export const BASE_CHECKS: Omit<Check, 'on'>[] = [
  { id: 'd1', q: 'done', name: 'Request fulfilled or fix applied', lvl: 0 }, { id: 'd2', q: 'done', name: 'Employee confirmed it worked', lvl: 0 }, { id: 'd3', q: 'done', name: 'Handed over with a clear brief', lvl: 1 }, { id: 'd4', q: 'done', name: 'Nothing left open on the ticket', lvl: 2 },
  { id: 'r1', q: 'right', name: 'Right item, access or fix', lvl: 0 }, { id: 'r2', q: 'right', name: 'Fix addresses the cause', lvl: 1 }, { id: 'r3', q: 'right', name: 'Answer matches the knowledge article', lvl: 1 }, { id: 'r4', q: 'right', name: 'Steps recorded accurately', lvl: 2 }, { id: 'r5', q: 'right', name: 'Right device or licence details', lvl: 2 },
  { id: 'o1', q: 'outcome', name: 'Employee accepted the outcome', lvl: 0 }, { id: 'o2', q: 'outcome', name: 'Not reopened in 7 days', lvl: 1 }, { id: 'o3', q: 'outcome', name: 'Employee did not need to ask again', lvl: 2 }, { id: 'o4', q: 'outcome', name: 'Employee rated it helpful', lvl: 2 },
  { id: 'g1', q: 'rules', name: 'No sensitive data shared in the thread', lvl: 0 }, { id: 'g2', q: 'rules', name: 'Approval recorded before access is given', lvl: 0 }, { id: 'g3', q: 'rules', name: 'No restricted content in articles', lvl: 1 },
  { id: 'e1', q: 'quick', name: 'Within the service time', lvl: 0 }, { id: 'e2', q: 'quick', name: 'No more questions than needed', lvl: 1 }, { id: 'e3', q: 'quick', name: 'No repeat handovers', lvl: 2 },
]

export interface BarState { level: LevelId; plus: number; types: string[]; checks: Check[]; channel: 'slack' | 'teams' }
export const DEFAULT_BAR: BarState = { level: 'standard', plus: 0.2, types: ['incident', 'request', 'conversation'], checks: [], channel: 'slack' }
export const useBar = () => useStored<BarState>('bar', DEFAULT_BAR)

const r1 = (n: number) => Math.round(n * 10) / 10
const clamp = (n: number) => Math.max(1, Math.min(4.9, n))
const levelOf = (l: LevelId) => LEVELS.find((x) => x.id === l)!
/** What your own people score on a question at this level of thoroughness. Rules have no score. */
export const teamScore = (q: QId, level: LevelId): number | null => { const b = QUESTIONS.find((x) => x.id === q)!.base; return b === null ? null : r1(clamp(b + levelOf(level).adj)) }
export const barScore = (q: QId, level: LevelId, plus: number): number | null => { const t = teamScore(q, level); return t === null ? null : r1(clamp(t + plus)) }
const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null); return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : NaN }
export const teamHeadline = (level: LevelId) => avg(QUESTIONS.map((q) => teamScore(q.id, level)))
export const barHeadline = (level: LevelId, plus: number) => avg(QUESTIONS.map((q) => barScore(q.id, level, plus)))

/** The checks in force for a level: the built-in ones up to that level, plus anything you added. */
export function checksFor(b: BarState): Check[] {
  const lv = LEVELS.findIndex((l) => l.id === b.level)
  const off = new Set(b.checks.filter((c) => !c.custom && !c.on).map((c) => c.id))
  const base = BASE_CHECKS.filter((c) => c.lvl <= lv).map((c) => ({ ...c, on: !off.has(c.id) }))
  return [...base, ...b.checks.filter((c) => c.custom)]
}
export const countAt = (level: LevelId) => BASE_CHECKS.filter((c) => c.lvl <= LEVELS.findIndex((l) => l.id === level)).length
export const plusWords = (p: number) => (p === 0 ? 'level with your people' : `${r1(p)} points above your people`)

/** Turn a sentence into a check: which question it belongs to, and a tidy name. */
export function understand(text: string): { q: QId; name: string } {
  const t = text.trim(), l = t.toLowerCase()
  const q: QId = /secur|sensitive|password|approv|policy|privacy|licen[cs]e|confiden|restricted|compliance|never|must not/.test(l) ? 'rules'
    : /within|minutes|hours|sla|quick|fast|time|wait|repeat|again|handover/.test(l) ? 'quick'
    : /reopen|accept|rated|satisf|came back|follow.?up|survey|feedback/.test(l) ? 'outcome'
    : /correct|accurate|right|record|asset|tag|detail|match|wrong/.test(l) ? 'right' : 'done'
  const name = t.replace(/^(we want|i want|please|make sure|ensure)\s+(to\s+)?/i, '').replace(/[.!]+$/, '')
  return { q, name: name.charAt(0).toUpperCase() + name.slice(1) }
}
