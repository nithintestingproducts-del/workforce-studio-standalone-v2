// The rubric seen per worker: which jobs each Digit Worker (and a person, on handover tickets) is checked on,
// which checks count for it, and an estimate of how many tickets would pass. Example data.
import { ACTORS, type ActorId } from '../overview/data'
import { TEMPLATES, type QId, type TplId } from './data'
import { ctypes, hash, lineOf, plural, rollup, type Check, type Rubric } from './model'
import { workersOf } from './Parts'

export type RwId = 'wc' | 'tr' | 'sh' | 'hh' | 'kc' | 'hu-tr' | 'hu-hh'
export interface RWorker { id: RwId; actor: ActorId; name: string; sub: string; jobs: string[]; with?: ActorId }

/** JB-07 (hand over) and JB-23 (SLA) are done by every worker that touches a ticket. */
const SHARED_ALL = ['JB-07', 'JB-23']
export const RWORKERS: RWorker[] = [
  { id: 'wc', actor: 'wc', name: 'Employee Concierge', sub: 'The front door. Understands the request, plans the work and keeps the employee informed.', jobs: ['JB-01', 'JB-02', 'JB-03', 'JB-06', ...SHARED_ALL] },
  { id: 'tr', actor: 'tr', name: 'Ticket Resolver', sub: 'Solves incidents: self-help, triage, root cause, fix and close.', jobs: ['JB-08', 'JB-09', 'JB-10', 'JB-11', 'JB-13', ...SHARED_ALL] },
  { id: 'sh', actor: 'sh', name: 'Software Handler', sub: 'Fulfils software and access requests within policy.', jobs: ['JB-14', 'JB-15', 'JB-16', 'JB-17', 'JB-24', ...SHARED_ALL] },
  { id: 'hh', actor: 'hh', name: 'Hardware Handler', sub: 'Fulfils device requests, from eligibility to reservation.', jobs: ['JB-14', 'JB-15', 'JB-16', 'JB-17', 'JB-24', ...SHARED_ALL] },
  { id: 'kc', actor: 'kc', name: 'Knowledge Curator', sub: 'Finds gaps, drafts articles for an owner to approve, and keeps articles healthy.', jobs: ['JB-19', 'JB-18', 'JB-20'] },
  { id: 'hu-tr', actor: 'hu', with: 'tr', name: 'Human with Ticket Resolver', sub: 'A technician who takes over an incident, or helps finish it.', jobs: ['JB-11', 'JB-13', 'JB-07', 'JB-23'] },
  { id: 'hu-hh', actor: 'hu', with: 'hh', name: 'Human with Hardware Handler', sub: 'A technician who delivers the device, or takes over the request.', jobs: ['JB-25', 'JB-17', 'JB-07', 'JB-23'] },
]
export const rworker = (id: string | null | undefined) => RWORKERS.find((w) => w.id === id)
export const isPerson = (w: RWorker) => w.actor === 'hu'
export const colorOf = (w: RWorker) => ACTORS[w.actor].c
/** How a worker reads inside a sentence: people are named by the tickets they work on. */
export const nameIn = (w: RWorker) => (isPerson(w) ? `people on ${ACTORS[w.with!].name} tickets` : w.name)

/** A worker's jobs in the draft, including any job you added whose "done by" names it. */
export function jobsOf(r: Rubric, w: RWorker) {
  const custom = r.steps.filter((s) => s.custom && workersOf(s.who).some((x) => x.key === w.actor || (isPerson(w) && x.person))).map((s) => s.id)
  return [...w.jobs, ...custom].map((id) => r.steps.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s && s.types.some((t) => r.types.includes(t)))
}
/** Every other worker that is checked on the same job, so an edit there changes them too. */
export const sharedWith = (r: Rubric, w: RWorker, job: string) => RWORKERS.filter((x) => x.id !== w.id && jobsOf(r, x).some((s) => s.id === job))

/** A check counts when it is on, its standard is on, and it applies to a ticket type you measure. */
export const counts = (r: Rubric, c: Check) => c.on && !!lineOf(r, c.line)?.on && ctypes(r, c).length > 0
export const checksFor = (r: Rubric, job: string) => r.checks.filter((c) => c.job === job && ctypes(r, c).length)
export const countIn = (r: Rubric, job: string, q: QId) => checksFor(r, job).filter((c) => c.q === q && counts(r, c)).length
export const workerChecks = (r: Rubric, w: RWorker) => jobsOf(r, w).flatMap((s) => checksFor(r, s.id)).filter((c) => counts(r, c))

