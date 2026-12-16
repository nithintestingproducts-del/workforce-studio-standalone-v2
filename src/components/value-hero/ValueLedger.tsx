import type { LedgerRow } from '../../lib/roi/heroView';

/**
 * The working behind the facts, as a real description list: each row is a term (label, with its
 * caption) and a value. Figures here are static, so the list is not hidden from assistive tech.
 * The `sum` row carries its own top border; there is no divider node.
 */
export function ValueLedger({ rows }: { rows: LedgerRow[] }) {
  return (
    <div className="vh-ledger-panel">
      <dl className="vh-ledger">
        {rows.map((row) => (
          <div key={row.label} className={`vh-ledger-row${row.rank === 'sum' ? ' is-sum' : ''}`}>
            <dt>
              {row.label}
              <small>{row.caption}</small>
            </dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
