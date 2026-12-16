import { useState, type ReactNode } from 'react';
import workersSprite from '../../../../assets/onboarding/workers.png';
import { SPLIT, type CrewRow } from './data';

/** Small trend line with a dot on the latest value. Decorative: the number beside it carries the meaning. */
export function Sparkline({ series }: { series: number[] }) {
  const w = 240;
  const h = 56;
  const max = Math.max(...series);
  const min = Math.min(...series);
  const pts = series.map((v, i) => [(i / (series.length - 1)) * (w - 8) + 2, h - 6 - ((v - min) / (max - min || 1)) * (h - 14)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg className="shp-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L${lx} ${h} L2 ${h}Z`} className="shp-spark-fill" />
      <path d={line} className="shp-spark-line" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="4" className="shp-spark-dot" />
    </svg>
  );
}

/** One bar split into the four outcomes, with a legend. Always labelled: the steps are one colour family. */
export function SplitBar() {
  return (
    <div>
      <div className="shp-bar" role="img" aria-label={SPLIT.map((s) => `${s.label} ${s.pct}%`).join(', ')}>
        {SPLIT.map((s) => (
          <i key={s.id} style={{ width: `${s.pct}%`, background: `var(--shp-ch-${s.slot})` }} />
        ))}
      </div>
      <div className="shp-bar-leg">
        {SPLIT.map((s) => (
          <span key={s.id}>
            <i style={{ background: `var(--shp-ch-${s.slot})` }} />
            {s.label} <b className="num">{s.pct}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Pill({ tone, children }: { tone: 'ok' | 'warn' | 'bad'; children: ReactNode }) {
  return <span className={`shp-pill shp-pill-${tone}`}>{children}</span>;
}

/** A framed block inside an answer: title, a basis on the right, then content. */
export function Block({ title, meta, children }: { title: string; meta?: string; children: ReactNode }) {
  return (
    <div className="shp-block">
      <div className="shp-block-h">
        {title}
        {meta ? <span>{meta}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function DataTable({ head, rows, right = [], limit }: { head: string[]; rows: ReactNode[][]; right?: number[]; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = limit && !all ? rows.slice(0, limit) : rows;
  return (
    <>
      <table className="shp-table">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} className={right.includes(i) ? 'r' : undefined}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, i) => (
                <td key={i} className={right.includes(i) ? 'r num' : undefined}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {limit && !all && rows.length > limit ? (
        <button type="button" className="shp-more" onClick={() => setAll(true)}>Show all {rows.length}</button>
      ) : null}
    </>
  );
}

export function LineChart({ data, target, days }: { data: number[]; target: number; days: Record<number, string> }) {
  const W = 720;
  const H = 200;
  const L = 36;
  const R = 12;
  const T = 12;
  const B = 26;
  const min = 30;
  const max = 60;
  const x = (i: number) => L + (i / (data.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const last = data.length - 1;
  const path = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return (
    <div className="shp-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Solved by digit workers fell from ${data[0]}% to ${data[last]}% over ${data.length} days, still above the ${target}% target`}>
        {[30, 40, 50, 60].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="shp-grid" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" className="shp-axis">{v}%</text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={y(target)} y2={y(target)} className="shp-target" />
        <path d={path} className="shp-series" />
        <circle cx={x(last)} cy={y(data[last])} r="5" className="shp-series-dot" />
        <text x={x(last) - 8} y={y(data[last]) - 10} textAnchor="end" className="shp-end">{data[last]}%</text>
        {Object.entries(days).map(([i, label]) => (
          <text key={i} x={x(Number(i))} y={H - 6} textAnchor="middle" className="shp-axis">{label}</text>
        ))}
      </svg>
      <div className="shp-legend">
        <span><i /> Solved by digit workers</span>
        <span><i className="t" /> Target {target}%</span>
      </div>
    </div>
  );
}

export type ChoiceOption = { id: string; title: string; hint: string };

/** Pick one. After a pick the others fade and the picked one stays marked. Keys 1 to 9 pick too (handled by the page). */
export function Choice({ question, options, picked, onPick }: { question: string; options: ChoiceOption[]; picked?: string; onPick: (id: string, title: string) => void }) {
  return (
    <div className={`shp-choice${picked ? ' is-done' : ''}`} role="group" aria-label={question}>
      <div className="shp-choice-q">{question}</div>
      {options.map((o, i) => (
        <button
          key={o.id + i}
          type="button"
          className={`shp-opt${picked === o.id ? ' is-picked' : ''}`}
          disabled={Boolean(picked)}
          data-choice-key={i + 1}
          onClick={() => onPick(o.id, o.title)}
        >
          <span className="shp-key">{i + 1}</span>
          <span>
            <b>{o.title}</b>
            {o.hint ? <span>{o.hint}</span> : null}
          </span>
        </button>
      ))}
    </div>
  );
}

/** A worker's icon, cropped from the same sprite as the Crews sidebar. */
export function CrewIcon({ crop }: { crop: CrewRow['crop'] }) {
  return (
    <span className="shp-av" aria-hidden="true">
      <img src={workersSprite} alt="" style={{ width: crop.imgW, height: crop.imgH, left: crop.left, top: crop.top }} />
    </span>
  );
}
