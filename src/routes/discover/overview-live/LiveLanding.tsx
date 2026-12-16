import { useMemo, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TextButton } from '@freshworks/dew-components';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui';
import WorkerAvatar from '../../../components/WorkerAvatar';
import { WORKER_SLUG, workerById, workerPath, type WorkerId } from '../../../lib/studio';
import { useScenario } from '../demo/scenario';
import { useImproveStore } from '../improve/store';
import { PrototypeImproveKpis } from '../../../prototype';
import { INSIGHTS } from '../improve/logic';
import { useCrewSplit } from '../nav/useNavLive';
import { Roll } from '../worker/live/overview9/Overview9';
import { nudgesFor, overview9, type Overview9 as O9 } from '../worker/live/overview9/data9';
import { useStudioVariant } from './studioVariant';
import './live-landing.css';

/** The Studio's page once it is live. Which version shows is the demo card's choice: a plain Regular page, or the Metric page. */
export default function LiveLanding() {
  const [variant] = useStudioVariant();
  return variant === 'metric' ? <MetricLanding /> : <RegularLanding />;
}

function useNotLive() {
  const { notLive } = useCrewSplit();
  return useMemo(() => nudgesFor(notLive), [notLive]);
}

/**
 * A board in the Pinterest manner: each card goes into the column that is shortest so far, so the order still reads busiest first,
 * left to right, and the columns settle by how much each card has to say.
 */
function columns<T>(items: T[], n: number) {
  const cols: { item: T; rank: number }[][] = Array.from({ length: n }, () => []);
  const height = new Array<number>(n).fill(0);
  items.forEach((item, rank) => {
    const c = height.indexOf(Math.min(...height));
    cols[c]!.push({ item, rank });
    height[c]! += 1;
  });
  return cols.filter((c) => c.length);
}

/**
 * The workforce as two even rows of blocks, filled from the bottom: four to a row, live digits first, so the base is the team at
 * work and the gaps sit on top, waiting to be filled.
 */
function pyramid<T extends { id: WorkerId; on: boolean }>(items: T[], perRow = 4) {
  const rows: (T & { at: number })[][] = [];
  for (let at = 0; at < items.length; at += perRow) rows.push(items.slice(at, at + perRow).map((x, j) => ({ ...x, at: at + j })));
  return rows.reverse();
}

