import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BASE } from './model';
import {
  DATA_FIRST_DAY, DATA_LAST_DAY, itemsFor, jobsInside, PATHS, perfJobName, perfWorkerName, PIVOTS, rank, TICKET_TYPES, typePlural, WORKSPACES,
  type Item, type PathId, type RankRow,
} from './perf';
import { ExploreTicketDrawer, Pill, ScoreBadge } from './ExploreDrawer';
import { NoAccess } from './pages';
import { searchWith, useMonitor, useMonitorUi } from './store';

const RANGES = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '8w', label: 'Last 8 weeks' },
  { id: 'custom', label: 'Custom' },
];

function Change({ change }: { change: number | null }) {
  if (change === null || Number.isNaN(change)) return <span className="mpo-note" title="No prior period to compare">{'–'} no prior data</span>;
  const up = change > 0.04;
  const down = change < -0.04;
  return (
    <span className={`mpo-chg ${up ? 'is-up' : down ? 'is-down' : ''}`} aria-label={`${up ? 'Up' : down ? 'Down' : 'Flat'} ${Math.abs(change).toFixed(1)} versus prior period`}>
      <span aria-hidden="true">{up ? '↑' : down ? '↓' : '→'}</span>{change > 0 ? '+' : ''}{change.toFixed(1)}
    </span>
  );
}

