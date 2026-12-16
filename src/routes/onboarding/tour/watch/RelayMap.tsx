import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  appearanceOrder,
  clockLabel,
  handoffAt,
  hops,
  LANE_HEIGHT,
  participants,
  secondsOf,
  statusAt,
  statusTone,
  tagsAt,
  ticketTitle,
  timeSkipLabel,
  TRAVEL_MS,
} from './derive';
import ActorAvatar from './ActorAvatar';
import { actorById, type Story } from './stories';
import { AnimatedNumber } from '../../shell/AnimatedNumber';
import { EASE_IN_OUT, EASE_OUT, useReducedMotion } from '../../motion';

/** Before this step, the email story is still 38 separate tickets. */
const EMAIL_LINKED_AT = 2;

/*
  The relay map: who holds the ticket, and how it moves.

  Each hand-off is a short sequence rather than a jump:
    1. the person passing it pulses
    2. the ticket travels to the next lane on an arc, drawing its path behind it
    3. the receiver lights up and the status chip changes colour
    4. the caption says, in words, what just happened

  Only transform and opacity animate. The old version moved the ticket by
  animating `top`, which re-runs layout on every frame.
*/
export default function RelayMap({
  story,
  frame,
  onJump,
}: {
  story: Story;
  frame: number;
  onJump: (frame: number) => void;
}) {
  const reduce = useReducedMotion();
  const order = appearanceOrder(story);
  const lanes = participants(story, frame);
  const arcs = hops(story, frame);
  const height = order.length * LANE_HEIGHT;
  const index = Math.max(0, frame);
  const step = story.steps[index];
  const laneIndex = order.indexOf(step.actor);
  const holder = actorById(step.actor);
  const status = statusAt(story, frame);
  const tags = tagsAt(story, frame);
  const handoff = frame > 0 ? handoffAt(story, frame) : null;
  const skip = frame > 0 ? timeSkipLabel(story, frame) : null;
  const seconds = frame < 0 ? 0 : secondsOf(story.steps[frame].time);
  const lastTag = tags[tags.length - 1];
  const showGhosts = story.id === 'email' && frame < EMAIL_LINKED_AT;

  // The lane the ticket was in last time, so a hop knows where it starts.
  const previous = useRef({ storyId: story.id, frame, lane: laneIndex });

  const travel = useMemo(() => {
    const before = previous.current;
    const y = (lane: number) => lane * LANE_HEIGHT;
    const sameStory = before.storyId === story.id;
    const oneStep = Math.abs(frame - before.frame) === 1 && before.frame >= 0 && frame >= 0;
    const moves = sameStory && oneStep && before.lane !== laneIndex && !reduce;

    if (!moves) {
      return {
        animate: { transform: `translate(0px, ${y(laneIndex)}px) scale(1)` },
        transition: { duration: 0 },
      };
    }

    // An arc, not a straight drop: out to the side at the midpoint, then back.
    const from = y(before.lane);
    const to = y(laneIndex);
    return {
      animate: {
        transform: [
          `translate(0px, ${from}px) scale(1)`,
          `translate(-30px, ${(from + to) / 2}px) scale(1.05)`,
          `translate(0px, ${to}px) scale(1)`,
        ],
      },
      transition: { duration: TRAVEL_MS / 1000, ease: EASE_IN_OUT, times: [0, 0.5, 1] },
    };
    // `previous` is a ref on purpose: it must not retrigger this memo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story.id, frame, laneIndex, reduce]);

  // Remember where the ticket is for the next hop.
  useEffect(() => {
    previous.current = { storyId: story.id, frame, lane: laneIndex };
  }, [story.id, frame, laneIndex]);

  // The lane that just handed the ticket on pulses once.
  const [passing, setPassing] = useState<string | null>(null);
  const lastActor = useRef(step.actor);
  useEffect(() => {
    const from = lastActor.current;
    lastActor.current = step.actor;
    if (frame <= 0 || from === step.actor || reduce) return;
    setPassing(from);
    const timer = window.setTimeout(() => setPassing(null), 650);
    return () => window.clearTimeout(timer);
  }, [frame, step.actor, reduce]);

  return (
    <div className="card rl-map">
      <div className="rl-head">
        <span className="rl-channel">
          <i className="rl-dot" aria-hidden="true" />
          {story.channel}
        </span>
        <span className="rl-clock" title="Time since the request arrived">
          <AnimatedNumber value={seconds} format={clockLabel} />
        </span>
      </div>

      <div className="lanes rl-lanes" style={{ height }}>
        <svg className="hops" width="64" height={height} viewBox={`0 0 64 ${height}`} aria-hidden="true">
          <defs>
            <marker id="rl-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0L10 5L0 10z" fill="#2563eb" />
            </marker>
            <marker id="rl-back" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0L10 5L0 10z" fill="#7c3aed" />
            </marker>
          </defs>
          {arcs.map((hop) => (
            <g key={`${story.id}-${hop.index}`}>
              <motion.path
                className={`rl-hop${hop.back ? ' back' : ''}${hop.current ? ' cur' : ''}`}
                d={`M60 ${hop.y1} C ${60 - hop.depth} ${hop.y1}, ${60 - hop.depth} ${hop.y2}, 60 ${hop.y2}`}
                markerEnd={`url(#${hop.back ? 'rl-back' : 'rl-fwd'})`}
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.05 }}
              />
              <text x={60 - hop.depth - 4} y={(hop.y1 + hop.y2) / 2 + 4} textAnchor="end" className="hopn">
                {hop.index}
              </text>
            </g>
          ))}
        </svg>

        <div className="lnwrap">
          {lanes.map(({ actor, state }) => {
            const visits = story.steps.flatMap((item, stepIndex) => (item.actor === actor.id ? [stepIndex] : []));
            const cls = frame < 0 ? '' : state === 'now' ? 'cur' : state === 'done' ? 'seen' : 'wait';
            return (
              <div
                key={actor.id}
                className={`ln ${cls}${passing === actor.id ? ' is-pass' : ''}`}
                style={{ height: LANE_HEIGHT }}
              >
                <ActorAvatar actor={actor} variant="lav" />
                <div className="lnm">
                  <b>{actor.name}</b>
                  <small>
                    {actor.role}
                    {visits.length > 1 ? ` · ${visits.length} visits` : ''}
                  </small>
                  <div className="lacts">
                    {visits.map((stepIndex) => {
                      const chip = frame < 0 ? '' : stepIndex < frame ? 'done' : stepIndex === frame ? 'now' : 'todo';
                      return (
                        <span key={stepIndex} className={`la ${chip}`}>
                          <i>{stepIndex + 1}</i>
                          {story.steps[stepIndex].action}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <motion.div
          className={`rl-token${holder.kind === 'ppl' ? ' is-person' : ''}`}
          aria-hidden="true"
          initial={false}
          animate={travel.animate}
          transition={travel.transition}
        >
          {/* 38 separate tickets collapse into one when the Concierge links them. */}
          <AnimatePresence>
            {showGhosts
              ? [0, 1, 2].map((ghost) => (
                  <motion.span
                    key={ghost}
                    className="rl-ghost"
                    initial={{ opacity: 0, transform: 'translate(0px, 0px) scale(0.98)' }}
                    animate={{
                      opacity: 0.7 - ghost * 0.18,
                      transform: `translate(${-(ghost + 1) * 5}px, ${(ghost + 1) * 5}px) scale(1)`,
                      transition: { duration: 0.3, ease: EASE_OUT, delay: ghost * 0.05 },
                    }}
                    exit={{
                      opacity: 0,
                      transform: 'translate(0px, 0px) scale(0.98)',
                      transition: { duration: 0.28, ease: EASE_OUT },
                    }}
                  />
                ))
              : null}
          </AnimatePresence>
          <div className="rl-token-body">
            <div className="tkh">
              <span>{story.ticketId}</span>
              <span className={`pill ${statusTone(status)}`}>{status}</span>
            </div>
            <b>{ticketTitle(story.title)}</b>
            <div className="tkg">
              <AnimatePresence mode="popLayout" initial={false}>
                {lastTag ? (
                  <motion.span
                    key={lastTag}
                    className="new"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.7)' }}
                    animate={{ opacity: 1, transform: 'scale(1)', transition: { type: 'spring', duration: 0.4, bounce: 0.3 } }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  >
                    {lastTag}
                  </motion.span>
                ) : null}
              </AnimatePresence>
              {tags.length > 1 ? <span>+{tags.length - 1} more</span> : null}
            </div>
          </div>
        </motion.div>
      </div>

      {/* The story in words. This is also the live region, so the movement is
          announced to people who cannot see the ticket travel. */}
      <div className="rl-caption" role="status" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${story.id}-${frame}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(8px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.28, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            {frame < 0 ? (
              <p className="rl-hand">
                <b>Ready.</b> Press Play to send the request.
              </p>
            ) : (
              <>
                <p className={`rl-hand${handoff?.back ? ' back' : ''}`}>
                  {handoff ? (
                    <>
                      {handoff.before}
                      <b>{handoff.emphasis}</b>
                    </>
                  ) : (
                    <>
                      Starts with <b>{holder.name}</b>
                    </>
                  )}
                </p>
                <p className="rl-step">
                  Step {frame + 1} of {story.steps.length}. {step.action}
                </p>
                {skip ? <span className="rl-skip">{skip}</span> : null}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="rl-beats" role="group" aria-label="Jump to a step">
        {story.steps.map((item, stepIndex) => (
          <button
            key={`${item.time}-${stepIndex}`}
            type="button"
            aria-label={`Step ${stepIndex + 1}: ${item.action}`}
            aria-current={stepIndex === frame ? 'step' : undefined}
            className={stepIndex === frame ? 'is-on' : stepIndex < frame ? 'is-done' : ''}
            onClick={() => onJump(stepIndex)}
          />
        ))}
      </div>
    </div>
  );
}
