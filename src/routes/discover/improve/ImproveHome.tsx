import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InlineMessage, Tag, TextButton } from '@freshworks/dew-components';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Segmented } from '../../../components/ui/Segmented';
import { Tabs } from '../../../components/ui/Tabs';
import { useScenario, ISSUE_STORY } from '../demo/scenario';
import { Confidence, FixIcon } from './parts';
import {
  ARCHIVE_WARN_DAYS, FINDERS, FINDER_IDS, FINDER_TABS, INSIGHTS, STATUSES, STATUS_LABEL, TYPE_LABEL,
  daysToArchive, finderGroupName, finderLabel, fteText, matchesFinder, midFte, predict, shadowRun, sumPredictions, type Insight,
} from './logic';
import { actions, useImproveStore } from './store';
import StudioMetrics from './StudioMetrics';
import type { FinderFilter, Status } from './types';
import './improve-page.css';

const shortDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const EMPTY: Record<Status, (who: string, plural: boolean) => string> = {
  new: (who, plural) => `All caught up. ${who} ${plural ? 'keep' : 'keeps'} reading new tickets and ${plural ? 'add' : 'adds'} a card here when ${plural ? 'they find' : 'it finds'} a fix.`,
  shadow: () => 'Nothing in shadow mode. Publish a New fix to shadow mode to see how it does on real requests first.',
  approved: () => 'Nothing live yet. Publish a fix from Shadow mode once it matches your agents.',
  dismissed: () => 'Nothing dismissed.',
  archived: () => 'Nothing archived. Insights archive on their own after 30 days with no action.',
};

/** The bar under a total: one slice per fix, as wide as the FTE it is worth. */
function Slices({ list, shadow = 0 }: { list: Insight[]; shadow?: number }) {
  return (
    <span className="imp-score-line" aria-hidden="true">
      {list.length ? list.map((i, n) => <i key={i.id} className={n < shadow ? 'is-shadow' : undefined} style={{ flexGrow: midFte(i.row.value.fte) }} title={`${i.row.fix} · ${fteText(i.row.value.fte)} FTE`} />) : <i className="is-empty" />}
    </span>
  );
}

export function Score({ live, waiting, shadow, lost }: { live: Insight[]; waiting: Insight[]; shadow: Insight[]; lost: Insight[] }) {
  const open = [...shadow, ...waiting];
  const saved = sumPredictions(live.map((i) => i.row)).fte;
  const left = sumPredictions(open.map((i) => i.row)).fte;
  const gone = sumPredictions(lost.map((i) => i.row)).fte;
  return (
    <section className="imp-score" aria-label="Agent capacity saved and still possible">
      <div className="is-saved">
        <span className="imp-score-label">Saved by live fixes</span>
        <b className="num">{live.length ? fteText(saved) : 0} FTE</b>
        <Slices list={live} />
        <span className="imp-score-sub num">{live.length} {live.length === 1 ? 'fix' : 'fixes'} live</span>
      </div>
      <span className="imp-score-plus" aria-hidden="true">+</span>
      <div className="is-open">
        <span className="imp-score-label">Still possible</span>
        <b className="num">{open.length ? fteText(left) : 0} FTE</b>
        <Slices list={open} shadow={shadow.length} />
        <span className="imp-score-sub num">
          {waiting.length} new to review{shadow.length ? ` · ${shadow.length} in shadow mode` : ''} {'·'} {lost.length ? `${fteText(gone)} FTE passed up or expired` : 'Nothing dismissed or expired'}
        </span>
      </div>
    </section>
  );
}

export function Card({ item, status, first, onRestore }: { item: Insight; status: Status; first: boolean; onRestore: () => void }) {
  const navigate = useNavigate();
  const { recordOf, isFresh } = useImproveStore();
  const rec = recordOf(item.id);
  const { row } = item;
  const p = predict(row);
  const to = `/discover/improve/${row.id}`;
  const days = daysToArchive(item);
  const run = status === 'shadow' ? shadowRun(row, rec.shadowAt ?? rec.at ?? Date.now()) : null;
  return (
    <li className={`imp-fix is-${status}${first ? ' is-first' : ''}`}>
      {first ? <p className="imp-first">Fix this first <span>Biggest return for the effort</span></p> : null}
      <div className="imp-fix-main">
        <span className="imp-tile" title={TYPE_LABEL[item.fixType]}><FixIcon type={item.fixType} /></span>
        <div className="imp-copy">
          <p className="imp-fix-meta">
            <span>{TYPE_LABEL[item.fixType]}</span>
            <Confidence score={item.factors.confidence} />
            {status === 'new' && days <= ARCHIVE_WARN_DAYS ? <span className="is-soon">Archives in {days} {days === 1 ? 'day' : 'days'}</span> : null}
            {isFresh(item) ? <Tag variant="blue">New</Tag> : null}
          </p>
          <h3><Link to={to} className="imp-title">{row.fix}</Link></h3>
          <p className="imp-why">{row.line}</p>
          {run ? <p className="imp-who">In shadow mode for {run.days} {run.days === 1 ? 'day' : 'days'} {'·'} matched your agents on {Math.round(run.share * 100)}% of {run.seen} requests</p> : null}
          {status === 'approved' || status === 'dismissed' ? (
            <p className="imp-who">{status === 'approved' ? 'Published' : 'Dismissed'} by {rec.by}{rec.at ? `, ${shortDate(rec.at)}` : ''}{rec.reason ? ` · “${rec.reason}”` : ''}</p>
          ) : null}
          {status === 'archived' ? <p className="imp-who">Auto-archived, no action taken for 30 days.</p> : null}
        </div>
        <div className="imp-value">
          <p className="imp-fte num">{fteText(p.fte)}<small>FTE saved</small></p>
          <p className="imp-sub num">{p.tickets.toLocaleString('en-US')} tickets a month</p>
        </div>
        <div className="imp-act">
          <TextButton variant="primary" size="mini" type="button" onClick={() => navigate(to)}>{run ? 'Review' : 'Open'}</TextButton>
          {status === 'dismissed' ? <TextButton variant="secondary" size="mini" type="button" onClick={onRestore}>Restore</TextButton> : null}
        </div>
      </div>
    </li>
  );
}

