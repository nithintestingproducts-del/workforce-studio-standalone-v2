import type { KnowledgeSource } from '../../../lib/studio';
import { markName } from '../knowledge/AddSource';
import { AppMark } from './AppMark';

const label = (sources: KnowledgeSource[]) => {
  if (sources.length <= 2) return sources.map((source) => source.name).join(' · ');
  return `${sources[0]!.name} and ${sources.length - 1} more`;
};

/**
 * The knowledge a skill reads: overlapping marks (at most `max`), a +N for the rest, and one line of names.
 * It lives in a fixed column and never grows the card, so any number of sources fits.
 */
export function SourceStack({ sources, max = 3, hint }: { sources: KnowledgeSource[]; max?: number; hint?: string }) {
  if (!sources.length) return <span aria-hidden="true" />;
  const shown = sources.slice(0, max);
  const more = sources.length - shown.length;
  return (
    <span className="jb-tool jb-srcs" title={sources.map((source) => source.name).join(', ')}>
      <span className="jb-marks is-stack" aria-hidden="true">
        {shown.map((source) => <AppMark key={source.app} app={markName(source.app)} />)}
        {more > 0 ? <span className="jb-more">+{more}</span> : null}
      </span>
      <span className="jb-tool-text">
        <b>Knowledge</b>
        <small className={hint ? 'is-wait' : undefined}>{hint ?? label(sources)}</small>
      </span>
    </span>
  );
}
