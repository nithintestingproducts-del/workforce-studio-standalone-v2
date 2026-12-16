import type { ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { EmptyState } from '../../../components/ui/StateViews';
import { PageHeader } from '../../../components/ui/PageHeader';
import { useDiscoverMaybe } from '../DiscoverShell';
import { PRESET_MODE } from '../home/overview/mock';

/** What a data page says while the Studio is still in Setup: there is nothing to show yet, and the way to see it. */
export function SwitchToLive({ title, onSwitch }: { title: string; onSwitch: () => void }) {
  return (
    <div className="ui-page">
      <PageHeader title={title} />
      <EmptyState
        title="Switch to live to see the data"
        body={`${title} fills in once your workers are live and handling requests. Until then there is nothing to show.`}
        action={<TextButton variant="primary" type="button" onClick={onSwitch}>Switch to live</TextButton>}
      />
    </div>
  );
}

/**
 * Overview, Monitor, Improve and Value show their data only once the Studio is live. In Setup they show `setup` (their day-one view),
 * or else say so with one button that does what the demo card's Live does. Outside the shell (a test, a preview) it shows the page.
 */
export function LiveGate({ title, children, setup }: { title: string; children: ReactNode; setup?: (actions: { goLive: () => void }) => ReactNode }) {
  const shell = useDiscoverMaybe();
  if (!shell || shell.home.mode !== 'pre') return <>{children}</>;
  const goLive = () => {
    shell.home.setMode(PRESET_MODE.live);
    shell.dispatchOverview({ type: 'applyPreset', preset: 'live' });
  };
  return setup ? <>{setup({ goLive })}</> : <SwitchToLive title={title} onSwitch={goLive} />;
}
