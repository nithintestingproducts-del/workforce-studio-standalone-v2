import { Link, Navigate, useParams } from 'react-router-dom';
import { getConversation } from '../trace/data';
import { TraceTimeline } from '../trace/TraceParts';
import { getLog } from '../logs/conversations';
import { ConversationLogView } from '../logs/ConversationLogView';
import { ConversationChatView } from '../logs/ConversationChatView';
import { useLogView } from '../logs/logView';

/*
  A log opened from a worker's Logs (or from a link elsewhere). Conversations read as a back-and-forth (ConversationLogView).
  The few older traces that are not conversations (Knowledge Curator's article runs) keep their timeline, with no summary or
  root cause beside it.
*/
export default function ConversationTracePage() {
  const { conversationId = '', agentId } = useParams<{ conversationId: string; agentId?: string }>();
  // Opened from a worker's Logs, the log belongs to that worker: Logs goes back to its own list.
  const logsPath = agentId ? `/discover/agents/${agentId}/logs` : '/discover/agents/concierge/logs';

  // Two ways to read the same conversation, picked from the demo card: the timeline (the default) or the chat.
  const [view] = useLogView();
  const log = getLog(conversationId);
  if (log) return view === 'chat' ? <ConversationChatView log={log} logsPath={logsPath} /> : <ConversationLogView log={log} logsPath={logsPath} />;

  const conversation = getConversation(conversationId);
  if (!conversation) return <Navigate to={logsPath} replace />;
  return (
    <div className="dsc-trace">
      <nav className="dsc-trace-crumb" aria-label="Breadcrumb">
        <Link to={agentId ? logsPath : conversation.logsBackTo}>Logs</Link>
        <span aria-hidden="true">›</span>
        <span>{conversation.title}</span>
      </nav>
      <div className="dsc-trace-layout is-single">
        <TraceTimeline conversation={conversation} />
      </div>
    </div>
  );
}
