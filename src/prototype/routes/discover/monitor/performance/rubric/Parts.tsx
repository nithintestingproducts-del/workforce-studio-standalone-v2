import { ACTORS, type ActorId } from '../overview/data'

/** Which Digit Workers (and people) a job's "done by" text names. */
export function workersOf(who: string): { key: string; name: string; short: string; c: string; person?: boolean }[] {
  const w = who.toLowerCase(), out: ActorId[] = []
  if (/everyone|any worker/.test(w)) return [{ key: 'all', name: 'All Digit Workers', short: 'All', c: 'var(--color-chart-category-01)' }]
  if (w.includes('concierge')) out.push('wc')
  if (w.includes('ticket resolver')) out.push('tr')
  if (w.includes('software')) out.push('sh')
  if (w.includes('hardware')) out.push('hh')
  if (w.includes('knowledge curator')) out.push('kc')
  const list = out.map((id) => ({ key: id, name: ACTORS[id].name, short: ACTORS[id].short, c: ACTORS[id].c } as { key: string; name: string; short: string; c: string; person?: boolean }))
  if (w.includes('technician')) list.push({ key: 'hu', name: 'Technician', short: 'Person', c: 'var(--text-muted)', person: true })
  return list
}
