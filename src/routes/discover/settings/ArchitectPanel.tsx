import { NotifySections } from './NotifySections';
import type { TabProps } from './types';

/*
  Automation Architect's settings, for now: who is told when a recommendation is waiting, and where. It reads your tickets every
  week and only recommends; it never changes anything, so there is nothing to set about how far it goes. Higher levels of autonomy,
  the modules it can cover and a cost budget to run it come later. Built from the same two questions as Knowledge Curator.
*/
export function ArchitectPanel({ settings, patch }: TabProps) {
  if (settings.worker !== 'aa') return null;
  return (
    <div className="st-tabpanel">
      <NotifySections notify={settings.notify} patch={patch} />
    </div>
  );
}
