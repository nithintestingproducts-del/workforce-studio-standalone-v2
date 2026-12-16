import { ButtonTabs } from '@freshworks/dew-components';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/StateViews';
import { LiveGate } from '../components/LiveGate';
import OverviewLive from '../overview-ai/OverviewLive';
import './analyse.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'Apps' },
  { id: 'ai-insights', label: 'AI Insights', icon: 'Ai' },
  { id: 'analytics', label: 'Analytics', icon: 'Chart1' },
] as const;

/**
 * Reports and Insights, opened from its item in the Freshservice rail. Overview is the designer's AI overview (greeting, ask box, summary, what needs attention, this week by Digit Worker); AI Insights and Analytics are not part of the prototype yet.
 */
export default function AnalysePage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab');
  const tab = TABS.some((item) => item.id === asked) ? (asked as string) : 'overview';
  const choose = (id: string) => setParams(id === 'overview' ? {} : { tab: id }, { replace: true });

  return (
    <div className="an-page">
      <div className="an-tabs">
        <ButtonTabs value={tab} onValueChange={choose}>
          <ButtonTabs.List aria-label="Reports and Insights">
            {TABS.map((item) => <ButtonTabs.Trigger key={item.id} value={item.id} prefixIcon={item.icon}>{item.label}</ButtonTabs.Trigger>)}
          </ButtonTabs.List>
        </ButtonTabs>
      </div>
      {tab === 'overview' ? (
        <LiveGate title="Overview"><OverviewLive /></LiveGate>
      ) : (
        <div className="an-empty">
          <EmptyState title={tab === 'ai-insights' ? 'AI Insights' : 'Analytics'} body="This tab is not part of the prototype yet." />
        </div>
      )}
    </div>
  );
}
