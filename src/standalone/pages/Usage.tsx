import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import WorkerAvatar from '../../components/WorkerAvatar';
import { Segmented } from '../../components/ui/Segmented';
import { PageHeader } from '../../components/ui';
import { WORKER_SLUG } from '../../lib/studio';
import { DAILY_UNITS, DAYS, DIGIT_USAGE, PLAN, USED, usageBand, weekly } from '../analytics/data';
import { BarChart, Delta, ShareBar } from '../ui/BarChart';
import '../analytics/analytics.css';

const fmt = (n: number) => n.toLocaleString('en-GB');
const pctOf = (n: number, of: number) => Math.round((n / of) * 100);

/** Usage, after the "Usage V3 · Studio menu page" Figma: the period's work units, how they were used over time, and by which Digit. */
export default function Usage() {
  const navigate = useNavigate();
  const [grain, setGrain] = useState<'daily' | 'weekly'>('daily');
  const pct = pctOf(USED, PLAN.included);
  const band = usageBand(pct);
  const series = grain === 'daily' ? DAYS.map((label, i) => ({ label, value: DAILY_UNITS[i]! })) : weekly(DAILY_UNITS);
  return (
    <div className="an-page">
      <PageHeader
        title="Usage"
        meta={<div className="an-meta"><span>Plan: <b>{PLAN.name}</b></span><i /><span>Billing period: <b>{PLAN.period}</b></span><i /><span>Work units: <b>{fmt(PLAN.included)}</b></span></div>}
        actions={<div className="an-actions"><TextButton variant="secondary" type="button" prefixIcon="Download">Export</TextButton><TextButton variant="secondary" type="button">Upgrade plan</TextButton></div>}
      />
      {band !== 'ok' ? (
        <div className={`an-banner is-${band}`} role="status">
          <span>{band === 'high' ? `You've used ${pct}% of this period's work units. Digits keep working; extra units are charged at your plan's rate.` : "You've used all of this period's work units. Digits pause new work until the period resets or you upgrade."}</span>
          <TextButton variant="primary" size="mini" type="button">Upgrade plan</TextButton>
        </div>
      ) : null}

      <section className={`an-card is-${band}`} aria-label="Work units this period">
        <p className="an-meter-label">Work units</p>
        <div className="an-meter-row"><span className="an-big">{fmt(USED)}</span><span className="an-of">of {fmt(PLAN.included)}</span></div>
        <div className="an-bar-row">
          <div className="an-bar" role="progressbar" aria-label="Work units used" aria-valuemin={0} aria-valuemax={PLAN.included} aria-valuenow={USED}><span style={{ width: `${Math.min(pct, 100)}%` }} /></div>
          <span className="an-pct">{pct}%<small>used</small></span>
        </div>
        <p className="an-note">One work unit is one ticket or conversation a Digit picks up, however many steps it takes. Resets on 21 Dec.</p>
      </section>

      <section className="an-card" aria-labelledby="an-time-h">
        <div className="an-card-head">
          <h2 id="an-time-h">Usage over time</h2>
          <Segmented size="mini" label="Group by" value={grain} onChange={(v) => setGrain(v as 'daily' | 'weekly')} options={[{ id: 'daily', label: 'Daily' }, { id: 'weekly', label: 'Weekly' }]} />
        </div>
        <BarChart data={series} label="Work units used" every={grain === 'daily' ? 3 : 1} />
      </section>

      <section className="an-card" aria-labelledby="an-by-h">
        <div className="an-card-head"><h2 id="an-by-h">Usage by Digit</h2></div>
        <table className="an-table">
          <thead><tr><th>Digit</th><th>Share of usage</th><th className="is-num">Successful runs</th><th className="is-num">Work units used</th><th className="is-num">vs last period</th><th aria-label="Open" /></tr></thead>
          <tbody>
            {DIGIT_USAGE.map((d) => (
              <tr key={d.id} className="an-row-link" onClick={() => navigate(`/standalone/usage/${d.id}`)} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/standalone/usage/${d.id}`); }}>
                <td><span className="an-who"><WorkerAvatar worker={WORKER_SLUG[d.id]} size={28} motion="none" /><span><b>{d.name}</b><small>{d.line}</small></span></span></td>
                <td><ShareBar pct={pctOf(d.units, USED)} /></td>
                <td className="is-num">{fmt(d.runs)}</td>
                <td className="is-num">{fmt(d.units)}</td>
                <td className="is-num"><Delta value={d.delta} upIsBad /></td>
                <td className="an-row-go"><Icon name={'ChevronRight' as never} size="sm" color="currentColor" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="an-note">Only Digits that used work units this period are listed.</p>
      </section>
    </div>
  );
}

/** One Digit's usage: what it used, by job and by skill. */
export function UsageDigit() {
  const navigate = useNavigate();
  const { digitId } = useParams();
  const d = DIGIT_USAGE.find((x) => x.id === digitId);
  if (!d) return <div className="an-page"><p className="an-note">No usage for this Digit yet.</p></div>;
  const tickets = d.jobs.reduce((a, j) => a + j.tickets, 0);
  const uses = d.skills.reduce((a, s) => a + s.uses, 0);
  const share = pctOf(d.units, USED);
  return (
    <div className="an-page">
      <div>
        <div className="an-title-row">
          <button type="button" className="an-back" aria-label="Back to Usage" onClick={() => navigate('/standalone/usage')}><Icon name={'ArrowLeft' as never} size="sm" color="currentColor" /></button>
          <WorkerAvatar worker={WORKER_SLUG[d.id]} size={28} motion="none" />
          <h1>{d.name}</h1>
        </div>
        <p className="an-lede">{d.line}</p>
      </div>
      <section className="an-card" aria-label="This period">
        <div className="an-stats">
          <div className="an-stat"><span className="an-stat-l">Work units used</span><span className="an-stat-v is-brand">{fmt(d.units)}</span><span className="an-stat-b">of {fmt(USED)} across all Digits</span></div>
          <div className="an-stat"><span className="an-stat-l">Tickets handled</span><span className="an-stat-v">{fmt(d.runs)}</span><span className="an-stat-b">successful runs</span></div>
          <div className="an-stat"><span className="an-stat-l">Share of total usage</span><span className="an-stat-v">{share}%</span><span className="an-stat-b">{share === Math.max(...DIGIT_USAGE.map((x) => pctOf(x.units, USED))) ? `highest of ${DIGIT_USAGE.length} Digits` : `of ${DIGIT_USAGE.length} Digits`}</span></div>
        </div>
      </section>
      <section className="an-card" aria-labelledby="an-jobs-h">
        <div className="an-card-head"><h2 id="an-jobs-h">By jobs</h2><p>{d.jobs.length} jobs · {fmt(tickets)} tickets</p></div>
        <table className="an-table">
          <thead><tr><th>Job</th><th className="is-num">Tickets</th><th className="is-num">Work units</th><th>Share</th></tr></thead>
          <tbody>{d.jobs.map((j) => <tr key={j.name}><td>{j.name}</td><td className="is-num">{fmt(j.tickets)}</td><td className="is-num">{fmt(j.units)}</td><td><ShareBar pct={pctOf(j.units, d.units)} /></td></tr>)}</tbody>
        </table>
      </section>
      <section className="an-card" aria-labelledby="an-skills-h">
        <div className="an-card-head"><h2 id="an-skills-h">By skills</h2><p>{d.skills.length} skills · {fmt(uses)} uses</p></div>
        <table className="an-table">
          <thead><tr><th>Skill</th><th className="is-num">Times used</th><th className="is-num">Work units</th><th>Share</th></tr></thead>
          <tbody>{d.skills.map((s) => <tr key={s.name}><td>{s.name}</td><td className="is-num">{fmt(s.uses)}</td><td className="is-num">{fmt(s.units)}</td><td><ShareBar pct={pctOf(s.units, d.units)} /></td></tr>)}</tbody>
        </table>
        <p className="an-note">A ticket can use more than one skill, so times used can be higher than tickets handled.</p>
      </section>
    </div>
  );
}
