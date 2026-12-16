import { useEffect, useState } from 'react';
import { Pagination, Search, TextButton } from '@freshworks/dew-components';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/StateViews';
import { Segmented } from '../../../components/ui/Segmented';
import type { WorkerId } from '../../../lib/studio';
import { STATUS_LABEL, logsFor, type LogStatus } from './conversations';
import { workerById } from '../../../lib/studio';
import './logs.css';

/*
  A worker's Logs: one row per conversation, and only these columns: Time, Conversation ID, Requester, Status. The
  status is Resolved or Escalated; how a conversation ended in detail is said inside it. The whole row opens the conversation.
*/
/** Ten a page to begin with; the footer offers 25 and 50. */
export const LOGS_PAGE_SIZE = 10;

/** What an empty list says, for no logs at all and for a status with nothing in it. */
const EMPTY: Record<LogStatus, { title: string; body: string }> = {
  resolved: { title: 'No resolved conversations', body: 'Nothing has been resolved on its own yet. Escalated conversations are in the other tab.' },
  escalated: { title: 'No escalated conversations', body: 'Nothing needed a person. Everything it handled was resolved.' },
};

export function LogsTable({ worker, agentId }: { worker: WorkerId; agentId: string }) {
  const navigate = useNavigate();
  const all = logsFor(worker);
  const [filter, setFilter] = useState<'all' | LogStatus>('all');
  // Search by conversation ID or requester name. "#4831" and "4831" find the same one. The tab counts follow it.
  const [query, setQuery] = useState('');
  const needle = query.trim().replace(/^#/, '').toLowerCase();
  const found = needle ? all.filter((log) => log.id.toLowerCase().includes(needle) || log.requester.toLowerCase().includes(needle)) : all;
  const count = (status: LogStatus) => found.filter((log) => log.status === status).length;
  const matching = filter === 'all' ? found : found.filter((log) => log.status === filter);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(LOGS_PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(matching.length / perPage));
  // A new filter or page size starts again at the first page.
  useEffect(() => { setPage(1); }, [filter, perPage, needle]);
  const rows = matching.slice((Math.min(page, pages) - 1) * perPage, Math.min(page, pages) * perPage);
  const open = (id: string) => navigate(`/discover/agents/${agentId}/logs/${id}`);

  // Nothing has been handled yet: no tabs and no table, just what will appear here.
  if (!all.length) {
    return (
      <div className="lg-list">
        <EmptyState title="No conversations yet" body={`Once ${workerById(worker).name} starts handling requests, each conversation appears here with who asked, what it was about and how it ended.`} />
      </div>
    );
  }

  return (
    <div className="lg-list">
      <div className="lg-bar">
        <Segmented
          label="Filter by status"
          value={filter}
          onChange={(id) => setFilter(id as 'all' | LogStatus)}
          options={[
            { id: 'all', label: `All · ${found.length}` },
            { id: 'resolved', label: `Resolved · ${count('resolved')}` },
            { id: 'escalated', label: `Escalated · ${count('escalated')}` },
          ]}
        />
        <Search className="lg-search" aria-label="Search by Conversation ID / Requester" placeholder="Conversation ID / Requester" value={query} onValueChange={setQuery} />
      </div>
      {matching.length === 0 ? (
        needle ? (
          <EmptyState title={`No conversations match “${query.trim()}”`} body="Try a conversation ID or a requester name." action={<TextButton variant="secondary" type="button" onClick={() => setQuery('')}>Clear search</TextButton>} />
        ) : <EmptyState title={filter === 'all' ? 'No conversations yet' : EMPTY[filter].title} body={filter === 'all' ? 'Nothing to show.' : EMPTY[filter].body} action={<TextButton variant="secondary" type="button" onClick={() => setFilter('all')}>Show all conversations</TextButton>} />
      ) : (
        <div className="ui-card is-raised pad-none lg-table-wrap">
          <table className="lg-table">
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Conversation ID</th>
                <th scope="col">Requester</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((log) => (
                <tr key={log.id} onClick={() => open(log.id)}>
                  <td className="is-num">{log.date === 'Today' ? log.time : `${log.date}, ${log.time}`}</td>
                  <td><Link to={`/discover/agents/${agentId}/logs/${log.id}`} onClick={(event) => event.stopPropagation()}>#{log.id}</Link></td>
                  <td>{log.requester}</td>
                  <td><Badge tone={log.status === 'resolved' ? 'success' : 'info'}>{STATUS_LABEL[log.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {matching.length ? (
        <Pagination
          className="lg-pages"
          aria-label="Logs pages"
          totalPages={pages}
          currentPage={Math.min(page, pages)}
          onPageChange={setPage}
          showTotalCount
          totalItems={matching.length}
          totalCountLabel="conversations"
          showPerPageSelector
          perPage={perPage}
          perPageOptions={[10, 25, 50]}
          onPerPageChange={setPerPage}
        />
      ) : null}
    </div>
  );
}
