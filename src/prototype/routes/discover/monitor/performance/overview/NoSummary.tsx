import { Icon, TextButton } from '@freshworks/dew-components'
import { fmtRange, usePerfPeriod } from './periods'

/** What the summary slot says when the date range is not one scoring run. Summaries are written once per run, so a custom range has none, and the card says which ranges do. */
export function NoSummary({ compact = false }: { compact?: boolean }) {
  const per = usePerfPeriod()
  if (compact) {
    return <p className="po-nosum is-compact" role="status"><Icon name="CircleInfo" size="sm" color="currentColor" />No summary for this date range.</p>
  }
  return (
    <section className="po-nosum" role="status" aria-label="No summary for this date range">
      <span className="po-nosum-ic" aria-hidden="true"><Icon name="CircleInfo" size="md" color="currentColor" /></span>
      <div className="po-nosum-body">
        <h4>No summary for this date range</h4>
        <p>Summaries are written once for each scoring run, so they cover a whole run only. {fmtRange(per.range)} is not one run. The latest summary covers {fmtRange(per.latest)}.</p>
      </div>
      <TextButton variant="secondary" type="button" onClick={() => per.set()}>Show the latest run</TextButton>
    </section>
  )
}
