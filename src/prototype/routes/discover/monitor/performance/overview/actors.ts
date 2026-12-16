// Who a good or poor score belongs to, and why. Autonomous work belongs to a Digital Worker; Human assisted and Human only work belongs to an agent group.
// The reason is read from that actor's own rubric scores, so the card names the actor and the rubric behind its number. Example data, like the rest.
import type { QCategory } from '../rubric/qa'
import type { Kind } from './data'
import { agentSplit } from './agents'
import { groupSplit, spread } from './rubricScores'

export interface Actor { name: string; type: 'Digital Worker' | 'Group'; v: number; s: number }

/** Everyone who could be responsible for a path's score: its Digital Workers, or its groups. All scored takes both. */
export function actorsOf(fl: number | null, kind: Kind, cats: QCategory[], s: number, v: number, seed: string): Actor[] {
  const workers: Actor[] = fl === 1 || fl === 2 ? [] : agentSplit(0, kind, cats, s, v, seed).map((a) => ({ name: a.n, type: 'Digital Worker', v: a.v, s: a.s }))
  const groups: Actor[] = fl === 0 ? [] : groupSplit(cats, s, v, seed).map((g) => ({ name: g.n, type: 'Group', v: g.v, s: g.s }))
  return [...workers, ...groups]
}

/** The best or the weakest of them. */
export const pickActor = (list: Actor[], good: boolean) => [...list].sort((a, b) => (good ? b.s - a.s : a.s - b.s))[0] ?? null

const hash = (t: string) => [...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)

/** Two short sentences of reasoning, in plain words: who it is, how they scored against the rest, which rubric explains it, and what that does to the category. The wording is picked from a few forms, by actor, so neighbouring cards do not read the same. */
export function actorReason(a: Actor, cats: QCategory[], seed: string, good: boolean, unit = 'tickets') {
  const cs = [...spread(cats, a.s, `${seed}.${a.name}`)].sort((x, y) => (good ? y.s - x.s : x.s - y.s))
  const c = cs[0], r = c ? [...c.rs].sort((x, y) => (good ? y.s - x.s : x.s - y.s))[0] : null
  const who = a.type === 'Group' ? (/^Group \d+$/.test(a.name) ? a.name : `The ${a.name} group`) : a.name
  const s = a.s.toFixed(1)
  if (!c || !r) return good ? `${who} scored highest at ${s}.` : `${who} scored lowest at ${s}.`
  const met = Math.round(Math.max(0, Math.min(1, (r.s - 1) / 4)) * 100)
  const rub = `“${r.r.name}”`, cat = c.c.name, one = hash(`${a.name}${good}`) % 3
  if (good) return [
    `${who} scored highest at ${s}. It met ${rub} on ${met}% of ${unit}, which lifts ${cat}.`,
    `${who} leads at ${s}, mostly on ${cat}. ${rub} is met on ${met}% of its ${unit}.`,
    `${cat} is where ${who} stands out. It met ${rub} on ${met}% of ${unit}, giving it an average of ${s}.`,
  ][one]
  return [
    `${who} scored lowest at ${s}. It met ${rub} on only ${met}% of ${unit}, which pulls ${cat} down.`,
    `${who} trails at ${s}, mostly on ${cat}. ${rub} is met on just ${met}% of its ${unit}.`,
    `${cat} is where ${who} slips most. It met ${rub} on ${met}% of ${unit}, leaving its average at ${s}.`,
  ][one]
}
