import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DateRangePicker, Modal, Select, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { Segmented } from '../../../components/ui';
import {
  DATA_END, DEFAULT_PERIOD, MAX_RANGE_DAYS, PERIOD_META, PRESETS, fmt, fmtHrs, fmtPct, getCustomRange, isEcoPeriod, isValidRange, isoDay, parseDay,
  rangeDays, setCustomRange, type CrewValue, type DateRange, type EcoPeriod, type WorkerValue,
} from './ecoData';

/* ---- The period lives in the URL: ?period=7|30|90|custom&from=&to= ---------------------------------------------- */

/** Reads and writes the period. Accepts `7d`, `30d`, `90d` too, which is how the Overview links in. */
export function useEcoPeriod(): [EcoPeriod, (next: EcoPeriod) => void, (range: DateRange) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('period');
  const wanted = raw && /^\d+d$/.test(raw) ? raw.slice(0, -1) : raw;
  let period: EcoPeriod = isEcoPeriod(wanted) ? wanted : DEFAULT_PERIOD;
  if (period === 'custom') {
    const range = { from: params.get('from') ?? '', to: params.get('to') ?? '' };
    if (isValidRange(range)) setCustomRange(range);
    else period = '30';
  }
  const set = useCallback((next: EcoPeriod) => setParams((prev) => {
    const out = new URLSearchParams(prev);
    out.set('period', next);
    if (next !== 'custom') { out.delete('from'); out.delete('to'); }
    return out;
  }, { replace: true }), [setParams]);
  const setRange = useCallback((range: DateRange) => {
    if (!isValidRange(range)) return;
    setCustomRange(range);
    setParams((prev) => {
      const out = new URLSearchParams(prev);
      out.set('period', 'custom'); out.set('from', range.from); out.set('to', range.to);
      return out;
    }, { replace: true });
  }, [setParams]);
  return [period, set, setRange];
}

/* ---- Channel filter (kept across the pages) --------------------------------------------------------------------- */

export const CHANNELS = ['All channels', 'Slack', 'Teams', 'Portal'];
let channelState = CHANNELS[0]!;
const channelListeners = new Set<() => void>();
const setChannel = (next: string) => { channelState = next; channelListeners.forEach((l) => l()); };
const useChannel = () => useSyncExternalStore((cb) => { channelListeners.add(cb); return () => { channelListeners.delete(cb); }; }, () => channelState, () => channelState);

/* ---- Toast text that goes away by itself ------------------------------------------------------------------------ */

export function useEcoToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(null), 2400);
  }, []);
  return { message, show };
}

/* ---- Period picker with a custom range -------------------------------------------------------------------------- */

const daysBack = (n: number) => {
  const d = parseDay(DATA_END);
  d.setDate(d.getDate() - n);
  return isoDay(d);
};
const QUICK = [
  { label: 'Last 14 days', from: daysBack(13) },
  { label: 'Last 60 days', from: daysBack(59) },
  { label: 'Last 6 months', from: daysBack(181) },
  { label: 'Year to date', from: `${DATA_END.slice(0, 4)}-01-01` },
];

function rangeProblem(from: string, to: string): string | null {
  if (!from || !to) return 'Pick a start and an end date.';
  if (from > to) return 'The start date must be before the end date.';
  if (to > DATA_END) return 'Data is available up to Oct 21, 2026.';
  if (rangeDays({ from, to }) > MAX_RANGE_DAYS) return `Pick a range of ${MAX_RANGE_DAYS} days or fewer.`;
  return null;
}

