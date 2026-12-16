import { useParams } from 'react-router-dom';
import { LogsTable } from '../../logs/LogsTable';

/*
  Employee Concierge's Logs: the shared conversation list (logs/LogsTable). Every row opens the conversation under
  /discover/agents/${agentId}/logs/, so the Concierge's sidebar stays and Logs stays selected.
*/
export default function LogsTab() {
  const { agentId = 'concierge' } = useParams<{ agentId: string }>();
  return <LogsTable worker="wc" agentId={agentId} />;
}
