import { useEffect, useReducer, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { STORIES } from './stories';
import { currentStory, initialWatchState, watchReducer } from './reducer';
import { dwellMs, TRAVEL_MS } from './derive';
import PlaybackControls from './PlaybackControls';
import RelayMap from './RelayMap';
import StoryChips from './StoryChips';
import StoryThread from './StoryThread';
import Explainer from '../explainer/Explainer';
import { useReducedMotion } from '../../motion';
import './watch.css';
import './relay.css';

/*
  One stage instead of a Conversation/Map toggle: the relay map and the live
  thread are always on screen together and always in step.

  Pacing: each message waits for the real elapsed time between steps (see
  dwellMs), so a 41 second step feels longer than a 2 second one. The thread
  message lands only after the ticket has finished travelling to its author.
*/
export default function WatchItWork({ onLead }: { onLead: (lead: string) => void }) {
  const reduced = useReducedMotion() ?? false;
  const [state, dispatch] = useReducer(watchReducer, initialWatchState);
  const story = currentStory(state);
  const last = story.steps.length - 1;
  const done = state.frame >= last;
  const toggleRef = useRef<() => void>(() => {});
  const cardRef = useRef<HTMLDivElement>(null);

  // The thread trails the map: the message arrives when the ticket does.
  const [threadFrame, setThreadFrame] = useState(state.frame);
  const lastFrame = useRef(state.frame);
  const lastStory = useRef(state.storyId);

  useEffect(() => {
    const before = lastFrame.current;
    const sameStory = lastStory.current === state.storyId;
    lastFrame.current = state.frame;
    lastStory.current = state.storyId;

    const travelling = sameStory && !reduced && before >= 0 && state.frame === before + 1;
    if (!travelling) {
      setThreadFrame(state.frame);
      return undefined;
    }
    const timer = window.setTimeout(() => setThreadFrame(state.frame), TRAVEL_MS);
    return () => window.clearTimeout(timer);
  }, [state.frame, state.storyId, reduced]);

  useEffect(() => {
    const index = STORIES.findIndex((item) => item.id === state.storyId);
    onLead(`${index + 1} of ${STORIES.length} · ${STORIES[index]?.title ?? ''}`);
  }, [onLead, state.storyId]);

  // One timer per step, cleared whenever anything changes, so scrubbing or
  // switching stories can never leave a stray tick running.
  useEffect(() => {
    if (!state.playing) return undefined;
    // After the last hop, wait for its message to land before stopping.
    const wait = state.frame >= last ? (reduced ? 300 : TRAVEL_MS + 700) : reduced ? 500 : dwellMs(story, state.frame + 1);
    const timer = window.setTimeout(() => dispatch({ type: 'tick' }), wait);
    return () => window.clearTimeout(timer);
  }, [state.playing, state.frame, state.storyId, last, reduced, story]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      // The explainer above has its own keys while focus is inside it.
      if (target instanceof HTMLElement && target.closest('.xp')) return;
      const onButton = target instanceof HTMLElement && target.tagName === 'BUTTON';
      if (event.key === ' ' || event.code === 'Space' || event.key === 'Enter') {
        if (onButton) return;
        event.preventDefault();
        toggleRef.current();
      } else if (event.key === 'ArrowLeft') {
        dispatch({ type: 'prev' });
      } else if (event.key === 'ArrowRight') {
        dispatch({ type: 'next' });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  toggleRef.current = () => dispatch({ type: 'toggle-play' });

  // The cue follows the thread, not the map: the Replay button must not appear
  // over a final message that has not landed yet.
  const landed = threadFrame >= last;
  const showCue = state.frame < 0 || (done && landed && !state.playing);
  const cueLabel = done && !state.playing && state.frame >= 0 ? 'Replay' : 'Play';
  const shown = state.frame < 0 ? 0 : state.frame + 1;

  return (
    <div className="onb-watch">
      {/* The story of one request, end to end. The five requests below let people explore the other paths. */}
      <section className="onb-watch-film" aria-label="How digital workers handle a request">
        <Explainer label="How digital workers handle a request" />
      </section>

      <h3 className="onb-watch-more">Try it with other requests</h3>
      <StoryChips storyId={state.storyId} onPick={(storyId) => dispatch({ type: 'select-story', storyId })} />

      <div className="rl-stage">
        <RelayMap story={story} frame={state.frame} onJump={(frame) => dispatch({ type: 'jump', frame })} />

        <div className="card thr" ref={cardRef}>
          <div className="thh">
            <span className="chd" aria-hidden="true" />
            <b>{story.channel}</b>
            <span className="hint">{new Set(story.steps.map((item) => item.actor)).size} involved</span>
          </div>
          <div className="th-stage">
            <StoryThread story={story} frame={threadFrame} playing={state.playing} reduced={reduced} />
            <AnimatePresence>
              {showCue ? (
                <motion.div
                  key="cue"
                  className="th-cue"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                >
                  {state.frame < 0 ? (
                    <div className="th-cue-copy">
                      <b>A request is about to arrive.</b>
                      <span>Press Play to watch it, one message at a time.</span>
                    </div>
                  ) : null}
                  <button type="button" className="th-play" onClick={() => toggleRef.current()}>
                    <i aria-hidden="true" />
                    {cueLabel}
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <PlaybackControls
            variant="thread"
            hidden={state.frame < 0}
            frame={state.frame}
            total={story.steps.length}
            playing={state.playing}
            meta={`${shown} of ${story.steps.length}`}
            onPrev={() => dispatch({ type: 'prev' })}
            onNext={() => dispatch({ type: 'next' })}
            onToggle={() => toggleRef.current()}
          />
        </div>
      </div>
    </div>
  );
}
