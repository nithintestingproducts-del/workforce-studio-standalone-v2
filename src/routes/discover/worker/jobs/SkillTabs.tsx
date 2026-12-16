import { TextButton, Toggle } from '@freshworks/dew-components';
import { Segmented } from '@/components/ui/Segmented';
import { CAPS, jobOf, kindOf, KIND_TEXT, parseId, skillOf, TOOLS, type ToolId } from './catalog';
import { issueOf, metricsOf, toolsOf } from './derive';
import { ToolMark } from './ToolMark';
import type { Cfg, Mode, JobsState } from './store';

const MODES: { id: Mode; label: string; note: string }[] = [
  { id: 'suggest', label: 'Suggest only', note: 'Prepares it and shows your team. Never does it.' },
  { id: 'ask', label: 'Ask me first', note: 'Prepares it and waits for a yes.' },
  { id: 'do', label: 'Do it', note: 'Acts on its own, inside your rules.' },
];

const permissions = (id: string) => {
  const skill = skillOf(id);
  if (!skill.cap) return ['None. It works on what the worker already knows.'];
  const noun = CAPS[skill.cap].noun;
  return kindOf(skill) === 'act' ? [`Read ${noun}`, `Create and change ${noun}`] : [`Read ${noun}`];
};

type OverviewProps = {
  id: string; state: JobsState; draft: Cfg | undefined; onDraft: (cfg: Cfg) => void;
  commit: (next: JobsState, text: string) => void; onTool: (tool: ToolId) => void;
};

