import { ITEM_TYPES, BAND_INFO } from './data';
import { useBands } from './bands';
import { usePeriod, usePerf } from './hooks';
import { bandName, flows, ft, itemCount, needsImprovement, notScored, pct, selfDelta, totals } from './logic';
import type { WorkItem } from './data';

/** The build's `W9`: the "Now" KPI strip. */
export function KpiStrip({ js, label = 'Overall performance', w }: { js: WorkItem[]; label?: string; w?: string }) {
  const { sc, kind, set } = usePerf();
  const period = usePeriod();
  useBands();
  const l = totals(js, sc);
  const d = notScored(js, sc);
  const u = needsImprovement(js, sc);
  const f = w ? `@${w}` : '';
  const p = d.low + d.failed;
  const m = selfDelta(flows(js, sc, false, kind));
  const g = m === null ? null : Math.round(m * 10) / 10;
  const mix = ITEM_TYPES.map((j) => ({ ...j, v: js.filter((S) => S.t === j.id).reduce((S, C) => S + itemCount(C, sc), 0) })).filter((j) => j.v > 0);
  const share = u / (l.v || 1);
  const raw = mix.map((j) => (j.v / (l.v || 1)) * 100);
  const pc = raw.map(Math.floor);
  // Largest remainder: shares add up to exactly 100.
  raw
    .map((j, S) => ({ i: S, f: j - pc[S] }))
    .sort((j, S) => S.f - j.f)
    .slice(0, Math.max(0, 100 - pc.reduce((j, S) => j + S, 0)))
    .forEach(({ i }) => {
      pc[i]++;
    });
  const vsPrev = period.prevLabel.replace(/^P/, 'p');
  return (
    <div className="po-kstrip">
      <article className="po-ks is-hero">
        <span className="po-ks-lbl">{label}</span>
        <p className="po-ks-score num">
          <b>{ft(l.s)}</b>
          <small>/ 5</small>
          <em>{bandName(l.s)}</em>
        </p>
        {g === null ? null : (
          <span className={`po-chip po-self ${g > 0 ? 'is-ok' : g < 0 ? 'is-bad' : ''}`} title={`vs ${vsPrev}`}>
            {g > 0 ? '▲' : g < 0 ? '▼' : '→'} {g > 0 ? '+' : ''}
            {g.toFixed(1)}
            <span className="sr-only"> vs {vsPrev}</span>
          </span>
        )}
      </article>
      <article className="po-ks">
        <span className="po-ks-lbl">Items scored</span>
        <p className="po-ks-val num">{l.v.toLocaleString()}</p>
        <span className="po-ks-bar is-mix" role="img" aria-label={mix.map((j, S) => `${j.name} ${j.v.toLocaleString()}, ${pc[S]}%`).join('; ')}>
          {mix.map((j) => (
            <i key={j.id} style={{ flexGrow: j.v, background: j.c }} title={`${j.name}: ${j.v.toLocaleString()}`} />
          ))}
        </span>
        <ul className="po-ks-keys" aria-hidden="true">
          {mix.map((j, S) => (
            <li key={j.id}>
              <i style={{ background: j.c }} />
              {j.name}
              <b className="num">{pc[S]}%</b>
            </li>
          ))}
        </ul>
      </article>
      <article className="po-ks">
        <span className="po-ks-lbl">{BAND_INFO[0].n}</span>
        <p className="po-ks-val num">
          {u.toLocaleString()}
          <small>{pct(share)}</small>
        </p>
        <span className="po-ks-bar" aria-hidden="true">
          <i className="is-warn" style={{ width: `${Math.min(100, share * 100)}%` }} />
        </span>
        <button type="button" className="po-go po-ks-go" onClick={() => set({ rc: `a.all${f}` })}>
          See them {'›'}
        </button>
      </article>
      <article className="po-ks">
        <span className="po-ks-lbl">Not scored</span>
        <p className="po-ks-val num">{p.toLocaleString()}</p>
        <p className="po-ks-note">
          {d.low.toLocaleString()} to check, {d.failed.toLocaleString()} not scored
        </p>
        <button type="button" className="po-go po-ks-go" onClick={() => set({ why: `conf${f}` })}>
          Review {'›'}
        </button>
      </article>
    </div>
  );
}
