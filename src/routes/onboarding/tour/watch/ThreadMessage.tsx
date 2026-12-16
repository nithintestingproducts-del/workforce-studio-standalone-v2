import ActorAvatar from './ActorAvatar';
import { actorById, type Step } from './stories';

export default function ThreadMessage({ step, fresh }: { step: Step; fresh: boolean }) {
  const actor = actorById(step.actor);
  const employee = actor.kind === 'emp';
  const badge = actor.kind === 'ppl' ? 'Your team' : 'Digital worker';

  return (
    <div className={fresh ? 'msg new' : 'msg'}>
      <ActorAvatar actor={actor} variant="mav" />
      <div className="mb">
        <div className="mh">
          <b>{actor.name}</b>
          {employee ? null : <span className={`tagw ${actor.kind}`}>{badge}</span>}
          <time>{step.time}</time>
        </div>
        {employee ? (
          <div className="mq">{step.detail}</div>
        ) : (
          <>
            <div className="mt">
              <b>{step.action}.</b> {step.detail}
            </div>
            {step.tag ? <span className="att">✓ {step.tag}</span> : null}
          </>
        )}
      </div>
    </div>
  );
}