function Filters() {
  const { filters: e, set, clearFilters, activeFilters } = useMonitor();
  const chips: { k: string; label: string }[] = [];
  if (e.ws !== 'all') chips.push({ k: 'ws', label: WORKSPACES.find((d) => d.id === e.ws)?.name ?? e.ws });
  if (e.range !== '30d') chips.push({ k: 'range', label: RANGES.find((d) => d.id === e.range)?.label ?? e.range });
  if (e.type !== 'all') chips.push({ k: 'type', label: typePlural(e.type) });
  if (e.topic) chips.push({ k: 'topic', label: `Topic: ${e.topic}` });
  return (
    <div className="mdt-filters" role="search" aria-label="Filters">
      <div className="mdt-filter-row">
        <label className="mdt-field">Workspace
          <select className="mdt-input" value={e.ws} onChange={(d) => set({ ws: d.target.value })}>
            <option value="all">All workspaces</option>
            {WORKSPACES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label className="mdt-field">Date range
          <select className="mdt-input" value={e.range} onChange={(d) => set({ range: d.target.value, from: undefined, to: undefined })}>
            {RANGES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </label>
        {e.range === 'custom' ? (
          <>
            <label className="mdt-field">From
              <input type="date" className="mdt-input" value={e.from ?? ''} min={DATA_FIRST_DAY} max={DATA_LAST_DAY} onChange={(d) => set({ from: d.target.value })} />
            </label>
            <label className="mdt-field">To
              <input type="date" className="mdt-input" value={e.to ?? ''} min={DATA_FIRST_DAY} max={DATA_LAST_DAY} onChange={(d) => set({ to: d.target.value })} />
            </label>
          </>
        ) : null}
        <label className="mdt-field">Ticket type
          <select className="mdt-input" value={e.type} onChange={(d) => set({ type: d.target.value })}>
            <option value="all">All types</option>
            {TICKET_TYPES.map((d) => <option key={d.id} value={d.id}>{d.plural}</option>)}
          </select>
        </label>
      </div>
      {activeFilters > 0 ? (
        <div className="mdt-chips" aria-label="Active filters">
          {chips.map((d) => (
            <button type="button" key={d.k} className="mdt-chip" onClick={() => set({ [d.k]: undefined })} aria-label={`Remove filter ${d.label}`}>{d.label} <span aria-hidden="true">{'✕'}</span></button>
          ))}
          <button type="button" className="mdt-linkbtn" onClick={clearFilters}>Clear all</button>
        </div>
      ) : null}
    </div>
  );
}

function RankTable({ rows, selected, onPick, label, nameHeader }: { rows: RankRow[]; selected?: string | null; onPick: (r: RankRow) => void; label: string; nameHeader: string }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ k: keyof RankRow; dir: 1 | -1 }>({ k: 'volume', dir: -1 });
  const list = useMemo(() => rows.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).sort((p, m) => {
    const g = p[sort.k] as string | number | null;
    const y = m[sort.k] as string | number | null;
    return ((typeof g === 'string' ? g.localeCompare(y as string) : ((g as number) ?? -9) - ((y as number) ?? -9)) || 0) * sort.dir;
  }), [rows, q, sort]);
  const th = (k: keyof RankRow, text: string) => (
    <th aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => setSort({ k, dir: sort.k === k ? (-sort.dir as 1 | -1) : -1 })}>{text}{sort.k === k ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button>
    </th>
  );
  return (
    <div className="mdt-card mdt-tablecard">
      <div className="mdt-tablecard-h">
        <h2>{label}</h2>
        <input className="mdt-input" placeholder={'Search…'} aria-label={`Search ${label}`} value={q} onChange={(p) => setQ(p.target.value)} />
      </div>
      <div className="mpo-scroll">
        <table className="mdt-table">
          <thead><tr>{th('name', nameHeader)}{th('volume', 'Volume')}{th('score', 'Score')}{th('change', 'Change')}{th('gates', 'Gate breaches')}</tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.key} className={selected === p.key ? 'is-on' : ''} onClick={() => onPick(p)}>
                <td><button type="button" className="mdt-rowbtn" onClick={(m) => { m.stopPropagation(); onPick(p); }}>{p.name}</button></td>
                <td>{p.volume}</td>
                <td><ScoreBadge score={p.score} size="sm" /></td>
                <td><Change change={p.change} /></td>
                <td>{p.gates ? <Pill tone="bad">{'⛔'} {p.gates}</Pill> : <span className="mpo-muted">0</span>}</td>
              </tr>
            ))}
            {!list.length ? <tr><td className="mpo-muted" colSpan={5}>No matches</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TicketTable({ items, onOpen, current }: { items: Item[]; onOpen: (i: Item) => void; current?: string | null }) {
  const [n, setN] = useState(15);
  return (
    <div className="mdt-card mdt-tablecard">
      <div className="mpo-scroll">
        <table className="mdt-table">
          <thead><tr><th>Ticket</th><th>Topic</th><th>Date</th><th>Score</th><th>Flags</th></tr></thead>
          <tbody>
            {items.slice(0, n).map((i) => (
              <tr key={i.id} className={current === i.id ? 'is-on' : ''} onClick={() => onOpen(i)}>
                <td><button type="button" className="mdt-rowbtn is-link" onClick={(a) => { a.stopPropagation(); onOpen(i); }}>{i.id}</button></td>
                <td>{i.topic}</td>
                <td>{new Date(i.date).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td><ScoreBadge score={i.overall} size="sm" /></td>
                <td className="mdt-flags">
                  {i.gate ? <Pill tone="bad">{'⛔'} Gate failed</Pill> : null}
                  {i.lowConf ? <Pill tone="warn">Review recommended</Pill> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {n < items.length ? (
        <div className="mdt-more"><button type="button" className="mdt-btn" onClick={() => setN(n + 15)}>Show more ({items.length - n} left)</button></div>
      ) : null}
    </div>
  );
}

const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="mdt-card mdt-empty"><p className="mdt-empty-t">{title}</p>{hint ? <p>{hint}</p> : null}</div>
);

/** explore/:type/:path: ranked tables of worker work with filters, down to single tickets. */
export default function Explore() {
  const params = useParams();
  const type = params.type as string;
  const path = params.path as PathId;
  const m = useMonitor();
  const { sp, filters: f } = m;
  const navigate = useNavigate();
  const { setIds } = useMonitorUi();
  const pivots = PIVOTS[path];
  const pathInfo = PATHS.find((q) => q.id === path);
  const typeInfo = TICKET_TYPES.find((q) => q.id === type);
  const pivot = sp.get('pivot') && pivots?.some((q) => q.id === sp.get('pivot')) ? (sp.get('pivot') as string) : pivots?.[0]?.id;
  const key = sp.get('key');
  const job = sp.get('job');
  const ticket = sp.get('ticket');
  const sig = JSON.stringify(f);
  const rows = useMemo(() => (pivots ? rank(f, type, path, pivot, m.scenario) : []), [sig, type, path, pivot, m.scenario]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => (pivots ? itemsFor(f, type, path, pivot, key, job, m.scenario) : []), [sig, type, path, pivot, key, job, m.scenario]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setIds(items.map((q) => q.id)), [items]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!typeInfo || !pathInfo) return <NoAccess />;
  const inside = key && items.length ? jobsInside(items, pivot, key) : [];
  const pivotLabel = pivots.find((q) => q.id === pivot)?.label ?? '';
  const keyName = key ? rows.find((q) => q.key === key)?.name ?? (pivot === 'worker' ? perfWorkerName(key) : key) : null;
  const base = `${BASE}/explore/${type}/${path}`;
  const go = (patch: Record<string, string | undefined>, to = base) => navigate(to + searchWith(sp, patch));
  const clear = { pivot: undefined, key: undefined, job: undefined, ticket: undefined };
  const crumbs: { label: string; to?: string }[] = [
    { label: typeInfo.plural, to: `${BASE}${searchWith(sp, clear)}` },
    { label: pathInfo.label, to: key || job || ticket ? base + searchWith(sp, clear) : undefined },
  ];
  if (key) crumbs.push({ label: `${pivotLabel}: ${keyName}`, to: job || ticket ? base + searchWith(sp, { job: undefined, ticket: undefined }) : undefined });
  if (job) crumbs.push({ label: perfJobName(job), to: ticket ? base + searchWith(sp, { ticket: undefined }) : undefined });
  if (ticket) crumbs.push({ label: ticket });
  const total = rows.reduce((q, z) => q + z.volume, 0);
  return (
    <div className="mpo-page mdt-explore">
      <div className="mdt-ph">
        <h1 className="mpo-h1">{typeInfo.plural} {'·'} {pathInfo.label}</h1>
        <p className="mpo-muted">{pathInfo.blurb}. <span className="mdt-strong">Scope: your function (IT Support) and the Knowledge Curator</span></p>
      </div>
      <Filters />
      <nav aria-label="Breadcrumb" className="mdt-crumbs">
        {crumbs.map((q, z) => (
          <span key={z}>
            {z > 0 ? <span aria-hidden="true" className="mpo-muted">{'›'}</span> : null}
            {q.to ? <Link to={q.to}>{q.label}</Link> : <b>{q.label}</b>}
          </span>
        ))}
      </nav>
      <div role="tablist" aria-label="Handling path" className="mdt-ptabs">
        {PATHS.map((q) => (
          <Link key={q.id} role="tab" aria-selected={q.id === path} to={`${BASE}/explore/${type}/${q.id}${searchWith(sp, clear)}`} className={q.id === path ? 'is-on' : ''}>{q.label}</Link>
        ))}
        <span className="mdt-ptabs-r">
          {TICKET_TYPES.filter((q) => q.id !== type).map((q) => (
            <Link key={q.id} className="mdt-btn" to={`${BASE}/explore/${q.id}/${path}${searchWith(sp, clear)}`}>{q.plural}</Link>
          ))}
        </span>
      </div>
      <div className="mdt-pivots" aria-label="Group by">
        {pivots.map((q) => (
          <button type="button" key={q.id} className={`mdt-btn${q.id === pivot ? ' is-on' : ''}`} aria-pressed={q.id === pivot} onClick={() => go({ pivot: q.id, key: undefined, job: undefined, ticket: undefined })}>{q.label}</button>
        ))}
      </div>
      {path === 'human' && pivot !== 'agent' ? <p className="mpo-note">Agent-level scores appear only under Human {'→'} Agent.</p> : null}
      {rows.length ? (
        <div className="mdt-stack-lg">
          {total < 10 ? <div role="note" className="mdt-alert is-warn">Low data: only {total} items in this selection, so scores can swing. Try a wider date range.</div> : null}
          <RankTable rows={rows} selected={key} nameHeader={pivotLabel.replace(/s$/, '')} label={`${pivotLabel} ranked by volume`} onPick={(q) => go({ key: q.key, job: undefined, ticket: undefined })} />
          {key && inside.length > 0 ? (
            <RankTable rows={inside} selected={job} nameHeader="Job" label={`Jobs inside ${keyName}`} onPick={(q) => go({ job: job === q.key ? undefined : q.key, ticket: undefined })} />
          ) : null}
          <section aria-label="Tickets">
            <h2 className="mdt-h2">Tickets{keyName ? ` · ${keyName}` : ''}{job ? ` · ${perfJobName(job)}` : ''} <span className="mpo-muted">({items.length})</span></h2>
            {items.length ? <TicketTable items={items} onOpen={(q) => go({ ticket: q.id })} current={ticket} /> : <Empty title="No tickets match" />}
          </section>
        </div>
      ) : (
        <Empty
          title="Nothing here for this selection"
          hint={type === 'knowledge' && path !== 'autonomous' ? 'Knowledge work is done by the Knowledge Curator only, so it has no assistive or human-only tickets.' : 'Try a wider date range, another handling path, or clear filters.'}
        />
      )}
      {ticket ? <ExploreTicketDrawer ids={items.map((q) => q.id)} scenario={m.scenario} /> : null}
    </div>
  );
}
