import { useNavigate } from 'react-router-dom';
import { WORKFLOW_INSIGHTS, range, weekRange } from './data';
import { feedbackOf, stageOf, useWorkflowStore, viewStage } from './store';
import { useImproveVersion } from './version';
import './workflows.css';

/*
  The Studio home, Improve V1 pilot. Feedback is the only action, so the cards match the Improve scorecard: what is waiting for feedback
  (with the hours it could save, an estimate) and how much feedback has been given.
*/

export function ImproveKpis() {
  const [version] = useImproveVersion();
  const recordOf = useWorkflowStore();
  const navigate = useNavigate();
  if (version !== 'v1') return null;

  const items = WORKFLOW_INSIGHTS.map((insight) => {
    const record = recordOf(insight.id);
    return { insight, feedback: feedbackOf(record, viewStage(stageOf(record), true)) };
  });
  const waiting = items.filter((item) => !item.feedback);
  const given = items.filter((item) => item.feedback);
  const wouldUse = given.filter((item) => item.feedback!.verdict !== 'no').length;
  const stake = waiting.reduce<[number, number]>((total, item) => [total[0] + weekRange(item.insight)[0], total[1] + weekRange(item.insight)[1]], [0, 0]);

  return (
    <section className="wfx-homekpis" aria-label="Improve">
      <h2>Improve</h2>
      <div className="wfx-three is-two">
        <button type="button" className="is-open" onClick={() => navigate('/discover/improve')}>
          <h3>Recommendations waiting</h3>
          <b className="num">{waiting.length}</b>
          <span>{waiting.length ? `waiting for your feedback · could save ${range(stake)} h a week` : 'nothing waiting for your feedback'}</span>
        </button>
        <button type="button" onClick={() => navigate('/discover/improve?tab=reviewed')}>
          <h3>Feedback given</h3>
          <b className="num">{given.length}</b>
          <span>{given.length ? `${wouldUse} would use · ${given.length - wouldUse} not for us` : 'no feedback yet'}</span>
        </button>
      </div>
    </section>
  );
}
