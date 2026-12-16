import { Card, CardHeader, EmptyState } from '../../../../../components/ui';
import type { KcTrendView } from '../kcTypes';
import './kc-overview.css';

export function KcTrend({ trend, windowLabel }: { trend: KcTrendView; windowLabel: string }) {
  return (
    <Card className="ko-card" aria-labelledby="ko-trend">
      <CardHeader title={<span id="ko-trend">Proposals found per week</span>} meta={`${windowLabel} · ${trend.total} in total`} />
      {trend.total === 0 ? (
        <EmptyState compact title="No proposals yet" body="Weekly counts appear after the first proposals are found." />
      ) : (
        <>
          <ol className="ko-trend" aria-hidden="true">
            {trend.chronological.map((week) => (
              <li key={week.id}>
                <span className="ko-trend-n num">{week.found}</span>
                <span className="ko-trend-track"><i style={{ height: `${week.heightPct}%` }} /></span>
                <span className="ko-trend-l">{week.label}</span>
              </li>
            ))}
          </ol>
          <table className="ko-sr">
            <caption>{trend.label}</caption>
            <thead><tr><th scope="col">Week</th><th scope="col">Found</th></tr></thead>
            <tbody>
              {trend.chronological.map((week) => (
                <tr key={week.id}><th scope="row">{week.label}</th><td>{week.found}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
