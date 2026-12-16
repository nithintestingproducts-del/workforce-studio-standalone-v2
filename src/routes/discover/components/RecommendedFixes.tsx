import { EmptyState } from '../../../components/ui/StateViews';
import { Link } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import { fixEditIcon } from '../data';
import type { RecommendedFix } from '../worker/overviewVisual';
import { uniqueById } from '../worker/overviewVisual';

export default function RecommendedFixes({
  fixes,
  total,
  platformNote,
}: {
  fixes: RecommendedFix[];
  total: number;
  platformNote?: string;
}) {
  const uniqueFixes = uniqueById(fixes, 'recommendedFixes');

  return (
    <section className="ui-card is-raised pad-md dsc-reveal" style={{ animationDelay: '100ms' }} aria-labelledby="fixes-title">
      <div className="ui-card-head">
        <h2 id="fixes-title" className="ui-card-title">
          Recommended Fixes
        </h2>
        {total > 0 ? (
          <Link to="/discover/improve" className="dsc-card-link">
            View all ({total}) ↗
          </Link>
        ) : null}
      </div>
      {uniqueFixes.length === 0 ? (
        <EmptyState compact title="Nothing to fix right now" body="Recommended fixes show up here when this worker hits something it can’t do yet." />
      ) : (
        <div className="dsc-fixes">
          {uniqueFixes.map((fix) => (
            <article key={fix.id} className="dsc-fix">
              <div
                className={`dsc-fix-icon${fix.tagTone === 'green' ? ' is-green' : ''}`}
                aria-hidden="true"
              >
                {fix.tagTone === 'green' ? (
                  <Icon
                    name="SimilarArticle"
                    size="md"
                    color="var(--color-text-semantic-success, #00795c)"
                  />
                ) : (
                  <img src={fixEditIcon} alt="" width={24} height={24} />
                )}
              </div>
              <div className="dsc-fix-body">
                <span className={`dsc-fix-tag${fix.tagTone === 'green' ? ' is-green' : ''}`}>
                  {fix.tag}
                </span>
                <h3 className="dsc-fix-title">{fix.title}</h3>
                <p className="dsc-fix-detail">{fix.detail}</p>
                <p className="dsc-fix-impact">{fix.impact}</p>
              </div>
              <span className="dsc-fix-arrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16">
                  <path
                    d="M6 3.5 10.5 8 6 12.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </article>
          ))}
        </div>
      )}
      {platformNote ? <p className="dsc-fix-platform">{platformNote}</p> : null}
    </section>
  );
}
