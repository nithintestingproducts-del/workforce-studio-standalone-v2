import { TextButton } from '@freshworks/dew-components';
import { Segmented } from '@/components/ui/Segmented';
import { Badge, type Tone } from '@/components/ui/Badge';
import type { KcStatus } from '../kcTypes';
import type { KcCfg } from '../state';
import { selectedTotal } from './scopeTree';
import { KIND_TEXT, type Skill } from './jobGroups';
import { useKc } from './useKc';

const STATUS_TONE: Record<KcStatus, Tone> = { waiting: 'warning', accepted: 'info', published: 'success', dismissed: 'neutral', expired: 'neutral' };
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Slider({ id, label, value, min, max, text, onChange }: { id: string; label: string; value: number; min: number; max: number; text: string; onChange: (value: number) => void }) {
  return (
    <div className="kjs-field">
      <label htmlFor={id}>{label}<b>{text}</b></label>
      <input id={id} className="kjs-range" type="range" min={min} max={max} step={1} value={value} aria-valuetext={text} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="kjs-ends" aria-hidden="true"><span>{min}</span><span>{max}</span></span>
    </div>
  );
}

/** About, then the few settings this skill has. Sliders and choices change a draft; Save applies it. */
export function SkillOverview({ skill, draft, onChange }: { skill: Skill; draft: KcCfg; onChange: (next: KcCfg) => void }) {
  const { kc, state, dispatch } = useKc();
  const job = kc.jobs.find((item) => item.id === skill.jobId);
  const every = draft.every[skill.id] ?? 'weekly';
  const chosen = selectedTotal(state.kcSel);
  return (
    <>
      <section className="kjs-sec">
        <h4>About</h4>
        <dl className="kjs-facts">
          <dt>What it does</dt><dd>{skill.short}</dd>
          <dt>Kind</dt><dd><b>{KIND_TEXT[skill.kind][0]}</b> · {KIND_TEXT[skill.kind][1]}</dd>
          {job ? <><dt>Runs</dt><dd>{job.schedule}. {job.trigger}</dd></> : <dt className="kjs-dt-wide">Runs while an agent closes a ticket.</dt>}
          {skill.example ? <><dt>Example</dt><dd>{skill.example}</dd></> : null}
        </dl>
      </section>

      {skill.settings.length ? (
        <section className="kjs-sec">
          <h4>Settings</h4>
          {skill.settings.includes('lookback') ? (
            <Slider id="kjs-lookback" label="Looks back" value={draft.lookback} min={1} max={12} text={plural(draft.lookback, 'month', 'months')} onChange={(lookback) => onChange({ ...draft, lookback })} />
          ) : null}
          {skill.settings.includes('minTickets') ? (
            <Slider id="kjs-min" label="Needs at least" value={draft.minTickets} min={2} max={15} text={`${plural(draft.minTickets, 'ticket', 'tickets')} per topic`} onChange={(minTickets) => onChange({ ...draft, minTickets })} />
          ) : null}
          {skill.settings.includes('every') ? (
            <div className="kjs-field">
              <span className="kjs-lab">Runs</span>
              <Segmented label={`${skill.name} schedule`} value={every} options={[{ id: 'daily', label: 'Daily' }, { id: 'weekly', label: 'Weekly' }]} onChange={(id) => onChange({ ...draft, every: { ...draft.every, [skill.id]: id as 'daily' | 'weekly' } })} />
            </div>
          ) : null}
          <p className="kjs-note">Looks back and needs apply to every job.</p>
        </section>
      ) : null}

      {skill.runNow ? (
        <section className="kjs-sec">
          <h4>Run it now</h4>
          <p className="kjs-note">{skill.id === 'bootstrap' ? `It reads the ${chosen.toLocaleString('en-US')} items you chose in Scope. Check them first.` : 'It also runs on its own when an article changes.'}</p>
          <TextButton variant="secondary" size="default" type="button" aria-label={`Run now: ${skill.name}`} onClick={() => dispatch({ type: 'toast', text: skill.runNow! })}>Run now</TextButton>
        </section>
      ) : null}
    </>
  );
}

/** What this skill found in the last 30 days, counted from the same proposals the Logs tab lists. */
export function SkillPerformance({ skill }: { skill: Skill }) {
  const { kc } = useKc();
  const rows = kc.ledger.filter((row) => row.job === skill.ledgerJob);
  if (!skill.ledgerJob || rows.length === 0) return <p className="kjs-empty">Nothing to show yet. Numbers appear once it has run.</p>;
  const count = (...statuses: KcStatus[]) => rows.filter((row) => statuses.includes(row.status)).length;
  const kpis: [string, number][] = [['Found', rows.length], ['Accepted', count('accepted', 'published')], ['Dismissed', count('dismissed')]];
  const split: [string, number][] = [['Published', count('published')], ['Accepted, not published', count('accepted')], ['Waiting for you', count('waiting')], ['Dismissed', count('dismissed')], ['Expired', count('expired')]];
  return (
    <>
      <section className="kjs-sec">
        <h4>Last 30 days</h4>
        <ul className="kjs-kpi">{kpis.map(([label, value]) => <li key={label}><b>{value}</b><span>{label}</span></li>)}</ul>
      </section>
      <section className="kjs-sec">
        <h4>What happened</h4>
        <ul className="kjs-split">{split.filter(([, n]) => n > 0).map(([label, n]) => <li key={label}>{label}<b>{n}</b></li>)}</ul>
      </section>
    </>
  );
}

/** The latest proposals this skill made. The full list is in Logs. */
export function SkillActivity({ skill }: { skill: Skill }) {
  const { kc } = useKc();
  const rows = kc.ledger.filter((row) => row.job === skill.ledgerJob).slice(0, 5);
  if (rows.length === 0) return <p className="kjs-empty">No activity yet.</p>;
  return (
    <section className="kjs-sec">
      <h4>Latest proposals</h4>
      <ul className="kjs-runs">
        {rows.map((row) => (
          <li key={row.id}>
            <span>{row.whenLabel}</span>
            <b>{row.article}<small>{row.evidenceLabel}</small></b>
            <Badge tone={STATUS_TONE[row.status]}>{row.statusLabel}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
