import { Badge, Card, CardHeader, DeltaText, usePlotWidth } from '../../../../components/ui';
import { num, pct } from '../../../../lib/roi/format';
import type { Block } from '../../../../lib/economics/workers';
import { Kpi } from '../Kpi';
import { drillProps } from '../drill/store';
import { CapacityInfo, InfoPopover } from '../InfoPopover';

const TONES = ['w1', 'w2', 'w3', 'deflected', 'warn'] as const;
const sum = (xs: { value: number }[]) => xs.reduce((s, x) => s + x.value, 0);

function Flow({ b }: { b: Extract<Block, { kind: 'flow' }> }) {
  const t = sum(b.parts);
  return (
    <Card className="eco-panel is-wide">
      <CardHeader title={b.title} meta={b.meta} />
      <div className="eco-fbar is-tile" role="img" aria-label={b.parts.map((p) => `${p.label} ${num(p.value)}`).join(', ')}>
        {b.parts.map((p) => { const dp = drillProps(`${b.title}: ${p.label}`, p.drill); return <span key={p.label} {...dp} className={`is-${p.tone} ${dp.className ?? ''}`} style={{ flexGrow: p.value }}>{pct((p.value / t) * 100)}</span>; })}
      </div>
      <p className="eco-legend">
        {b.parts.map((p) => <span key={p.label} {...drillProps(`${b.title}: ${p.label}`, p.drill)}><i className={`eco-dot is-${p.tone}`} />{p.label} <b className="num">{num(p.value)}</b></span>)}
        {b.extra ? <span>{b.extra}</span> : null}
      </p>
    </Card>
  );
}

