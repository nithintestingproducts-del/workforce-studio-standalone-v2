import { useId, useState, type CSSProperties } from 'react';
import { Icon } from '@freshworks/dew-components';
import { Tip } from '../../../components/ui/Tip';

/*
  "What would digital workers give back?": an estimate from three inputs (plan, monthly tickets, minutes per ticket). It follows EY's research on
  how much agent time digital workers free up: 30% of tickets resolved on their own, the rest assisted, with 20% off their handle time. Example
  figures throughout. Ported from the optinoptout_v3 build.
*/

const PLANS = [
  { id: 'growth', name: 'Growth', units: 10000 },
  { id: 'pro', name: 'Pro', units: 30000 },
  { id: 'enterprise', name: 'Enterprise', units: 50000 },
] as const;
type PlanId = (typeof PLANS)[number]['id'];

const MODEL = {
  autonomousShare: 0.3,
  savedHandleTime: { autonomous: 1, assisted: 0.2 },
  unitsPerTicket: { autonomous: 40, assisted: 10 },
  defaults: { plan: 'pro' as PlanId, tickets: 800, minutes: 15 },
  ranges: { tickets: { min: 0, max: 10000, step: 10 }, minutes: { min: 5, max: 60, step: 1 } },
  whitePaperUrl: 'https://www.freshworks.com/',
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const pct = (n: number) => `${Math.round(n * 100)}%`;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function estimate({ plan, tickets, minutes }: { plan: PlanId; tickets: number; minutes: number }) {
  const { autonomousShare, savedHandleTime, unitsPerTicket } = MODEL;
  const allowance = PLANS.find((p) => p.id === plan)?.units ?? 0;
  const autonomousTickets = tickets * autonomousShare;
  const assistedTickets = tickets - autonomousTickets;
  const autonomousHours = (autonomousTickets * minutes * savedHandleTime.autonomous) / 60;
  const assistedHours = (assistedTickets * minutes * savedHandleTime.assisted) / 60;
  const monthlyHours = autonomousHours + assistedHours;
  const autonomousUnits = autonomousTickets * unitsPerTicket.autonomous;
  const assistedUnits = assistedTickets * unitsPerTicket.assisted;
  const totalUnits = autonomousUnits + assistedUnits;
  return {
    allowance, autonomousTickets, assistedTickets, autonomousHours, assistedHours, monthlyHours, annualHours: monthlyHours * 12,
    autonomousUnits, assistedUnits, totalUnits,
    usage: allowance ? totalUnits / allowance : 0, autonomousUsage: allowance ? autonomousUnits / allowance : 0, assistedUsage: allowance ? assistedUnits / allowance : 0,
  };
}

function Field({ label, hint, suffix, value, min, max, step, onChange }: { label: string; hint: string; suffix?: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void }) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="roi-field">
      <div className="roi-field-top">
        <label htmlFor={id}><b>{label}</b><small>{hint}</small></label>
        <span className="roi-out">
          <input aria-label={`${label}, value`} type="number" inputMode="numeric" min={min} max={max} step={step} value={value} onChange={(event) => { const n = event.target.valueAsNumber; if (Number.isFinite(n)) onChange(clamp(n, min, max)); }} />
          {suffix ? <span aria-hidden="true">{suffix}</span> : null}
        </span>
      </div>
      <input id={id} className="roi-range" type="range" min={min} max={max} step={step} value={value} style={{ '--roi-fill': `${fill}%` } as CSSProperties} onChange={(event) => onChange(event.target.valueAsNumber)} />
    </div>
  );
}

