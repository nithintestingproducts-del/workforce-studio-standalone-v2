import { conciergeProfile } from './concierge';
import { curatorProfile } from './curator';
import type { WorkerProfile } from '../types';

export function profileFor(agentId: string): WorkerProfile | null {
  if (agentId === 'concierge') return conciergeProfile;
  if (agentId === 'curator') return curatorProfile;
  return null;
}
