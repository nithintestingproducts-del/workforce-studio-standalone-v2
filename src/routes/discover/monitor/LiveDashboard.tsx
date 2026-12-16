import { TextButton } from '@freshworks/dew-components'
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ARRIVAL_MS, DELAY_MS, HELD_WORKERS, HUMAN_SOURCES, PATH_COPY, RANGES, RANGE_SHARE, REFRESH_MS, SIM_STEP_MS, SIM_WORKERS, TYPES, WORKER_STATE,
  agoText, ageHours, arrivals, createSim, historyStream, inRange, inScope, humanSourceOf, matchesType, openForRange, snapshot, stepSim,
  type RangeKey, type Scenario, type Sim, type StreamItem, type TypeKey,
} from './pulse';
import { MANAGER_SCOPE, WORKER_META, clockText, monitorUrl, useStored } from './shared';
import { Rise, SectionHead, Seg, Stagger, tabHidden } from './liveParts';
import { LiveFlow } from './LiveFlow';
import { OpenWork, openSpec } from './OpenWork';
import { KnowledgeCurator, WorkersTable } from './LiveSections';
import { HowWeDid } from './HowWeDid';
import { useScenario } from '../demo/scenario';
import { WorkSheet, type SheetSpec } from './WorkSheet';

const TITLES: Record<string, string> = {
  all: 'All work items', 'in:wc': 'Came in through the Concierge', 'r:chat': 'Answered in chat', 'e:auto': 'Autonomous', 'e:assist': 'Human assisted', 'e:human': 'Human only',
  ...Object.fromEntries(HUMAN_SOURCES.map((s) => [`h:${s.k}`, `Human only · ${s.lab}`])),
};
const DESCS: Record<string, string> = {
  all: 'Every work item in the period, through the Employee Concierge or raised straight in Freshservice.',
  'in:wc': 'Work items that came in through the Employee Concierge.',
  'r:chat': PATH_COPY.chat, 'e:auto': PATH_COPY.auto, 'e:assist': PATH_COPY.assist, 'e:human': PATH_COPY.human,
  ...Object.fromEntries(HUMAN_SOURCES.map((s) => [`h:${s.k}`, `${s.long}. A Human handles it from start to finish.`])),
};

const pathText = (item: StreamItem) =>
  item.route === 'chat' ? 'Answered in chat'
    : item.route === 'human' ? 'Sent to a Human by the Concierge'
      : item.route === 'direct' ? 'Raised straight in Freshservice'
        : item.route === 'kc' ? 'Drafted by the Knowledge Curator'
          : `${WORKER_META[item.w!].name}, ${item.end === 'auto' ? 'resolved' : item.end === 'assist' ? 'resolved, approved by a Human' : 'could not resolve, passed to a Human'}`;

/** The simulated desk: it is made once, steps a little every 8 s while someone is watching, and a bit more on each data refresh. */
function useSim(scope: string[], rev: number, tick: number, scenario: Scenario) {
  const sim = useRef<Sim | null>(null);
  const seenRev = useRef(rev);
  const seenTick = useRef(tick);
  if (!sim.current) {
    sim.current = createSim(7, scenario);
    for (let i = 0; i < 60; i++) stepSim(sim.current, HELD_WORKERS);
  }
  if (seenRev.current !== rev) { for (let i = 0; i < 10; i++) stepSim(sim.current, HELD_WORKERS); seenRev.current = rev; }
  if (seenTick.current !== tick) { stepSim(sim.current, HELD_WORKERS); seenTick.current = tick; }
  const key = scope.join();
  return useMemo(() => snapshot(sim.current!, scope), // eslint-disable-line react-hooks/exhaustive-deps
    [rev, key, tick]);
}

