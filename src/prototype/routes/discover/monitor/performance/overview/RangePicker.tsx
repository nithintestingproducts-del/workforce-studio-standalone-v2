import { isSample, setSampleRun } from './sample'
import { useState } from 'react'
import { Popover } from '@freshworks/dew-components'
import { CalendarGrid } from '@freshworks/dew-components/lib/components/DateTimePicker/Calendar/CalendarGrid.js'
import { HISTORY_DAYS, addDays, fmtRange, usePerfPeriod } from './periods'

type R = { from: Date | undefined; to?: Date }
const same = (a?: Date, b?: Date) => !!a && !!b && +a === +b
const RUN_NAME = ['Last run', 'Previous run']
const runName = (i: number) => RUN_NAME[i] ?? `${i} runs ago`
const DOC = (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Has a summary"><path d="M4 2h5l3 3v9H4z" /><path d="M9 2v3h3M6 8h4M6 11h4" /></svg>
)

/**
 * The date range for the whole page. One dropdown: the scoring runs on the left, a calendar for a custom range on the right, and the note about
 * resolved tickets along the bottom. A summary is written once for each run, so a run has one and a custom range does not; a custom range gets a small "No summary" tag beside the control.
 * The calendar is Dew's own, so it looks and moves like the other date pickers.
 */
export function RangePicker() {
  const per = usePerfPeriod()
  const min = addDays(per.end, -HISTORY_DAYS + 1)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => new Date(per.range.to.getFullYear(), per.range.to.getMonth(), 1))
  // While a range is half picked the calendar shows only its start; the page keeps the last full range until the end is chosen.
  const [pending, setPending] = useState<Date | null>(null)
  const idx = per.runs.findIndex((r) => +r.from === +per.range.from && +r.to === +per.range.to)
  // The sample page shows placeholders in the selector: Date 1 to Date 2.
  const label = idx > -1 ? `${runName(idx)} (${fmtRange(per.range)})` : per.summary ? fmtRange(per.range) : `Custom range (${fmtRange(per.range)})`
  const selected: R = pending ? { from: pending } : { from: per.range.from, to: per.range.to }
  const choose = (r: R | undefined) => {
    if (!r?.from) return
    // Dew hands over the range, not the day clicked. The day is the end that moved.
    const was = selected
    const day = was.from && !same(r.from, was.from) ? r.from : (r.to ?? r.from)
    if (!pending) { setPending(day); return }
    const [a, b] = day < pending ? [day, pending] : [pending, day]
    setPending(null)
    per.set({ from: a, to: b })
    setOpen(false)
  }
  return (
    <span className="po-rangewrap">
      {/* Dew turns its own click-to-open off when `open` is controlled, so the trigger toggles it. */}
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setPending(null) }} placement="bottom-start" showArrow={false} mainAxisDistance={6}>
        <Popover.Trigger asChild>
          <button type="button" className="po-rtrig" aria-label="Date range" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.6" rx="2" /><path d="M2 6.6h12M5.4 1.8v2.6M10.6 1.8v2.6" /></svg>
            <span className="num">{label}</span>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
          </button>
        </Popover.Trigger>
        <Popover.Content showArrow={false}>
          <div className="proto"><div className="pf"><div className="po-dd" role="dialog" aria-label="Date range">
            <div className="po-dd-body">
              <div className="po-dd-runs" role="group" aria-label="Scoring runs">
                <span className="po-dd-h">Scoring runs</span>
                {per.runs.map((r, i) => {
                  const on = i === idx
                  return (
                    <button key={+r.from} type="button" aria-pressed={on} className={`po-dd-run${on ? ' is-on' : ''}`} onClick={() => { if (isSample()) setSampleRun(i); else per.set(i === 0 ? undefined : r); setPending(null); setOpen(false) }}>
                      <span><b>{runName(i)}</b><small className="num">{fmtRange(r)}</small></span>
                      <span className="po-dd-doc">{DOC}</span>
                    </button>
                  )
                })}
              </div>
              <div className={`po-dd-cal${isSample() ? ' is-off' : ''}`} aria-disabled={isSample() || undefined}>
                <span className="po-dd-h">Custom range{isSample() ? ' (not in the sample)' : ''}</span>
                <CalendarGrid mode="range" selected={selected} onSelect={choose} month={month} onMonthChange={setMonth} minDate={min} maxDate={per.end} weekStartsOn={0} />
              </div>
            </div>
            <p className="po-dd-note">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 7.2V11M8 5v.01" /></svg>
              <span>Only tickets <b>resolved</b> in this date range are scored. A ticket counts on the day it was resolved, not the day it was created.</span>
            </p>
          </div></div></div>
        </Popover.Content>
      </Popover>
      {per.summary ? null : <span className="po-sumtag is-no">No summary</span>}
    </span>
  )
}
