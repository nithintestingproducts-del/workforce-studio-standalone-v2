// Score by agent for the breakdown drawer: the Digital Workers that handled the tickets, or the people. Example data, spread around the score the same way groups are.
// Employee Concierge is left out on purpose: it works on every ticket, so its score would only repeat the overall one.
import { groupLabel, personLabel } from './sample'
import { ACTORS, type Kind, type WorkerId } from './data'
import { GROUP_NAMES, spread } from './rubricScores'
import type { QCategory } from '../rubric/qa'

const hash = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 1000) / 1000 }
const clamp = (n: number) => Math.max(1, Math.min(5, n))

const HUMANS = ['Priya Nair', 'Luis Romero', 'Hana Kim', 'Tomás Silva', 'Aisha Bello', 'Marcus Webb', 'Elena Rossi', 'Tom Okafor', 'Aiko Tanaka', 'Daniel Cho', 'Sara Lindqvist', 'Imran Qureshi',
  'Julia Mendes', 'Noah Fischer', 'Lena Kovacs', 'Ravi Menon', 'Chloe Martin', 'Omar Haddad', 'Grace Liu', 'Mateo Silva', 'Hannah Berg', 'Kofi Mensah', 'Isla Murray', 'Pavel Novak']

export interface AgentRow { n: string; digital: boolean; group: string; v: number; s: number; weakest: string }

/** Who handled the tickets of a path: Autonomous by Digital Workers only, Human assisted and Human only by people, and every path together by both. */
export function agentSplit(fl: number | null, kind: Kind, cats: QCategory[], s: number, v: number, seed: string): AgentRow[] {
  const dw: WorkerId[] = kind === 'knowledge' ? ['kc'] : ['tr', 'sh', 'hh']
  const people = fl === 0 ? [] : fl === 2 ? HUMANS.slice(0, 18) : kind === 'knowledge' ? [] : HUMANS
  const list = [...(fl === null || fl === 0 ? dw.map((id) => ({ n: ACTORS[id].name, digital: true, w: 3 })) : []), ...(fl === 0 ? [] : people.map((n) => ({ n, digital: false, w: 1 })))]
  const sh = list.map((x) => x.w * (0.4 + hash(seed + x.n) * 1.2)), tot = sh.reduce((a, b) => a + b, 0) || 1
  let human = 0
  return list.map((x, i) => {
    const sc = clamp(s + (hash(`${seed}.${x.n}.s`) - 0.5) * 1.1)
    const weakest = [...spread(cats, sc, `${seed}.${x.n}`)].sort((a, b) => a.s - b.s)[0]?.c.name ?? ''
    const gi = Math.floor(hash(x.n) * GROUP_NAMES.length)
    return { n: x.digital ? x.n : personLabel(x.n, human++), digital: x.digital, group: x.digital ? 'Digital Worker' : groupLabel(GROUP_NAMES[gi], gi), v: Math.max(1, Math.round((v * sh[i]) / tot)), s: sc, weakest }
  })
}
