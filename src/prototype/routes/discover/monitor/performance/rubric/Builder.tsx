import { Link, useSearchParams } from 'react-router-dom'
import { can } from '../lib/permissions'
import { MON, PERF } from '../lib/paths'
import { usePersona } from '../state/app'
import { RWORKERS, rworker } from './workers'
import { QaBuilder } from './QaBuilder'
import './rb.css'

/** The rubric builder: categories of weighted rubrics with meet and fail criteria, for Tickets and Knowledge,
 *  the tickets they run on, and a preview on a past ticket before saving. */
export function Builder({ embedded = false }: { embedded?: boolean }) {
  const { persona } = usePersona()
  // ?back=worker&worker=tr came from that worker's Performance page
  const [sp] = useSearchParams()
  const w = rworker(sp.get('worker')) ?? RWORKERS[0], back = sp.get('back') === 'worker' && w.actor !== 'hu'
  return (
    <div className="po-page rb-page">
      {embedded ? null : (
        <header className="rb-head">
          <Link className="rb-back" to={back ? `${MON}/worker/${w.actor}` : PERF} aria-label={`Back to ${back ? w.name : 'Performance'}`}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>Back</Link>
        </header>
      )}
      <QaBuilder canEdit={(a) => can(persona, 'configure_rubric', a === 'knowledge' ? 'knowledge' : 'incident')} />
    </div>
  )
}
