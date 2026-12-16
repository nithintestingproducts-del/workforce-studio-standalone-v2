import type { Block } from './types';
import { useBlockTools } from './blockContext';

export type HeatmapBlock = Extract<Block, { kind: 'heatmap' }>;

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** A grid of counts, shaded from few to many. A column marked `risk` is shown in amber and is not shaded or counted into the totals. */
export default function Heatmap({ block }: { block: HeatmapBlock }) {
  const { inWidget } = useBlockTools();
  const { columns, rows } = block;
  const max = Math.max(1, ...rows.flatMap((r) => r.cells.filter((_, i) => !columns[i]?.risk)));
  const colTotals = columns.map((_, i) => sum(rows.map((r) => r.cells[i] ?? 0)));
  const grand = sum(rows.map((r) => r.total));

  return (
    <section className={`ask-card${inWidget ? ' is-widget' : ''}`} aria-label={block.title}>
      <header className="ask-cardhead">
        <div>
          {inWidget ? null : <h3>{block.title}</h3>}
          <small>{grand.toLocaleString('en-US')} unresolved</small>
        </div>
      </header>
      <div className="ask-heatwrap">
        <table className="ask-heat">
          <thead>
            <tr>
              <th scope="col">{block.rowHead}</th>
              {columns.map((c) => <th key={c.id} scope="col" className={c.risk ? 'is-risk' : undefined}>{c.label}</th>)}
              <th scope="col" className="ask-heat-total">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {r.cells.map((n, i) => {
                  const risk = columns[i]?.risk;
                  const level = risk || !n ? 0 : n / max;
                  return (
                    <td key={columns[i]!.id}>
                      <span className={`ask-heat-cell${!n ? ' is-zero' : ''}${risk && n ? ' is-risk' : ''}${level > 0.55 ? ' is-strong' : ''}`}
                        style={level ? { ['--lvl' as string]: Math.round(12 + level * 58) } : undefined}>{n || '–'}</span>
                    </td>
                  );
                })}
                <td className="ask-heat-total">{r.total.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              {colTotals.map((n, i) => <td key={columns[i]!.id} className={columns[i]?.risk ? 'is-risk' : undefined}>{n}</td>)}
              <td className="ask-heat-total">{grand.toLocaleString('en-US')}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="ask-heat-key"><span aria-hidden="true" />Fewer to more work items. Amber is the risk of missing the SLA.</p>
    </section>
  );
}