/** "5 min delay as of ..." while live, otherwise when the numbers were last refreshed. */
function AsOf({ live, updatedAt }: { live: boolean; updatedAt: Date }) {
  const [, setBeat] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setBeat((n) => n + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (live) return <span className="lp-asof" title="Live data runs 5 minutes behind.">5 min delay {'·'} as of {clockText(new Date(Date.now() - DELAY_MS))}</span>;
  const minutes = Math.max(0, Math.floor((Date.now() - updatedAt.getTime()) / 6e4));
  return <span className="lp-asof" title={`Data as of ${clockText(updatedAt)}. Updates every ${REFRESH_MS / 6e4} minutes.`}>Updated {minutes < 1 ? 'just now' : `${minutes} min ago`} {'·'} as of {clockText(updatedAt)}</span>;
}

const roundTo5 = () => { const d = new Date(); d.setMinutes(d.getMinutes() - (d.getMinutes() % 5), 0, 0); return d; };

/** The Dashboard. It restarts from scratch when the demo card's scenario changes: the stream, the desk and the counts all start over. */
export default function LiveDashboard() {
  const scenario = useScenario();
  return <LiveDashboardBody key={scenario} scenario={scenario} />;
}

function LiveDashboardBody({ scenario }: { scenario: Scenario }) {
  const scope = MANAGER_SCOPE;
  const [rangeStored, setRange] = useStored<RangeKey>('mon.dash.range.v3', 'live');
  const [typeStored, setType] = useStored<TypeKey>('mon.dash.type.v2', 'all');
  const range: RangeKey = RANGES.some((r) => r.k === rangeStored) ? rangeStored : 'live';
  const type: TypeKey = TYPES.some((t) => t.k === typeStored) ? typeStored : 'all';
  const live = range === 'live';
  const long = RANGES.find((r) => r.k === range)!.long;
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLSpanElement>(null);
  const [spec, setSpec] = useState<SheetSpec | null>(null);

  // The data revision moves every five minutes; the desk steps every few seconds while live.
  const [rev, setRev] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(roundTo5);
  const [tick, setTick] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [arrived, setArrived] = useState<StreamItem[]>([]);
  const lastArrival = useRef(now);

  useEffect(() => {
    const id = window.setInterval(() => { if (!tabHidden()) { setRev((n) => n + 1); setUpdatedAt(new Date()); } }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!live) return undefined;
    const id = window.setInterval(() => { if (!tabHidden()) setTick((n) => n + 1); }, SIM_STEP_MS);
    return () => window.clearInterval(id);
  }, [live]);
  useEffect(() => {
    if (!rev) return;
    const at = Date.now();
    const made: StreamItem[] = [];
    for (let z = Math.max(lastArrival.current, at - REFRESH_MS) + ARRIVAL_MS; z <= at; z += ARRIVAL_MS) made.push(...arrivals(z, Math.random, scenario));
    lastArrival.current = at;
    setNow(at);
    setArrived((list) => [...list, ...made]);
  }, [rev]);
  useEffect(() => {
    if (!live) return undefined;
    const id = window.setInterval(() => {
      if (tabHidden()) return;
      const at = Date.now();
      lastArrival.current = at;
      setNow(at);
      setArrived((list) => [...list, ...arrivals(at, Math.random, scenario)]);
    }, ARRIVAL_MS);
    return () => window.clearInterval(id);
  }, [live]);

  useEffect(() => {
    if (!menu) return undefined;
    const outside = (event: MouseEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenu(false); };
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(false); menuRef.current?.querySelector<HTMLElement>('.lp-rangebtn')?.focus(); }
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', keys);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', keys); };
  }, [menu]);

  const snap = useSim(scope, rev, tick, scenario);
  const history = useMemo(() => historyStream(scenario), [scenario]);
  const stream = useMemo(() => inScope([...history, ...arrived], scope), [history, arrived, scope]);
  const items = stream.filter((item) => inRange(item, now, range) && matchesType(item, type));

  const isRunning = (w: string) => WORKER_STATE[w as keyof typeof WORKER_STATE] === 'running';
  const running: Record<string, boolean> = {
    wc: isRunning('wc') && snap.conv.length > 0,
    kc: isRunning('kc') && snap.cur.length > 0,
    ...Object.fromEntries(SIM_WORKERS.map((w) => [w, isRunning(w) && snap.working.some((item) => item.w === w)])),
  };
  const openRows = openForRange(snap, RANGE_SHARE[range], type === 'all' ? 'all' : type, scenario);

  const showItems = (key: string) => {
    const [q, z = ''] = key.split(':');
    const list = items
      .filter((item) => key === 'all' || (q === 'r' && item.route === z) || (q === 'e' && item.end === z) || (q === 'w' && item.w === z) || (q === 'ch' && item.ch === z)
        || (q === 'cho' && z.split('|').includes(item.ch)) || (q === 'h' && humanSourceOf(item) === z) || (key === 'in:wc' && item.route !== 'direct'))
      .sort((a, b) => b.at - a.at);
    const others = q === 'cho';
    const lower = long.toLowerCase();
    setSpec({
      title: q === 'w' ? WORKER_META[z as 'wc'].name : q === 'ch' ? `From ${z}` : others ? 'From other channels' : TITLES[key]!,
      desc: others ? `Work items from ${z.split('|').join(', ')}, ${lower}.` : q === 'w' || q === 'ch' ? `Work items from ${lower}.` : DESCS[key]!,
      chips: [['work items', list.length], ['autonomous', list.filter((item) => item.end === 'auto').length]],
      head: ['Work item', 'Subject', 'Type', ...(others ? ['Channel'] : []), 'Path', 'Came in'],
      rows: list.map((item) => [
        { text: item.id, node: <span className="num lp-muted">{item.id}</span> },
        item.subj, item.route === 'chat' ? 'Conversation' : item.type, ...(others ? [item.ch] : []), pathText(item), agoText(ageHours(item, now)),
      ]),
    });
  };

  return (
    <div className="po-page lp-page">
      <div className="lp-rbar">
        <span className="lp-rangew" ref={menuRef}>
          <TextButton
            variant="secondary"
            size="mini"
            type="button"
            suffixIcon="ChevronDown"
            aria-haspopup="listbox"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            aria-label={`${live ? 'Live, last 15 minutes, 5 minutes behind' : long}. Change the range for the whole page`}
          >
            {live ? <><i className="lp-livedot" aria-hidden="true" />Live</> : long}
          </TextButton>
          {menu ? (
            <div className="lp-rangemenu" role="listbox" aria-label="Range for the whole page">
              {RANGES.map((r) => (
                <button key={r.k} type="button" role="option" aria-selected={range === r.k} className={r.k === 'live' ? 'is-live' : ''} onClick={() => { setRange(r.k); setMenu(false); }}>
                  <span>
                    {r.k === 'live' ? <><i className="lp-mdot" aria-hidden="true" />Live<em>last 15 minutes, keeps updating</em></> : r.lab}
                  </span>
                  {range === r.k ? (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 7.5 2.5 2.5L11 4" /></svg>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </span>
        <AsOf live={live} updatedAt={updatedAt} />
        <span className="lp-rbar-sp" />
        <Seg label="Work type" value={type} options={TYPES} onChange={setType} />
      </div>

      <Stagger className="lp-dash" delay={0.07}>
        <Rise>
          <section className="lp-sec2" aria-labelledby="lp-flow-h">
            <SectionHead id="lp-flow-h" title="Where work goes" note={<span className="lp-cnt num">{items.length} work item{items.length === 1 ? '' : 's'}</span>} />
            <div className="mon-card lp-flow-card">
              {items.length ? (
                <LiveFlow
                  scenario={scenario}
                  key={`${type}-${range}`}
                  live={live}
                  now={now}
                  items={items}
                  scope={scope}
                  running={running}
                  open={showItems}
                  openRows={openRows}
                  showRows={(title, desc, rows) => setSpec(openSpec(title, desc, rows))}
                />
              ) : (
                <p className="lp-empty">{live ? 'Nothing came in during the last 15 minutes. New work shows up here as it arrives.' : 'Nothing came in over this range.'}</p>
              )}
            </div>
          </section>
        </Rise>
        <Rise><OpenWork scenario={scenario} snap={snap} open={setSpec} share={RANGE_SHARE[range]} type={type === 'all' ? 'all' : type} /></Rise>
        <Rise>
          <section className="lp-sec2" aria-labelledby="lp-dw-h">
            <SectionHead id="lp-dw-h" title="Digital Workers">
              <Link className="lp-plink" to={monitorUrl.performance}>
                View performance
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" /></svg>
              </Link>
            </SectionHead>
            <WorkersTable scenario={scenario} items={items} scope={scope} running={running} open={showItems} />
          </section>
        </Rise>
        <Rise><HowWeDid scenario={scenario} per={range} items={items} /></Rise>
        {scope.includes('kc') ? (
          <Rise>
            <section className="lp-sec2" aria-labelledby="lp-kc-h">
              <SectionHead id="lp-kc-h" title="Knowledge Curator" />
              <KnowledgeCurator snap={snap} />
            </section>
          </Rise>
        ) : null}
      </Stagger>

      <WorkSheet spec={spec} asOf={clockText(updatedAt)} onClose={() => setSpec(null)} />
    </div>
  );
}
