// Tiny service layer. Every call is local, resolves after a short fake delay, and could be swapped for a real API later.
// NOTE: no network calls anywhere in this prototype.
import type { Filters, Item, PersonaId } from '../data/types'
import * as m from './metrics'

const wait = (lo = 300, hi = 700) => new Promise<void>((r) => setTimeout(r, lo + Math.random() * (hi - lo)))
const failIf = (f?: { fail?: boolean }) => { if (f?.fail) throw new Error('The score service did not respond (simulated).') }

export const api = {
  async overview(p: PersonaId, f: Filters, fail = false) { await wait(); failIf({ fail }); return m.overview(p, f) },
  async rank(p: PersonaId, f: Filters, ...a: Parameters<typeof m.rank> extends [any, any, ...infer R] ? R : never) { await wait(250, 500); return m.rank(p, f, ...a) },
  async items(p: PersonaId, f: Filters, ...a: Parameters<typeof m.itemsFor> extends [any, any, ...infer R] ? R : never): Promise<Item[]> { await wait(250, 500); return m.itemsFor(p, f, ...a) },
  async lowest(p: PersonaId, f: Filters) { await wait(250, 500); return m.lowestItems(p, f) },
  async item(id: string) { await wait(200, 400); return m.itemById(id) ?? null },
  async agentItems(id: string) { await wait(250, 500); return m.agentItems(id) },
}
