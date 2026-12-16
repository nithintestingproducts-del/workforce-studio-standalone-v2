import { useSyncExternalStore } from 'react'
// The sample page shows example numbers, so the names on it read as placeholders: Group 1, Agent 1, Date 1 to Date 2.
// Set by the page while the sample is on. Scores are worked out from the real names, so the numbers do not change; only the words shown do.
let on = false
export const isSample = () => on
export const setSampleMode = (v: boolean) => { on = v }
/** Shown name for an agent group, by its place in the list. */
export const groupLabel = (name: string, i: number) => (on ? `Group ${i + 1}` : name)
/** Shown name for a person, by their place in the list. */
export const personLabel = (name: string, i: number) => (on ? `Agent ${i + 1}` : name)
/** Shown name for a ticket: a number, not what it was about. */
export const ticketLabel = (id: string, fallback: string) => (on ? `Ticket ${1000 + ([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 9000)}` : fallback)
/** Shown id for a ticket in a list, under its name. */
export const ticketRef = (id: string, i: number) => (on ? `#${1000 + i}` : id)

/** The two runs the sample page offers: a week in May and one in February. Example dates, so the page reads as a sample. */
export const sampleRuns = () => { const y = new Date().getFullYear(); return [{ from: new Date(y, 4, 1), to: new Date(y, 4, 7) }, { from: new Date(y, 1, 1), to: new Date(y, 1, 7) }] }
let run = 0
const ls = new Set<() => void>()
export const setSampleRun = (i: number) => { run = i; ls.forEach((l) => l()) }
export const useSampleRun = () => useSyncExternalStore((cb) => { ls.add(cb); return () => { ls.delete(cb) } }, () => run, () => 0)
