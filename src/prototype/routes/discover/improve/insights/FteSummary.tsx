import { fte, type Insight } from './data';
import { sumOpportunity } from './prd';

const mid = ([low, high]: [number, number]) => (low + high) / 2;

/**
 * Two numbers at the top of Improve: the FTE approved fixes saved, and the FTE the new ones
 * could still save. A thin line under each is made of its fixes, sized by FTE. Dismissed and
 * archived share one quiet line.
 */
export function FteSummary({ approved, waiting, shadow, lost }: { approved: Insight[]; waiting: Insight[]; shadow: Insight[]; lost: Insight[] }) {
  const saved = sumOpportunity(approved).fte;
  // Shadow mode fixes are not live yet, so they count as still possible.
  const possible = [...shadow, ...waiting];
  const open = sumOpportunity(possible).fte;
  const gone = sumOpportunity(lost).fte;

  return (
    <section className="dsc-im4-score" aria-label="Agent capacity saved and still possible">
      <div className="is-saved">
        <span className="dsc-im4-score-label">Saved by live fixes</span>
        <b className="num">{approved.length ? fte(saved) : 0} FTE</b>
        <Line insights={approved} />
        <span className="dsc-im4-score-sub num">
          {approved.length} {approved.length === 1 ? 'fix' : 'fixes'} live
        </span>
      </div>
      <span className="dsc-im4-score-plus" aria-hidden="true">
        +
      </span>
      <div className="is-open">
        <span className="dsc-im4-score-label">Still possible</span>
        <b className="num">{possible.length ? fte(open) : 0} FTE</b>
        <Line insights={possible} shadow={shadow.length} />
        <span className="dsc-im4-score-sub num">
          {waiting.length} new to review{shadow.length ? ` · ${shadow.length} in shadow mode` : ''} · {lost.length ? `${fte(gone)} FTE passed up or expired` : 'Nothing dismissed or expired'}
        </span>
      </div>
    </section>
  );
}

/** The first `shadow` parts are fixes in shadow mode, drawn a step darker so they read as nearer. */
function Line({ insights, shadow = 0 }: { insights: Insight[]; shadow?: number }) {
  return (
    <span className="dsc-im4-score-line" aria-hidden="true">
      {insights.length ? (
        insights.map((insight, at) => (
          <i key={insight.id} className={at < shadow ? 'is-shadow' : undefined} style={{ flexGrow: mid(insight.value.fte) }} title={`${insight.fix} · ${fte(insight.value.fte)} FTE`} />
        ))
      ) : (
        <i className="is-empty" />
      )}
    </span>
  );
}
