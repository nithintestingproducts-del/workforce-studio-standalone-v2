import { useLocation } from 'react-router-dom';
import { LiveGate } from '../components/LiveGate';
import { SetupMonitor } from '../setup/SetupMonitor';
import { SetupServiceQuality } from '../setup/SetupServiceQuality';
import { PrototypeMonitorPage } from '../../../prototype';

/** Monitor and Service Quality (/monitor/performance): Setup shows each its own day-one view; Live shows the designer's Monitor (src/prototype). */
export default function MonitorPage() {
  const onServiceQuality = useLocation().pathname.startsWith('/discover/monitor/performance');
  return (
    <LiveGate
      title={onServiceQuality ? 'Service Quality' : 'Monitor'}
      setup={({ goLive }) => (onServiceQuality ? <SetupServiceQuality goLive={goLive} /> : <SetupMonitor goLive={goLive} />)}
    >
      <PrototypeMonitorPage />
    </LiveGate>
  );
}
