import { useEffect, useMemo, useState } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';
import { Badge } from '../../../../components/ui';
import { num } from '../../../../lib/roi/format';
import { PERIODS } from '../../../../lib/roi/periods';
import {
  FLOW_NAME, WORKER_KEYS, WORKER_NAME, filterRecords, workRecords,
  type Drill, type Flow, type Reason, type WorkRecord, type WorkerKey,
} from '../../../../lib/economics/records';
import { usePeriod, useRangeKey } from '../../value/useValue';
import { closeDrill, useDrill } from './store';
import './drill.css';

const PAGE = 20;
const FLOW_TONE: Record<Flow, 'success' | 'info' | 'warning'> = { deflected: 'success', auto: 'info', handover: 'warning' };
type SortKey = 'date' | 'minutes';
type Filters = Drill & { q: string };

const uniq = (rows: WorkRecord[], pick: (r: WorkRecord) => string | undefined) =>
  [...new Set(rows.map(pick).filter(Boolean) as string[])].sort();

function Select({ label, value, options, onChange, name }: { label: string; value?: string; options: { value: string; label: string }[]; onChange: (v?: string) => void; name: string }) {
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

/** The drill-down: every work item behind a clicked chart item, as a filterable, sortable table. */
export function DrillModal() {
  const req = useDrill();
  const [period] = usePeriod();
  const rangeKey = useRangeKey();
  const all = useMemo(() => workRecords(period), [period, rangeKey]);
  const [f, setF] = useState<Filters>({ q: '' });
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'date', dir: -1 });
  const [page, setPage] = useState(0);

  useEffect(() => { if (req) { setF({ q: '', ...req.drill }); setPage(0); setSort({ key: 'date', dir: -1 }); } }, [req]);

  const rows = useMemo(() => {
    const out = filterRecords(all, f);
    return out.sort((a, b) => (sort.key === 'date' ? (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) : a.minutes - b.minutes) * sort.dir);
  }, [all, f, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const hours = rows.reduce((s, r) => s + r.minutes, 0) / 60;
  const set = (patch: Partial<Filters>) => { setF((x) => ({ ...x, ...patch })); setPage(0); };
  const scope = f.worker ? all.filter((r) => r.worker === f.worker) : all;
  const changed = req && JSON.stringify({ q: '', ...req.drill }) !== JSON.stringify(f);
  const sortBy = (key: SortKey) => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }));
  const arrow = (key: SortKey) => (sort.key === key ? (sort.dir === -1 ? ' ↓' : ' ↑') : '');

  return (
    <Modal open={Boolean(req)} onOpenChange={(o) => { if (!o) closeDrill(); }}>
      {/* Centred on the screen (Dew's default sits 64px from the top, which read as too high), and sized to fit short windows. */}
      <Modal.Content size="lg" placement="center" containerClassNames="eco-drill">
        <Modal.Header title={req?.title ?? ''} description={`${num(rows.length)} items · ${num(hours)} hrs created · ${PERIODS[period].label} · Example records`} />
        <Modal.Body>
          <div className="eco-drill-filters" role="group" aria-label="Filter items">
            <label className="eco-drill-search">
              <span className="ovw-sr">Search</span>
              <input type="search" placeholder="Search ID or title" value={f.q} onChange={(e) => set({ q: e.target.value })} name="drill-q" />
            </label>
            <Select name="drill-worker" label="Worker" value={f.worker} onChange={(v) => set({ worker: v as WorkerKey | undefined, reason: undefined })}
              options={WORKER_KEYS.map((w) => ({ value: w, label: WORKER_NAME[w] }))} />
            <Select name="drill-flow" label="Outcome" value={f.flow} onChange={(v) => set({ flow: v as Flow | undefined, reason: v === 'handover' ? f.reason : undefined })}
              options={uniq(scope, (r) => r.flow).map((v) => ({ value: v, label: FLOW_NAME[v as Flow] }))} />
            <Select name="drill-topic" label="Topic" value={f.topic} onChange={(v) => set({ topic: v })} options={uniq(scope, (r) => r.topic).map((v) => ({ value: v, label: v }))} />
            <Select name="drill-channel" label="Channel" value={f.channel} onChange={(v) => set({ channel: v })} options={uniq(scope, (r) => r.channel).map((v) => ({ value: v, label: v }))} />
            {uniq(scope, (r) => r.reason).length ? (
              <Select name="drill-reason" label="Hand-over reason" value={f.reason} onChange={(v) => set({ reason: v as Reason | undefined, flow: v ? 'handover' : f.flow })}
                options={uniq(scope, (r) => r.reason).map((v) => ({ value: v, label: v }))} />
            ) : null}
            {changed ? <TextButton variant="link" size="default" type="button" onClick={() => req && set({ q: '', worker: undefined, flow: undefined, topic: undefined, channel: undefined, reason: undefined, ...req.drill })}>Reset to selection</TextButton> : null}
          </div>

          <div className="val-scroll eco-drill-table">
            <table className="val-table">
              <caption className="ovw-sr">{req?.title} items</caption>
              <thead>
                <tr>
                  <th scope="col">ID</th><th scope="col">Title</th><th scope="col">Worker</th><th scope="col">Outcome</th>
                  <th scope="col">Topic</th><th scope="col">Channel</th>
                  <th scope="col" className="n"><button type="button" className="eco-drill-sort" onClick={() => sortBy('date')}>Date{arrow('date')}</button></th>
                  <th scope="col" className="n"><button type="button" className="eco-drill-sort" onClick={() => sortBy('minutes')}>Minutes created{arrow('minutes')}</button></th>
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
          <span className="eco-drill-count">{rows.length ? `${num(page * PAGE + 1)}–${num(Math.min(rows.length, (page + 1) * PAGE))} of ${num(rows.length)}` : '0 items'}</span>
          <TextButton variant="secondary" type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</TextButton>
          <TextButton variant="secondary" type="button" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next</TextButton>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
