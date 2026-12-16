/* Conversations live on the Overview now (/discover/analyse?chat=<id>). Old /discover/ask links land there. */
import { Navigate, useParams } from 'react-router-dom';

export default function AskChatPage() {
  const { chatId } = useParams();
  return <Navigate to={chatId ? `/discover/analyse?chat=${encodeURIComponent(chatId)}` : '/discover/analyse'} replace />;
}
