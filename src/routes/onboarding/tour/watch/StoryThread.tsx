import { Fragment, useEffect, useRef } from 'react';
import { handoffAt } from './derive';
import { actorById, type Story } from './stories';
import HandoffLine from './HandoffLine';
import OutcomeCard from './OutcomeCard';
import ThreadMessage from './ThreadMessage';
import TypingIndicator from './TypingIndicator';

export default function StoryThread({
  story,
  frame,
  playing,
  reduced,
}: {
  story: Story;
  frame: number;
  playing: boolean;
  reduced: boolean;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastTop = useRef(0);
  const done = frame >= story.steps.length - 1;
  const next = playing && !reduced && frame >= 0 && frame < story.steps.length - 1 ? story.steps[frame + 1] : null;

  useEffect(() => {
    stick.current = true;
    lastTop.current = 0;
  }, [story.id]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body || !stick.current || body.scrollHeight <= body.clientHeight + 1) return;
    body.scrollTo({ top: body.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [frame, story.id, next, done, reduced]);

  function onScroll() {
    const body = bodyRef.current;
    if (!body) return;
    const distance = body.scrollHeight - body.scrollTop - body.clientHeight;
    if (body.scrollTop < lastTop.current - 2) stick.current = false;
    else if (distance < 80) stick.current = true;
    lastTop.current = body.scrollTop;
  }

  return (
    <div className="thb" id="thb" ref={bodyRef} tabIndex={-1} role="log" aria-live="polite" aria-relevant="additions" onScroll={onScroll}>
      {frame < 0
        ? null
        : story.steps.slice(0, frame + 1).map((item, index) => {
          const handoff = handoffAt(story, index);
          return (
            <Fragment key={`${story.id}-${index}`}>
              {handoff ? <HandoffLine handoff={handoff} /> : null}
              <ThreadMessage step={item} fresh={index === frame} />
            </Fragment>
          );
        })}
      {next ? <TypingIndicator actor={actorById(next.actor)} /> : null}
      {done ? <OutcomeCard story={story} /> : null}
    </div>
  );
}
