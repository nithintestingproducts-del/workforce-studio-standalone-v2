import { useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../../components/ui';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { workerById, WORKER_SLUG } from '../../../../lib/studio';
import './live.css';

/** Where Reports and Insights lives. Insights Finder writes its findings there, so its own Overview points to it. */
const AI_INSIGHTS_PATH = '/discover/analyse';

/**
 * Insights Finder's live Overview: the status strip, then one card that says where its insights are and opens them.
 * It has no period switch or measured cards, because everything it finds is read in Reports and Insights.
 */
export function InsightsFinderOverview() {
  const navigate = useNavigate();
  const name = workerById('if').name;
  return (
    <div className="wlo">
      <section className="wlo-strip" aria-label={`${name} status`}>
        <p className="wlo-strip-status">
          <Badge tone="success" dot className="wlo-live">Live</Badge>
        </p>
      </section>
      <section className="wlo-if" aria-labelledby="wlo-if-h">
        <span className="wlo-if-logo"><WorkerAvatar worker={WORKER_SLUG.if} size={56} /></span>
        <div className="wlo-if-copy">
          <h2 id="wlo-if-h">Your insights are in Reports and Insights</h2>
          <p>To view all insights, go to AI Insights.</p>
        </div>
        <TextButton variant="primary" type="button" suffixIcon="ArrowRight" onClick={() => navigate(AI_INSIGHTS_PATH)}>Open AI Insights</TextButton>
      </section>
    </div>
  );
}
