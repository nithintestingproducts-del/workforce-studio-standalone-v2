import { useEffect, useMemo, useState } from 'react';
import { Modal, Search, TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../components/ui';
import {
  FLOW_NAME, ITEM_WORKERS, PERIOD_META, WORKER_NAME, fmt, filterRecords, itemRecords, periodKeyOf,
  type EcoPeriod, type FlowKey, type Scenario, type ItemFilter, type ItemRecord,
} from './ecoData';
import { closeDrill, useDrill } from './EcoParts';

const PAGE = 20;
const FLOW_TONE: Record<FlowKey, 'success' | 'info' | 'warning'> = { deflected: 'success', auto: 'info', handover: 'warning' };
const distinct = (rows: ItemRecord[], pick: (r: ItemRecord) => string | undefined) => [...new Set(rows.map(pick).filter(Boolean) as string[])].sort();

function Pick({ label, value, options, onChange, name }: {
  label: string; value?: string; options: { value: string; label: string }[]; onChange: (value: string | undefined) => void; name: string;
}) {
  return (
    <label className="eco-select eco-drill-sel">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} aria-label={label} name={name}>
        <option value="">All</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** The list of items behind any number: filter it, sort it, page through it. Example records. */
export function DrillDialog({ period, scn = 'live' }: { period: EcoPeriod; scn?: Scenario }) {
  const drill = useDrill();
  const key = periodKeyOf(period);
  const all = useMemo(() => itemRecords(period, scn), [period, key, scn]); // eslint-disable-line react-hooks/exhaustive-deps
  const [filter, setFilter] = useState<ItemFilter>({ q: '' });
  const [sort, setSort] = useState<{ key: 'date' | 'minutes'; dir: 1 | -1 }>({ key: 'date', dir: -1 });
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (drill) { setFilter({ q: '', ...drill.drill }); setPage(0); setSort({ key: 'date', dir: -1 }); }
  }, [drill]);

  const rows = useMemo(() => filterRecords(all, filter).sort((a, b) => (
    (sort.key === 'date' ? (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) : a.minutes - b.minutes) * sort.dir
  )), [all, filter, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const hours = rows.reduce((s, r) => s + r.minutes, 0) / 60;
  const change = (patch: Partial<ItemFilter>) => { setFilter((f) => ({ ...f, ...patch })); setPage(0); };
  const scoped = filter.worker ? all.filter((r) => r.worker === filter.worker) : all;
  const changed = drill && JSON.stringify({ q: '', ...drill.drill }) !== JSON.stringify(filter);
  const sortBy = (k: 'date' | 'minutes') => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : -1 }));
  const arrow = (k: string) => (sort.key === k ? (sort.dir === -1 ? ' ↓' : ' ↑') : '');
  const reasons = distinct(scoped, (r) => r.reason);

  return (
    <Modal open={!!drill} onOpenChange={(o) => { if (!o) closeDrill(); }}>
      <Modal.Content size="lg" containerClassNames="eco-drill">
        {drill ? (
          <>
            <Modal.Header title={drill.title} description={`${fmt(rows.length)} items · ${fmt(hours)} hrs created · ${PERIOD_META[period].label} · Example records`} />
            <Modal.Body>
              <div className="eco-drill-filters" role="group" aria-label="Filter items">
                <div className="eco-drill-search">
                  <Search aria-label="Search ID or title" placeholder="Search ID or title" value={filter.q ?? ''} onValueChange={(q: string) => change({ q })} />
                </div>
                <Pick name="drill-worker" label="Worker" value={filter.worker} onChange={(worker) => change({ worker, reason: undefined })} options={ITEM_WORKERS.map((w) => ({ value: w, label: WORKER_NAME[w] }))} />
                <Pick name="drill-flow" label="Outcome" value={filter.flow} onChange={(flow) => change({ flow, reason: flow === 'handover' ? filter.reason : undefined })} options={distinct(scoped, (r) => r.flow).map((f) => ({ value: f, label: FLOW_NAME[f as FlowKey] }))} />
                <Pick name="drill-topic" label="Topic" value={filter.topic} onChange={(topic) => change({ topic })} options={distinct(scoped, (r) => r.topic).map((t) => ({ value: t, label: t }))} />
                <Pick name="drill-channel" label="Channel" value={filter.channel} onChange={(channel) => change({ channel })} options={distinct(scoped, (r) => r.channel).map((c) => ({ value: c, label: c }))} />
                {reasons.length ? <Pick name="drill-reason" label="Hand-over reason" value={filter.reason} onChange={(reason) => change({ reason, flow: reason ? 'handover' : filter.flow })} options={reasons.map((r) => ({ value: r, label: r }))} /> : null}
                {changed ? (
                  <TextButton variant="link" type="button" onClick={() => change({ q: '', worker: undefined, flow: undefined, topic: undefined, channel: undefined, reason: undefined, ...drill.drill })}>Reset to selection</TextButton>
                ) : null}
              </div>
              <div className="val-scroll eco-drill-table">
                <table className="val-table">
                  <caption className="eco-sr">{drill.title} items</caption>
                  <thead>
                    <tr>
                      <th scope="col">ID</th><th scope="col">Title</th><th scope="col">Worker</th><th scope="col">Outcome</th><th scope="col">Topic</th><th scope="col">Channel</th>
                      <th scope="col" className="n" aria-sort={sort.key === 'date' ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                        <button type="button" className="eco-drill-sort" onClick={() => sortBy('date')}>Date{arrow('date')}</button>
                      </th>
                      <th scope="col" className="n" aria-sort={sort.key === 'minutes' ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                        <button type="button" className="eco-drill-sort" onClick={() => sortBy('minutes')}>Minutes created{arrow('minutes')}</button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.id}>
                        <td className="eco-drill-id">{r.id}</td>
                        <td>{r.title}</td>
                        <td>{WORKER_NAME[r.worker]}</td>
                        <td><Badge tone={FLOW_TONE[r.flow]}>{FLOW_NAME[r.flow]}{r.reason ? ` · ${r.reason}` : ''}</Badge></td>
                        <td>{r.topic}</td>
                        <td>{r.channel}</td>
                        <td className="n">{new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                        <td className="n">{r.minutes}</td>
                      </tr>
                    ))}
                    {shown.length === 0 ? <tr><td colSpan={8} className="eco-drill-empty">No items match these filters. Try clearing one.</td></tr> : null}
                  </tbody>
                </table>
              </div>
            </Modal.Body>
            <Modal.Footer>
              <span className="eco-drill-count">{rows.length ? `${fmt(page * PAGE + 1)}–${fmt(Math.min(rows.length, (page + 1) * PAGE))} of ${fmt(rows.length)}` : '0 items'}</span>
              <TextButton variant="secondary" type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</TextButton>
              <TextButton variant="secondary" type="button" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next</TextButton>
            </Modal.Footer>
          </>
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
