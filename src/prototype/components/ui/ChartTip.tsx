import type { ReactNode } from 'react';

/**
 * The one chart tooltip.
 *
 * Order is fixed: when, then the figures, then the way into the rows behind them. The value is the
 * largest thing in the box, because that is what the reader came for. One mark shows one row; a time
 * column shows every series for that column, the pointed-at one first.
 *
 * It is an HTML panel rather than drawn into the SVG, so the text wraps, the swatches are real
 * elements, and the action is a focusable button. Put it inside the plot wrapper, which must be
 * `position: relative`.
 */
export interface ChartTipRow {
  label: string;
  value: string;
  /** The series colour, drawn as the swatch. Omit for a row that is not a series. */
  color?: string;
  /** A quieter row: a comparison, a total, a note. */
  muted?: boolean;
  /** Draws this row first and in full strength, for the series under the pointer. */
  lead?: boolean;
}

export function ChartTip({ when, rows, note, action, xPct, topPx = 12 }: {
  /** The period or bucket this describes: "Week of Nov 3", "Nov 7". */
  when?: ReactNode;
  rows: ChartTipRow[];
  /** A caveat that belongs next to the number it qualifies, not only in the legend. */
  note?: ReactNode;
  /** The only route into the raw rows. Omit where there is nothing to open. */
  action?: { label: string; onClick: () => void };
  /** Where the mark sits, as a percentage of the plot width. Past 60 the panel flips to the left. */
  xPct: number;
  /** Distance from the top of the plot wrapper. */
  topPx?: number;
}) {
  const ordered = [...rows].sort((a, b) => Number(b.lead ?? false) - Number(a.lead ?? false));
  const flip = xPct > 60;
  return (
    <div
      className={`dv-tip${flip ? ' is-left' : ''}${action ? ' has-action' : ''}`}
      style={{ left: `${xPct}%`, top: topPx }}
      role="status"
    >
      {when ? <b className="dv-tip-when">{when}</b> : null}
      {ordered.map((r) => (
        <span key={r.label} className={`dv-tip-row${r.muted ? ' is-muted' : ''}`}>
          {r.color ? <i style={{ background: r.color }} /> : null}
          <span className="dv-tip-lbl">{r.label}</span>
          <b className="num">{r.value}</b>
        </span>
      ))}
      {note ? <span className="dv-tip-note">{note}</span> : null}
      {action ? (
        <button type="button" className="dv-tip-act" onClick={action.onClick}>
          {action.label} <span aria-hidden="true">&rsaquo;</span>
        </button>
      ) : null}
    </div>
  );
}