/** Share of tickets that pass one check in the last 30 days (example data). Rules have no rate: one breach fails. */
export function rateOf(c: Check): number | null {
  if (c.kind === 'gate') return null
  if (typeof c.base === 'number') return c.base
  if (c.base === 'dw') return Math.round(72 + hash(c.id + 'dw') * 24)
  return c.custom ? Math.round(72 + hash(c.id + 't') * 22) : null
}
/** Share of this worker's tickets that would pass every check it is held to. */
export const workerPass = (r: Rubric, w: RWorker) => rollup(workerChecks(r, w).map(rateOf).filter((v): v is number => v != null))

export type Flag = { tone: 'warn' | 'muted'; text: string }
/** A nudge when a check tells you little, or may be set too high. */
export function flagOf(c: Check): Flag | null {
  const v = rateOf(c)
  if (c.kind === 'gate') return null
  if (v == null) return { tone: 'muted', text: 'No data yet' }
  if (v >= 98) return { tone: 'muted', text: 'Always passes, so it tells you little' }
  if (v < 78) return { tone: 'warn', text: typeof c.base === 'number' ? 'Misses often, for your people too. Is the bar right?' : 'Misses often' }
  return null
}

/** The three ready-made levels. */
export type Level = TplId
export const LEVELS: { id: Level; n: string; d: string; short: string; tag?: string }[] = TEMPLATES.map((t) => ({
  id: t.id, n: t.n, d: t.d, short: ({ ess: 'The basics', std: 'The whole journey', strict: 'Everything' } as Record<TplId, string>)[t.id], tag: t.tag === 'Recommended' ? t.tag : undefined,
}))
export const levelName = (l: Level) => LEVELS.find((x) => x.id === l)?.n ?? l

// Strict takes every check. Otherwise a required check, in a standard that belongs to this level (rules always do).
export const inLevel = (r: Rubric, c: Check, tpl: TplId) => { const l = lineOf(r, c.line); return tpl === 'strict' || (c.p0 && !!l && (l.rule || l.custom || l.tpl.includes(tpl))) }

/** Applies a level to the built-in checks of one worker's jobs. Your own criteria stay as you set them.
 *  Shared jobs change for the other workers too. */
export function applyWorkerLevel(r: Rubric, w: RWorker, lv: Level): string {
  const ids = new Set(jobsOf(r, w).map((s) => s.id))
  r.checks.forEach((c) => {
    if (c.custom || !ids.has(c.job)) return
    c.on = inLevel(r, c, lv)
    const l = lineOf(r, c.line)
    if (c.on && l) l.on = true
  })
  r.wtpl = { ...r.wtpl, [w.id]: lv }
  return `Set ${w.name} to ${levelName(lv)} checking (${plural(workerChecks(r, w).length, 'criterion', 'criteria')})`
}
// a level saved by an older draft (Custom no longer exists) falls back to the rubric's level
const known = (l: unknown): l is Level => LEVELS.some((x) => x.id === l)
/** The level you picked for a worker. */
export const levelOf = (r: Rubric, w: RWorker): Level => { const l = r.wtpl?.[w.id]; return known(l) ? l : r.tpl }
/** What a ready-made level would give this worker, without changing the draft. */
export function previewLevel(r: Rubric, w: RWorker, tpl: TplId) {
  const x: Rubric = JSON.parse(JSON.stringify(r))
  applyWorkerLevel(x, w, tpl)
  return summary(x, w)
}
/** Criteria a worker is held to, how many under each question, and the estimated pass rate. */
export function summary(r: Rubric, w: RWorker) {
  const cs = workerChecks(r, w), byQ = {} as Record<QId, number>
  cs.forEach((c) => { byQ[c.q] = (byQ[c.q] ?? 0) + 1 })
  return { n: cs.length, byQ, pass: workerPass(r, w) }
}
/** The level of the published version, so you can see what is live while you change the draft. */
export const liveLevelOf = (r: Rubric, w: RWorker): Level => (r.published ? levelOf(r.published as Rubric, w) : levelOf(r, w))
