import type { ReactNode } from 'react';
import { useDiscoverMaybe } from '../DiscoverShell';
import { useStudio, workerLive } from '../../../lib/studio';
import { PrototypeImprovePage } from '../../../prototype';
import { SetupImprove } from '../setup/SetupImprove';

/**
 * Improve and its insights show only once Automation Architect is deployed: they are what it recommends. Until then, in Setup, they say
 * what to finish, as Value and Monitor do. Outside the shell (a test, a preview) the page itself shows.
 */
export function ImproveGate({ children }: { children: ReactNode }) {
  const shell = useDiscoverMaybe();
  const state = useStudio();
  if (!shell || workerLive(state, 'aa')) return <>{children}</>;
  return <SetupImprove />;
}

export default function ImprovePage() {
  return (
    <ImproveGate>
      <PrototypeImprovePage />
    </ImproveGate>
  );
}
