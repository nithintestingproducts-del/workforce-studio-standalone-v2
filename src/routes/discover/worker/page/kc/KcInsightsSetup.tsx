import art from '../../../../../assets/kc/insights-on-their-way.png';
import star from '../../../../../assets/kc/insights-star.svg';
import './kc-setup-insights.css';

/**
 * Knowledge Curator's Recommendations before it goes live (Figma 49819:166148, retitled Recommendations): conversations flow into Knowledge Curator, and out come
 * new articles, edits, and content to accept or reject. Nothing to act on yet, so this says what will appear and why it is not there.
 */
export function KcInsightsSetup() {
  return (
    <div className="ui-page ks-page" aria-label="Recommendations">
      <div className="ks-art" role="img" aria-label="Conversations flow into Knowledge Curator, which turns them into new articles, edits to articles, and content for you to accept or reject.">
        <img className="ks-art-bg" src={art} alt="" aria-hidden="true" />
        <img className="ks-art-star" src={star} alt="" aria-hidden="true" />
      </div>
      <div className="ks-copy">
        <h3 className="ks-title">Recommendations are on their way</h3>
        <p className="ks-body">Knowledge Curator starts reading conversations once it is live. When patterns emerge, you’ll see knowledge gaps and recommendations to improve your articles here.</p>
      </div>
    </div>
  );
}
