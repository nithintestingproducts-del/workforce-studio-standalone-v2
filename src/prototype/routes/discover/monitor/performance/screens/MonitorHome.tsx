import { Navigate } from 'react-router-dom'
import { can } from '../lib/permissions'
import { MON } from '../lib/paths'
import { usePersona } from '../state/app'
import { Briefing } from './Briefing'

/** Where /discover/monitor lands: the Dashboard for anyone who can see it, otherwise their Performance view. */
export function MonitorHome() {
  const { persona } = usePersona()
  return can(persona, 'tab', 'live') ? <Navigate to={`${MON}/live`} replace /> : <Briefing />
}
