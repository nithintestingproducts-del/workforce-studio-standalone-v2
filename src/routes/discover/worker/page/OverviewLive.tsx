import { useMemo, useState } from 'react';
import ContributionSkyline from '@/components/ui/contribution-skyline';
import { hoursByDay } from './mocks/hoursByDay';
import { SkylineFooter, skylineStats } from './skylineStats';
import { Segmented } from '../../../../components/ui/Segmented';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon, TextButton } from '@freshworks/dew-components';
import { ValueHero } from '../../../../components/value-hero/ValueHero';
import { workerHero } from '../../../../lib/roi/heroView';
import { useCanViewValue } from '../../../../lib/roi/access';
import { money, num } from '../../../../lib/roi/format';
import { useAssumptions } from '../../../../lib/roi/store';
import { PERIOD_KEYS, PERIODS, scaleMonthly, type PeriodKey } from '../../../../lib/roi/periods';
import { improveWorkerKey, openImproveForWorker } from '../../home/improve';
import { useDiscover } from '../../DiscoverShell';
import { AssumptionsDialog } from '../../value/AssumptionsDialog';
import { valuePath } from '../../value/paths';
import { useValueWorker } from '../../value/useValue';
import { useWorkerPage } from './context';
import { ConversationsChart, OutcomeSplit } from './OverviewCharts';
import { RANK_SPARK, suggestionAreaIcon, suggestionLead } from './suggestionsVisual';
import '../../value/value.css';
import '../../home/overview/overview.css';

