import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { WORKER_SLUG } from '../../../../lib/studio';

/** Where the full list of insights is: Reports and Insights, on its AI Insights tab. */
export const INSIGHTS_PAGE = '/discover/analyse?tab=ai-insights';

/**
 * Insights Finder's Overview once it is live. It measures nothing of its own, so there are no numbers here: one card with its logo that
 * says where the insights are and takes you there.
 */
export function InsightsFinderLive() {
  const navigate = useNavigate();
  return (
    <section className="wlo-if" aria-labelledby="wlo-if-h">
      <span className="wlo-if-logo"><WorkerAvatar worker={WORKER_SLUG.if} size={56} motion="bob" /></span>
      <div className="wlo-if-copy">
        <h2 id="wlo-if-h">Your insights are in Reports and Insights</h2>
        <p>To view all insights, go to AI Insights.</p>
      </div>
      <TextButton variant="primary" type="button" suffixIcon="ArrowRight" onClick={() => navigate(INSIGHTS_PAGE)}>Open AI Insights</TextButton>
    </section>
  );
}
