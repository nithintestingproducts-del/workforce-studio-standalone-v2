import { useLocation } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Tabs } from '../../../components/ui/Tabs';
import LiveDashboard from './LiveDashboard';
import PerformanceTab from './performance/PerformanceTab';
import { monitorUrl } from './shared';
import './monitor.css';

/**
 * Monitor: the header with its Dashboard and Performance tabs, and whichever tab the address names.
 * `/discover/monitor/live` is the Dashboard; `/discover/monitor` is Performance.
 */
export default function MonitorDashboard() {
  const { pathname } = useLocation();
  const tab = pathname.startsWith(monitorUrl.dashboard) ? 'live' : 'overview';
  return (
    <div className="mon-page ui-page">
      <PageHeader
        title="Monitor"
        id="mon-title"
        actions={tab === 'live' ? <TextButton variant="secondary" size="mini" type="button" onClick={() => window.print()}><Icon name="Download" size="sm" />Download PDF</TextButton> : undefined}
      />
      <Tabs
        label="Monitor view"
        value={tab}
        items={[{ id: 'live', label: 'Dashboard', to: monitorUrl.dashboard }, { id: 'overview', label: 'Performance', to: monitorUrl.performance }]}
      />
      {tab === 'live' ? <LiveDashboard /> : <PerformanceTab />}
    </div>
  );
}
