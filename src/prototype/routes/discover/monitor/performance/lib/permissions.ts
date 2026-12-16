import { MON } from './paths'
// The ONE place permission logic lives: can(persona, action, resource).
import type { PersonaId, RecordType } from '../data/types'

export type Action = 'tab' | 'view_scores' | 'configure_rubric' | 'receive_digest' | 'manage_access' | 'view_usage' | 'governance' | 'act_live' | 'pause_worker'
export type Scope = 'function' | 'groups' | 'all' | 'none'
export type ConfigMode = 'none' | 'own workers' | 'co-set' | 'per edit rights'

export const SUPERVISOR_GROUPS = ['Service Desk', 'Endpoint']
export const MANAGER_FUNCTION = 'IT Support'
export const AGENT_ID = 'a-priya'

export const SCOPE: Record<PersonaId, Scope> = { manager: 'function', supervisor: 'groups', director: 'all', exec: 'none', admin: 'none', agent: 'none' }
export const CONFIG: Record<PersonaId, ConfigMode> = { manager: 'own workers', supervisor: 'none', director: 'co-set', exec: 'none', admin: 'per edit rights', agent: 'none' }

const TABS: Record<PersonaId, string[]> = {
  manager: ['overview', 'live', 'rubrics', 'baseline', 'delivery'],
  supervisor: ['overview', 'live', 'delivery'],
  director: ['overview', 'live', 'rubrics', 'baseline', 'delivery', 'usage'],
  admin: ['live', 'rubrics', 'baseline', 'delivery', 'access', 'usage'],
  exec: ['digest'],
  agent: ['ticket'],
}

export function scopeLabel(p: PersonaId) {
  return p === 'manager' ? `Scope: your function (${MANAGER_FUNCTION}) and the Knowledge Curator` : p === 'supervisor' ? `Scope: your groups (${SUPERVISOR_GROUPS.join(', ')})` : p === 'director' ? 'Scope: all Workers' : 'Scope: none'
}
// Live is Monitor's landing page; exec and agent have no Live, so they land on their Performance view.
export const DEFAULT_LANDING: Record<PersonaId, string> = { manager: `${MON}/live`, supervisor: `${MON}/live`, director: `${MON}/live`, admin: `${MON}/live`, exec: MON, agent: MON }

export function can(p: PersonaId, action: Action, resource?: string): boolean {
  switch (action) {
    case 'tab': return TABS[p].includes(resource ?? '')
    case 'view_scores': return SCOPE[p] !== 'none' || p === 'exec' || p === 'agent'
    case 'configure_rubric': {
      if (CONFIG[p] === 'none') return false
      // managers review the Knowledge Curator but only edit rubrics for their own Workers, so knowledge is view-only
      if (p === 'manager') return (resource as RecordType | undefined) !== 'knowledge'
      return true
    }
    case 'receive_digest': return p !== 'agent' && p !== 'admin'
    case 'manage_access': return p === 'admin'
    case 'view_usage': return p === 'admin' || p === 'director'
    // Live: taking over, approving and reviewing items as they happen; pausing a Worker stops it for real requesters.
    case 'act_live': return p === 'supervisor' || p === 'manager' || p === 'admin'
    case 'pause_worker': return p === 'manager' || p === 'admin'
    case 'governance': return false // Phase 3: kill switch / autonomy limits. Hook exists, nobody has it yet.
  }
}

export function whoToAsk(resource: string): string {
  switch (resource) {
    case 'rubrics': return 'Ask your functional manager or a Director to edit rubrics.'
    case 'access': return 'Ask a Worker builder / admin (Ravi Menon) to grant access.'
    case 'usage': return 'Usage and health is shared with Directors and admins. Ask Sam Ortiz.'
    default: return 'Ask the Worker builder / admin (Ravi Menon) for access.'
  }
}
