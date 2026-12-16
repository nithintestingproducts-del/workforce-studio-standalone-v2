import { StickyFooter } from '../../../components/ui/StickyFooter';
import { useRef, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HorizontalTabs, TextButton } from '@freshworks/dew-components';
import {
  dispatchStudio, SETTINGS_TAB_LABEL, settingsDirty, settingsTabFromQuery, settingsTabs, useStudio,
  type SettingsTab, type StudioAction, type WorkerId,
} from '../../../lib/studio';
import { useNote } from '../rollout/useNote';
import { ApprovalsTab } from './ApprovalsTab';
import { BehaviourTab } from './BehaviourTab';
import { BrandingTab } from './BrandingTab';
import { CorePanel } from './CorePanel';
import { ArchitectPanel } from './ArchitectPanel';
import { CuratorPanel } from './CuratorPanel';
import { HandoverTab } from './HandoverTab';
import { AboutTab, ConversationsTab } from './OtherTabs';
import type { Patch, TabProps } from './types';
import './settings.css';

const TAB: Record<SettingsTab, (props: TabProps) => ReactNode> = {
  branding: BrandingTab, handover: HandoverTab, approvals: ApprovalsTab, behaviour: BehaviourTab, conversations: ConversationsTab, about: AboutTab,
};

/**
 * One worker's settings: handover, approvals, behaviour and profile, in tabs.
 * Edits go to a draft that lives in the Studio store, so leaving a tab (or the page) keeps them.
 * The save bar shows while the draft differs from what was saved.
 */
export function SettingsPage({ worker }: { worker: WorkerId }) {
  const studio = useStudio();
  const [params, setParams] = useSearchParams();
  const { note, toast } = useNote();
  const root = useRef<HTMLDivElement>(null);

  const tabs = settingsTabs(worker);
  // The three working workers have no tabs: their four settings all fit on one page.
  const tab = settingsTabFromQuery(worker, params.get('tab')) ?? tabs[0];
  const draft = studio.settingsDraft[worker];
  const dirty = settingsDirty(studio, worker);

  const patch: Patch = (change) => dispatchStudio({ type: 'settingsDraft', worker, patch: change } as StudioAction);
  const Body = tab ? TAB[tab] : worker === 'kc' ? CuratorPanel : worker === 'aa' ? ArchitectPanel : CorePanel;

  // The bar unmounts when it is done, so keyboard focus goes back to the tab that was open.
  // Without tabs there is nothing to go back to, so focus lands on the page itself.
  const settle = () => window.requestAnimationFrame(() => (root.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? root.current)?.focus());
  const save = () => {
    dispatchStudio({ type: 'settingsSave', worker });
    note('Settings saved');
    settle();
  };
  const discard = () => {
    dispatchStudio({ type: 'settingsDiscard', worker });
    settle();
  };

  return (
    <div className="st" ref={root} tabIndex={-1}>
      {tab ? (
        <HorizontalTabs value={tab} onValueChange={(id) => setParams({ tab: id }, { replace: true })}>
          <HorizontalTabs.List aria-label="Settings sections">
            {tabs.map((id) => <HorizontalTabs.Trigger key={id} value={id}>{SETTINGS_TAB_LABEL[id]}</HorizontalTabs.Trigger>)}
          </HorizontalTabs.List>
          <HorizontalTabs.Content value={tab}>
            <Body worker={worker} settings={draft} patch={patch} />
          </HorizontalTabs.Content>
        </HorizontalTabs>
      ) : (
        <Body worker={worker} settings={draft} patch={patch} />
      )}
      {dirty ? (
        <StickyFooter label="Save changes" note={<><i aria-hidden="true" />Unsaved changes</>}>
          <TextButton variant="primary" type="button" onClick={save}>Save</TextButton>
          <TextButton variant="secondary" type="button" onClick={discard}>Discard</TextButton>
        </StickyFooter>
      ) : null}
      {toast}
    </div>
  );
}
