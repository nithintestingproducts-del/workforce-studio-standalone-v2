import { useMemo, useState, type CSSProperties } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Icon } from '@freshworks/dew-components';
import { Card, EmptyState, Tabs, Toast } from '../../../../components/ui';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { useCanViewValue } from '../../../../lib/roi/access';
import { num } from '../../../../lib/roi/format';
import { crewEconomics } from '../../../../lib/economics/engine';
import { workerDetail, type Block, type WorkerDetail } from '../../../../lib/economics/workers';
import { useToast } from '../../value/useToast';
import { usePeriod, useRangeKey } from '../../value/useValue';
import { EconomicsHeader } from '../EconomicsHeader';
import { ExecSummaryDialog } from '../ExecSummaryDialog';
import { ECONOMICS_WORKERS, economicsPath, isEconomicsWorker } from '../paths';
import { DetailBlock } from './Blocks';
import { GroupedOverview } from './GroupedOverview';
import { WorkerCapacityTile } from '../home/CapacityTile';
import { WorkerMttrTile } from '../home/MttrTile';
import { PERIODS, type PeriodKey } from '../../../../lib/roi/periods';
import { ramp } from '../../../../lib/economics/detailKit';
import '../home/home.css';
import { WorkerRecommendations } from './WorkerRecommendations';
import { workerById } from '../../../../lib/roi/mock';
import { DrillModal } from '../drill/DrillModal';
import '../../value/value.css';
import '../economics.css';
import '../crew/crew.css';
import './workers.css';

/** Agent Concierge's two extra filters. EXAMPLE: they do not change the mock figures yet, like Channel on Performance. */
function AssistFilters({ groupOnly = false }: { groupOnly?: boolean }) {
  return (
    <>
      <label className="eco-select"><span>Agent group</span>
        <select aria-label="Agent group" defaultValue="All groups">{['All groups', 'Service desk', 'IT operations', 'Security'].map((g) => <option key={g}>{g}</option>)}</select></label>
      {groupOnly ? null : <label className="eco-select"><span>Agent</span>
        <select aria-label="Agent" defaultValue="All agents">{['All agents', 'Priya N.', 'Marcus L.', 'Aiko T.'].map((g) => <option key={g}>{g}</option>)}</select></label>}
    </>
  );
}

/** A small trend for a tile that has none of its own: it rises or falls into the figure, the way its change says. Example data. */
function trendFor(k: Extract<Block, { kind: 'kpi' }>, period: PeriodKey): number[] {
  const v = parseFloat(k.value.replace(/,/g, '')) || 1;
  const dir = k.delta?.startsWith('▼') ? -1 : 1;
  return ramp(period, v * (dir > 0 ? 0.8 : 1.25), v);
}

function Avatar({ d, size = 'sm' }: { d: WorkerDetail; size?: 'sm' | 'lg' }) {
  if (d.engineId) return <WorkerAvatar worker={workerById(d.engineId).routeId} size={size} />;
  if (d.art) return <span className={`wa is-${size} eco-art`} aria-hidden="true"><img src={d.art} alt="" draggable={false} /></span>;
  return <span className={`eco-avatar-ghost is-${size}`} aria-hidden="true" />;
}

/** The same summary card as the Value page: one lead sentence about the worker. */
function Summary({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <Card className="eco-summary" aria-label="Summary">
      <span className="eco-summary-mark" aria-hidden="true">
        <Icon name="Article" size="md" color="currentColor" />
      </span>
      <div className="eco-summary-copy">
        <p className="eco-summary-text is-lead" aria-live="polite"><Sentence text={text} /></p>
      </div>
    </Card>
  );
}

/** "**bold**" markers in a worker sentence become <b>, so data text never needs raw HTML. */
function Sentence({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}</>;
}

