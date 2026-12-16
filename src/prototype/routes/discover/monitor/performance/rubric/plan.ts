import { useStored } from '../state/app'
import type { PlanId } from './qa'

/** The plan being shown. Pro and Enterprise differ in what the data scope allows; the switch is a preview control, not a setting. */
export function usePlan(): [PlanId, (p: PlanId) => void] {
  const [plan, setPlan] = useStored<PlanId>('plan.v1', 'enterprise')
  return [plan === 'pro' ? 'pro' : 'enterprise', setPlan]
}