export default function OverviewLive() {
  const { home } = useDiscover();
  const { profile, state, dispatch, withUndo } = useWorkerPage();
  const suggestionHours = profile.suggestions.reduce((sum, item) => sum + item.hours, 0);
  const improveOpen = openImproveForWorker(home, improveWorkerKey(profile.kind)).length;
  const canViewValue = useCanViewValue();
  const [explain, setExplain] = useState(false);
  const meta = PERIODS[state.period];
  const data = useValueWorker(profile.kind, state.period);
  const { rate } = useAssumptions();
  const [params] = useSearchParams();
  const showHero = params.get('hero') === '1';
  const view = data ? workerHero(data.worker, data.assumptions, data.spendRows) : null;
  const daily = useMemo(() => hoursByDay(data?.worker.hours ?? 0, meta.days), [data?.worker.hours, meta.days]);
  const broken = state.issue && !state.entraFixed;
  const scaled = (monthly: number) => scaleMonthly(monthly, meta.days);

  return (
    <>
      {broken ? (
        <div className="wp-banner">
          <div>
            <b>Running with limits</b>
            <span>The Entra ID connection expired 2 hours ago. It still answers questions, but it can’t check who’s asking, so password resets go to people.</span>
          </div>
          <TextButton variant="primary" size="default" type="button" onClick={() => dispatch({ type: 'idp' })}>Fix in Workflows</TextButton>
        </div>
      ) : null}

      <div className="wp-dbar">
        <div>
          <h2>How it’s doing</h2>
          <p className="wp-d">{meta.label} · {meta.compare}</p>
        </div>
        <div className="wp-dbar-end">
          {canViewValue ? (
            <Link to={valuePath(state.period, profile.kind)} className="wp-fix-link">See in Value ↗</Link>
          ) : null}
          <Segmented
            label="Period"
            value={state.period}
            onChange={(value) => dispatch({ type: 'period', value: value as PeriodKey })}
            options={PERIOD_KEYS.map((period) => ({ id: period, label: `${period} days` }))}
          />
        </div>
      </div>

      {view ? (
        showHero ? (
          <ValueHero view={view} period={state.period} onExplain={() => setExplain(true)} animate />
        ) : (
          <div className="wp-skyline">
            <ContributionSkyline
              key={state.period}
              data={daily}
              days={meta.days}
              heightScale={meta.days <= 7 ? 0.45 : 1}
              palette="grape"
              unit="hour"
              title={<><b>{view.facts[0].figure}</b> {view.facts[0].caption} · {meta.label.toLowerCase()}</>}
              stats={skylineStats(view)}
              statsLayout="row"
              footer={<SkylineFooter view={view} onExplain={() => setExplain(true)} />}
            />
          </div>
        )
      ) : null}
      <AssumptionsDialog open={explain} onOpenChange={setExplain} onSaved={(text) => dispatch({ type: 'toast', text })} />

      <div className="wp-kpis">
        {[['72%', 'solved without a person', '↑ 4 pts', '58% confirmed by the person, 14% assumed'], ['4.6 / 5', 'employee rating', '↑ 0.2', 'From 312 ratings'], ['8 sec', 'to the first answer', '↓ 3 sec', 'A ticket waits 3 hrs 40 min'], ['9%', 'handed to a person', '↓ 2 pts', '128 requests']].map(([n, label, delta, note]) => (
          <div key={label} className="ui-card is-raised pad-none wp-kpi"><b>{n}</b>{label}<small>{delta}</small><small className="is-flat">{note}</small></div>
        ))}
      </div>

      <ConversationsChart days={meta.days} />

      <section className="wp-section" aria-labelledby="wp-recommended-fixes">
        <div className="wp-fix-head">
          <div>
            <h3 id="wp-recommended-fixes">Recommended fixes</h3>
            <p className="wp-d">{suggestionLead(profile.suggestions.length, suggestionHours)}</p>
          </div>
          <Link to="/discover/improve" className="wp-fix-link">
            {improveOpen > 0 ? `View in Recommendations (${improveOpen}) ↗` : 'View in Recommendations ↗'}
          </Link>
        </div>
        <div className="wp-helps">
          {profile.suggestions.map((item, index) => {
            const done = Boolean(state.fix[item.id]);
            const rankSpark = RANK_SPARK[Math.min(index, RANK_SPARK.length - 1)];
            return (
              <div key={item.id} className={`ui-card is-raised pad-none wp-hp${done ? ' is-done' : ''}`}>
                <div className="wp-hp-mark" aria-hidden="true">
                  <img src={rankSpark} alt="" width={20} height={20} />
                  <span className="wp-hp-rank">{index + 1}</span>
                </div>
                <div className="l">
                  <div className="wp-eyebrow wp-eyebrow-icon">
                    <Icon name={suggestionAreaIcon(item.area)} size="sm" color="var(--color-icon-secondary, #475867)" />
                    {item.area}
                  </div>
                  <b>{item.title}</b>
                  <p>{item.evidence}</p>
                  <div className="wp-hpf"><span className="wp-gn">+{item.hours} hrs a month · {money(item.hours * rate)}</span><span className="wp-d">{item.outcome}</span></div>
                </div>
                {done ? <span className="ui-badge is-success">Done</span> : (
                  <TextButton variant="primary" size="default" type="button" onClick={() => withUndo({ type: 'help', id: item.id })}>{item.action}</TextButton>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="wp-cols">
        <div className="ui-card is-raised pad-none wp-pad">
          <div className="wp-sh"><h3>What people ask about</h3><span className="wp-d">Solved in chat</span></div>
          <table className="wp-tt">
            <tbody>
              {profile.topics.map((topic) => (
                <tr key={topic.name}>
                  <td>{topic.name}{topic.noAnswer ? <span className="ui-badge is-warning"> No answer</span> : null}</td>
                  <td className="n">{num(scaled(topic.conversations))}</td>
                  <td><div className="wp-jb"><i className={topic.solvedPct >= 75 ? 'wp-swatch is-ok' : topic.solvedPct >= 50 ? 'wp-swatch is-warn' : ''} style={{ width: `${topic.solvedPct}%`, background: topic.solvedPct < 50 ? '#ef4444' : undefined }} /></div></td>
                  <td className="n">{topic.solvedPct}%</td>
                  <td className="n">{topic.trend}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ui-card is-raised pad-none wp-pad">
          <div className="wp-sh"><h3>By channel</h3></div>
          {[['teams', 'Microsoft Teams', 612, 74], ['slack', 'Slack', 488, 71], ['portal', 'Portal', 320, 68], ['email', 'Email', 0, 0]].map(([id, name, count, solved]) => {
            const on = Boolean(state.chan[id as string]);
            return (
              <div className="wp-row" key={String(id)}>
                <div className="l"><b>{name}</b><span>{on ? `${num(scaled(Number(count)))} conversations` : 'Not connected'}</span></div>
                {on ? <span className="ui-badge is-success">{solved}% solved</span> : <TextButton variant="primary" size="default" type="button" onClick={() => dispatch({ type: 'chan', id: String(id) })}>Connect</TextButton>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="wp-cols">
        <OutcomeSplit days={meta.days} />
        <section className="ui-card is-raised pad-none wp-pad">
          <div className="wp-sh"><h3>How it compares</h3><span className="wp-d">Live for 2 months</span></div>
          <div className="wp-stgs">
            {[['Pilot', 'First 3 months', '30–50%'], ['Scale', '3 to 9 months', '55–70%'], ['Mature', 'After 9 months', '70–85%']].map(([name, when, range], index) => (
              <div key={name} className={index === 0 ? 'is-on' : ''}><b>{name}</b><span>{when}</span><em>Typically solves {range}</em></div>
            ))}
          </div>
          <p className="wp-d" style={{ marginTop: 10 }}>It solves 72% without a person. That’s already in the range of a mature deployment.</p>
        </section>
      </div>
    </>
  );
}
