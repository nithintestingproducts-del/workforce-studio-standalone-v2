import { useParams } from 'react-router-dom';
import { EmptyState } from '../../../components/ui/StateViews';
import type { WorkerPage } from './data';
import { LogsTable } from '../logs/LogsTable';

/*
  Ticket Resolver's Logs: the shared conversation list (logs/LogsTable), with Time, Conversation ID, Title, Requester and Status.
  Each row opens the conversation under /discover/agents/${agentId}/logs/, so the worker's sidebar stays.
*/
export default function WorkerLogs({ page }: { page: WorkerPage }) {
  const { agentId = 'resolver' } = useParams<{ agentId: string }>();
  if (page.logs.empty) return <EmptyState title="No logs yet" body={page.logs.empty} />;
  return <LogsTable worker="tr" agentId={agentId} />;
}
