import { useMemo, type ReactNode } from 'react';
import { num } from '../../../../lib/roi/format';
import { PERIODS, periodLead, type PeriodKey } from '../../../../lib/roi/periods';
import { duration } from '../../../../lib/economics/engine';
import { specView, type SpecView } from '../../../../lib/economics/spec';
import { AnimatedNumber } from '../../../onboarding/shell/AnimatedNumber';
import { Card, Delta } from '../../../../components/ui';
import { CompareBars, Kpi } from '../Kpi';
import { CapacityOverTime, type AmbientSeries } from './CrewCharts';
import { Leaderboard, Requesters } from './CrewPanels';
import { PersonBadge } from './PersonBadge';
import { CapacityInfo, MttrInfo } from '../InfoPopover';
import { WorkTile } from './WorkTile';
import './crew.css';

type Props = { period: PeriodKey; /** Shown under the KPI cards. */ afterKpis?: ReactNode; /** Requesters closes the page unless the landing page leaves it out. */ requesters?: boolean; /** The sentence at the top that says the total and its FTEs. The landing page leaves it out: the Capacity card says the same. */ summary?: boolean; /** Replaces Capacity created and Work handled with one card. */ capacity?: (v: SpecView) => ReactNode; /** An ambient Digit drawn as one more series in Capacity created over time. */ ambient?: AmbientSeries; /** Replaces the MTTR card. */ mttr?: (v: SpecView) => ReactNode; /** Replaces the worker leaderboard. */ leaderboard?: (v: SpecView) => ReactNode };

/** Crew v1: capacity (with FTEs), a wide Work handled tile (by flow or by type) and MTTR; then charts; requesters grouped at the end. */
export function CrewV1({ period, afterKpis, leaderboard, capacity, mttr, ambient, requesters = true, summary = true }: Props) {
  const v = useMemo(() => specView(period), [period]);
  const c = v.crew;
  return (
    <div className="eco-tab">
      {summary ? <Summary v={v} /> : null}
      <div className={`eco-kpis is-v1${capacity ? ' is-merged' : ''}`}>
        {capacity ? capacity(v) : (
          <>
            <Kpi label="Capacity created" value={<AnimatedNumber value={c.hours} format={num} />} unit="hrs" delta={<Delta change={c.deltaPct} unit="pct" label={PERIODS[period].compare} />} action={<CapacityInfo />}>
              {/* Digit FTEs is the same capacity in another unit, so it sits inside this card, shown as a person badge. */}
              <PersonBadge fte={v.fte} />
            </Kpi>
            <WorkTile v={v} />
          </>
        )}
        {mttr ? mttr(v) : <MttrKpi v={v} />}
      </div>
      {afterKpis}
      {leaderboard ? leaderboard(v) : <Leaderboard v={v} period={period} />}
      <CapacityOverTime v={v} period={period} ambient={ambient} />
      {requesters ? <Requesters v={v} /> : null}
    </div>
  );
}

function Summary({ v }: { v: SpecView }) {
  const hours = (n: number) => `${num(Math.round(n))} hrs`;
  const lead = periodLead(v.crew.period);
  const fte = v.fte.toFixed(1);
  /* Hours the Digits saved on their own; the rest of the total was saved assisting human agents, so the two always add up. */
  const alone = Math.round(v.digitsAlone.hours);
  const assisted = Math.round(v.crew.hours) - alone;
  return (
    <Card className="eco-summary" aria-label="Summary">
      <span className="eco-summary-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 3h8L19 7.5V21H6.5V3Z" /><path d="M14.5 3v4.5H19M9.5 12h6M9.5 15.5h6M9.5 8.5H12" /></svg>
      </span>
      <div className="eco-summary-copy">
        <p className="eco-summary-text is-lead" aria-live="polite">
          {v.crew.hours > 0 ? (
            <>{lead} your Digits have created <b>{hours(v.crew.hours)}</b> of digital capacity, the equivalent of <b>{fte} {fte === '1.0' ? 'Digit FTE' : 'Digit FTEs'}</b>.</>
          ) : (
            <>{lead} your Digits haven't created any digital capacity yet.</>
          )}
        </p>
        {v.crew.hours > 0 ? (
          <p className="eco-summary-text"><b>{hours(alone)}</b> saved autonomously · <b>{hours(assisted)}</b> saved assisting human agents</p>
        ) : null}
      </div>
    </Card>
  );
}

function MttrKpi({ v }: { v: SpecView }) {
  const { worker, human } = v.mttr;
  // "2.1 hrs" becomes a figure and a smaller unit, like Capacity created.
  const [mttrNum, ...rest] = duration(worker).split(' ');
  const mttrUnit = rest.join(' ');
  return (
    <Kpi label="Average resolution time (MTTR)" value={mttrNum} unit={mttrUnit} action={<MttrInfo />} className="eco-kpi-mttr"
      delta={<Delta change={-(1 - worker / human) * 100} unit="pct" goodWhen="down" signed={false} label="faster than humans" />}>
      <CompareBars rows={[
        { id: 'dw', label: 'Digit worker', value: duration(worker), ratio: worker / human },
        { id: 'human', label: 'Humans', value: duration(human), ratio: 1 },
      ]} />
    </Kpi>
  );
}
