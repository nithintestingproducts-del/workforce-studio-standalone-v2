import { useState } from 'react';
import { useBands, bandsFor } from './bands';
import { CategoryBar, Pager, ScoreChip, TicketRow } from './bits';
import { BAND_INFO, ITEM_TYPES } from './data';
import { usePerf, useRubricStore, useScope } from './hooks';
import { bandKey, bandName, byTypeTotals, categoriesFor, categoryScores, ft, inSubtopic, subtopicNodes, TICKETS, topicNodes, typesFor, type TopicNode } from './logic';

/** The build's `Mke`: the treemap. */
function Treemap({ nodes, sel, many, onPick }: { nodes: TopicNode[]; sel?: string; many: boolean; onPick: (n: TopicNode) => void }) {
  const cols: TopicNode[][] = [];
  if (nodes.length <= 3) nodes.forEach((a) => cols.push([a]));
  else for (let a = 0, l = 2; a < nodes.length; a += l, l++) cols.push(nodes.slice(a, a + l));
  const typeOf = (n: TopicNode) => ITEM_TYPES.find((l) => l.id === n.t)!.name;
  return (
    <div className={`po-tree${nodes.length <= 3 ? ' is-sub' : ''}`}>
      {cols.map((col, i) => {
        const colTotal = col.reduce((u, f) => u + f.v, 0);
        return (
          <div className="po-tree-col" key={i} style={{ flexGrow: colTotal }}>
            {col.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`po-tile is-${bandKey(d.s, d.t)}${d.v / colTotal < 0.25 && col.length > 2 ? ' is-sm' : ''}`}
                style={{ flexGrow: d.v }}
                aria-pressed={sel === d.id}
                onClick={() => onPick(d)}
                aria-label={`${d.n}${many ? `, ${typeOf(d)}` : ''}: ${d.v} items, ${ft(d.s)}, ${bandName(d.s, d.t)}`}
              >
                <span className="po-tile-nm">
                  <b>{d.n}</b>
                  {many ? <span>{typeOf(d)}</span> : null}
                </span>
                <span className="po-tile-ft">
                  <span className="num">{d.v.toLocaleString()} items</span>
                  <span className="po-tile-s">
                    <b className="num">{ft(d.s)}</b> {bandName(d.s, d.t)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** The build's `Fke`: the colour key under the treemap. */
function ColourKey({ t }: { t?: string }) {
  const [lo, hi] = bandsFor(t);
  const upper = (i: number) => ft(Math.round((i - 0.1) * 10) / 10);
  const text = [`below ${ft(lo)}`, `${ft(lo)} to ${upper(hi)}`, `${ft(hi)} and up`];
  return (
    <ul className="po-keys is-row is-tiles" aria-label="Colour key">
      {BAND_INFO.map((i, a) => (
        <li key={i.n}>
          <i className={`is-${i.k}`} />
          {i.n} <span className="po-muted num">{text[a]}</span>
        </li>
      ))}
    </ul>
  );
}

const DAILY_VIEWS: [string, string][] = [
  ['filter', 'Selected period'],
  ['week', 'Weekly'],
  ['month', 'Monthly'],
];

/** The build's `Vke`: "Topics by score". */
export function TopicsByScore() {
  const { jobs, sc, kind, wt, visible, openTicket } = usePerf();
  const { cats } = categoriesFor(useRubricStore(), kind);
  useBands();
  const daily = useScope().period === '1d';
  const [view, setView] = useState('filter');
  const scale = !daily || view === 'filter' ? sc : view === 'week' ? 7 / 30 : 1;
  const types = typesFor(kind, wt);
  const nodes = topicNodes(types.map((t) => ({ t, ...byTypeTotals(jobs, scale, t) })).filter((t) => t.v > 0));
  const [pickState, setPick] = useState<{ tp?: string; sub?: string }>({});
  const topic = nodes.find((n) => n.id === pickState.tp);
  const shown = topic ? subtopicNodes(topic) : nodes;
  const sub = topic ? shown.find((n) => n.id === pickState.sub) : undefined;
  const tickets =
    topic && sub
      ? TICKETS.filter((t) => visible(t.chain) && t.type === topic.t && inSubtopic(t, topic.id, sub.id)).sort((a, b) => Number(b.gate) - Number(a.gate) || a.s - b.s)
      : [];
  return (
    <div className="po-card">
      <div className="po-row po-wrap">
        <div className="po-sp">
          <h3 className="po-h3">Topics by score</h3>
          <p className="po-note">{topic ? `Subtopics of ${topic.n}. Pick one for its scores and tickets.` : 'Size is items, colour is your score band. Pick a topic for its subtopics.'}</p>
        </div>
        {topic ? (
          <nav className="po-crumbs" aria-label="Topic path">
            <button type="button" className="po-go" onClick={() => setPick({})}>
              All topics
            </button>
            <span aria-hidden="true">{'›'}</span>
            {sub ? (
              <>
                <button type="button" className="po-go" onClick={() => setPick({ tp: topic.id })}>
                  {topic.n}
                </button>
                <span aria-hidden="true">{'›'}</span>
                <b>{sub.n}</b>
              </>
            ) : (
              <b>{topic.n}</b>
            )}
          </nav>
        ) : null}
      </div>
      {daily ? (
        <div className="po-tnote" role="note">
          <span>
            <b>Topics are not generated for daily runs.</b> Your scoring frequency is Every day, and topics need at least a week of tickets to group.{' '}
            {view === 'filter' ? 'Showing topics for the period selected above.' : `Showing topics for the last ${view === 'week' ? 'week' : 'month'}.`}
          </span>
          <div className="perf-seg" role="group" aria-label="Topics view">
            {DAILY_VIEWS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => {
                  setView(id);
                  setPick({});
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <Treemap nodes={shown} sel={pickState.sub} many={!topic && types.length > 1} onPick={(n) => setPick(topic ? { tp: topic.id, sub: n.id === pickState.sub ? undefined : n.id } : { tp: n.id })} />
      <ColourKey t={types.length === 1 ? types[0] : undefined} />
      {topic && sub ? (
        <div className="po-tdetail">
          <div className="po-row po-wrap">
            <b className="po-sp">
              {topic.n} {'›'} {sub.n}
            </b>
            <span className="po-note num">{sub.v.toLocaleString()} items</span>
            <ScoreChip s={sub.s} t={sub.t} />
          </div>
          <div className="po-two is-tight">
            <div>
              <h4 className="po-cap">Score by rubric category</h4>
              <ul className="po-jobs is-flat">
                {categoryScores(cats, sub.s, `topic.${sub.id}.${kind}`).map((c) => (
                  <CategoryBar key={c.c.id} c={c} t={sub.t} />
                ))}
              </ul>
            </div>
            <div>
              <h4 className="po-cap">Tickets {'\xB7'} lowest first</h4>
              {tickets.length ? (
                <Pager rows={tickets} rowKey={(t) => t.id} label={`${sub.n} tickets`} render={(t) => <TicketRow key={t.id} id={t.id} subject={t.topic} s={t.s} gate={t.gate} t={t.type} onOpen={() => openTicket(t.id)} />} />
              ) : (
                <p className="po-muted">No sample tickets here yet.</p>
              )}
            </div>
          </div>
        </div>
      ) : topic ? (
        <p className="po-note" style={{ marginTop: 10 }}>
          Pick a subtopic to see its scores and tickets.
        </p>
      ) : null}
    </div>
  );
}
