import { TextButton } from '@freshworks/dew-components';
import type { HeroView } from '../../../../lib/roi/heroView';

/** The four big numbers on the skyline are the hero's own strings, so the two can never disagree. */
export function skylineStats(view: HeroView) {
  const [hours, fte] = view.facts;
  const [timeSaved, cost, saved] = view.ledger;
  const split = (figure: string) => {
    const at = figure.indexOf(' ');
    return at < 0 ? [figure, ''] : [figure.slice(0, at), figure.slice(at + 1)];
  };
  const [hoursValue, hoursUnit] = split(hours.figure);
  const [fteValue, fteUnit] = split(fte.figure);
  return [
    { label: 'Time your team got back', value: hoursValue, unit: hoursUnit, sub: `${timeSaved.value} of time saved` },
    { label: 'In full-time people', value: fteValue, unit: fteUnit, sub: fte.caption.replace('about the same as ', 'about ') },
    { label: cost.label, value: cost.value, unit: '', sub: cost.caption },
    { label: saved.label, value: saved.value, unit: '', sub: saved.caption },
  ];
}

export function SkylineFooter({ view, onExplain }: { view: HeroView; onExplain: () => void }) {
  return (
    <span className="wp-skyline-foot">
      {view.meta ? <span>{view.meta.roi} · {view.meta.payback}</span> : <span>Each bar is one day of hours saved. Example split.</span>}
      <TextButton variant="secondary" size="default" type="button" onClick={onExplain}>How we calculate this</TextButton>
    </span>
  );
}
