import './bar-chart.css';

/** A plain bar chart, after the Usage frame: grid lines, a value over each bar, a few date labels under it. */
export function BarChart({ data, label, max, every = 3 }: { data: { label: string; value: number }[]; label: string; max?: number; every?: number }) {
  const top = max ?? Math.max(...data.map((d) => d.value), 1);
  const step = Math.ceil(top / 4 / 25) * 25 || 25;
  const ceiling = step * 4;
  const ticks = [4, 3, 2, 1, 0].map((n) => n * step);
  return (
    <figure className="bc" aria-label={label}>
      <div className="bc-axis" aria-hidden="true">{ticks.map((t) => <span key={t}>{t}</span>)}</div>
      <div className="bc-plot">
        <div className="bc-grid" aria-hidden="true">{ticks.map((t) => <i key={t} />)}</div>
        <ol className="bc-bars">
          {data.map((d, i) => (
            <li key={d.label + i} className="bc-col" title={`${d.label}: ${d.value}`}>
              <span className="bc-val">{d.value}</span>
              <span className="bc-bar" style={{ height: `${(d.value / ceiling) * 100}%` }} />
              <span className={`bc-x${i % every === 0 ? '' : ' is-hidden'}`}>{d.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

/** A share of a whole, as a thin bar with the percent before it. */
export function ShareBar({ pct }: { pct: number }) {
  return (
    <span className="bc-share">
      <span className="bc-share-n">{pct}%</span>
      <span className="bc-share-track" aria-hidden="true"><span style={{ width: `${Math.min(pct, 100)}%` }} /></span>
    </span>
  );
}

/** "▲ 12%" in green or "▼ 3%" in red. `upIsBad` flips the colours (more usage is not good news). */
export function Delta({ value, upIsBad = false }: { value: number; upIsBad?: boolean }) {
  const up = value >= 0;
  const good = upIsBad ? !up : up;
  return <span className={`bc-delta ${good ? 'is-good' : 'is-bad'}`}>{up ? '▲' : '▼'} {Math.abs(value)}%</span>;
}