/** What both versions of the home read: who is live, who is not, each live worker's week, and the links worth a glance. */
function useHome() {
  const { live } = useCrewSplit();
  const nudges = useNotLive();
  const scn = useScenario();
  const { recordOf } = useImproveStore();
  const liveData = useMemo(
    () => live.map((id) => ({ id, d: overview9({ worker: id, period: '7', scn, statusOf: (fix) => recordOf(fix).status }) })),
    [live, scn], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const fixes = INSIGHTS.filter((i) => recordOf(i.id).status === 'new').length;
  const needs = [
    fixes ? { to: '/discover/improve', n: fixes, text: fixes === 1 ? 'fix to review' : 'fixes to review' } : null,
    live.includes('kc') ? { to: workerPath('kc', 'improve'), n: 6, text: 'articles waiting to publish' } : null,
    { to: '/discover/monitor/performance', n: null, text: 'Monitor performance' },
  ].filter(Boolean) as { to: string; n: number | null; text: string }[];
  // Busiest first, so the board reads from the worker doing the most.
  const board = [...liveData].sort((x, y) => y.d.hours - x.d.hours);
  return { live, nudges, liveData, needs, board };
}

const name = (id: WorkerId) => workerById(id).name;

/** What each live worker is doing, in words: no figures on this page for now (they live on the worker's own Overview). */
const LIVE_LINE: Record<WorkerId, string> = {
  wc: 'Answering employees in Slack, Teams and the portal.',
  tr: 'Resolving password, VPN and access tickets.',
  sh: 'Handling software requests.',
  hh: 'Handling device and hardware requests.',
  kc: 'Keeping your knowledge base current.',
  mc: 'Helping agents inside their tickets.',
  aa: 'Turning repeat work into workflows.',
  if: 'Watching your service data for what changes.',
};

/** The live workers as a board: each one alive, marked Live, with what it is doing. */
function LiveBoard({ board }: { board: { id: WorkerId; d: O9 }[] }) {
  return (
    <section className="ll-group" aria-labelledby="ll-now-h">
      <h2 id="ll-now-h" className="ll-hd"><i className="ll-dot is-live" aria-hidden="true" />Live and working</h2>
      <div className="ll-board">
        {columns(board, 3).map((col, c) => (
          <ul key={c} className="ll-col">
            {col.map(({ item: { id }, rank }) => (
              <li key={id} style={{ '--i': rank } as CSSProperties}>
                <Link to={workerPath(id, 'overview')}>
                  <span className="ll-card-top">
                    <WorkerAvatar worker={WORKER_SLUG[id]} size="md" expression="working" />
                    <Badge tone="success" dot className="ll-live">Live</Badge>
                  </span>
                  <b>{name(id)}</b>
                  <span className="ll-what">{LIVE_LINE[id]}</span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

function NeedsLinks({ needs }: { needs: { to: string; n: number | null; text: string }[] }) {
  return (
    <nav className="ll-needs" aria-label="Needs you">
      {needs.map((x) => (
        <Link key={x.to} to={x.to}>
          {x.n !== null ? <b className="num">{x.n}</b> : <span className="ll-needs-i" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h4l2-6 4 12 2-6h6" /></svg></span>}
          <span>{x.text}</span>
          <span className="ll-needs-a" aria-hidden="true">→</span>
        </Link>
      ))}
    </nav>
  );
}

/**
 * Regular: one page that says two things. These digital workers are live and working; these are set up and still need to go live.
 * No forecasts: the workers still to go live say what work they will take off your team.
 */
export function RegularLanding() {
  const { live, nudges, needs, board } = useHome();
  const navigate = useNavigate();
  const lineup = [...live.map((id) => ({ id, on: true })), ...nudges.map((n) => ({ id: n.worker, on: false }))];
  const all = lineup.length;
  return (
    <div className="ll ll-regular ll-home">
      <PageHeader title="Your digital workforce" />

      {/* Complete the stack: the workforce builds up like blocks. Live digits sit in place from the bottom; each one still to go live
          hovers over its own dashed spot, waiting to drop in. One look says how far along you are and what is missing. */}
      <section className="ll-stack-card" aria-labelledby="ll-stack-h">
        <div className="ll-stack-copy">
          <Badge tone="success" dot className="ll-live">Live now</Badge>
          <h2 id="ll-stack-h">{nudges.length ? <><span className="num">{live.length}</span> of <span className="num">{all}</span> in place</> : <>All <span className="num">{all}</span> in place</>}</h2>
          <p className="ll-stack-left">{nudges.length ? `${nudges.length} ${nudges.length === 1 ? 'spot' : 'spots'} left` : 'Your workforce is complete'}</p>
          <p>{nudges.length ? 'Each digit you bring live takes a kind of request off your team.' : 'Every digit is taking requests for your team.'}</p>
          {nudges[0] ? (
            <TextButton variant="primary" size="default" type="button" suffixIcon="ArrowRight" onClick={() => navigate(workerPath(nudges[0]!.worker, 'overview'))}>
              {`Bring ${name(nudges[0].worker)} live`}
            </TextButton>
          ) : null}
        </div>
        <div className="ll-stack" aria-label={`${live.length} of ${all} digital workers live`}>
          {pyramid(lineup).map((row, r) => (
            <div key={r} className="ll-stack-row">
              {row.map(({ id, on, at }) => (
                <Link
                  key={id}
                  to={workerPath(id, 'overview')}
                  className={`ll-block ${on ? 'is-on' : 'is-off'}`}
                  style={{ '--i': at } as CSSProperties}
                  aria-label={`${name(id)}, ${on ? 'live' : 'not live yet. Its spot is waiting'}`}
                >
                  <span className="ll-block-d"><WorkerAvatar worker={WORKER_SLUG[id]} size={36} motion="none" /></span>
                  <span className="ll-block-n">{on ? name(id) : `${name(id)}'s spot`}</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      <PrototypeImproveKpis />
      <LiveBoard board={board} />

      {nudges.length ? (
        <section className="ll-group" aria-labelledby="ll-ready-h">
          <h2 id="ll-ready-h" className="ll-hd"><i className="ll-dot is-waiting" aria-hidden="true" />Ready to go live</h2>
          <ul className="ll-wake">
            {nudges.map((n, i) => (
              <li key={n.worker} style={{ '--i': i } as CSSProperties}>
                <span className="ll-face"><WorkerAvatar worker={WORKER_SLUG[n.worker]} size="md" motion="none" /></span>
                <b>{workerById(n.worker).name}</b>
                <p>{n.reason}</p>
                <TextButton variant="secondary" size="mini" type="button" suffixIcon="ArrowRight" onClick={() => navigate(workerPath(n.worker, 'overview'))} aria-label={`Set up and go live: ${workerById(n.worker).name}`}>Set up and go live</TextButton>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <NeedsLinks needs={needs} />
    </div>
  );
}

/** What changes the day each worker goes live: the work as it is today, and as it will be. */
const BEFORE_AFTER: Partial<Record<WorkerId, { today: string; live: string }>> = {
  tr: { today: 'Password, VPN and email incidents wait for a person', live: 'Fixed without one' },
  sh: { today: 'Figma, Adobe and other licence requests reach a person first', live: 'Granted from your rules' },
  hh: { today: 'Laptop and device requests reach a person first', live: 'Ordered and tracked for you' },
};

/** The requests a live worker took off the queue this week: conversations, incidents, requests and assisted tickets. Not reviews or drafts. */
const REQUEST_WORKERS: WorkerId[] = ['wc', 'tr', 'sh', 'hh', 'mc'];
const asNumber = (v: string) => Number(v.replace(/[^\d.]/g, '')) || 0;

/**
 * Metric: the workforce, stated as a result. A hero that says it is live and what it gave back, the live board, then an invitation to
 * complete the workforce, each worker showing what changes the day it goes live.
 */
export function MetricLanding() {
  const { live, nudges, liveData, needs, board } = useHome();
  const navigate = useNavigate();
  const all = live.length + nudges.length;
  const hours = Math.round(liveData.reduce((s, x) => s + x.d.hours, 0));
  const requests = liveData.filter((x) => REQUEST_WORKERS.includes(x.id)).reduce((s, x) => s + asNumber(x.d.kpis[0]?.value ?? '0'), 0);
  const lede = nudges.length
    ? `${live.length} ${live.length === 1 ? 'worker is' : 'workers are'} taking requests for your team. ${nudges.length} more ${nudges.length === 1 ? 'is' : 'are'} ready when you are.`
    : `All ${all} workers are taking requests for your team.`;
  return (
    <div className="ll ll-metric ll-home">
      <PageHeader title="Your digital workforce" />

      <section className="ll-hero" aria-labelledby="ll-hero-h">
        <Badge tone="success" dot className="ll-live">Live now</Badge>
        <h2 id="ll-hero-h">Your digital workforce is live and working.</h2>
        <p>{lede}</p>
        <ul className="ll-stats">
          <li><b className="num"><Roll value={hours} /> hrs</b><span>given back this week</span></li>
          <li><b className="num"><Roll value={requests.toLocaleString('en-US')} /></b><span>requests handled this week</span></li>
          <li><b className="num"><Roll value={live.length} /> of <Roll value={all} /></b><span>workers live</span></li>
        </ul>
        <div className="ll-crew" aria-label={`${live.length} live, ${nudges.length} waiting`}>
          {live.map((id, i) => (
            <Link key={id} to={workerPath(id, 'overview')} className="ll-crew-m is-on" style={{ '--i': i } as CSSProperties} title={`${name(id)}, live`}>
              <WorkerAvatar worker={WORKER_SLUG[id]} size="md" motion="bob" />
            </Link>
          ))}
          {nudges.length ? <i className="ll-crew-sep" aria-hidden="true" /> : null}
          {nudges.map((n, i) => (
            <Link key={n.worker} to={workerPath(n.worker, 'overview')} className="ll-crew-m is-off" style={{ '--i': live.length + i } as CSSProperties} title={`${name(n.worker)}, not live yet`}>
              <span className="ll-face"><WorkerAvatar worker={WORKER_SLUG[n.worker]} size="md" motion="none" /></span>
            </Link>
          ))}
          {nudges.length ? <span className="ll-crew-k">{nudges.length} waiting</span> : null}
        </div>
      </section>

      <PrototypeImproveKpis />
      <LiveBoard board={board} />

      {nudges.length ? (
        <section className="ll-complete" aria-labelledby="ll-complete-h">
          <h2 id="ll-complete-h">Complete your workforce</h2>
          <p>A strong start. Each of these takes a kind of request off your team the day it goes live.</p>
          <ul>
            {nudges.map((n, i) => {
              const ba = BEFORE_AFTER[n.worker];
              return (
                <li key={n.worker} style={{ '--i': i } as CSSProperties}>
                  <span className="ll-face"><WorkerAvatar worker={WORKER_SLUG[n.worker]} size="md" motion="none" /></span>
                  <div>
                    <b>{name(n.worker)}</b>
                    {ba ? (
                      <p className="ll-ba"><span className="is-today">Today: {ba.today}</span><span className="ll-ba-to" aria-hidden="true">→</span><span className="is-live">Live: {ba.live}</span></p>
                    ) : <p className="ll-ba">{n.reason}</p>}
                  </div>
                  <TextButton variant="secondary" size="mini" type="button" suffixIcon="ArrowRight" onClick={() => navigate(workerPath(n.worker, 'overview'))} aria-label={`Set up and go live: ${name(n.worker)}`}>Set up and go live</TextButton>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <NeedsLinks needs={needs} />
    </div>
  );
}
