import type { KeyboardEvent, PointerEvent } from 'react';
import { scenes } from '../story.config';
import { sceneStarts, totalMs, type TimelineState } from '../timeline';

/*
  Play/pause, previous/next scene, a scrubber with a labelled tick per scene,
  and replay. Fully keyboard operable: the scrubber is a slider.
*/

type Actions = {
  toggle: () => void;
  next: () => void;
  prev: () => void;
  replay: () => void;
  seek: (scene: number, progress?: number) => void;
  seekGlobal: (ms: number) => void;
};

const Icon = {
  play: <path d="M7 5.5v13l11-6.5z" fill="currentColor" />,
  pause: (
    <g fill="currentColor">
      <rect x="6.5" y="5.5" width="4" height="13" rx="1" />
      <rect x="13.5" y="5.5" width="4" height="13" rx="1" />
    </g>
  ),
  prev: <path d="M17 6v12l-8.5-6zM7 6v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
  next: <path d="M7 6v12l8.5-6zM17 6v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
  replay: (
    <path
      d="M5 12a7 7 0 1 0 2.1-5M5 4v4h4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
};

export function ControlBar({ state, actions, globalMs }: { state: TimelineState; actions: Actions; globalMs: number }) {
  const percent = (globalMs / totalMs) * 100;

  const seekFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    actions.seekGlobal(((event.clientX - rect.left) / rect.width) * totalMs);
  };

  const onSliderKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 5000 : 1000;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') actions.seekGlobal(globalMs + step);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') actions.seekGlobal(globalMs - step);
    else if (event.key === 'Home') actions.seekGlobal(0);
    else if (event.key === 'End') actions.seekGlobal(totalMs);
    else return;
    // The slider owns arrows while focused, so the global scene shortcut does not also fire.
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className="controls" role="group" aria-label="Playback">
      <button type="button" className="ctl-btn" onClick={actions.prev} aria-label="Previous scene">
        <svg viewBox="0 0 24 24">{Icon.prev}</svg>
      </button>
      <button
        type="button"
        className="ctl-btn is-primary"
        onClick={actions.toggle}
        aria-label={state.playing ? 'Pause' : 'Play'}
      >
        <svg viewBox="0 0 24 24">{state.playing ? Icon.pause : Icon.play}</svg>
      </button>
      <button type="button" className="ctl-btn" onClick={actions.next} aria-label="Next scene">
        <svg viewBox="0 0 24 24">{Icon.next}</svg>
      </button>

      <div className="scrub-wrap">
        <div
          className="scrub"
          role="slider"
          tabIndex={0}
          aria-label="Timeline"
          aria-valuemin={0}
          aria-valuemax={Math.round(totalMs / 1000)}
          aria-valuenow={Math.round(globalMs / 1000)}
          aria-valuetext={`${scenes[state.scene].label}, scene ${state.scene + 1} of ${scenes.length}`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            seekFromPointer(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event);
          }}
          onKeyDown={onSliderKey}
        >
          <div className="scrub-fill" style={{ width: `${percent}%` }} />
        </div>
        {scenes.map((scene, index) => (
          <button
            key={scene.id}
            type="button"
            className={`tick${index === state.scene ? ' is-on' : ''}`}
            style={{ left: `${(sceneStarts[index] / totalMs) * 100}%` }}
            onClick={() => actions.seek(index)}
            aria-label={`Go to scene ${index + 1}: ${scene.label}`}
            aria-current={index === state.scene ? 'step' : undefined}
          >
            {scene.label}
          </button>
        ))}
      </div>

      <span className="scene-count num" aria-live="polite">
        {state.scene + 1} / {scenes.length}
      </span>
      <button type="button" className="ctl-btn" onClick={actions.replay} aria-label="Replay from the start">
        <svg viewBox="0 0 24 24">{Icon.replay}</svg>
      </button>
    </div>
  );
}
