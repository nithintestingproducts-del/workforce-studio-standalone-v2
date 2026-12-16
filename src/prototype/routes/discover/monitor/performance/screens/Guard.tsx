import type { ReactNode } from 'react'
import { can } from '../lib/permissions'
import { usePersona } from '../state/app'
import { NoAccess } from '../ui/kit'

/** A screen only renders when the persona may see its tab; otherwise a friendly no-access state. */
export function Guard({ tab, children }: { tab: string; children: ReactNode }) {
  const { persona } = usePersona()
  return can(persona, 'tab', tab) ? <>{children}</> : <NoAccess resource={tab} />
}
