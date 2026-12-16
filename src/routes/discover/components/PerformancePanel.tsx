import { money } from '../../../lib/roi/format';
import type { PerformanceData } from '../worker/overviewVisual';
import { uniqueById } from '../worker/overviewVisual';

export default function PerformancePanel({
  data,
  hypothetical = false,
}: {
  data: PerformanceData;
  hypothetical?: boolean;
}) {
  const { funnel } = data;
  const categories = uniqueById(data.categories ?? [], 'performance.categories');
  const categorySum = categories.reduce((acc, cat) => acc + cat.hours, 0);
  const barScale =
    (data.categoryScale === 'share' ? categorySum : data.heroHours) || 1;

  const heroSub = [
    data.fteLabel,
    data.periodLabel,
    data.cumulativeHours != null && data.cumulativeSince
      ? `${data.cumulativeHours.toLocaleString()} hrs since ${data.cumulativeSince}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      className="dsc-perf dsc-reveal"
      style={{ animationDelay: '80ms' }}
      aria-labelledby="perf-title"
    >
      <div className="dsc-perf-head">
        <h2 id="perf-title" className="dsc-perf-title">
          Performance
          {hypothetical ? (
            <span className="dsc-perf-hyp-tag">Illustrative</span>
          ) : null}
        </h2>
      </div>

      <div className="dsc-perf-heroes">
        <div className="dsc-perf-hero dsc-perf-hero--hours">
          <p className="dsc-perf-hero-num">
            <span className="dsc-perf-hero-value">{data.heroHours.toLocaleString()}</span>
            <span className="dsc-perf-hero-unit">hrs</span>
            {data.deltaPct != null ? (
              <span className="dsc-perf-delta" aria-label={`Up ${data.deltaPct} percent`}>
                ▲{data.deltaPct}%
              </span>
            ) : null}
          </p>
          <p className="dsc-perf-hero-label">Human time freed</p>
          {heroSub ? <p className="dsc-perf-hero-sub">{heroSub}</p> : null}
        </div>

        <div className="dsc-perf-hero dsc-perf-hero--funnel">
          <p className="dsc-perf-hero-num">
            <span className="dsc-perf-hero-value">{funnel.arrived.toLocaleString()}</span>
            <span className="dsc-perf-hero-unit">{funnel.arrivedUnit}</span>
          </p>
          <div
            className="dsc-perf-funnel-bar"
            role="img"
            aria-label={funnel.segments
              .map((s) => `${s.pct}% ${s.shortLabel}`)
              .join(', ')}
          >
            {funnel.segments.map((seg) => (
              <span
                key={seg.id}
                className={`dsc-perf-funnel-seg is-${seg.tone}`}
                style={{ flexGrow: seg.pct, flexBasis: 0 }}
              />
            ))}
          </div>
          <ul className="dsc-perf-funnel-legend">
            {funnel.segments.map((seg) => (
              <li key={seg.id}>
                <span className={`dsc-perf-dot is-${seg.tone}`} aria-hidden="true" />
                <span>
                  {seg.pct}% {seg.shortLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {funnel.note ? <p className="dsc-perf-note">{funnel.note}</p> : null}

      {categories.length > 0 ? (
        <div className="dsc-perf-cats">
          <h3 className="dsc-perf-cats-title">{data.categoriesTitle ?? 'By category'}</h3>
          <ul className="dsc-perf-cat-list">
            {categories.map((cat, i) => (
              <li key={cat.id} className="dsc-perf-cat">
                <div className="dsc-perf-cat-head">
                  <span className="dsc-perf-cat-name">{cat.name}</span>
                  <span className="dsc-perf-cat-hrs">
                    {cat.valueLabel ?? `${cat.hours.toLocaleString()} hrs`}
                  </span>
                </div>
                <div className="dsc-perf-cat-track" aria-hidden="true">
                  <span
                    className="dsc-perf-cat-fill"
                    style={{
                      width: `${(cat.hours / barScale) * 100}%`,
                      background: cat.bar,
                      animationDelay: `${Math.min(i, 6) * 48}ms`,
                    }}
                  />
                </div>
                {cat.caption ? <p className="dsc-perf-cat-cap">{cat.caption}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.categoryUnavailableNote ? (
        <p className="dsc-perf-gap" role="status">
          {data.categoryUnavailableNote}
        </p>
      ) : null}

      {data.money ? (
        <p className="dsc-perf-money">
          Priced at {money(data.money.hourly)}/hr fully loaded, those hours are worth about{' '}
          {money(data.money.gross)}, roughly {money(data.money.net)} net after the{' '}
          {money(data.money.runCost)} it costs to run.
        </p>
      ) : null}

      {data.footnote ? (
        <p className="dsc-perf-footnote">
          <strong>Note:</strong> {data.footnote}
        </p>
      ) : null}
    </section>
  );
}
