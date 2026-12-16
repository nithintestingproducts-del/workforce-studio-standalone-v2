import { useState } from 'react';
import { Card, CardHeader, ChartTip, usePlotWidth } from '../../../../components/ui';
import { num } from '../../../../lib/roi/format';
import { PERIODS, type PeriodKey } from '../../../../lib/roi/periods';
import { TREND } from '../../../../lib/economics/data';
import type { SpecView } from '../../../../lib/economics/spec';
import { drillProps, openDrill } from '../drill/store';
import type { Drill } from '../../../../lib/economics/records';

export const WORKER_TONE = { conc: 'w1', tr: 'w2', sh: 'w4', hh: 'w5', kc: 'w3' } as const;
const KEY = { conc: 'concierge', tr: 'resolver', sh: 'software', hh: 'hardware', kc: 'curator' } as const;

function niceStep(max: number) {
  const raw = max / 3;
  const p = 10 ** Math.floor(Math.log10(raw || 1));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

/** What the pointer is on: enough to build the shared tooltip for it. */
type Tip = { xPct: number; when: string; label: string; value: string; color: string; drill?: Drill; title?: string };

/** An ambient Digit the model has no worker row for (Agent Concierge): drawn as one more series, taking `share` of every bar. */
export type AmbientSeries = { id: string; name: string; share: number };
const toneOf = (id: string) => (WORKER_TONE as Record<string, string>)[id] ?? 'w6';
const drillOf = (id: string): Drill | null => ((KEY as Record<string, string>)[id] ? ({ worker: (KEY as Record<string, string>)[id] } as Drill) : null);

/** Workers that are not switched on yet: they have created no capacity, so they are in the legend with no bars. */
const NOT_ENABLED = ['Automation Architect', 'Insights Finder'] as const;

/** Stacked bars of capacity created per day, week or month, split by worker. */
export function CapacityOverTime({ v, period, ambient }: { v: SpecView; period: PeriodKey; ambient?: AmbientSeries }) {
  // The bar totals stay the crew's. An ambient Digit takes its share of each bar, so every other series gives up a little.
  const series: { label: string; total: number; byWorker: Record<string, number> }[] = ambient
    ? v.capacitySeries.map((p) => ({ ...p, byWorker: { ...Object.fromEntries(Object.entries(p.byWorker).map(([k, h]) => [k, h * (1 - ambient.share)])), [ambient.id]: p.total * ambient.share } as Record<string, number> }))
    : v.capacitySeries;
  const rows: { id: string; name: string }[] = [...v.crew.workers.map((w) => ({ id: w.id as string, name: w.name })), ...(ambient ? [{ id: ambient.id, name: ambient.name }] : [])];
  // The shared grid. The width is the panel's, so one unit is one CSS pixel and the labels keep
  // --fs-caption instead of being scaled with the card.
  const [plot, W] = usePlotWidth(320);
  const H = 200, L = 44, R = 16, T = 24, B = 32;
  const max = Math.max(...v.capacitySeries.map((p) => p.total));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const y = (h: number) => T + (1 - h / top) * (H - T - B);
  const slot = (W - L - R) / v.capacitySeries.length;
  const bw = Math.min(74, slot * 0.6);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const alt = `Capacity created per ${TREND[period].unit}: ${v.capacitySeries.map((p) => `${p.label} ${num(p.total)} hrs`).join(', ')}.`;
  const [tip, setTip] = useState<Tip | null>(null);
  // One handler for pointer and keyboard, so the tooltip opens on focus too.
  const show = (w: { id: string; name: string }, p: { label: string; byWorker: Record<string, number> }, cx: number) =>
    setTip({ xPct: (cx / W) * 100, when: `${TREND[period].unit === 'day' ? '' : `${TREND[period].unit} of `}${p.label}`, label: w.name, value: `${num(p.byWorker[w.id])} hrs`, color: w.id === ambient?.id ? 'color-mix(in srgb, var(--dv-c1) 55%, var(--surface-card))' : `var(--dv-c${w.id === 'conc' ? 1 : w.id === 'tr' ? 2 : 5})` });

  return (
    <Card className="eco-panel">
      <CardHeader title="Capacity created over time" meta={`By ${TREND[period].unit} · auto-grouped for ${PERIODS[period].days} days`} />
      <div className="eco-plot" ref={plot}>
      <svg className="eco-trend" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={alt}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="eco-trend-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text className="eco-trend-axis" x={L - 8} y={y(t) + 4} textAnchor="end">{num(t)}</text>
          </g>
        ))}
        {series.map((p, i) => {
          const x = L + i * slot + (slot - bw) / 2;
          let base = 0;
          return (
            <g key={p.label}>
              {rows.map((w) => {
                const h = p.byWorker[w.id];
                const drill = drillOf(w.id);
                const top = y(base + h);
                const cx = x + bw / 2;
                const rect = (
                  <rect
                    key={w.id}
                    className={`eco-bar-seg is-${toneOf(w.id)}${drill ? ' eco-drillable' : ''} dv-smark${tip && tip.label !== w.name ? ' dv-dim-soft' : ''}`}
                    tabIndex={0}
                    {...(drill ? {
                      role: 'button',
                      'aria-label': `${w.name}, ${p.label}: view items`,
                      onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrill(`${w.name}: work handled`, drill); } },
                      onClick: () => openDrill(`${w.name}: work handled`, drill),
                    } : { role: 'img', 'aria-label': `${w.name}, ${p.label}: ${num(p.byWorker[w.id])} hrs` })}
                    onMouseEnter={() => show(w, p, cx)}
                    onMouseLeave={() => setTip(null)}
                    onFocus={() => show(w, p, cx)}
                    onBlur={() => setTip(null)}
                    x={x}
                    width={bw}
                    y={top + 2}
                    height={Math.max(0, y(base) - top - 2)}
                    /* Capped at half the height, so a thin segment is a bar and not a lozenge. */
                    rx={Math.min(4, Math.max(0, (y(base) - top - 2) / 2))}
                  />
                );
                base += h;
                return rect;
              })}
              <text className="eco-trend-callout" x={x + bw / 2} y={y(p.total) - 6} textAnchor="middle">{num(p.total)}</text>
              <text className="eco-trend-axis" x={x + bw / 2} y={H - 10} textAnchor="middle">{p.label}</text>
            </g>
          );
        })}
      </svg>
      {tip ? (
        <ChartTip
          xPct={tip.xPct}
          when={tip.when}
          rows={[{ label: tip.label, value: tip.value, color: tip.color }]}
        />
      ) : null}
      </div>
      <p className="eco-legend">
        {rows.map((w) => {
          const drill = drillOf(w.id);
          return (
            <span key={w.id} {...(drill ? drillProps(`${w.name}: work handled`, drill) : {})}>
              <i className={`eco-dot is-${toneOf(w.id)}`} />{w.name}
            </span>
          );
        })}
        {NOT_ENABLED.map((name) => <span key={name}><i className="eco-dot" style={{ background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--text-muted)' }} />{name}</span>)}
      </p>
    </Card>
  );
}

/** Treemap of work handled by topic: three columns, tiles sized by hours saved. Hover or focus shows items and MTTR. */
export function Topics({ v }: { v: SpecView }) {
  // Sized and ordered by hours saved, so the topics where the crew gives back the most time lead.
  const byHours = [...v.topics].sort((a, b) => b.hours - a.hours);
  const cols = [byHours.slice(0, 2), byHours.slice(2, 4), byHours.slice(4)];
  const alt = `Hours saved by topic: ${byHours.map((t) => `${t.name} ${num(t.hours)} hrs`).join(', ')}.`;
  // Colour is a step of one hue, set by hours saved, so it repeats the size encoding instead of
  // inventing a second meaning. It used to be seven hues assigned by position in the layout, which
  // made a tile's colour say nothing at all while looking as though it did.
  const most = Math.max(1, ...byHours.map((t) => t.hours));
  const step = (hours: number) => Math.min(5, Math.max(1, Math.ceil((hours / most) * 5)));
  const [tip, setTip] = useState<{ xPct: number; topPx: number; name: string; hours: number; items: number; mttr: string | number } | null>(null);
  return (
    <Card className="eco-panel">
      <CardHeader title="Value generated by topic" meta="Size and colour are hours saved · hover for items and average resolution time, select for items" />
      <div className="eco-plot eco-tree-wrap">
        <div className="eco-tree" role="img" aria-label={alt}>
          {cols.map((col, c) => (
            <div key={c} className="eco-tree-col" style={{ flexGrow: col.reduce((s, t) => s + t.hours, 0) }}>
              {col.map((t) => {
                // The tooltip sits outside the tile. It used to slide up inside it and cover the very
                // label it came from, which is the one thing a tooltip must not do.
                const at = (e: { currentTarget: HTMLElement }) => {
                  const tile = e.currentTarget;
                  const wrap = tile.closest('.eco-tree-wrap') as HTMLElement | null;
                  if (!wrap) return;
                  const a = tile.getBoundingClientRect(), b = wrap.getBoundingClientRect();
                  // Anchored under the tile, so it never covers the label it came from. Tiles fill
                  // the whole area, so there is no room above or inside one.
                  setTip({
                    xPct: ((a.left + a.width / 2 - b.left) / b.width) * 100,
                    topPx: a.bottom - b.top + 8,
                    name: t.name, hours: t.hours, items: t.items, mttr: t.mttr,
                  });
                };
                return (
                  <div key={t.id} {...drillProps(`Topic: ${t.name}`, { topic: t.name })} className={`eco-tree-tile is-s${step(t.hours)} eco-drillable dv-mark`} style={{ flexGrow: t.hours }}
                    onMouseEnter={at} onMouseLeave={() => setTip(null)} onFocus={at} onBlur={() => setTip(null)}>
                    <b>{t.name}</b>
                    <span className="num">{num(t.hours)} hrs saved</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {tip ? (
          <ChartTip
            xPct={tip.xPct}
            topPx={tip.topPx}
            when={tip.name}
            rows={[
              { label: 'Hours saved', value: `${num(tip.hours)} hrs` },
              { label: 'Items', value: num(tip.items), muted: true },
              { label: 'Average resolution time (MTTR)', value: String(tip.mttr), muted: true },
            ]}
          />
        ) : null}
      </div>
      {/* Zone 4: the scale the tints mean, below the plot like every other legend. */}
      <p className="eco-legend eco-scale" aria-label="Colour key">
        <span>Fewer hours saved</span>
        {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`eco-dot is-s${n}`} />)}
        <span>More</span>
      </p>
    </Card>
  );
}

/** Daily (or weekly for 90 days) distinct requesters. Weekend days are drawn quieter. */
export function RequestersChart({ v }: { v: SpecView }) {
  const s = v.requesters.series;
  // The shared strip grid, drawn at the panel's real width. R was 0, so the last bar met the edge.
  const [plot, W] = usePlotWidth(320);
  const H = 160, L = 44, R = 16, B = 32, T = 24;
  const max = Math.max(...s.map((p) => p.value));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const y = (n: number) => T + (1 - n / top) * (H - T - B);
  const slot = (W - L - R) / s.length;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const every = Math.ceil(s.length / 6);
  const hasQuiet = s.some((p) => p.quiet);
  const [tip, setTip] = useState<Tip | null>(null);
  // One handler for pointer and keyboard, so the tooltip opens on focus as well as hover.
  const show = (p: { label: string; value: number; quiet?: boolean }, cx: number) =>
    setTip({
      xPct: (cx / W) * 100,
      when: p.label,
      label: p.quiet ? 'Weekend requesters' : 'Weekday requesters',
      value: num(p.value),
      color: p.quiet ? 'var(--eco-c, var(--surface-sunken))' : 'var(--dv-c1)',
      drill: { } as Drill,
      title: `Requesters on ${p.label}`,
    });
  return (
    <div className="eco-req-chart">
      <div className="eco-plot" ref={plot}>
      <svg className="eco-trend" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Distinct requesters: ${s.map((p) => `${p.label} ${p.value}`).join(', ')}.`}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="eco-trend-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
          <text className="eco-trend-axis" x={L - 8} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      {s.map((p, i) => {
        const cx = L + i * slot + slot / 2;
        const topY = y(p.value);
        return (
          <g key={p.label}>
            <rect
              className={`eco-bar-seg dv-smark ${p.quiet ? 'is-rest' : 'is-w1'}`}
              tabIndex={0}
              role="img"
              aria-label={`${p.label}: ${p.value} ${p.quiet ? 'weekend' : 'weekday'} requesters`}
              x={L + i * slot + 2}
              width={Math.max(1, slot - 4)}
              y={topY}
              height={y(0) - topY}
              rx={Math.min(4, Math.max(0, (y(0) - topY) / 2))}
              onMouseEnter={() => show(p, cx)}
              onMouseLeave={() => setTip(null)}
              onFocus={() => show(p, cx)}
              onBlur={() => setTip(null)}
            />
            {i % every === 0 ? <text className="eco-trend-axis" x={cx} y={H - 10} textAnchor="middle">{p.label}</text> : null}
          </g>
        );
      })}
      </svg>
      {tip ? <ChartTip xPct={tip.xPct} when={tip.when} rows={[{ label: tip.label, value: tip.value, color: tip.color }]} /> : null}
      </div>
      {/* Zone 4: below the plot, left aligned, like every other chart. This sat above the plot, and
          only when a weekend happened to fall in range, so the chart jumped as the period changed. */}
      {hasQuiet ? (
        <p className="eco-legend">
          <span><i className="eco-dot is-w1" />Weekdays</span>
          <span><i className="eco-dot is-rest" />Weekends (lower volume)</span>
        </p>
      ) : null}
    </div>
  );
}