/** A worker's dedicated Economics page: worker tabs, a hero band (capacity, one sentence, three numbers), then sections. */
export default function WorkerPage({ workerId: pinned }: { workerId?: string }) {
  const params = useParams();
  // `pinned` is a worker's own Overview: the same page, without the crew back link and the worker tabs.
  const embedded = pinned !== undefined;
  const workerId = pinned ?? params.workerId;
  const [period, setPeriod] = usePeriod();
  const rangeKey = useRangeKey();
  const allowed = useCanViewValue();
  const crew = useMemo(() => crewEconomics(period), [period, rangeKey]);
  const all = useMemo(() => ECONOMICS_WORKERS.map((id) => workerDetail(id, period)!), [period, rangeKey]);
  const [summary, setSummary] = useState(false);
  const toast = useToast();

  const isAssist = workerId === 'assist';
  if (!isEconomicsWorker(workerId) && !isAssist) return embedded ? null : <Navigate to={economicsPath('concierge', period)} replace />;
  if (!allowed) return <EmptyState title="You don't have access to Value" body="Ask an admin to give you access." />;

  // Every worker's own Overview is grouped by the question each block answers; the standalone worker route keeps the card grid.
  const grouped = embedded;
  const d = all.find((w) => w.id === workerId) ?? workerDetail(workerId as string, period)!;
  const engineWorker = d.engineId ? crew.workers.find((w) => w.id === d.engineId) ?? null : null;
  const heroBlock = d.headline.find((b) => b.kind === 'kpi' && b.hero);
  const hero = heroBlock && heroBlock.kind === 'kpi' ? heroBlock : null;
  const wide = d.headline.filter((b) => b.kind !== 'kpi');
  const others = d.headline.filter((b) => b.kind === 'kpi' && !b.hero);
  const fteBlock = d.headline.find((b) => b.kind === 'kpi' && b.label === 'Digit FTEs');

  // Only the Resolver keeps the capacity breakdown card; everywhere else Capacity created (and Digit FTEs) is a compact tile.
  const bigCap = Boolean(d.capacity);
  const compact = [...(bigCap || !hero ? [] : [heroBlock!]), ...(!bigCap && fteBlock ? [fteBlock] : []), ...others.filter((k) => k.kind === 'kpi' && k.label !== 'Digit FTEs')];

  return (
    <div className="val-page eco-page is-crew1">
      <EconomicsHeader
        crumb={embedded ? undefined : <Link className="eco-back" to={economicsPath('crew', period)}><Icon name="ArrowLeft" size="sm" color="currentColor" />Back to Value</Link>}
        title={embedded ? 'Value' : 'Worker value'}
        sub={embedded ? `What ${d.short} took off your team, and how.` : 'What each digit worker took off your team, and how.'}
        period={period} onPeriod={setPeriod} showChannel={false} bare={embedded}
        extra={isAssist ? <AssistFilters /> : workerId === 'concierge' || workerId === 'software' ? <AssistFilters groupOnly /> : undefined}
        onExport={engineWorker ? () => setSummary(true) : undefined}
      />

      {embedded ? null : <Tabs
        label="Digit workers"
        className="eco-wtabs"
        value={d.id}
        items={all.map((w) => ({
          id: w.id,
          to: economicsPath(w.id as never, period),
          label: <span className="eco-wtab" title={w.name}><Avatar d={w} />{w.short.replace(' Handler', '')}</span>,
          badge: w.hours !== undefined ? { label: `${num(w.hours)} h` } : { label: 'Not live', tone: 'warn' as const },
        }))}
      />}

      {!d.live ? (
        <div className="eco-notlive">
          <div className="eco-whead">
            <Avatar d={d} size="lg" />
            <div><h2 id="eco-wname">{d.name}</h2><p className="val-muted">{d.role}</p></div>
            <span className="eco-off-tag">Not live yet</span>
          </div>
          <h3>What this page will show once {d.short} is switched on</h3>
          <ul>{d.willShow?.map((m) => <li key={m}>{m}</li>)}</ul>
          <p className="val-muted val-small">Until then it adds nothing to the crew totals.</p>
        </div>
      ) : (
        grouped ? <GroupedOverview d={d} period={period} /> : (
        <>
          <Summary text={d.sentence} />
          {/* Row 1: small figures as compact tiles, like Analyze. Row 2: the cards that need room (capacity breakdown, MTTR split). */}
          {compact.length ? (
            <div className="eco-kpis is-worker is-compact" style={{ '--eco-n': Math.min(Math.max(compact.length, 3), 5) } as CSSProperties}>
              {compact.map((k, i) => <DetailBlock key={i} b={k.kind === 'kpi' && !k.trend ? { ...k, trend: trendFor(k, period) } : k} />)}
            </div>
          ) : null}
          {bigCap || d.mttr ? (
            <div className={`vh-cap-row${!bigCap ? ' is-solo' : !d.mttr ? ' is-full' : ''}`}>
              {d.capacity ? <WorkerCapacityTile c={d.capacity} compare={PERIODS[period].compare} /> : null}
              {d.mttr ? <WorkerMttrTile m={d.mttr} compare={PERIODS[period].compare} /> : null}
            </div>
          ) : null}
          <WorkerRecommendations workerId={d.id} />
          {wide.length ? <div className="eco-wgrid">{wide.map((b, i) => <DetailBlock key={i} b={b} />)}</div> : null}
          {d.sections.map((s) => (
            <section key={s.title} className="eco-wsec" aria-label={s.title}>
              <h3>{s.title}</h3>
              <div className="eco-wgrid">{s.blocks.map((b, j) => <DetailBlock key={j} b={b} />)}</div>
            </section>
          ))}
        </>
        )
      )}

      <ExecSummaryDialog open={summary} onOpenChange={setSummary} crew={crew} worker={engineWorker} period={period}
        onExport={() => { setSummary(false); toast.show('Executive summary PDF is being prepared'); }} />
      <DrillModal />
      <Toast message={toast.message} />
    </div>
  );
}
