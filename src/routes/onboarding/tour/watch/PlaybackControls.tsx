export default function PlaybackControls({
  frame,
  total,
  playing,
  meta,
  onPrev,
  onNext,
  onToggle,
  variant,
  hidden,
}: {
  frame: number;
  total: number;
  playing: boolean;
  meta: string;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
  variant?: 'thread';
  hidden?: boolean;
}) {
  const done = frame >= total - 1;
  const thread = variant === 'thread';
  const label = thread ? (playing ? 'Pause' : 'Play') : playing ? 'Playing…' : done ? 'Play again' : frame >= 0 ? 'Keep playing' : 'Play';

  return (
    <div className={`jctl${thread ? ' is-thread' : ''}${hidden ? ' is-reserved' : ''}`}>
      <button type="button" className="btn" aria-label={thread ? 'Back' : 'Previous step'} disabled={frame <= 0 || playing} onClick={onPrev}>
        {thread ? '‹ Back' : '‹'}
      </button>
      <button type="button" className="btn p" onClick={onToggle}>
        {label}
      </button>
      <button type="button" className="btn" aria-label={thread ? 'Next' : 'Next step'} disabled={done || playing} onClick={onNext}>
        {thread ? 'Next ›' : '›'}
      </button>
      <span className="hint">{meta}</span>
    </div>
  );
}
