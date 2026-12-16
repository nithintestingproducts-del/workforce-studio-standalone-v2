import type { ReactNode } from 'react';

export type KpiTone = 'hero' | 'tint' | 'pending' | 'plain';

/**
 * One Economics KPI card. `hero` is the single gradient card a tab leads with (capacity freed);
 * `tint` marks the supporting figures; `pending` is for hours not counted yet.
 */
export function Kpi({
  label,
  value,
  unit,
  note,
  delta,
  foot,
  tone = 'plain',
  action,
  children,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: string;
  note?: ReactNode;
  /** The change, as a <Delta />. A plain string is no longer accepted: the arrow and the tone
   * have to come from the sign, not from whoever wrote the call site. */
  delta?: ReactNode;
  foot?: ReactNode;
  tone?: KpiTone;
  /** A small control in the top-right corner, such as the method button. */
  action?: ReactNode;
  /** A visual under the value: a split bar or a meter. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <article className={`eco-kpi is-${tone}${className ? ` ${className}` : ''}`}>
      <header className="eco-kpi-head">
        <span className="eco-kpi-label">{label}</span>
        {action}
      </header>
      <p className="eco-kpi-value num">
        {value}
        {unit ? <span className="eco-kpi-unit">{unit}</span> : null}
      </p>
      {delta ?? null}
      {note ? <p className="eco-kpi-note">{note}</p> : null}
      {children}
      {foot ? <footer className="eco-kpi-foot">{foot}</footer> : null}
    </article>
  );
}

/** A thin segmented bar. Segments are shares of 100. */
export function SplitBar({ parts, label }: { parts: { id: string; pct: number; tone: string }[]; label?: string }) {
  return (
    <div className="eco-split" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {parts.map((p) => (
        <span key={p.id} className={`eco-split-seg is-${p.tone}`} style={{ flexGrow: Math.max(p.pct, 0.0001) }} />
      ))}
    </div>
  );
}

/** One value against a scale of 1, drawn with transform so it animates cheaply. */
export function Meter({ ratio, tone = 'brand' }: { ratio: number; tone?: string }) {
  return (
    <span className="eco-meter" aria-hidden="true">
      <i className={`is-${tone}`} style={{ transform: `scaleX(${Math.min(1, Math.max(ratio, 0.01))})` }} />
    </span>
  );
}

/**
 * Two labelled bars, digit worker against humans on the same scale, each ending in its own
 * figure. Used to explain what "Humans: Xh" means next to a time KPI, not just state it.
 */
export function CompareBars({ rows }: { rows: { id: 'dw' | 'human'; label: string; value: string; ratio: number }[] }) {
  return (
    <div className="eco-cmp" role="img" aria-label={rows.map((r) => `${r.label} ${r.value}`).join(', ')}>
      {rows.map((r) => (
        <div className="eco-cmp-row" key={r.id}>
          <i className={`eco-cmp-ico is-${r.id}`} aria-hidden="true" />
          <span className="eco-cmp-label">{r.label}</span>
          <span className="eco-cmp-track"><i className={`is-${r.id}`} style={{ width: `${Math.min(100, Math.max(r.ratio * 100, 3))}%` }} /></span>
          <span className="eco-cmp-amt num">{r.value}</span>
        </div>
      ))}
    </div>
  );
}
