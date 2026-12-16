import { at, DUR, enter, useReduce } from '../motion';
import type { Scene } from '../story.config';

/** Splits "It starts with a {message}." into text with one accented word. */
export function accent(text: string) {
  return text.split(/(\{[^}]+\})/g).map((part, index) =>
    part.startsWith('{') ? <em key={index}>{part.slice(1, -1)}</em> : <span key={index}>{part}</span>,
  );
}

/**
 * The scene's headline and sub-caption, set in the same type as the opening. Both ease in from the
 * scene's own time (so scrubbing rewinds them); the sub follows one stagger later.
 */
export function Caption({
  scene,
  progress,
  text,
  position = 'top',
  startMs = 120,
}: {
  scene: Scene;
  progress: number;
  /** Override the caption text (scene 7 uses its lead caption first). */
  text?: string;
  position?: 'top' | 'bottom';
  startMs?: number;
}) {
  const reduce = useReduce();
  const head = at(progress, scene.durationMs, startMs, DUR.enter + 80);
  const sub = at(progress, scene.durationMs, startMs + DUR.stagger * 2, DUR.enter);
  return (
    <div className={`cap${position === 'bottom' ? ' is-bottom' : ''}`}>
      <h2 className="cap-title" style={enter(head, reduce, { rise: 14 })}>
        {accent(text ?? scene.caption)}
      </h2>
      <p className="cap-sub" style={enter(sub, reduce, { rise: 10 })}>
        {scene.sub}
      </p>
    </div>
  );
}
