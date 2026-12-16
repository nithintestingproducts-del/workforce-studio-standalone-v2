import { useState } from 'react';
import { useStored } from '../shared';
import { useBands } from './bands';
import { CategoryBar, DeltaChip, ScoreChip } from './bits';
import { FLOW_NAMES, VIEW_BY, WORK_TABS } from './data';
import { usePeriod, usePerf, useRubricStore } from './hooks';
import { LOW_ITEMS, bucketsFor, categoriesFor, categoryScores, compareOptions, flows, ft, lineSources, seedKey, series, type SeriesLine } from './logic';
import { bandsFor } from './bands';
import { WorkChart } from './WorkChart';

/** The build's `Dke`: tabs for the kind of requester work, with counts. */
export function WorkTabs() {
  const { kind, wt, set, jobs, sc, withHuman } = usePerf();
  if (kind === 'knowledge') return null;
  return (
    <div className="po-tabs" role="tablist" aria-label="Kind of work">
      {WORK_TABS.map((a) => {
        const count = flows(jobs, sc, withHuman, kind, a.id === 'all' ? undefined : a.id).reduce((s, r) => s + r.v, 0);
        return (
          <button key={a.id} type="button" role="tab" aria-selected={wt === a.id} onClick={() => set({ wt: a.id === 'all' ? undefined : a.id })}>
            {a.n}
            <span className="num">{count.toLocaleString()}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The build's `Oke`: the Work handled card. */
export function WorkHandled() {
  const { jobs, sc, kind, wt, withHuman, set } = usePerf();
  const raw = useRubricStore();
  const { cats, area } = categoriesFor(raw, kind);
  const period = usePeriod();
  useBands();
  const [open, setOpen] = useState<number[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [by, setBy] = useStored<string>('wh.by', 'flow');
  const [cmpStored, setCmp] = useStored<string>('wh.cmp', 'none');
  const view = VIEW_BY.some((v) => v.id === by) ? by : 'flow';
  const only = kind === 'knowledge' ? 'knowledge' : wt === 'all' ? undefined : wt;
  const human = flows(jobs, sc, true, kind, only).find((f) => f.i === 2);
  const humanScore = human && human.v > 0 ? human.s : null;
  const options = compareOptions(period, humanScore);
  const cmp = options.some((o) => o.id === cmpStored) ? cmpStored : 'none';
  const sources = lineSources(view, { jobs, sc, kind, t: only, withHuman, cats, seed: seedKey(null, wt, kind) });
  const buckets = bucketsFor(period);
  const lines = series(sources, buckets, period, cmp);
  const viewBy = VIEW_BY.find((v) => v.id === view)!;
  const delta = (l: SeriesLine) => (cmp === 'human' ? (l.human || humanScore === null ? null : l.cur - humanScore) : l.was === null ? null : l.cur - l.was);
  const moved = lines.filter((l) => !l.human && delta(l) !== null);
  const movedTotal = moved.reduce((s, l) => s + l.v, 0) || 1;
  const avgDelta = Math.round((moved.reduce((s, l) => s + delta(l)! * l.v, 0) / movedTotal) * 10) / 10;
  const total = lines.reduce((s, l) => s + l.v, 0) || 1;
  const cmpName = options.find((o) => o.id === cmp)!.n;
  const toggle = (i: number) => setOpen((s) => (s.includes(i) ? s.filter((k) => k !== i) : [...s, i]));
  const onPick = (id: string | null) => {
    setPick(id);
    const f = lines.find((l) => l.id === id)?.flow;
    if (f) setOpen((s) => (s.includes(f.i) ? s : [...s, f.i]));
  };
  const tab = WORK_TABS.find((w) => w.id === wt)!;
  const Delta = ({ l }: { l: SeriesLine }) => {
    const d = delta(l);
    return d === null ? null : cmp === 'human' ? (
      <span className="po-chip is-brand">
        {d >= 0 ? '+' : ''}
        {d.toFixed(1)} vs Human
      </span>
    ) : (
      <DeltaChip d={Math.round(d * 10) / 10} />
    );
  };
  return (
    <div className="po-card po-work">
      <div className="po-row po-wrap">
        <div className="po-sp">
          <h3 className="po-h3">Work handled</h3>
          <p className="po-note">
            Score out of 5 by {viewBy.of}, {buckets.length > 1 && period.days <= 7 ? 'per day' : 'per week'}, for {kind === 'knowledge' ? 'articles' : tab.n.toLowerCase()}. Click a line to focus it.
          </p>
        </div>
        <div className="po-wh-ctl">
          <label className="perf-select">
            <span>View by</span>
            <select
              value={view}
              onChange={(e) => {
                setBy(e.target.value);
                setPick(null);
              }}
              aria-label="View by"
            >
              {VIEW_BY.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.n}
                </option>
              ))}
            </select>
          </label>
          <label className="perf-select po-cmp">
            <span>Compare</span>
            <select value={cmp} onChange={(e) => setCmp(e.target.value)} aria-label="Compare with">
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.n}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="po-wh-sum">
        {cmp === 'none' ? (
          <span className="po-note">
            <b>{period.label}</b>
          </span>
        ) : cmp === 'human' ? (
          <>
            <span className="po-chip is-brand">
              {avgDelta >= 0 ? '+' : ''}
              {avgDelta.toFixed(1)} vs Human
            </span>
            <span className="po-note">
              <b>{period.label}</b>. Human only scored {humanScore!.toFixed(1)}.
            </span>
          </>
        ) : (
          <>
            <DeltaChip d={avgDelta} />
            <span className="po-note">
              <b>{period.label}</b> against {cmpName.replace(/^[PS]/, (c) => c.toLowerCase())}
            </span>
          </>
        )}
      </p>
      <WorkChart lines={lines} buckets={buckets} cmp={cmp} human={humanScore} gap={cmp === 'human' && view === 'flow'} target={bandsFor(only)[1]} label={`Score by ${viewBy.of}, ${period.label}`} pick={pick} onPick={onPick} />
      <ul className="po-keys is-row po-wh-key" aria-label="Chart key">
        <li>
          <i className="is-solid" />
          This period
        </li>
        {cmp === 'prev' || cmp === 'month' ? (
          <li>
            <i className="is-dash" />
            {cmpName.replace(/ \(.*\)$/, '')}
          </li>
        ) : null}
        {cmp === 'human' && view === 'flow' ? (
          <li>
            <i className="is-gap" />
            Gap between Autonomous and Human only
          </li>
        ) : null}
        <li>
          <i className="is-hollow" />
          Fewer than {LOW_ITEMS} items
        </li>
      </ul>
      <ul className="po-flows">
        {view === 'flow'
          ? lines.map((l) => {
              const f = l.flow!;
              const rows = categoryScores(cats, f.s, seedKey(f.i, wt, kind));
              const expanded = open.includes(f.i);
              return (
                <li className="po-flow-item" key={f.i}>
                  <button type="button" className="po-flow is-toggle" aria-expanded={expanded} aria-controls={`po-fc-${f.i}`} onClick={() => toggle(f.i)}>
                    <span className="po-chev-i" aria-hidden="true">
                      {'›'}
                    </span>
                    <i className="po-sw" style={{ background: f.c }} />
                    <span className="po-flow-nm">
                      {FLOW_NAMES[f.i]}
                      {f.i === 0 ? <em> (Digital Worker only)</em> : null}
                    </span>
                    <b className="num">{f.v.toLocaleString()}</b>
                    <span className="po-muted num">{Math.round((f.v / total) * 100)}%</span>
                    {expanded ? null : <em className="po-wk-n">{rows.length} categories</em>}
                    <Delta l={l} />
                    <ScoreChip s={f.s} t={only} />
                  </button>
                  {expanded ? (
                    <ul id={`po-fc-${f.i}`} className="po-jobs" aria-label={`${FLOW_NAMES[f.i]} score by rubric category`}>
                      {rows.map((c) => (
                        <CategoryBar key={c.c.id} c={c} t={only} onOpen={() => set({ rc: `${f.i}.${wt}.${c.c.id}` })} />
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })
          : lines.map((l) => {
              const open1 = l.cat ? () => set({ rc: `a.${wt}.${l.cat}` }) : undefined;
              const inner = (
                <>
                  <i className="po-sw" style={{ background: l.c }} />
                  <span className="po-flow-nm">
                    {l.n}
                    {l.sub ? <em> {l.sub}</em> : null}
                  </span>
                  {l.cat ? null : (
                    <>
                      <b className="num">{l.v.toLocaleString()}</b>
                      <span className="po-muted num">{Math.round((l.v / total) * 100)}%</span>
                    </>
                  )}
                  <Delta l={l} />
                  <ScoreChip s={l.s} t={only} />
                  {open1 ? (
                    <span className="po-muted" aria-hidden="true">
                      {'›'}
                    </span>
                  ) : null}
                </>
              );
              return (
                <li className="po-flow-item" key={l.id}>
                  {open1 ? (
                    <button type="button" className="po-flow is-toggle" onClick={open1} aria-label={`${l.n}, ${ft(l.s)}. Open rubric scores`}>
                      {inner}
                    </button>
                  ) : (
                    <div className="po-flow is-toggle is-static">{inner}</div>
                  )}
                </li>
              );
            })}
      </ul>
      <p className="po-legend">
        Categories come from your {area} rubric{kind === 'tickets' ? ', which also scores conversations' : ''}. Colour shows the band you set.
        {kind === 'tickets' && view === 'flow' ? ' Human only is the baseline and is not part of the Items scored card.' : ''}
        {view === 'group' ? ' Groups are example teams in this workspace.' : ''}
      </p>
    </div>
  );
}

