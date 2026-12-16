import { useEffect, useState, type ReactNode } from 'react';
import { TextButton } from '@freshworks/dew-components';
import { useNavigate } from 'react-router-dom';
import { monitorUrl } from '../shared';
import { BandsDrawer, PerformanceDrawers } from './Drawers';
import { EmptyState, ErrorState, LoadingState, LowDataNote } from './bits';
import { CHANNELS } from './data';
import { runSchedule, setChannel, useChannel, useFirstRun, useOverview, usePeriod, usePerf, useScope } from './hooks';
import { KpiStrip } from './Kpi';
import { dayLabel, RUN_TIME } from './logic';
import { TopicsByScore } from './Topics';
import { FirstRunBanner, FirstRunWelcome } from './Welcome';
import { WorkHandled, WorkTabs } from './WorkHandled';
import './performance.css';

/** The build's `nke`: the Period select. */
function PeriodSelect() {
  const period = usePeriod();
  return (
    <label className="perf-select po-persel">
      <span>Period</span>
      <select value={period.id} onChange={(e) => period.set(e.target.value)} aria-label="Period">
        {period.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The build's `zbe`: when the run happens. */
function RunNote() {
  const run = runSchedule(useScope());
  return (
    <span className="po-run" role="note">
      {run.every} run, {run.when} at {RUN_TIME}
      {run.next ? ` \xB7 next ${dayLabel(run.next)}` : ''}
    </span>
  );
}

function Toolbar({ onBands }: { onBands: () => void }) {
  const { sp, set } = usePerf();
  const channel = useChannel();
  const go = useNavigate();
  const knowledge = sp.get('kind') === 'knowledge';
  return (
    <div className="perf-toolbar perf-ecobar" role="group" aria-label="Filters">
      <PeriodSelect />
      <span className="perf-scope-ro" title="This workspace is the only one live today">
        <span className="perf-scope-ro-label">Workspace</span>
        <span className="perf-scope-ro-value">IT</span>
      </span>
      <label className="perf-select">
        <span>Channel</span>
        <select value={channel.channel} onChange={(e) => setChannel({ channel: e.target.value })} aria-label="Channel">
          {CHANNELS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="perf-seg" role="group" aria-label="Work type">
        <button type="button" aria-pressed={!knowledge} onClick={() => set({ kind: undefined })}>
          Requester work
        </button>
        <button type="button" aria-pressed={knowledge} onClick={() => set({ kind: 'knowledge' })}>
          Knowledge
        </button>
      </div>
      <RunNote />
      <div className="perf-toolbar-actions">
        <TextButton variant="secondary" type="button" onClick={onBands}>
          Score bands
        </TextButton>
        <TextButton variant="secondary" type="button" onClick={() => go(monitorUrl.rubrics())}>
          Rubric builder
        </TextButton>
      </div>
    </div>
  );
}

/** The build's `$4`: a titled page section. */
function Section({ id, title, hideTitle, children }: { id: string; title: string; hideTitle?: boolean; children: ReactNode }) {
  return (
    <section id={`perf-${id}`} className="perf-sec" aria-labelledby={`perf-${id}-h`}>
      {hideTitle ? (
        <h2 id={`perf-${id}-h`} className="sr-only">
          {title}
        </h2>
      ) : (
        <div className="perf-sec-h">
          <h2 id={`perf-${id}-h`}>{title}</h2>
        </div>
      )}
      {children}
    </section>
  );
}

/** The two sections of the page: "Now", and "Work handled and topics". Everything after the welcome gate and the data load. */
export function PerformanceMain({ evaluated = 1000, busy = false }: { evaluated?: number; busy?: boolean }) {
  const { jobs, kind, wt } = usePerf();
  return (
    <div className={`perf-main${busy ? ' is-busy' : ''}`}>
      {evaluated < 20 ? <LowDataNote n={evaluated} /> : null}
      {evaluated === 0 ? <EmptyState title="No scored items in this selection" hint="Try a wider date range." /> : null}
      {evaluated === 0 ? null : (
        <div key={kind} style={{ display: 'contents' }}>
          <Section id="now" title="Now">
            <KpiStrip js={jobs} />
          </Section>
          <Section id="work" title="Work handled and topics" hideTitle>
            <div className="po-col" style={{ gap: 'var(--sp-3)' }}>
              <WorkTabs />
              <WorkHandled />
              <TopicsByScore key={wt} />
            </div>
          </Section>
        </div>
      )}
    </div>
  );
}

/** Monitor > Performance. Port of the build's `zke` (manager view): first-run welcome, filters, Now, Work handled and topics, and the drawers. */
export default function PerformanceTab() {
  const run = useFirstRun();
  const period = usePeriod();
  const { sp } = usePerf();
  const [bands, setBands] = useState(false);
  const fail = sp.get('err') === '1';
  const data = useOverview(period.days, fail);
  const periodParam = sp.get('period');
  useEffect(() => {
    if (periodParam !== period.id) period.set(period.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodParam, period.id]);

  if (run.welcome) {
    return (
      <div className="perf-page">
        <FirstRunWelcome first={run.seen?.first} onEnter={run.enter} />
        <PerformanceDrawers />
      </div>
    );
  }
  return (
    <div className="perf-page">
      <Toolbar onBands={() => setBands(true)} />
      {run.seen && !run.seen.closed ? <FirstRunBanner first={run.seen.first} onClose={run.close} /> : null}
      {data.loading && !data.data ? (
        <LoadingState label="Loading scores" />
      ) : data.error ? (
        <ErrorState message={data.error} retry={data.retry} />
      ) : (
        <PerformanceMain evaluated={data.data?.evaluated} busy={data.loading} />
      )}
      {bands ? <BandsDrawer onClose={() => setBands(false)} /> : null}
      <PerformanceDrawers />
    </div>
  );
}
