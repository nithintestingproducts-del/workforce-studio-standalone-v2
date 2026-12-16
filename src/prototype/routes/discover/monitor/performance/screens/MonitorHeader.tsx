import { Link, useLocation } from 'react-router-dom'
import { can } from '../lib/permissions'
import { MON, PERF } from '../lib/paths'
import { usePersona } from '../state/app'
import { PERFORMANCE_NAV, VALUE_LANDING } from '../../../../../../routes/discover/landing'
import './head.css'

const LIVE = `${MON}/live`

/**
 * Monitor's header, one row: title, then the Dashboard and Performance tabs. Dashboard (route `/live`)
 * is first because it is the landing page. Nothing sits on the right: the page is meant to be left on a screen, so there is no
 * Download PDF and no freshness note (the range bar already says Live).
 */
export function MonitorHeader({ lede }: { lede?: string }) {
  const { persona } = usePersona()
  const { pathname } = useLocation()
  const tabs = [
    { id: 'live', to: LIVE, label: 'Dashboard', show: can(persona, 'tab', 'live') },
    // Without score access Performance is just the Rubric builder, so it still gets the tab.
    { id: 'overview', to: PERF, label: VALUE_LANDING ? 'Quality' : 'Performance', show: can(persona, 'tab', 'overview') || can(persona, 'tab', 'rubrics') },
  ].filter((t) => t.show)
  const on = pathname.startsWith(LIVE) ? 'live' : 'overview'
  // With Performance in the left nav, Monitor is the live view alone and every other page under it is Performance. Neither needs tabs.
  if (PERFORMANCE_NAV) {
    return (
      <header className="mh">
        <div className="mh-row">
          <h1 id="mon-title" className="mh-title">{on === 'live' ? 'Monitor' : 'Service quality'}</h1>
        </div>
        {lede ? <p className="mh-lede">{lede}</p> : null}
      </header>
    )
  }
  const tabNav = tabs.length > 1 ? (
    <nav className="mh-tabs" aria-label="Monitor view">
      {tabs.map((t) => (
        <Link key={t.id} to={t.to} aria-current={on === t.id ? 'page' : undefined}>{t.label}</Link>
      ))}
    </nav>
  ) : null
  return (
    <header className="mh">
      <div className="mh-row">
        <h1 id="mon-title" className="mh-title">Monitor</h1>
        {tabNav}
      </div>
      {lede ? <p className="mh-lede">{lede}</p> : null}
    </header>
  )
}
