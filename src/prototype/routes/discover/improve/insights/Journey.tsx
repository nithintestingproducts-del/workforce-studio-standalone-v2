import type { Slice } from './data';

export const hm = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
};

/** Minutes the fix keeps: only a human decision stays. */
export const keptMinutes = (slices: Slice[]) =>
  slices.filter((slice) => slice.kind === 'decision').reduce((sum, slice) => sum + slice.minutes, 0);

/** Minutes left on the request once the fix is on. */
export const keptFor = (slices: Slice[], afterSlices?: Slice[]) =>
  afterSlices ? afterSlices.reduce((sum, slice) => sum + slice.minutes, 0) : keptMinutes(slices);

/**
 * Today and with the fix, as two bars on one scale. The empty space on the second bar
 * is the saving; only a human decision stays on it, plus a sliver for the worker.
 */
export function TwoBars({ slices, afterSlices, afterLabel }: { slices: Slice[]; afterSlices?: Slice[]; afterLabel?: string }) {
  const total = slices.reduce((sum, slice) => sum + slice.minutes, 0);
  const kept = keptFor(slices, afterSlices);
  const shown = afterSlices ?? slices.filter((slice) => slice.kind === 'decision');
  const label = (slice: Slice) => (slice.minutes >= total * 0.3 ? `${slice.label} · ${hm(slice.minutes)}` : '');

  return (
    <div className="dsc-in-bars">
      <div className="dsc-in-barrow">
        <span className="dsc-in-barlabel">Today</span>
        <div className="dsc-in-track" role="img" aria-label={`Today: ${slices.map((slice) => `${slice.label} ${hm(slice.minutes)}`).join(', ')}`}>
          {slices.map((slice) => (
            <span key={slice.label} className={`is-${slice.kind}`} style={{ flexGrow: slice.minutes }} title={`${slice.label} · ${hm(slice.minutes)}`}>
              {label(slice)}
            </span>
          ))}
        </div>
        <span className="dsc-in-bartotal num">{hm(total)}</span>
      </div>

      <div className="dsc-in-barrow">
        <span className="dsc-in-barlabel">With the fix</span>
        <div className="dsc-in-track" role="img" aria-label={kept ? `With the fix: ${hm(kept)}` : `With the fix: ${(afterLabel ?? 'seconds').toLowerCase()}`}>
          {shown.map((slice) => (
            <span key={slice.label} className={`is-${slice.kind}`} style={{ flexGrow: slice.minutes }}>
              {label(slice)}
            </span>
          ))}
          <span className="is-fix" style={{ flexGrow: Math.max(total * 0.012, 1) }} />
          <span className="is-gap" style={{ flexGrow: total - kept }} />
        </div>
        <span className="dsc-in-bartotal is-fix num">{kept ? hm(kept) : (afterLabel ?? 'Seconds')}</span>
      </div>

      <ul className="dsc-in-key" aria-label="Key">
        {[...slices, ...(afterSlices ?? [])].some((slice) => slice.kind === 'decision') ? <li className="is-decision">Manager decision</li> : null}
        <li className="is-wait">Waiting</li>
        <li className="is-work">Agent work</li>
        <li className="is-fix">Worker</li>
      </ul>
    </div>
  );
}
