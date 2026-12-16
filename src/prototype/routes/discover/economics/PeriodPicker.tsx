import { useEffect, useRef, useState } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { Segmented } from '../../../components/ui';
import {
  DATA_END, MAX_CUSTOM_DAYS, PERIOD_KEYS, PERIODS, getCustomRange, isoDay, isValidRange, parseDay, rangeDays,
  type PeriodKey,
} from '../../../lib/roi/periods';
import { useApplyRange } from '../value/useValue';

const OPTIONS = [...PERIOD_KEYS.map((k) => ({ id: k as string, label: PERIODS[k].short })), { id: 'custom', label: 'Custom' }];

/** Days before DATA_END, as an ISO date. */
const back = (days: number) => { const d = parseDay(DATA_END); d.setDate(d.getDate() - days); return isoDay(d); };
const QUICK = [
  { label: 'Last 14 days', from: back(13) },
  { label: 'Last 60 days', from: back(59) },
  { label: 'Last 6 months', from: back(181) },
  { label: 'Year to date', from: `${DATA_END.slice(0, 4)}-01-01` },
];

function problem(from: string, to: string): string | null {
  if (!from || !to) return 'Pick a start and an end date.';
  if (from > to) return 'The start date must be before the end date.';
  if (to > DATA_END) return 'Data is available up to Oct 21, 2026.';
  if (rangeDays({ from, to }) > MAX_CUSTOM_DAYS) return `Pick a range of ${MAX_CUSTOM_DAYS} days or fewer.`;
  return null;
}

/** 7, 30, 90 days, or Custom. Custom opens a small panel with a start and end date; once applied, the Custom option shows the range and selecting it again edits it. */
export function PeriodPicker({ value, onChange }: { value: PeriodKey; onChange: (p: PeriodKey) => void }) {
  const applyRange = useApplyRange();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(getCustomRange().from);
  const [to, setTo] = useState(getCustomRange().to);
  const root = useRef<HTMLDivElement>(null);
  const err = problem(from, to);

  useEffect(() => {
    if (!open) return undefined;
    const r = getCustomRange(); setFrom(r.from); setTo(r.to);
    const onDoc = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const options = OPTIONS.map((o) => (o.id === 'custom' && value === 'custom' ? { ...o, label: `${PERIODS.custom.label.replace(/, \d{4}$/, '')} ▾` } : o));
  const apply = () => { if (!err && isValidRange({ from, to })) { applyRange({ from, to }); setOpen(false); } };

  return (
    <div className="eco-period" ref={root}>
      <Segmented label="Period" options={options} value={value}
        onChange={(id) => { if (id === 'custom') setOpen(true); else { setOpen(false); onChange(id as PeriodKey); } }} />
      {open ? (
        <div className="eco-period-panel" role="dialog" aria-label="Custom date range">
          <p className="eco-period-title">Custom range</p>
          <div className="eco-period-quick">
            {QUICK.map((q) => <button key={q.label} type="button" onClick={() => { setFrom(q.from); setTo(DATA_END); }}>{q.label}</button>)}
          </div>
          <div className="eco-period-fields">
            <label><span>From</span><input type="date" name="eco-from" value={from} max={to || DATA_END} onChange={(e) => setFrom(e.target.value)} /></label>
            <label><span>To</span><input type="date" name="eco-to" value={to} min={from} max={DATA_END} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
          <p className={`eco-period-msg${err ? ' is-err' : ''}`} role={err ? 'alert' : undefined}>
            {err ?? `${rangeDays({ from, to })} days. Charts group by ${rangeDays({ from, to }) <= 14 ? 'day' : rangeDays({ from, to }) <= 92 ? 'week' : 'month'}.`}
          </p>
          <div className="eco-period-actions">
            <TextButton variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</TextButton>
            <TextButton variant="primary" type="button" disabled={Boolean(err)} onClick={apply}>Apply</TextButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