export function PeriodControl({ value, onChange, onRange }: { value: EcoPeriod; onChange: (p: EcoPeriod) => void; onRange: (range: DateRange) => void }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(getCustomRange().from);
  const [to, setTo] = useState(getCustomRange().to);
  const box = useRef<HTMLDivElement>(null);
  // The picker's calendar opens inside the panel, so choosing a day is never taken for a click outside it.
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const problem = rangeProblem(from, to);

  useEffect(() => {
    if (!open) return undefined;
    const current = getCustomRange();
    setFrom(current.from);
    setTo(current.to);
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  const options = [
    ...PRESETS.map((id) => ({ id: id as string, label: PERIOD_META[id].short })),
    { id: 'custom', label: value === 'custom' ? `${PERIOD_META.custom.label.replace(/, \d{4}$/, '')} ▾` : 'Custom' },
  ];
  const apply = () => {
    if (problem || !isValidRange({ from, to })) return;
    onRange({ from, to });
    setOpen(false);
  };
  const days = rangeDays({ from, to });
  return (
    <div className="eco-period" ref={box}>
      <Segmented label="Period" options={options} value={value} onChange={(id) => { if (id === 'custom') setOpen(true); else { setOpen(false); onChange(id as EcoPeriod); } }} />
      {open ? (
        <div className="eco-period-panel" role="dialog" aria-label="Custom date range" ref={setPanel}>
          <p className="eco-period-title">Custom range</p>
          <div className="eco-period-quick">
            {QUICK.map((q) => (
              <TextButton key={q.label} variant="secondary" size="mini" type="button" onClick={() => { setFrom(q.from); setTo(DATA_END); }}>{q.label}</TextButton>
            ))}
          </div>
          {/* Dew's date range picker: pick the first and last day. The panel's own message and Apply keep the same limits as before. */}
          <DateRangePicker
            className="eco-period-field"
            aria-label="Date range"
            value={{ from: from ? parseDay(from) : undefined, to: to ? parseDay(to) : undefined }}
            onChange={(range) => { setFrom(range?.from ? isoDay(range.from) : ''); setTo(range?.to ? isoDay(range.to) : ''); }}
            maxDate={parseDay(DATA_END)}
            showActions={false}
            numberOfMonths={1}
            portalTarget={panel}
            error={Boolean(problem)}
          />
          <p className={`eco-period-msg${problem ? ' is-err' : ''}`} role={problem ? 'alert' : undefined}>
            {problem ?? `${days} days. Charts group by ${days <= 14 ? 'day' : days <= 92 ? 'week' : 'month'}.`}
          </p>
          <div className="eco-period-actions">
            <TextButton variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</TextButton>
            <TextButton variant="primary" type="button" disabled={!!problem} onClick={apply}>Apply</TextButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ---- Page header with filters ----------------------------------------------------------------------------------- */

export function EcoHeader({ title, sub, crumb, period, onPeriod, onRange, onExport, showChannel = true }: {
  title: string; sub?: string; crumb?: ReactNode; period: EcoPeriod; onPeriod: (p: EcoPeriod) => void; onRange: (range: DateRange) => void;
  onExport?: () => void; showChannel?: boolean;
}) {
  const channel = useChannel();
  return (
    <header className="eco-head">
      {crumb}
      <div className="eco-bar">
        <div className="eco-bar-copy">
          <h1>{title}</h1>
          {sub ? <p className="eco-bar-sub">{sub}</p> : null}
        </div>
      </div>
      <div className="eco-toolbar" role="group" aria-label="Filters">
        <PeriodControl value={period} onChange={onPeriod} onRange={onRange} />
        <span className="eco-scope-ro" title="This workspace is the only one live today">
          <span className="eco-scope-ro-label">Workspace</span>
          <span className="eco-scope-ro-value">IT</span>
        </span>
        {showChannel ? (
          <span className="eco-select">
            <span>Channel</span>
            <Select
              aria-label="Channel"
              options={CHANNELS.map((c) => ({ value: c, label: c }))}
              value={{ value: channel, label: channel }}
              onValueChange={(next) => next && setChannel(next.value)}
            />
          </span>
        ) : null}
        <div className="eco-toolbar-actions">
          {onExport ? <TextButton variant="primary" type="button" onClick={onExport} prefixIcon="Export">Export</TextButton> : null}
        </div>
      </div>
    </header>
  );
}

/* ---- Executive summary (what Export opens) ---------------------------------------------------------------------- */

export function ExecSummary({ open, onOpenChange, crew, worker, period, onExport }: {
  open: boolean; onOpenChange: (open: boolean) => void; crew: CrewValue; worker: WorkerValue | null; period: EcoPeriod; onExport: () => void;
}) {
  const scope = worker ?? crew;
  const rows = worker ? [worker] : [...crew.workers].sort((a, b) => b.hours - a.hours);
  const max = Math.max(...rows.map((w) => w.hours));
  const who = worker ? worker.name : 'Your digital workers';
  const confirmed = scope.attempted ? (scope.realized / scope.attempted) * 100 : 0;
  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Content size="md" containerClassNames="eco-dialog">
        {open ? (
          <>
            <Modal.Header title="Executive summary" description={`One-page PDF · ${worker ? worker.name : 'Crew'} · ${PERIOD_META[period].label}`} />
            <Modal.Body>
              <div className="eco-paper">
                <p className="eco-paper-eyebrow">Digital workforce value {'·'} Acme {'·'} {PERIOD_META[period].label}</p>
                <h2>{who} freed {fmtHrs(scope.hours)} of team capacity</h2>
                <div className="eco-kpis is-3">
                  <div className="eco-kpi is-hero">
                    <span className="eco-kpi-label">Capacity freed</span>
                    <p className="eco-kpi-value num">{fmt(scope.hours)}<span className="eco-kpi-unit">hrs</span></p>
                  </div>
                  <div className="eco-kpi is-tint">
                    <span className="eco-kpi-label">{worker ? `${worker.meta.artefact.many} impacted` : 'Artefacts impacted'}</span>
                    <p className="eco-kpi-value num">{fmt(scope.artefacts)}</p>
                  </div>
                  <div className="eco-kpi is-tint">
                    <span className="eco-kpi-label">Jobs confirmed</span>
                    <p className="eco-kpi-value num">{fmtPct(confirmed)}</p>
                  </div>
                </div>
                <ul className="eco-bars">
                  {rows.map((w) => (
                    <li key={w.id} className="eco-bar is-static">
                      <span className="eco-bar-name"><WorkerAvatar worker={w.id} size="sm" motion="none" />{w.name}</span>
                      <span className="eco-track"><i className="is-brand" style={{ transform: `scaleX(${w.hours / max})` }} /></span>
                      <b className="eco-bar-value num">{fmtHrs(w.hours)}</b>
                    </li>
                  ))}
                </ul>
                <p className="val-muted val-small">
                  Method: a job counts only when it was completed and confirmed by an independent check, and no person reversed it. Hours use Freshworks standard minutes per job. {fmtHrs(scope.pendingHours)} are still pending confirmation and are not included.
                </p>
              </div>
            </Modal.Body>
            <Modal.Footer>
              <TextButton variant="secondary" type="button" onClick={() => onOpenChange(false)}>Cancel</TextButton>
              <TextButton variant="primary" type="button" onClick={onExport}>Download PDF</TextButton>
            </Modal.Footer>
          </>
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
