import { SetupOverview } from './SetupOverview';
import { useOverviewSetup } from './useOverviewSetup';

/** Container: loads the Setup Overview data and renders it. */
export function SetupOverviewPage() {
  return <SetupOverview setup={useOverviewSetup()} />;
}

export default SetupOverviewPage;
