import { PRI } from './sim'
import { ACTORS } from '../../overview/data'
import type { OpenRow } from './deskData'
import type { SheetSpec } from './ItemsSheet'
import type { WorkItem } from './workItems'

// The lists behind Handled by and Path show the same five columns: ID, Subject, Status, Priority, Source.
// Work items carry a source (the channel) but no status or priority, and the open rows carry a status and a
// priority but no source, so each side fills in what it lacks, steadily from the id, so a row never changes between renders.
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296 }
/** Urgent is rare, Medium is the bulk. */
export const priorityOf = (id: string) => { const r = hash(id + 'p'); return PRI[r < 0.05 ? 0 : r < 0.25 ? 1 : r < 0.73 ? 2 : 3] }
const OPEN_STATUS = ['Open', 'In progress', 'Pending', 'Waiting on requester']
/** Resolved unless it is one of the work items the map still counts as unresolved. */
export const statusOf = (x: WorkItem, unresolved: Set<string>) => {
  if (!unresolved.has(x.id)) return 'Resolved'
  if (x.end === 'assist') return 'Waiting for approval'
  return OPEN_STATUS[Math.floor(hash(x.id + 's') * (x.end === 'human' ? 3 : OPEN_STATUS.length))]
}
const SOURCES: [string, number][] = [['Slack', 5], ['Teams', 4], ['Web', 3], ['Email', 2], ['Phone', 1]]
export const sourceOf = (id: string) => { let r = hash(id + 'c') * SOURCES.reduce((s, c) => s + c[1], 0); for (const [c, w] of SOURCES) if ((r -= w) <= 0) return c; return SOURCES[0][0] }

// The Agent is who has the ticket: a Digit Worker, the Employee Concierge for a conversation settled in the chat, or a Human agent.
// There are no named Human agents in the data yet, so they are demo names from a fixed list, steady per id; unpicked work reads Unassigned.
const AGENTS = ['Priya Nair', 'Marcus Lee', 'Elena Garcia', 'Tom Becker', 'Aisha Khan', 'Diego Alvarez']
export const humanAgent = (id: string) => AGENTS[Math.floor(hash(id + 'a') * AGENTS.length)]
export const agentOfItem = (x: WorkItem, unresolved: Set<string>) => {
  if (x.route === 'chat') return 'Employee Concierge'
  if (x.w && x.route === 'dw' && x.end !== 'human') return ACTORS[x.w].name
  return unresolved.has(x.id) && hash(x.id + 'u') < 0.3 ? 'Unassigned' : humanAgent(x.id)
}
export const agentOfRow = (r: OpenRow) => (/not picked up/.test(r.who) ? 'Unassigned' : r.path === 'human' ? humanAgent(r.id) : r.who)

export const HEAD = ['ID', 'Subject', 'Status', 'Priority', 'Source', 'Agent']
export const idCell = (id: string) => <span className="num lp-muted">{id}</span>

/** The unresolved and unassigned lists on the Path cards. */
export const flowRowsSpec = (title: string, desc: string, rows: OpenRow[]): SheetSpec => ({
  title, desc,
  chips: [['work items', rows.length]],
  head: HEAD,
  rows: rows.map((r) => [idCell(r.id), r.subj, r.status, r.priority, sourceOf(r.id), agentOfRow(r)]),
})
