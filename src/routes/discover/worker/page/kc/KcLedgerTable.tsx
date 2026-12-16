import { Badge, type Tone } from '../../../../../components/ui/Badge';
import type { KcLedgerRowView, KcStatus } from '../kcTypes';
import './kc-ops.css';

export const STATUS_TONE: Record<KcStatus, Tone> = {
  waiting: 'warning', accepted: 'info', published: 'success', dismissed: 'neutral', expired: 'danger',
};

function detailFor(row: KcLedgerRowView): string {
  if (row.detail) return row.detail;
  return row.status === 'waiting' ? 'Waiting for your review' : '';
}

function None() {
  return <span className="kco-empty-cell">None</span>;
}

/** Every insight and decision. Rows are plain text, not links: KC has no conversations to open. */
export function KcLedgerTable({ rows }: { rows: KcLedgerRowView[] }) {
  return (
    <div className="kco-scroll" role="region" aria-label="Insights table" tabIndex={0}>
      <table className="kco-table kco-sticky kco-logs-table">
        <caption>Every insight Knowledge Curator found in the last 30 days, with its status and who approved it.</caption>
        <thead>
          <tr>
            <th scope="col">When</th>
            <th scope="col">Job</th>
            <th scope="col">Article</th>
            <th scope="col">Status</th>
            <th scope="col">Evidence</th>
            <th scope="col">Approved by</th>
            <th scope="col">Detail</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="kco-nowrap">{row.whenLabel}</td>
              <td className="kco-nowrap">{row.jobLabel}</td>
              <td className="kco-wide"><b>{row.article}</b></td>
              <td><Badge tone={STATUS_TONE[row.status]}>{row.statusLabel}</Badge></td>
              <td className="kco-nowrap kco-num">{row.evidenceLabel}</td>
              <td>{row.approvedByLabel || <None />}</td>
              <td>{detailFor(row) || <None />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