export function SkillOverview({ id, state, draft, onDraft, commit, onTool }: OverviewProps) {
  const skill = skillOf(id);
  const job = jobOf(id);
  const kind = kindOf(skill);
  const issue = issueOf(state, id);
  const fail = state.fail[id];
  const missing = toolsOf(state, id).filter((tool) => !state.conn[tool])[0];
  const cap = skill.cap ? CAPS[skill.cap] : null;
  const mode = MODES.find((item) => item.id === draft?.mode);

  return (
    <>
      {issue && missing ? (
        <div className="jp-alert is-warn">
          <b>{TOOLS[missing].name} isn’t connected</b>
          <span>This skill waits until it is. Connect it once and every skill that needs it starts.</span>
          <TextButton variant="primary" size="default" type="button" onClick={() => commit({ ...state, conn: { ...state.conn, [missing]: true } }, `${TOOLS[missing].name} connected.`)}>Connect {TOOLS[missing].name}</TextButton>
        </div>
      ) : null}
      {issue && fail && !missing ? (
        <div className="jp-alert is-bad">
          <b>Failing {fail.n} times this week</b>
          <span>{fail.msg}</span>
          <TextButton variant="primary" size="default" type="button" onClick={() => onTool(fail.tool)}>Fix {TOOLS[fail.tool].name} access</TextButton>
        </div>
      ) : null}

      <section className="kjs-sec">
        <h4>About</h4>
        <dl className="kjs-facts">
          <dt>What it does</dt><dd>{skill.short}</dd>
          <dt>When it runs</dt><dd>Step {parseId(id).skill + 1} of “{job.name}”, on every request that reaches this job.</dd>
          <dt>Kind</dt><dd><b>{KIND_TEXT[kind][0]}</b> · {KIND_TEXT[kind][1]}</dd>
          {skill.example ? <><dt>Example</dt><dd>{skill.example}</dd></> : null}
          <dt>Permissions</dt><dd>{permissions(id).map((line) => <span className="jp-line" key={line}>{line}</span>)}</dd>
        </dl>
      </section>

      {!cap ? (
        <section className="kjs-sec"><h4>Connector</h4><p className="kjs-note">Built in. It works the same for every customer, so there is nothing to set up.</p></section>
      ) : draft ? (
        <section className="kjs-sec">
          <h4>{cap.multi ? `Sources · ${cap.name}` : `Connector · ${cap.name}`}</h4>
          {cap.multi ? <p className="kjs-note">Pick one main source. Add more if answers live in more than one place.</p> : null}
          <ul className="jp-opts" role={cap.multi ? 'group' : 'radiogroup'} aria-label={`${cap.name} tool`}>
            {cap.tools.map((tool) => {
              const main = draft.tool === tool;
              const extra = draft.extra.includes(tool);
              const on = main || extra;
              const pick = () => {
                if (cap.multi && !main) onDraft({ ...draft, extra: extra ? draft.extra.filter((x) => x !== tool) : [...draft.extra, tool] });
                else if (!cap.multi) onDraft({ ...draft, tool, extra: [] });
              };
              return (
                <li key={tool}>
                  <button type="button" className={`jp-opt${on ? ' is-on' : ''}`} role={cap.multi && !main ? 'checkbox' : 'radio'} aria-checked={on} onClick={pick}>
                    <ToolMark tool={tool} off={!state.conn[tool]} />
                    <span><b>{TOOLS[tool].name}{main && cap.multi ? ' · Main' : ''}</b><small>{state.conn[tool] ? 'Connected' : 'Not connected'}</small></span>
                    <i className={cap.multi && !main ? 'jp-ck' : 'jp-rd'} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {skill.acts && draft ? (
        <section className="kjs-sec">
          <h4>How free is it</h4>
          <Segmented label="How free is it" value={draft.mode} options={MODES.map((m) => ({ id: m.id, label: m.label }))} onChange={(next) => onDraft({ ...draft, mode: next as Mode })} fill />
          <p className="kjs-note jp-mode-note">{mode?.note}</p>
          {draft.mode === 'do' ? (
            <div className="jp-limit">
              <Toggle checked={draft.limit} aria-label="Daily limit" onChange={() => onDraft({ ...draft, limit: !draft.limit })} />
              <span>Set a daily limit</span>
              {draft.limit ? (
                <div className="kjs-field">
                  <label htmlFor="jp-n">After<b>{draft.n} a day</b></label>
                  <input id="jp-n" className="kjs-range" type="range" min={1} max={50} step={1} value={draft.n} aria-valuetext={`${draft.n} a day`} onChange={(event) => onDraft({ ...draft, n: Number(event.target.value) })} />
                  <span className="kjs-ends" aria-hidden="true"><span>1</span><span>50</span></span>
                  <p className="kjs-note">After that, it goes back to Ask me first.</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}
    </>
  );
}

export function SkillPerformance({ id, state }: { id: string; state: JobsState }) {
  const skill = skillOf(id);
  const m = metricsOf(state, id);
  const kind = kindOf(skill);
  if (skill.locked) return <p className="kjs-empty">Not on your plan, so there is nothing to show.</p>;
  if (m.waiting) return <p className="kjs-empty">Waiting for its connector. Numbers appear once it starts running.</p>;
  const kpis: [string, string][] = {
    read: [['Lookups', String(m.runs)], ['Found what it needed', `${m.success - 3}%`], ['Typical time', `${1 + (m.h % 3)}.${m.h % 9}s`]],
    decide: [['Decisions', String(m.runs)], ['Your team agreed', `${m.success - 4}%`], ['Changed by your team', String(Math.round(m.runs * 0.05))]],
    act: [['Actions', String(m.runs)], ['Approved', `${m.success}%`], ['Hours saved', String(Math.round((m.runs * (4 + (m.h % 6))) / 60))]],
  }[kind] as [string, string][];
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => 30 + (((m.h + i * 37) * 13) % 70));
  const split: [string, number][] = {
    read: [['Answered from its connector', 70 + (m.h % 20)], ['Nothing found', 8 + (m.h % 8)], ['Connector too slow', 2 + (m.h % 3)]],
    decide: [['Accepted as is', 80 + (m.h % 10)], ['Adjusted by your team', 6 + (m.h % 5)], ['Overruled', 1 + (m.h % 3)]],
    act: [['Done', 78 + (m.h % 12)], ['Waiting for approval', 5 + (m.h % 6)], ['Undone by your team', m.h % 3]],
  }[kind] as [string, number][];
  return (
    <>
      <section className="kjs-sec"><h4>Last 7 days</h4><ul className="kjs-kpi">{kpis.map(([label, value]) => <li key={label}><b>{value}</b><span>{label}</span></li>)}</ul></section>
      <section className="kjs-sec">
        <h4>Runs per day</h4>
        <div className="jp-bars" role="img" aria-label="Runs per day for the last 7 days">
          {days.map((h, i) => <div key={i}><i style={{ height: `${h}%` }} /><span>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</span></div>)}
        </div>
      </section>
      <section className="kjs-sec"><h4>{kind === 'act' ? 'What happened' : kind === 'read' ? 'What it found' : 'How your team responded'}</h4>
        <ul className="kjs-split">{split.map(([label, n]) => <li key={label}>{label}<b>{n}%</b></li>)}</ul></section>
      {kind === 'act' ? <p className="kjs-note">Hours saved = actions × typical minutes a person takes ÷ 60. Same formula as the Value page.</p> : null}
    </>
  );
}

export function SkillActivity({ id, state }: { id: string; state: JobsState }) {
  const skill = skillOf(id);
  const m = metricsOf(state, id);
  if (skill.locked || m.waiting) return <p className="kjs-empty">No activity yet.</p>;
  const parts = skill.example ? skill.example.split('→') : null;
  const names = ['Sam L.', 'Ana P.', 'Raj K.', 'Mei T.', 'Joe B.'];
  const when = ['10:42', '10:05', '09:15', 'Yesterday', 'Mon'];
  const failing = Boolean(state.fail[id]);
  return (
    <section className="kjs-sec">
      <h4>Latest runs</h4>
      <ul className="kjs-runs">
        {names.map((name, i) => {
          const bad = failing && i < 2;
          const pending = skill.acts && i === 2;
          return (
            <li key={name}>
              <span>{when[i]}</span>
              <b>{parts ? `${i ? `${name}: ` : ''}${parts[0]!.trim()}` : `Request from ${name}`}{parts && !bad ? <small>{parts[1]!.trim()}</small> : null}</b>
              <em className={bad ? 'is-no' : pending ? 'is-pd' : 'is-ok'}>{bad ? 'Failed' : pending ? 'Waiting' : 'Done'}</em>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
