import { TextButton } from '@freshworks/dew-components';
import { doneCount, knowledgeOn, onWorkflows, ready, stepDone, waitingApps } from './derive';
import { appName, TAB_LABEL } from './labels';
import { useWorkerPage } from './context';

function Ring({ pct }: { pct: number }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  return (
    <svg className="wp-ring" viewBox="0 0 58 58" aria-hidden="true">
      <circle cx="29" cy="29" r={r} stroke="#eef1f5" />
      <circle
        cx="29"
        cy="29"
        r={r}
        stroke={pct === 100 ? '#15803d' : '#2563eb'}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
        strokeLinecap="round"
        transform="rotate(-90 29 29)"
      />
      <text x="29" y="34" textAnchor="middle" fontSize="13" fontWeight="600" fill="#14202c">{pct}%</text>
    </svg>
  );
}

const WEEK = [
  ['Day 1', 'Send it five real questions yourself, in each channel.'],
  ['Days 2 to 5', 'Read Logs each morning. Fix one wrong or missing answer a day.'],
  ['Day 5', 'Check the employee rating. Above 4 means people trust it.'],
  ['Week 2', 'Widen to everyone once 85% of answers are rated helpful.'],
];

export default function Checklist() {
  const { profile, state, dispatch, goto } = useWorkerPage();
  if (state.stage === 'firstWeek') {
    return (
      <>
        <section className="ui-card is-raised pad-none wp-pad">
          <div className="wp-sh">
            <div>
              <span className="ui-badge is-success"><span className="ui-badge-dot" /> Live since today</span>
              <h2 style={{ marginTop: 8 }}>Results build over the first week</h2>
              <p className="wp-d">Hours saved and ROI appear once there’s a week of data. Until then, here’s what’s happening and what to do.</p>
            </div>
            <TextButton variant="secondary" size="default" type="button" onClick={() => dispatch({ type: 'skip-week' })}>Skip ahead 30 days</TextButton>
          </div>
          <div className="wp-kpis">
            {[['37', 'conversations so far'], ['26', 'solved in chat'], ['7', 'passed to a worker'], ['4', 'to a person']].map(([n, label]) => (
              <div key={label} className="wp-kpi" style={{ background: '#f7f8fa', borderRadius: 14 }}><b>{n}</b>{label}</div>
            ))}
          </div>
        </section>
        <section className="ui-card is-raised pad-none wp-pad wp-section">
          <h3>Your first week</h3>
          <p className="wp-d">Ten minutes a day. This is how most teams get to a mature deployment fast.</p>
          {WEEK.map(([title, body], index) => (
            <div className="wp-row" key={title}>
              <button type="button" className={`wp-ck${state.wk[index] ? ' is-on' : ''}`} aria-pressed={Boolean(state.wk[index])} onClick={() => dispatch({ type: 'week', id: index })}>{state.wk[index] ? '✓' : ''}</button>
              <div className="l"><b>{title}</b><span>{body}</span></div>
            </div>
          ))}
        </section>
        <Learn />
      </>
    );
  }

  const pct = Math.round((doneCount(profile, state) / profile.steps.length) * 100);
  const allReady = ready(profile, state);
  const waiting = waitingApps(profile, state);
  return (
    <>
      <button type="button" className="wp-peek ui-card is-raised pad-none" onClick={() => dispatch({ type: 'stage', stage: 'live', issue: false, profile })}>
        <div>
          <b>See what this page becomes after go-live</b>
          <span>Human hours saved, ROI, employee rating, and recommended fixes, all on the Overview.</span>
        </div>
        <span className="wp-peek-cta">Show the live view</span>
      </button>
      <section className="ui-card is-raised pad-none wp-ready">
        <div className="wp-rh">
          <div className="wp-rl">
            <Ring pct={pct} />
            <div>
              <h2>Get it ready to go live</h2>
              <p className="wp-d">{allReady ? 'Everything required is done. Nobody sees it until you go live.' : 'Each step takes a minute or two. Required steps first. You can come back any time.'}</p>
            </div>
          </div>
          {allReady ? <TextButton variant="primary" size="default" type="button" onClick={() => dispatch({ type: 'sheet', sheet: 'golive' })}>Go live</TextButton> : null}
        </div>
        {profile.steps.map((step, index) => {
          const done = stepDone(profile, state, step);
          const open = state.openStep === step.id;
          const bad = step.id === 'id' && state.issue && !state.entraFixed;
          const summary = done
            ? step.id === 'know' ? `${knowledgeOn(profile, state)} collections switched on`
              : step.id === 'apps' ? `Every app its ${onWorkflows(profile, state).length} workflows need`
              : step.id === 'chan' ? 'A channel is connected'
              : step.id === 'sim' ? 'Would solve 520 of 1,240 requests · 78 hrs a month'
              : 'Done'
            : open ? (step.required ? 'Required to go live' : 'Optional')
              : step.id === 'apps' && waiting.length ? `Waiting for ${waiting.map((id) => appName(profile, id)).join(' and ')}`
              : step.why;
          return (
            <div key={step.id} className={`wp-stp${done ? ' is-done' : ''}${open ? ' is-open' : ''}${bad ? ' is-bad' : ''}`}>
              <button type="button" className="wp-sth" aria-expanded={open} onClick={() => dispatch({ type: 'open-step', id: step.id })}>
                <span className="wp-stn">{done ? '✓' : index + 1}</span>
                <span className="l"><b>{step.title}</b><span>{summary}</span></span>
                <span className="wp-where">{TAB_LABEL[step.tab]}</span>
                <span className={`ui-badge${done ? ' is-success' : bad ? ' is-warning' : ''}`}>{bad ? 'Needs attention' : done ? 'Done' : step.required ? 'Required' : 'Optional'}</span>
                <i className="wp-chev" />
              </button>
              <div className="wp-stb">
                <div className="wp-why">
                  <div><div className="wp-eyebrow">Why it matters</div><p>{step.why}</p></div>
                  <div><div className="wp-eyebrow">Without it</div><p>{step.without}</p></div>
                </div>
                <div className="wp-sta">
                  <TextButton variant={done ? 'secondary' : 'primary'} size="default" type="button" onClick={() => goto(step)}>{bad ? 'Reconnect' : done ? 'Review' : 'Do it'} in {TAB_LABEL[step.tab]}</TextButton>
                </div>
              </div>
            </div>
          );
        })}
      </section>
      <div className="wp-kpis">
        {[['520', 'requests it would solve', 'From the simulation'], ['78 hrs', 'a month back', 'About $3,588'], ['42%', 'answered with no ticket', 'Of last month’s requests'], ['8 sec', 'to answer', 'On average']].map(([n, label, note]) => (
          <div key={label} className="ui-card is-raised pad-none wp-kpi"><b>{state.done.sim ? n : '-'}</b>{label}<small className="is-flat">{state.done.sim ? note : 'Run a simulation to see this'}</small></div>
        ))}
      </div>
      <section className="wp-section">
        <div className="wp-sh"><h3>What it can do</h3></div>
        <div className="ui-card is-raised pad-none wp-cdg">
          {profile.jobs.map((job) => (
            <div key={job.title} className={`wp-cd${job.included ? '' : ' is-lock'}`}><b>{job.title}</b><span>{job.included ? job.body.split('.')[0] : 'On Enterprise'}</span></div>
          ))}
        </div>
      </section>
      <Learn />
    </>
  );
}

function Learn() {
  const { profile, dispatch } = useWorkerPage();
  return (
    <section>
      <div className="wp-sh"><h3>Learn</h3></div>
      <div className="wp-lrn">
        {profile.learn.map((item, index) => (
          <button key={item.id} type="button" className="wp-hl ui-card is-raised pad-none" onClick={() => dispatch({ type: 'sheet', sheet: 'learn', learnId: index })}>
            <div className="wp-hli"><span>{item.meta}</span></div>
            <b>{item.title}</b>
            <p>{item.body}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
