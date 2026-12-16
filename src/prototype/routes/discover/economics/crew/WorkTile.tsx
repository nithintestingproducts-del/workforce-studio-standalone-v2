import { Icon } from '@freshworks/dew-components';
import { useState } from 'react';
import { Delta, Segmented } from '../../../../components/ui';
import { num, pct } from '../../../../lib/roi/format';
import { PERIODS } from '../../../../lib/roi/periods';
import { FLOW_LABEL, type SpecView } from '../../../../lib/economics/spec';
import { WORKER_TONE } from './CrewCharts';
import { WorkInfo } from '../InfoPopover';
import { drillProps } from '../drill/store';
import type { Drill } from '../../../../lib/economics/records';

type View = 'flow' | 'type';
const VIEWS = [{ id: 'flow', label: 'By who finished it' }, { id: 'type', label: 'By item type' }];

/** The two groups on the By who finished it view. Each opens to its two paths; the paths are the drill-downs. */
const GROUPS = [
  { id: 'dw', title: 'Digit Workers alone' },
  { id: 'human', title: 'Human involved' },
];

/**
 * Crew v1: Work handled as one headline, one segmented bar and two expandable rows. By who finished it, the headline is
 * the hours Digit Workers saved alone; the bar draws the four paths; each row carries its count of items and, once
 * opened, its two paths. By item type keeps a count headline and the bar, with one legend row per type. Hovering a row,
 * a bar segment or a legend row highlights the others.
 */
export function WorkTile({ v }: { v: SpecView }) {
  const [view, setView] = useState<View>('flow');
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const total = v.workHandled;
  const share = (n: number) => (total ? (n / total) * 100 : 0);
  const { assisted, routed } = v.human;
  const parts = view === 'flow'
    ? [
      { id: 'deflected', group: 'dw', tone: 'deflected', label: FLOW_LABEL.deflected.name, value: v.flow.deflected, drill: { flow: 'deflected' } as Drill },
      { id: 'auto', group: 'dw', tone: 'auto', label: FLOW_LABEL.auto.name, value: v.flow.auto, drill: { flow: 'auto' } as Drill },
      { id: 'assisted', group: 'human', tone: 'handover', label: FLOW_LABEL.handover.name, title: 'Human involved', value: assisted, drill: { flow: 'handover' } as Drill },
      { id: 'routed', group: 'human', tone: 'routed', label: 'Routed to Human', title: 'Human involved', value: routed, drill: { flow: 'handover' } as Drill },
    ]
    // A worker that splits into more than one item type (the Ticket Resolver, into Incident and
    // Service request) needs its later types in a distinct shade, or they'd be indistinguishable.
    : v.byType.map((t, i, all) => {
      const dup = all.slice(0, i).filter((x) => x.workerId === t.workerId).length;
      const tone = dup === 0 ? WORKER_TONE[t.workerId] : `${WORKER_TONE[t.workerId]}b`;
      return { id: t.id, group: t.id, tone, label: `${t.type}s`, value: t.total, drill: { type: t.type } as Drill };
    });

  const aloneHrs = Math.round(v.digitsAlone.hours);
  const hoverClass = (id: string) => (hover ? (hover === id ? ' is-hot' : ' is-dim') : '');
  const hover$ = (id: string) => ({ onMouseEnter: () => setHover(id), onMouseLeave: () => setHover(null) });

  return (
    <article className="eco-kpi eco-worktile">
      <header className="eco-kpi-head">
        <span className="eco-kpi-label">Work handled<WorkInfo /></span>
        <Segmented label="Split work handled" options={VIEWS} value={view} onChange={(id) => setView(id as View)} className="eco-worktile-seg" />
      </header>

      <div className="eco-whero">
        {view === 'flow'
          ? <><b className="num">{num(aloneHrs)}</b><span>hrs saved by Digit Workers alone</span></>
          : <><b className="num">{num(total)}</b><span>items</span></>}
        {/* The change is for items, so it sits with the item count only. Hours already carry theirs in Capacity created. */}
        {view === 'type' ? <Delta change={v.workDeltaPct} unit="pct" label={PERIODS[v.crew.period].compare} compact /> : null}
      </div>

      <div className="eco-wbar" role="img" aria-label={`${num(total)} items: ${parts.map((p) => `${p.label} ${num(p.value)}`).join(', ')}`}>
        {parts.map((p) => {
          const dp = drillProps(`Work handled: ${p.title ?? p.label}`, p.drill);
          return (
            <i key={p.id} {...dp} {...hover$(p.group)} style={{ flexGrow: Math.max(p.value, 0) }}
              className={`eco-wbar-seg is-${p.tone}${dp.className ? ` ${dp.className}` : ''}${hoverClass(p.group)}`} />
          );
        })}
      </div>

      {view === 'flow' ? (
        <div className="eco-wrows">
          {GROUPS.map((g) => {
            const items = parts.filter((p) => p.group === g.id);
            const n = items.reduce((t, p) => t + p.value, 0);
            return (
              <details key={g.id} className={`eco-wrow is-${g.id}${hoverClass(g.id)}`} open={!!open[g.id]} {...hover$(g.id)}
                onToggle={(e) => { const o = e.currentTarget.open; setOpen((cur) => (cur[g.id] === o ? cur : { ...cur, [g.id]: o })); }}>
                <summary>
                  <span className="eco-wrow-chev" aria-hidden="true"><Icon name="ChevronRight" size="sm" color="currentColor" /></span>
                  <span className="eco-wrow-name"><i className={`eco-dot is-${g.id === 'dw' ? 'auto' : 'handover'}`} />{g.title}</span>
                  <b className="eco-wrow-n num">{num(n)}</b>
                  <span className="eco-wrow-unit">items</span>
                </summary>
                <ul className="eco-wrow-paths">
                  {items.map((p) => {
                    const dp = drillProps(`Work handled: ${p.title ?? p.label}`, p.drill);
                    return (
                      <li key={p.id}>
                        <span><i className={`eco-dot is-${p.tone}`} />{p.label}</span>
                        <b {...dp} className={`num${dp.className ? ` ${dp.className}` : ''}`}>{num(p.value)}</b>
                      </li>
                    );
                  })}
                </ul>
              </details>
            );
          })}
        </div>
      ) : (
        <ul className="eco-donut-legend">
          {parts.map((p) => {
            const dp = drillProps(`Work handled: ${p.label}`, p.drill);
            return (
              <li key={p.id} {...dp} className={`${dp.className ?? ''}${hoverClass(p.group)}`} {...hover$(p.group)}>
                <i className={`eco-dot is-${p.tone}`} />
                <span>{p.label}</span>
                <b className="num">{num(p.value)}</b>
                <span className="eco-donut-pct">{pct(share(p.value))}</span>
              </li>
            );
          })}
        </ul>
      )}

    </article>
  );
}
