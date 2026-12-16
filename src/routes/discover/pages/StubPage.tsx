import { useMemo } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/StateViews';
import { PageHeader } from '../../../components/ui/PageHeader';
import { libraryNav, primaryNav, setupNav } from '../data';

const titles: Record<string, string> = Object.fromEntries(
  [...primaryNav, ...libraryNav, ...setupNav].map((item) => [item.to, item.label]),
);

/** Where each of these things lives today, and the next step. */
const WHERE: Record<string, { title: string; body: string; to: string; cta: string }> = {
  '/discover/knowledge': {
    title: 'Knowledge is set per worker',
    body: 'Choose which collections a worker can read from its Knowledge page.',
    to: '/discover/agents/concierge/knowledge',
    cta: 'Open Concierge knowledge',
  },
  '/discover/sops': {
    title: 'SOPs live in each worker’s Settings',
    body: 'Switch the steps a worker follows on or off from its Settings page.',
    to: '/discover/agents/concierge/settings',
    cta: 'Open Concierge settings',
  },
  '/discover/apps': {
    title: 'Apps are connected from Connectors',
    body: 'Choose the apps once on the Connectors page. Every worker that needs one uses it.',
    to: '/discover/agents/concierge/settings',
    cta: 'Open Concierge settings',
  },
};

export function AgentIndexRedirect() {
  const { agentId } = useParams();
  return <Navigate to={`/discover/agents/${agentId ?? 'resolver'}/overview`} replace />;
}

export default function StubPage({ title }: { title?: string }) {
  const location = useLocation();
  const resolved = useMemo(() => title ?? titles[location.pathname] ?? 'Page', [location.pathname, title]);
  const where = WHERE[location.pathname];

  return (
    <div className="ui-page">
      <PageHeader title={resolved} />
      <EmptyState
        title={where?.title ?? `${resolved} is not set up yet`}
        body={where?.body ?? 'Nothing to configure here yet. Head back to Home to see what needs attention.'}
        action={
          <Link to={where?.to ?? '/discover/overview'} className="dsc-worker-start-btn">
            {where?.cta ?? 'Back to Home'}
          </Link>
        }
      />
    </div>
  );
}
