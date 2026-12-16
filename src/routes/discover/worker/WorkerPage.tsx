import { useRef, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { PAGE_LABEL, PAGE_SUB, type WorkerPageId } from '../../../lib/studio';
import { Icon, TextButton, type IconName } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui/Badge';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { Page, PageHeader } from '../../../components/ui/PageHeader';
import { Tabs, type TabItem } from '../../../components/ui/Tabs';
import { useDiscover } from '../DiscoverShell';
import { freddyAi, logoSlack, logoTeams, type RosterAgent } from '../data';

const CHANNELS: Record<string, { label: string; icon?: string; dew?: IconName }> = {
  portal: { label: 'Portal', dew: 'Portal' },
  email: { label: 'Email', dew: 'Email' },
  slack: { label: 'Slack', icon: logoSlack },
  teams: { label: 'MS Teams', icon: logoTeams },
};

/** A worker's avatar in its sunken tile. */
export function WorkerMark({ agent }: { agent: RosterAgent }) {
  return (
    <span className="ui-mark">
      <WorkerAvatar worker={agent.id} size="xl" />
    </span>
  );
}

/** The "Ask AI" button every worker header carries. */
export function AskAiButton() {
  const { openAssistant } = useDiscover();
  return (
    <TextButton variant="secondary" type="button" onClick={() => openAssistant()}>
      <img src={freddyAi} alt="" width={16} height={16} />
      Ask AI
    </TextButton>
  );
}

/** Channel chips. Passing no channels shows an honest "No channel yet". */
export function ChannelChips({ ids }: { ids: string[] }) {
  if (!ids.length) return <Badge variant="dashed">No channel yet</Badge>;
  return (
    <>
      {ids.map((id) => {
        const meta = CHANNELS[id] ?? { label: id };
        return (
          <Badge key={id} variant="outline">
            {meta.dew ? (
              <Icon name={meta.dew} size="sm" color="var(--color-icon-primary)" />
            ) : meta.icon ? (
              <img className="ui-chip-logo" src={meta.icon} alt="" />
            ) : null}
            {meta.label}
          </Badge>
        );
      })}
    </>
  );
}

/*
  The one worker page: mark, name, subtitle, channels and status, actions,
  tab bar, and a content area that eases in when the tab changes.

  Resolver, Concierge and Curator all render through this, so they share the
  same header, tab styling and spacing instead of two parallel implementations.
*/
export default function WorkerPage({
  mark,
  miniMark,
  name,
  subtitle,
  channels,
  hideChannels,
  status,
  actions,
  tabs,
  tab,
  tabsLabel,
  pageKey,
  hideHeader,
  children,
  overlays,
}: {
  mark: ReactNode;
  /** The same worker's avatar at small size, for the sticky tab bar. */
  miniMark?: ReactNode;
  name: string;
  subtitle: string;
  channels: string[];
  /** Workers with no channels at all (Knowledge Curator) show no channel badges, not even "No channel yet". */
  hideChannels?: boolean;
  status: ReactNode;
  actions: ReactNode;
  /** Worker pages have no tab bar (SPEC §2); only pages that need views inside one page pass these. */
  tabs?: TabItem[];
  tab?: string;
  tabsLabel?: string;
  /** Keys the page's entrance. Defaults to `tab`. */
  pageKey?: string;
  /** The setup Overview brings its own header (ring, role, name), so the shared one steps aside. */
  hideHeader?: boolean;
  children: ReactNode;
  /** Toasts, sheets and dialogs that belong to the page. */
  overlays?: ReactNode;
}) {
  // Moving to a later tab slides content in from the right; an earlier one from the left.
  const order = tabs?.map((item) => item.id) ?? [];
  const index = Math.max(0, order.indexOf(tab ?? ''));
  const previous = useRef(index);
  const direction = index >= previous.current ? 1 : -1;
  previous.current = index;

  const { jobNumber } = useParams();
  const [query] = useSearchParams();
  const key = (pageKey ?? tab ?? '') as WorkerPageId;
  // A fix opened on the Overview has the page to itself: no page title, no description, only Back to Overview and the fix.
  const focused = (key === 'overview' || key === 'improve') && query.has('insight');
  // Every worker page opens with its own name and a line about it; one job inside Jobs has its own title.
  const lede = key in PAGE_SUB ? PAGE_SUB[key](name) : '';
  const head = !jobNumber && !focused && key in PAGE_SUB ? { title: PAGE_LABEL[key], lede } : null;

  return (
    <Page
      header={
        head ? <PageHeader title={head.title} lede={head.lede} actions={actions} /> : hideHeader || focused ? undefined : (
        <PageHeader
          mark={mark}
          title={name}
          lede={subtitle}
          meta={
            <>
              {status}
              {hideChannels ? null : (
                <>
                  <span className="ui-meta-sep" aria-hidden="true" />
                  <ChannelChips ids={channels} />
                </>
              )}
            </>
          }
          actions={actions}
        />
        )
      }
      tabs={tabs ? <Tabs items={tabs} value={tab ?? ''} label={tabsLabel ?? 'Sections'} /> : undefined}
      stickyLead={
        miniMark && !hideHeader && !head && !focused ? (
          <>
            <span className="ui-mini">
              {miniMark}
              <b>{name}</b>
              {status}
              {hideChannels ? null : (
                <>
                  <span className="ui-meta-sep" aria-hidden="true" />
                  <ChannelChips ids={channels} />
                </>
              )}
            </span>
            <span className="ui-mini-actions">{actions}</span>
          </>
        ) : null
      }
    >
      <div key={tab ?? pageKey} className="m-panel" style={{ ['--m-dir' as string]: direction }}>
        {children}
      </div>
      {overlays}
    </Page>
  );
}
