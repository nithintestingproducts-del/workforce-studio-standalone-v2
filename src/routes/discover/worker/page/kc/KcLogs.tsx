import { useEffect, useRef, useState } from 'react';
import { Card, Search, TextButton } from '@freshworks/dew-components';
import { EmptyState } from '../../../../../components/ui/StateViews';
import { KcLedgerTable } from './KcLedgerTable';
import { KcLogFilters, type KcLogFilterState } from './KcLogFilters';
import { useKc } from './useKc';
import './kc.css';
import './kc-ops.css';

const PAGE = 25;

const ALL: KcLogFilterState = { job: 'all', status: 'all' };

export function KcLogs({ initialFilter = ALL }: { initialFilter?: KcLogFilterState } = {}) {
  const { kc, state } = useKc();
  const [filter, setFilter] = useState<KcLogFilterState>(initialFilter);
  const [limit, setLimit] = useState(PAGE);
  const countRef = useRef<HTMLParagraphElement>(null);
  const [focusCount, setFocusCount] = useState(false);

  // Search the article, the job, who approved it and the detail line.
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const byStatus = kc.ledgerFilters.apply(filter);
  const rows = needle
    ? byStatus.filter((row) => [row.article, row.jobLabel, row.approvedByLabel, row.detail, row.statusLabel].some((field) => field?.toLowerCase().includes(needle)))
    : byStatus;
  const shown = rows.slice(0, limit);
  const total = kc.ledger.length;
  const filtered = filter.status !== 'all' || Boolean(needle);
  const remaining = rows.length - shown.length;

  useEffect(() => {
    if (focusCount && remaining === 0) { countRef.current?.focus(); setFocusCount(false); }
  }, [focusCount, remaining]);

  const change = (next: KcLogFilterState) => { setFilter(next); setLimit(PAGE); };
  const search = (next: string) => { setQuery(next); setLimit(PAGE); };
  const countText = filtered ? `Showing ${shown.length} of ${rows.length} matching, ${total} in total` : `Showing ${shown.length} of ${total}`;

  // Before it is live there is nothing to log, so the page says so in one line and shows nothing else.
  if (state.stage === 'setup') {
    return (
      <section className="kc">
        <EmptyState compact title="Logs will show up once you're live." />
      </section>
    );
  }

  return (
    <section className="kc">
      <div className="kco-toolbar">
        <KcLogFilters statuses={kc.ledgerFilters.statuses} value={filter} onChange={change} />
        <Search className="kco-search" aria-label="Search by article, job or approver" placeholder="Search logs" value={query} onValueChange={search} />
      </div>
      <p className="kco-count" aria-live="polite" ref={countRef} tabIndex={-1}>{countText}</p>
      <Card variant="elevated" padding="none" className="dew-static is-elevated">
        {rows.length === 0 ? (
          <EmptyState
            title={needle ? `No insights match “${query.trim()}”` : 'No insights match these filters'}
            body={needle ? 'Try an article name, a job or who approved it.' : 'Try a different type or status, or clear the filters to see all insights.'}
            action={<TextButton variant="secondary" size="default" type="button" onClick={() => { setQuery(''); change(ALL); }}>{needle ? 'Clear search' : 'Clear filters'}</TextButton>}
          />
        ) : (
          <>
            <KcLedgerTable rows={shown} />
            {remaining > 0 ? (
              <div className="kco-more">
                <TextButton variant="secondary" size="default" type="button" onClick={() => { setLimit(limit + PAGE); setFocusCount(true); }}>
                  Show {Math.min(PAGE, remaining)} more
                </TextButton>
              </div>
            ) : null}
          </>
        )}
      </Card>
    </section>
  );
}