function Donut({ b }: { b: Extract<Block, { kind: 'donut' }> }) {
  const R = 44, C = 2 * Math.PI * R, t = sum(b.parts);
  let off = 0;
  return (
    <Card className="eco-panel">
      <CardHeader title={<>{b.title}{b.flag ? <Badge tone="warning" className="eco-flag">{b.flag}</Badge> : null}</>} meta={b.meta} />
      <div className="eco-donut-row is-sm">
        <div className="eco-donut is-sm" role="img" aria-label={`${b.title}: ${b.parts.map((p) => `${p.label} ${b.percent ? pct(p.value) : num(p.value)}`).join(', ')}`}>
          <svg viewBox="0 0 116 116" aria-hidden="true">
            <circle className="eco-donut-track" cx="58" cy="58" r={R} />
            {b.parts.map((p, i) => {
              const len = Math.max(1.5, (p.value / t) * C - 2.5);
              const el = <circle key={p.label} className={`eco-donut-seg is-${p.tone ?? TONES[i % TONES.length]}`} cx="58" cy="58" r={R} strokeDasharray={`${len.toFixed(1)} ${(C - len).toFixed(1)}`} strokeDashoffset={(-off).toFixed(1)} />;
              off += (p.value / t) * C;
              return el;
            })}
          </svg>
          <div className="eco-donut-center">{b.percent ? <><b className="num">{b.parts.length}</b><span>{b.unit ?? 'jobs'}</span></> : <><b className="num">{num(t)}</b><span>total</span></>}</div>
        </div>
        <ul className="eco-donut-legend">
          {b.parts.map((p, i) => (
            <li key={p.label}><i className={`eco-dot is-${p.tone ?? TONES[i % TONES.length]}`} /><span>{p.label}</span>
              <b className="num">{b.percent ? pct(p.value) : num(p.value)}</b><span className="eco-donut-pct">{b.percent ? '' : pct((p.value / t) * 100)}</span></li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Bars({ b }: { b: Extract<Block, { kind: 'bars' }> }) {
  const max = Math.max(...b.items.map((x) => x.value));
  return (
    <Card className="eco-panel">
      <CardHeader title={b.title} meta={b.meta} />
      <ul className="eco-chan">
        {b.items.map((x) => (
          <li key={x.label} {...drillProps(`${b.title}: ${x.label}`, x.drill)}><span>{x.label}</span><span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${x.value / max})` }} /></span><b className="num">{num(x.value)}</b></li>
        ))}
      </ul>
    </Card>
  );
}

function Tree({ b }: { b: Extract<Block, { kind: 'tree' }> }) {
  const cols = b.items.length <= 5 ? [b.items.slice(0, 2), b.items.slice(2)] : [b.items.slice(0, 2), b.items.slice(2, 4), b.items.slice(4)];
  // Colour steps one hue by value, the same as the crew page, so a tint means the same thing on
  // both. It was assigned by position in the layout, which made it decoration dressed as meaning.
  const most = Math.max(1, ...b.items.map((x) => x.value));
  const step = (value: number) => Math.min(5, Math.max(1, Math.ceil((value / most) * 5)));
  return (
    <Card className={`eco-panel${b.wide ? ' is-wide' : ''}`}>
      <CardHeader title={b.title} meta={b.meta} />
      <div className={`eco-tree ${b.wide ? 'is-wide' : 'is-sm'}`} role="img" aria-label={`${b.title}: ${b.items.map((x) => `${x.label} ${num(x.value)}${b.unit ? ` ${b.unit}` : ''}`).join(', ')}`}>
        {cols.map((col, c) => (
          <div key={c} className="eco-tree-col" style={{ flexGrow: sum(col) }}>
            {col.map((x) => { const dp = drillProps(`${b.title}: ${x.label}`, x.drill); return <div key={x.label} {...dp} className={`eco-tree-tile is-s${step(x.value)} ${dp.className ?? ''}`} style={{ flexGrow: x.value }}><b>{x.label}</b><span className="num">{num(x.value)}{b.unit ? ` ${b.unit}` : ''}</span></div>; })}
          </div>
        ))}
      </div>
      <p className="eco-legend eco-scale" aria-label="Colour key">
        <span>Fewer</span>
        {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`eco-dot is-s${n}`} />)}
        <span>More</span>
      </p>
    </Card>
  );
}

function Trend({ b }: { b: Extract<Block, { kind: 'trend' }> }) {
  // The shared grid, at the panel's real width so the labels keep --fs-caption.
  const [plot, W] = usePlotWidth(300);
  // A narrow panel is about 300px across, so it takes the strip height too: a 200px-tall plot in a
  // 300px-wide box reads as a column, not a trend.
  const H = 160, L = 44, R = 16, T = 24, B = 32, n = b.labels.length;
  const max = Math.max(...b.series.flatMap((s) => s.values)) * 1.15;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, n - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const f = (v: number) => (v < 10 ? v.toFixed(1) : String(Math.round(v))) + (b.suffix ?? '');
  const every = Math.ceil(n / 7);
  return (
    <Card className={`eco-panel${b.wide ? ' is-wide' : ''}`}>
      <CardHeader title={b.title} meta={b.meta} />
      {b.value ? <p className="eco-wtrend-head"><span className="num">{b.value}{b.unit ? <small>{b.unit}</small> : null}</span>{b.delta ? <DeltaText text={b.delta} /> : null}{b.note ? <span className="val-muted val-small">{b.note}</span> : null}</p> : null}
      <div className="eco-plot" ref={plot}>
      <svg className="eco-trend" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`${b.title}: ${b.series.map((s) => `${s.label} from ${f(s.values[0])} to ${f(s.values[n - 1])}`).join('; ')}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line className="eco-trend-grid" x1={L} x2={W - R} y1={y(max * t)} y2={y(max * t)} /><text className="eco-trend-axis" x={L - 8} y={y(max * t) + 4} textAnchor="end">{f(max * t)}</text></g>)}
        {b.series.map((s) => (
          <g key={s.label} className={`eco-wline${s.human ? ' is-human' : ''} is-${s.tone ?? 'w1'}`}>
            <path d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} />
            <circle cx={x(n - 1)} cy={y(s.values[n - 1])} r={4} />
          </g>
        ))}
        {b.labels.map((l, i) => (i % every === 0 || i === n - 1 ? <text key={l} className="eco-trend-axis" x={x(i)} y={H - 10} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{l}</text> : null))}
      </svg>
      </div>
      <p className="eco-legend">{b.series.map((s) => <span key={s.label}><i className={`eco-dot ${s.human ? 'is-human' : `is-${s.tone ?? 'w1'}`}`} />{s.label}</span>)}</p>
    </Card>
  );
}

/** A small trend under a KPI figure: the period's points, with the last one marked. */
export function KpiSpark({ values, label }: { values: number[]; label: string }) {
  const W = 120, H = 28, p = 3, n = values.length, lo = Math.min(...values), hi = Math.max(...values);
  const x = (i: number) => p + (i * (W - 2 * p)) / Math.max(1, n - 1), y = (v: number) => p + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (H - 2 * p);
  return (
    <svg className="eco-kpi-spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} trend, ${values[0].toFixed(1)} to ${values[n - 1].toFixed(1)}`}>
      <path d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(n - 1)} cy={y(values[n - 1])} r="3" fill="currentColor" />
    </svg>
  );
}

/** Renders any worker detail block. KPI blocks reuse the Economics KPI card. */
export function DetailBlock({ b }: { b: Block }) {
  switch (b.kind) {
    case 'kpi': return <Kpi tone={b.hero ? 'hero' : 'plain'} label={b.label} value={b.value} unit={b.unit} delta={b.delta ? <DeltaText text={b.delta} goodWhen={b.goodWhen} label="vs prior period" /> : undefined} note={b.note}
      action={b.hero ? <CapacityInfo /> : b.info ? <InfoPopover label={`What ${b.label.toLowerCase()} means`} title={b.label}><p>{b.info}</p></InfoPopover> : undefined}>{b.trend ? <KpiSpark values={b.trend} label={b.label} /> : null}</Kpi>;
    case 'flow': return <Flow b={b} />;
    case 'donut': return <Donut b={b} />;
    case 'bars': return <Bars b={b} />;
    case 'tree': return <Tree b={b} />;
    case 'trend': return <Trend b={b} />;
  }
}
