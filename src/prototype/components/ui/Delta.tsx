/**
 * The one way Monitor shows change.
 *
 * Every "this much moved over this many days" on the dashboard and the Performance tab renders
 * through this component. It derives the arrow and the colour from the sign, so no call site types
 * a glyph or picks a tone, and it knows which direction is good for the metric it is given:
 * `goodWhen="down"` is for MTTR, backlog, cost per item and time to first response, where a fall is
 * the win. The arrow always follows the number; only the colour follows whether that is good.
 *
 * Arrow plus sign plus the period text carry the meaning on their own, so the chip still reads
 * under colour vision deficiency and in forced colours.
 */

/** Movement smaller than this reads as flat, so a +0.01 never shows as a rise. */
const FLAT = { pts: 0.05, pct: 0.5 } as const;

export type DeltaUnit = 'pts' | 'pct';

export interface DeltaProps {
  /** The movement itself. `null` means there is no earlier period to compare with. */
  change: number | null;
  /** Score points (the default) or a percentage. */
  unit?: DeltaUnit;
  /** What it is measured against, as a noun phrase: "previous 7 days". */
  period?: string;
  /** Which direction is the good one. Defaults to up. */
  goodWhen?: 'up' | 'down';
  /** Drop the period from the visible text and keep it in the tooltip, for tight table cells. */
  compact?: boolean;
  /** Overrides the comparison wording entirely, for "vs Human" and the like. */
  label?: string;
  /**
   * An already-formatted magnitude, for metrics whose unit is not points or percent: "45m",
   * "2.1 pts", "1.3 h". Pass `direction` with it, because the sign is no longer readable from a
   * number. The arrow still follows `direction` and the tone still follows `goodWhen`.
   */
  amount?: string;
  /** Which way the number moved. Required alongside `amount`; ignored otherwise. */
  direction?: 'up' | 'down' | 'flat';
  /**
   * Whether to prefix the magnitude with + or −. On by default, because a change reads better
   * signed. Turn it off where the figure is a standing ratio rather than a movement ("72% faster
   * than humans"), where a sign in front of it reads as nonsense.
   */
  signed?: boolean;
}

const fmtChange = (n: number, unit: DeltaUnit) =>
  unit === 'pct' ? `${Math.round(Math.abs(n))}%` : Math.abs(n).toFixed(1);

export function Delta({ change, unit = 'pts', period, goodWhen = 'up', compact = false, label, amount, direction, signed = true }: DeltaProps) {
  const preformatted = amount !== undefined && direction !== undefined;
  if (!preformatted && (change === null || isNaN(change))) {
    return <span className="dv-delta is-none">No prior period</span>;
  }
  if (preformatted && !amount) {
    return <span className="dv-delta is-none">No prior period</span>;
  }
  const flat = preformatted ? direction === 'flat' : Math.abs(change as number) < FLAT[unit === 'pct' ? 'pct' : 'pts'];
  const up = !flat && (preformatted ? direction === 'up' : (change as number) > 0);
  const down = !flat && (preformatted ? direction === 'down' : (change as number) < 0);
  // The arrow is the direction of the number. The tone is whether that direction is the good one.
  const good = goodWhen === 'up' ? up : down;
  const bad = goodWhen === 'up' ? down : up;
  const glyph = up ? '▲' : down ? '▼' : '→';
  const sign = !signed ? '' : up ? '+' : down ? '−' : '';
  const shown = preformatted
    ? `${sign}${amount}`
    : flat ? (unit === 'pct' ? '0%' : '0.0') : `${sign}${fmtChange(change as number, unit)}`;
  const against = label ?? (period ? `vs ${period}` : '');
  const tone = good ? ' is-ok' : bad ? ' is-bad' : '';
  return (
    <span className={`dv-delta${tone}`} title={against ? `${shown} ${against}` : shown}>
      <span aria-hidden="true">{glyph}</span>
      <b className="num">{shown}</b>
      {against ? <span className={compact ? 'sr-only' : 'dv-delta-vs'}>{against}</span> : null}
    </span>
  );
}

/**
 * Reads a movement off a formatted string. Some worker data still carries its change as text
 * ("▲ 12%"), and some of those strings are not movements at all but standing comparisons
 * ("72% faster", "Humans: 7.5 hrs"). Only the first kind becomes a chip.
 */
export function deltaFromText(text: string): { amount: string; direction: 'up' | 'down' } | null {
  const m = text.match(/^\s*([▲▼])\s*(.+)$/);
  return m ? { amount: m[2].trim(), direction: m[1] === '▲' ? 'up' : 'down' } : null;
}

/**
 * The chip for data that has not moved to numbers yet. A string that states a comparison rather
 * than a change keeps its own wording and stays neutral, because there is no direction to colour.
 */
export function DeltaText({ text, label, goodWhen, plain = 'dv-delta is-none' }: {
  text: string;
  label?: string;
  goodWhen?: 'up' | 'down';
  /** Class for the non-movement case, where the text is a note rather than a delta. */
  plain?: string;
}) {
  const moved = deltaFromText(text);
  if (!moved) return <span className={plain}>{text}</span>;
  return <Delta change={null} amount={moved.amount} direction={moved.direction} goodWhen={goodWhen} label={label} compact={!label} />;
}