/** Improve: the fixes the Digital Workers found in your tickets, what each is worth, and which to do first. */
export default function ImproveHome() {
  const scenario = useScenario();
  const { recordOf } = useImproveStore();
  const [who, setWho] = useState<FinderFilter>('all');
  const [status, setStatus] = useState<Status>('new');
  const [note, setNote] = useState<string | null>(null);

  const stateOf = (id: string) => recordOf(id).status;
  const scoped = INSIGHTS.filter((i) => matchesFinder(who, i.row.worker));
  const newIn = (f: FinderFilter) => INSIGHTS.filter((i) => matchesFinder(f, i.row.worker) && stateOf(i.id) === 'new').length;
  const counts = Object.fromEntries(STATUSES.map((s) => [s, scoped.filter((i) => stateOf(i.id) === s).length])) as Record<Status, number>;
  const pick = (...s: Status[]) => scoped.filter((i) => s.includes(stateOf(i.id)));
  // In the Issue state the waiting hurts, so the fixes that remove the most waiting go first.
  const rank = (a: Insight, b: Insight) => (scenario === 'issue' ? predict(b.row).waitHours - predict(a.row).waitHours : 0) || b.ice - a.ice;
  const shown = scoped.filter((i) => stateOf(i.id) === status).sort(rank);
  const group = finderGroupName(who);
  const plural = who === 'all' || who === 'others';
  const top = shown[0];

  return (
    <div className="imp imp-page">
      <PageHeader title="Improve" lede={`${group} found these fixes in your tickets.`} />

      {scenario === 'issue' ? (
        <InlineMessage variant="warning">
          {ISSUE_STORY.pastSla} of {ISSUE_STORY.openHandedToHuman} open tickets are past SLA and {ISSUE_STORY.unowned} have no owner. Waiting is the problem, so fixes that remove waiting come first.
        </InlineMessage>
      ) : null}

      <StudioMetrics review={counts.new} />

      <Tabs
        label="Digital Worker"
        value={who}
        onChange={(id) => { setWho(id as FinderFilter); setNote(null); }}
        items={FINDER_TABS.map((f) => ({ id: f, label: finderLabel(f), badge: { label: String(newIn(f)) } }))}
      />

      <Score live={pick('approved')} waiting={pick('new')} shadow={pick('shadow')} lost={pick('dismissed', 'archived')} />

      <div className="imp-statusbar">
        <Segmented
          label="Status"
          value={status}
          onChange={(id) => { setStatus(id as Status); setNote(null); }}
          options={STATUSES.map((s) => ({ id: s, label: <>{STATUS_LABEL[s]} <span className="num imp-count">{counts[s]}</span></> }))}
        />
        {status === 'new' && top ? <p className="imp-rank">Ranked by impact, confidence and ease. Start with the first one.</p> : null}
      </div>

      {note ? <p className="imp-note" role="status">{note}</p> : null}

      <ul className="imp-list">
        {shown.length ? shown.map((i, n) => (
          <Card key={i.id} item={i} status={status} first={status === 'new' && n === 0} onRestore={() => { actions.restore(i.id); setNote(`Back in New: ${i.row.fix}.`); }} />
        )) : (
          <li className="imp-empty">
            <span className="imp-empty-art" aria-hidden="true" />
            <p>{who === 'others' && status === 'new' ? 'No fixes from other Digital Workers yet.' : EMPTY[status](group, plural)}</p>
          </li>
        )}
      </ul>
      <p className="imp-foot">Example data. Fixes found by {FINDER_IDS.map((f) => FINDERS[f].name).join(', ')}.</p>
    </div>
  );
}