export function Roi() {
  const [plan, setPlan] = useState<PlanId>(MODEL.defaults.plan);
  const [tickets, setTickets] = useState(MODEL.defaults.tickets);
  const [minutes, setMinutes] = useState(MODEL.defaults.minutes);
  const [open, setOpen] = useState(false);
  const moreId = useId();
  const r = estimate({ plan, tickets, minutes });
  const planName = PLANS.find((p) => p.id === plan)?.name ?? '';
  const over = r.usage > 1;
  const base = over ? r.totalUnits : r.allowance;
  const autoW = base ? (r.autonomousUnits / base) * 100 : 0;
  const assistW = base ? (r.assistedUnits / base) * 100 : 0;
  return (
    <div className="roi">
      <div className="roi-form">
        <p className="roi-heading">Your inputs</p>
        <fieldset className="roi-plans">
          <legend>
            Plan and allocated work units
            <Tip label="Work units are your plan’s usage allowance for digital workers. Each task a worker performs consumes work units, determining how much work they can handle within your plan.">
              <button type="button" className="roi-tip" aria-label="About work units"><Icon name="CircleInfo" size="sm" color="currentColor" /></button>
            </Tip>
          </legend>
          <div className="roi-plan-row">
            {PLANS.map((p) => (
              <label key={p.id} className={`roi-plan${plan === p.id ? ' is-on' : ''}`}>
                <input type="radio" name="roi-plan" value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} />
                <span className="roi-radio" aria-hidden="true" />
                <span className="roi-plan-t"><span>{p.name}</span><small>{fmt(p.units)} units</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Monthly ticket volume in enabled channels" hint="Incidents and SR from Slack, Teams, and support portal" value={tickets} {...MODEL.ranges.tickets} onChange={setTickets} />
        <Field label="Average handle time" hint="Agent minutes per ticket" suffix="min" value={minutes} {...MODEL.ranges.minutes} onChange={setMinutes} />
        <p className="roi-note">
          <Icon name="CircleInfo" size="sm" />
          <span>Our method follows EY’s research on how much agent time digital workers free up. <a href={MODEL.whitePaperUrl} target="_blank" rel="noopener noreferrer"><span className="roi-link-t">Read the white paper</span><Icon name="ArrowSlantUp" size="sm" color="currentColor" /></a></span>
        </p>
      </div>
      <div className={`roi-res${open ? ' is-open' : ''}`} aria-live="polite">
        <p className="roi-eyebrow">Estimated agent time freed up</p>
        <div className="roi-big">
          <p><span className="roi-num">{fmt(r.monthlyHours)}</span><span className="roi-unit">hours</span></p>
          <span className="roi-year">= {fmt(r.annualHours)} hours / year</span>
        </div>
        <div className="roi-use">
          <p className="roi-use-top"><b>Monthly work units used</b><span>{fmt(r.totalUnits)} of {fmt(r.allowance)} {planName} units <b className="roi-pct">({pct(r.usage)})</b></span></p>
          <div className="roi-bar" role="img" aria-label={`${fmt(r.totalUnits)} of ${fmt(r.allowance)} work units used, ${pct(r.usage)}`}>
            <i className="is-auto" style={{ width: `${autoW}%` }} />
            <i className="is-assist" style={{ width: `${assistW}%` }} />
          </div>
          <ul className="roi-legend">
            <li><i className="is-auto" aria-hidden="true" />Auto resolved tickets ({pct(r.autonomousUsage)})</li>
            <li><i className="is-assist" aria-hidden="true" />Human assisted tickets ({pct(r.assistedUsage)})</li>
          </ul>
          {over ? <p className="roi-over">This estimate is above your {planName} allowance by {fmt(r.totalUnits - r.allowance)} units.</p> : null}
        </div>
        <hr />
        <div className="roi-res-more">
          <button type="button" className="roi-toggle" aria-expanded={open} aria-controls={moreId} onClick={() => setOpen((v) => !v)}>
            <span aria-hidden="true">💡</span> Learn how your units are utilised <Icon name={open ? 'ChevronUp' : 'ChevronDown'} size="sm" />
          </button>
          {open ? (
            <div id={moreId} className="roi-more">
              <p>Assumes digital workers independently resolve {pct(MODEL.autonomousShare)} of tickets and assist agents on the remaining {pct(1 - MODEL.autonomousShare)}, reducing their average handle time by {pct(MODEL.savedHandleTime.assisted)}.</p>
              <table className="roi-table">
                <thead><tr><th scope="col">Resolution type</th><th scope="col">Ticket count</th><th scope="col">Work units</th><th scope="col">Hours freed up</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Fully autonomous</th><td>{fmt(r.autonomousTickets)} ({pct(MODEL.autonomousShare)})</td><td>{fmt(r.autonomousUnits)}</td><td>{fmt(r.autonomousHours)} hours</td></tr>
                  <tr><th scope="row">Human assisted</th><td>{fmt(r.assistedTickets)} ({pct(1 - MODEL.autonomousShare)})</td><td>{fmt(r.assistedUnits)}</td><td>{fmt(r.assistedHours)} hours</td></tr>
                </tbody>
                <tfoot><tr><th scope="row">Total</th><td>{fmt(tickets)}</td><td>{fmt(r.totalUnits)}</td><td>{fmt(r.monthlyHours)} hours</td></tr></tfoot>
              </table>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
