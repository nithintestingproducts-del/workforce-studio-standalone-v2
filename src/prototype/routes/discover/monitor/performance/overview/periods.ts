// The dates Performance shows. A person picks any date range on a calendar that marks the days scoring ran; the page then shows
// the work scored in that range. A run scores whole days and ends the day before it ran, so a range holds the runs that ran
// on the days after each of its dates. With no range picked, the page shows the latest run's own window.
import type { PeriodId as Cadence } from '../rubric/qa'
import { useSavedScope } from './rubricScores'
import { useOv } from './state'
import { isSample, sampleRuns, useSampleRun } from './sample'

/** How many days one run scores. */
export const RUN_DAYS: Record<Cadence, number> = { '1d': 1, '1w': 7, '1m': 30 }
/** How far back scoring history goes, in days. The example data covers eight weeks. */
export const HISTORY_DAYS = 56

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
/** A local date as 2026-11-04, the form kept in the address. */
export const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const validIso = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(+fromIso(s))

/** The latest scheduled run on or before today: daily today, weekly the last Sunday, monthly the 1st of this month. */
export function lastScheduled(c: Cadence, now: Date) {
  const d = day(now), y = d.getFullYear(), m = d.getMonth()
  if (c === '1d') return d
  if (c === '1w') return addDays(d, -d.getDay())
  return new Date(y, m, 1)
}

export interface Range { from: Date; to: Date }
const MON = { month: 'short' } as const
/** "Oct 26 – Nov 1", "Nov 1" for one day, with the year only when the range is not in this year. */
export function fmtRange(r: Range, now = new Date()) {
  const yr = r.from.getFullYear() !== now.getFullYear() || r.to.getFullYear() !== now.getFullYear()
  const f = (d: Date) => `${d.toLocaleDateString('en-US', MON)} ${d.getDate()}${yr ? `, ${d.getFullYear()}` : ''}`
  return +r.from === +r.to ? f(r.to) : `${f(r.from)} – ${f(r.to)}`
}
export const rangeOfDays = (to: Date, n: number): Range => ({ from: addDays(to, -(n - 1)), to })
export const prevOf = (r: Range, n: number): Range => ({ from: addDays(r.from, -n), to: addDays(r.from, -1) })
const daysIn = (r: Range) => Math.round((+r.to - +r.from) / 864e5) + 1

/** The latest run: the later of the last scheduled run and the first run, which happens the day Performance is set up. */
export function lastRun(c: Cadence, first?: string, now = new Date()) {
  const s = lastScheduled(c, now), f = first ? day(new Date(first)) : null
  return f && f > s && f <= day(now) ? f : s
}

/** The run periods, oldest first, each the stretch one scheduled run scored. They follow the schedule, not the day Performance was set up: a weekly run on Sunday scores Sunday to Saturday, a monthly run on the 1st scores the month before, and a daily run scores one day. `end` is the last day the latest run scored. */
export function periodsOf(c: Cadence, end: Date): Range[] {
  const out: Range[] = []
  if (c === '1m') {
    const count = Math.max(2, Math.floor(HISTORY_DAYS / 30))
    for (let k = count - 1; k >= 0; k--) { const to = new Date(end.getFullYear(), end.getMonth() - k + 1, 0); out.push({ from: new Date(to.getFullYear(), to.getMonth(), 1), to }) }
    return out
  }
  const n = RUN_DAYS[c], count = Math.max(1, Math.floor(HISTORY_DAYS / n))
  for (let k = count - 1; k >= 0; k--) { const to = addDays(end, -k * n); out.push({ from: addDays(to, -(n - 1)), to }) }
  return out
}
/** A picked range moved out to whole periods: its first day to the start of the period it falls in, its last to the end of its period. */
export function snapToPeriods(ps: Range[], r: { from: Date; to?: Date }): Range {
  const at = (d: Date) => Math.max(0, ps.findIndex((p) => d <= p.to) === -1 ? ps.length - 1 : ps.findIndex((p) => d <= p.to))
  const i = at(r.from), j = Math.max(i, at(r.to ?? r.from))
  return { from: ps[i].from, to: ps[j].to }
}

/** The range on screen: its dates and length, the range before it, the runs it holds, and a way to change it. */
export function usePerfPeriod() {
  const scope = useSavedScope()
  const { sp, set } = useOv()
  const cad: Cadence = scope.period
  // The latest window is the last scheduled run's, so a weekly page always starts on a Sunday however late the first visit was.
  const end = addDays(lastScheduled(cad, new Date()), -1)
  const periods = periodsOf(cad, end), latest = periods[periods.length - 1]
  const f = sp.get('from'), t = sp.get('to')
  const picked = sp.get('period') === 'custom' && validIso(f) && validIso(t) && f <= t
  const range: Range = picked ? { from: fromIso(f), to: fromIso(t) } : latest
  const days = daysIn(range), prev = prevOf(range, days)
  const prevName = `${days === 1 ? 'day' : `${days} days`}`
  // Summaries are written once for each scoring run, so one exists only when the range is exactly a run's own window.
  const summary = periods.some((r) => +r.from === +range.from && +r.to === +range.to)
  const runs = [...periods].reverse().slice(0, 4)
  const sr = useSampleRun()
  if (isSample()) {
    // The sample page has two runs, one week in May and one in February, and no custom range.
    const rs = sampleRuns(), r = rs[sr] ?? rs[0], pv = rs[sr + 1] ?? prevOf(r, 7)
    return { cadence: cad, range: r, days: 7, latest: rs[0], end: rs[0].to, picked: true, periods: [...rs].reverse(), summary: true, runs: rs, label: fmtRange(r), prev: pv, prevLabel: `Previous 7 days (${fmtRange(pv)})`, set: (_?: Range) => undefined }
  }
  return {
    cadence: cad, range, days, latest, end, picked, periods, summary, runs,
    label: fmtRange(range), prev, prevLabel: `Previous ${prevName} (${fmtRange(prev)})`,
    /** Pick a range. Passing nothing goes back to the latest run's window. */
    set: (r?: Range) => set(r ? { period: 'custom', from: isoOf(r.from), to: isoOf(r.to), range: undefined } : { period: undefined, from: undefined, to: undefined, range: undefined }),
  }
}
