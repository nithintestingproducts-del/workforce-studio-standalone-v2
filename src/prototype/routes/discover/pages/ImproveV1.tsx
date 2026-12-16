import { createPortal } from 'react-dom';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import WorkerAvatar from '../../../../components/WorkerAvatar';
import { Badge } from '../../../../components/ui/Badge';
import { IconButton, TextButton, Tooltip } from '@freshworks/dew-components';
import { ImproveVersionSwitcher } from '../improve/workflows/VersionSwitcher';
import { DismissModal } from '../improve/workflows/DismissModal';
import { AssignSlider, FIRST_TICKET, ticketId } from '../../../../routes/discover/worker/page/kc/KcAssign';
import type { Rec } from '../../../../routes/discover/worker/page/kc/kcRecs';
import { assignMark, useImproveMarks } from '../../../../routes/discover/improve/improveLayout';
import { PageHeader, Toast } from '../../../components/ui';
import { WORKFLOW_INSIGHTS, FINDER_AVATAR, FINDER_NAME, FINDER_VERB, CONFIDENCE_LABEL, bucketOf, confidenceNote, confidenceOf, finderOf, isArticle, perWeek, range, weekRange, type Bucket } from '../improve/workflows/data';
import { Scorecard } from '../improve/workflows/Scorecard';
import { FixIcon } from '../improve/insights/FixIcon';
import { Pill, type Item } from '../improve/workflows/shared';
import { VERDICT_LABEL } from '../improve/workflows/FeedbackPanel';
import type { Verdict } from '../improve/workflows/store';
import { dateLabel, dismiss, feedbackOf, executions, restore, resetDemo, runs, setRead, stageOf, toggleStar, useTick, useWorkflowStore, viewStage } from '../improve/workflows/store';
import { isImproveV1, useImproveVersion } from '../improve/workflows/version';
import '../../onboarding/shell/shell.css';
import '../improve/insights/insights.css';
import '../improve/insights/prd.css';
import '../improve/workflows/workflows.css';

/*
  Improve: what the digital workers found in your tickets. The scorecard first, who found it, then
  Open, Tracking, Dismissed and History. Open is a compact list you can work through quickly:
  star what you want to do later, dismiss what you already have, and open the rest.
*/

type Tab = 'open' | 'tracking' | 'dismissed' | 'reviewed' | 'history';
const TABS_V2: Tab[] = ['open', 'tracking', 'dismissed', 'history'];
/** V1 pilot: feedback is the only action, so the tabs are what is waiting for feedback and what has been answered. */
const TABS_V1: Tab[] = ['open', 'reviewed', 'history'];
const LABEL: Record<Tab, string> = { open: 'Open', tracking: 'Tracking', dismissed: 'Dismissed', reviewed: 'Reviewed', history: 'History' };
const PILOT_KEY = 'improve.pilot.closed';
const pilotClosed = () => {
  try {
    return window.localStorage.getItem(PILOT_KEY) === '1';
  } catch {
    return false;
  }
};

type View = 'rows' | 'grid';
const VIEW_KEY = 'improve.view';
const loadView = (): View => {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'rows';
  } catch {
    return 'rows';
  }
};

const BUCKETS: { id: Bucket; label: string; hint: string }[] = [
  { id: 'top', label: 'Top picks', hint: 'High value, high confidence' },
  { id: 'review', label: 'Review first', hint: 'Lower confidence. Check the evidence before you create it' },
  { id: 'quick', label: 'Quick wins', hint: 'Low value, high confidence' },
];

type Who = 'all' | 'aa' | 'kc';
const FINDERS: { id: Who; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'aa', label: FINDER_NAME.aa },
  { id: 'kc', label: FINDER_NAME.kc },
];

const REASONS = ['Already have this', 'Wrong fix', 'Not relevant'];

export function ImproveV1({ banner }: { banner?: ReactNode }) {
  const recordOf = useWorkflowStore();
  const [assigning, setAssigning] = useState<Item | null>(null);
  const marks = useImproveMarks();
  const [version] = useImproveVersion();
  const v1 = version === 'v1';
  const [who, setWho] = useState<Who>('all');
  const [todo, setTodo] = useState(false);
  const [view, setViewState] = useState<View>(loadView);
  const setView = (next: View) => {
    setViewState(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* private mode: keep it for this visit only */
    }
  };
  const [asking, setAsking] = useState('');
  const [undo, setUndo] = useState<{ id: string; title: string } | null>(null);
  const [params, setParams] = useSearchParams();
  const TABS = v1 ? TABS_V1 : TABS_V2;
  const asked = params.get('tab');
  const mapped = v1 ? (asked === 'approved' || asked === 'tracking' || asked === 'dismissed' ? 'reviewed' : asked) : asked === 'approved' ? 'tracking' : asked;
  const tab: Tab = mapped && TABS.includes(mapped as Tab) ? (mapped as Tab) : 'open';
  const [pilotOpen, setPilotOpen] = useState(() => !pilotClosed());
  const setTab = (next: Tab) => setParams(next === 'open' ? {} : { tab: next }, { replace: true });

  const [start] = useState(Date.now());
  const drafting = WORKFLOW_INSIGHTS.some((insight) => stageOf(recordOf(insight.id)) === 'drafting');
  const at = Math.max(start, useTick(drafting, 500));

  const everything: Item[] = WORKFLOW_INSIGHTS.map((insight) => {
    const record = recordOf(insight.id);
    const stage = viewStage(stageOf(record, at), v1);
    return { insight, record, stage, unread: stage === 'open' && !record.readAt, run: stage === 'published' && !v1 ? executions(insight, record, at) : null };
  });
  const found = (item: Item) => who === 'all' || finderOf(item.insight) === who;
  const filtered = everything.filter(found);
  const by = (...stages: Item['stage'][]) => filtered.filter((item) => stages.includes(item.stage));
  const mid = (item: Item) => (weekRange(item.insight)[0] + weekRange(item.insight)[1]) / 2;
  // V1: anything without feedback is waiting; connected and dismissed items count as answered.
  const open = (v1 ? filtered.filter((item) => !feedbackOf(item.record, item.stage)) : by('open')).sort((a, b) => mid(b) - mid(a));
  const reviewed = v1 ? filtered.filter((item) => feedbackOf(item.record, item.stage)).sort((a, b) => feedbackOf(b.record, b.stage)!.at - feedbackOf(a.record, a.stage)!.at) : [];
  const waiting = filtered.filter((item) => item.stage === 'drafted');
  const tracking = by('drafting', 'drafted', 'published');
  const dismissed = by('dismissed');
  const todoCount = open.filter((item) => item.record.star).length;
  const shownOpen = todo ? open.filter((item) => item.record.star) : open;

  const counts: Record<Tab, number | null> = { open: open.length, tracking: tracking.length, dismissed: dismissed.length, reviewed: reviewed.length, history: null };
  const countOf = (id: Who) => everything.filter((item) => (v1 ? !feedbackOf(item.record, item.stage) : item.stage === 'open') && (id === 'all' || finderOf(item.insight) === id)).length;

  const quickDismiss = (item: Item, reason: string) => {
    dismiss(item.insight.id, reason);
    setAsking('');
    setUndo({ id: item.insight.id, title: item.insight.problem });
    window.setTimeout(() => setUndo((current) => (current?.id === item.insight.id ? null : current)), 6000);
  };

  return (
    <div className="dsc-home dsc-studio-home dsc-im-page dsc-prd-page wfi-page wfx-home">
      <PageHeader title="Improve" lede="Recommended changes that help your digital workers do more." />

      {banner}

      {v1 && pilotOpen ? (
        <div className="wfx-pilot" role="note">
          <p>
            <b>You are in the Improve pilot.</b> Tell us if these recommendations are right for your team. Creating workflows from here is coming next.
          </p>
          <IconButton
            iconName="CrossSmall"
            aria-label="Close"
            title="Close"
            type="button"
            onClick={() => {
              setPilotOpen(false);
              try {
                window.localStorage.setItem(PILOT_KEY, '1');
              } catch {
                /* private mode: closed for this visit only */
              }
            }}
          />
        </div>
      ) : null}

      <div className="wfx-toolbar">
        <div className="wfx-segment" role="group" aria-label="Recommended by">
          {FINDERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={who === f.id} onClick={() => setWho(f.id)}>
              {f.id === 'all' ? null : <WorkerAvatar worker={FINDER_AVATAR[f.id]} size={16} motion="none" />}
              {f.label}
              <span className="num">{countOf(f.id)}</span>
            </button>
          ))}
        </div>
      </div>

      <Scorecard items={filtered} onGo={setTab} />

      <div className="wfx-tabs" role="tablist" aria-label="Status">
        {TABS.map((id) => (
          <button key={id} type="button" role="tab" className="wfx-tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {v1 && id === 'open' ? 'To review' : LABEL[id]}
            {id === 'tracking' && waiting.length && !v1 ? (
              <span className="wfx-count wfx-count-amber num">{waiting.length} waiting</span>
            ) : counts[id] === null ? null : (
              <span className="wfx-count num">{counts[id]}</span>
            )}
          </button>
        ))}
        {tab !== 'open' ? null : (
          <div className="wfx-tabs-end">
            <button type="button" className="wfx-fchip" aria-pressed={todo} onClick={() => setTodo(!todo)}>
              <span className="wfx-gold" aria-hidden="true">★</span> Saved <span className="num">{todoCount}</span>
            </button>
            <div className="wfx-view" role="group" aria-label="View">
              <button type="button" aria-pressed={view === 'rows'} aria-label="Row cards" title="Rows" onClick={() => setView('rows')}>
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4" rx="1" /><rect x="2.5" y="9.5" width="11" height="4" rx="1" /></svg>
              </button>
              <button type="button" aria-pressed={view === 'grid'} aria-label="Card grid" title="Grid" onClick={() => setView('grid')}>
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" /><rect x="2.5" y="9" width="4.5" height="4.5" rx="1" /><rect x="9" y="9" width="4.5" height="4.5" rx="1" /></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {tab === 'open' ? (
        <>
          {shownOpen.length ? (
            <div className="wfx-buckets">
              {BUCKETS.map((bucket) => {
                const list = shownOpen.filter((item) => bucketOf(item.insight) === bucket.id);
                if (!list.length) return null;
                return (
                  <section key={bucket.id} className="wfx-bucket" aria-label={bucket.label}>
                    <h3 className="wfx-group">
                      <span className="wfx-group-name" tabIndex={0} data-tip={bucket.hint}>
                        {bucket.label}
                      </span>{' '}
                      <span className="num">{list.length}</span>
                    </h3>
                    <ul className={view === 'grid' ? 'wfx-grid' : 'wfx-rows'}>
                      {list.map((item) =>
                        view === 'grid' ? (
                          <Tile key={item.insight.id} item={item} v1={v1} asking={false} onAsk={() => setAsking(item.insight.id)} onPick={() => undefined} onAssign={() => setAssigning(item)} showWho={who === 'all'} />
                        ) : (
                          <Row key={item.insight.id} item={item} v1={v1} onAsk={() => setAsking(item.insight.id)} />
                        ),
                      )}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="wfx-empty">
              {open.length ? 'Nothing saved yet. Star a recommendation to save it for later.' : v1 ? 'You have given feedback on everything here. Thank you. Automation Architect and Knowledge Curator check again next week.' : 'Nothing left to review here. Automation Architect and Knowledge Curator check again next week.'}
            </div>
          )}
        </>
      ) : null}

      {tab === 'tracking' ? <Tracking items={tracking} v1={v1} /> : null}

      {tab === 'reviewed' ? <Reviewed items={reviewed} /> : null}

      {tab === 'dismissed' ? (
        dismissed.length ? (
          <ul className="wfx-rows">
            {dismissed.map((item) => (
              <li key={item.insight.id} className="wfx-row is-plain">
                <KindTile insight={item.insight} />
                <div className="wfx-mid">
                  <Link to={`/discover/improve/${item.insight.id}`} className="wfx-title">
                    {item.insight.title}
                  </Link>
                  <Source insight={item.insight} />
                  <p className="wfx-meta">Dismissed by {item.record.by ?? 'you'}{item.record.reason ? `: “${item.record.reason}”` : ''}</p>
                </div>
                <button type="button" className="dsc-prd-btn" onClick={() => restore(item.insight.id)}>
                  Restore
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="wfx-empty">Nothing dismissed. Dismissed recommendations stop counting as time you could reclaim, and you can restore them here.</div>
        )
      ) : null}

      {tab === 'history' ? <History all={everything} /> : null}

      <Toast
        message={undo ? 'Dismissed. It no longer counts as possible time saved.' : null}
        action={
          undo ? (
            <button
              type="button"
              className="wfx-undo"
              onClick={() => {
                restore(undo.id);
                setUndo(null);
              }}
            >
              Undo
            </button>
          ) : undefined
        }
      />

      {asking ? (
        <DismissModal
          onClose={() => setAsking('')}
          onConfirm={(reason) => {
            const target = everything.find((item) => item.insight.id === asking);
            if (target) quickDismiss(target, reason);
          }}
        />
      ) : null}

      {assigning ? (
        <AssignSlider
          rec={{ id: assigning.insight.id, kind: 'new', title: assigning.insight.title, basis: Math.round(assigning.insight.perMonth), url: `/discover/improve/${assigning.insight.id}` } as unknown as Rec}
          subject={`${isArticle(assigning.insight) ? 'Article' : 'Workflow'} recommendation: ${assigning.insight.title}`}
          link={{ label: 'View recommendation', icon: 'Route' }}
          note={isArticle(assigning.insight) ? undefined : 'Hey, can you take a look at this workflow suggested by AI?'}
          onClose={() => setAssigning(null)}
          onAssigned={(info) => { assignMark(assigning.insight.id, { ...info, ticket: FIRST_TICKET + Object.keys(marks.assigned).length }); setAssigning(null); }}
        />
      ) : null}

      <ImproveVersionSwitcher />

      {createPortal(
        <button
          type="button"
          className="wfi-reset"
          onClick={() => {
            resetDemo();
            setPilotOpen(true);
            try {
              window.localStorage.removeItem(PILOT_KEY);
            } catch {
              /* nothing stored */
            }
            setAsking('');
            setUndo(null);
            setTodo(false);
            setWho('all');
          }}
          style={{ position: 'fixed', right: 16, bottom: 68, zIndex: 2147483000, display: 'inline-flex', alignItems: 'center', gap: 6, height: 36, padding: '0 14px', border: 0, borderRadius: 99, font: '600 13px/1 system-ui, sans-serif', background: '#111827', color: '#fff', boxShadow: '0 4px 16px rgb(0 0 0 / 0.3)', cursor: 'pointer' }}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 8a5.5 5.5 0 1 0 1.8-4.1M2.5 2.5v3h3" />
          </svg>
          Reset
        </button>,
        document.body,
      )}
    </div>
  );
}

/** The primary icon of a row: a workflow or an article. */
function KindTile({ insight, badge = false }: { insight: Item['insight']; badge?: boolean }) {
  const article = isArticle(insight);
  const finder = finderOf(insight);
  const sentence = `${FINDER_NAME[finder]} suggests ${FINDER_VERB[finder]} for ${insight.worker}`;
  return (
    <span className={`wfx-ftile${article ? ' is-article' : ''}`} title={badge ? undefined : article ? 'Article' : 'Workflow'}>
      <FixIcon type={article ? 'article' : 'workflow'} />
      <span className="wfx-sr">{article ? 'Article' : 'Workflow'}</span>
      {badge ? (
        <span className="wfx-badge" tabIndex={0} data-tip={sentence} aria-label={sentence}>
          <WorkerAvatar worker={FINDER_AVATAR[finder]} size={14} motion="none" />
        </span>
      ) : null}
    </span>
  );
}

/** How firm the estimate is, with the working behind it on hover or focus. */
function Confidence({ insight }: { insight: Item['insight'] }) {
  const level = confidenceOf(insight);
  return (
    <span className="wfx-conf" tabIndex={0} data-tip={confidenceNote(insight)}>
      <span className="wfx-bars" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <b key={n} className={n <= level ? 'is-on' : ''} style={{ height: 3 + n * 3 }} />
        ))}
      </span>
      {CONFIDENCE_LABEL[level]} confidence
    </span>
  );
}

/** What fixing it would give back, in the page's one unit: a week. */
function Saves({ insight }: { insight: Item['insight'] }) {
  return (
    <span className="wfx-saves">
      Saves <b className="num">{range(weekRange(insight))} h a week</b>
    </span>
  );
}

/** The size of the problem, then how sure we are. */
function Source({ insight, confidence = true }: { insight: Item['insight']; confidence?: boolean }) {
  return (
    <p className="wfx-meta num">
      {perWeek(insight).toLocaleString('en-US')} tickets a week
      {confidence ? (
        <>
          <span className="wfx-pipe" aria-hidden="true" />
          <Confidence insight={insight} />
        </>
      ) : null}
    </p>
  );
}

/** One recommendation on one row: star, unread dot, title and source, hours a month, Dismiss and Open. */
export function Row({ item, onAsk, to, v1 = false }: { item: Item; onAsk: () => void; /** Where Review goes, when it is not the page in Improve. */ to?: string; /** Improve V1 pilot: feedback is the only action, so there is no Dismiss. */ v1?: boolean }) {
  const navigate = useNavigate();
  const [hot, setHot] = useState(false);
  const { insight, record, unread } = item;
  const href = to ?? `/discover/improve/${insight.id}`;
  const star = Boolean(record.star);
  return (
    <li
      className={`wfx-row${star ? ' is-starred' : ''}${unread ? ' is-unread' : ''}`}
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setHot(false)}
    >
      <KindTile insight={insight} badge />
      <div className="wfx-mid">
        <div className="wfx-titlerow">
          <Link to={href} className="wfx-title">
            {insight.problem}
          </Link>
          <button
            type="button"
            className={`wfx-dot${unread ? ' is-on' : ''}`}
            aria-pressed={unread}
            aria-label={unread ? 'Unread. Mark as read' : 'Read. Mark as unread'}
            title={unread ? 'Unread. Click to mark as read' : 'Read. Click to mark as unread'}
            onClick={() => setRead(insight.id, unread)}
          />
        </div>
        <Source insight={insight} />
      </div>
      <div className="wfx-hrscol">
        <Saves insight={insight} />
      </div>
      <div className="wfx-quick">
        <button type="button" className="wfx-star wfx-hover-only" aria-pressed={star} aria-label={star ? 'Remove from saved' : 'Save for later'} title={star ? 'Saved' : 'Save for later'} onClick={() => toggleStar(insight.id)}>
          {star ? '★' : '☆'}
        </button>
        {v1 ? null : (
          <span className="wfx-hover-only wfx-iconbtn">
            <IconButton iconName="CrossSmall" aria-label="Dismiss" title="Dismiss" type="button" onClick={onAsk} />
          </span>
        )}
      </div>
      <div className="wfx-acts">
        <TextButton variant={hot ? 'primary' : 'secondary'} type="button" onClick={() => navigate(href)}>
          {v1 ? 'Give feedback' : 'Review'}
        </TextButton>
      </div>
    </li>
  );
}

/** The kind of thing it proposes (a workflow or an article) in a grey tile. In the list of every worker, hovering the row or card shows a small badge of the worker that suggested it. */
function KindMark({ insight, showWho }: { insight: Item['insight']; showWho: boolean }) {
  // Only in Improve's list of every worker does the tile say who suggested it. Inside one worker (Automation Architect's own pages) it is just the type, with no badge and no tooltip.
  if (!showWho) return <span className="wfx-kmark"><KindTile insight={insight} /></span>;
  const finder = finderOf(insight);
  const sentence = `${FINDER_NAME[finder]} suggests ${FINDER_VERB[finder]} for ${insight.worker}`;
  return (
    <Tip label={sentence}>
      <span className="wfx-kmark" role="img" aria-label={sentence} tabIndex={0}>
        <KindTile insight={insight} />
        <span className="wfx-kwho" aria-hidden="true"><WorkerAvatar worker={FINDER_AVATAR[finder]} size={12} motion="none" /></span>
      </span>
    </Tip>
  );
}

/** Dew's tooltip for every icon on a row or card. A server render has no document, so it just shows the child. */
function Tip({ label, children }: { label: string; children: ReactNode }) {
  if (typeof document === 'undefined') return <>{children}</>;
  return <Tooltip content={label} placement="top" className="wfx-tip-wrap">{children}</Tooltip>;
}

/**
 * A recommendation as a card: the kind icon top left, the recommender and the star top right, then the
 * title, a short description, who it is for, and the hours with Dismiss and Open at the foot.
 */
export function Tile({ item, asking, onAsk, onPick, onAssign, showWho, to, v1 = false }: { item: Item; asking: boolean; onAsk: () => void; onPick: (reason: string) => void; onAssign: () => void; showWho: boolean; /** Where Review goes, when it is not the page in Improve. */ to?: string; /** Improve V1 pilot: feedback is the only action, so there is no Dismiss. */ v1?: boolean }) {
  const navigate = useNavigate();
  const [hot, setHot] = useState(false);
  const assigned = useImproveMarks().assigned[item.insight.id];
  const { insight, record, unread } = item;
  const href = to ?? `/discover/improve/${insight.id}`;
  const star = Boolean(record.star);
  return (
    <li className={`wfx-tile${unread ? ' is-unread' : ''}`} onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)} onFocus={() => setHot(true)} onBlur={() => setHot(false)}>
      <div className="wfx-tile-body">
        <div className="wfx-tile-top">
          <span className="wfx-tile-id">
            <KindMark insight={insight} showWho={showWho} />
          </span>
          <span className="wfx-tile-tools"><Confidence insight={insight} /></span>
          <Tip label={star ? 'Saved. Click to remove' : 'Save for later'}>
            <IconButton className={`wfx-star${star ? '' : ' wfx-hover-only'}`} iconName={star ? 'FavouriteStarFill' : 'FavouriteStar'} size="mini" type="button" aria-pressed={star} aria-label={star ? 'Remove from saved' : 'Save for later'} onClick={() => toggleStar(insight.id)} />
          </Tip>
        </div>
        <h3 className="wfx-tile-title">
          <Link to={href} className="wfx-title">
            {insight.problem}
          </Link>
          <Tip label={unread ? 'Unread. Click to mark as read' : 'Read. Click to mark as unread'}>
            <button type="button" className={`wfx-dot${unread ? ' is-on' : ''}`} aria-pressed={unread} aria-label={unread ? 'Unread. Mark as read' : 'Read. Mark as unread'} onClick={() => setRead(insight.id, unread)} />
          </Tip>
        </h3>
        <p className="wfx-tile-desc">{insight.short}</p>
        <p className="wfx-meta">
          <Link to={href} className="wfx-tix num">{perWeek(insight).toLocaleString('en-US')} tickets</Link>
          <span className="wfx-pipe" aria-hidden="true" />
          <span>saves <b className="wfx-hrs num">{range(weekRange(insight))} h</b> a week</span>
        </p>
      </div>
      {asking ? (
        <div className="wfx-why wfx-tile-why" role="group" aria-label="Why dismiss?">
          <span>Dismiss because it is</span>
          {REASONS.map((reason) => (
            <TextButton key={reason} variant="secondary" size="mini" type="button" onClick={() => onPick(reason)}>
              {reason}
            </TextButton>
          ))}
          <TextButton variant="link" size="mini" type="button" onClick={onAsk}>
            Cancel
          </TextButton>
          <small>It stops counting as possible time saved. You can restore it from Dismissed.</small>
        </div>
      ) : (
        <div className="wfx-tile-foot">
          <div className="wfx-acts">
            <TextButton variant={hot ? 'primary' : 'secondary'} size="mini" type="button" suffixIcon="ArrowRight" onClick={() => navigate(href)}>
              {v1 ? 'Give feedback' : 'Review'}
            </TextButton>
            {v1 ? null : (
              <span className="wfx-more wfx-hover-only">
                <i className="wfx-div" aria-hidden="true" />
                <Tip label="Dismiss">
                  <IconButton className="wfx-dismiss wfx-ibtn" iconName="CrossLarge" size="mini" withBackground type="button" aria-label={`Dismiss: ${insight.title}`} onClick={onAsk} aria-expanded={asking} />
                </Tip>
              </span>
            )}
          </div>
          <span className="wfx-tile-end">
          <Tip label={assigned ? `${ticketId(assigned.ticket)} is with ${assigned.agent}` : 'Assign this insight'}>
            <IconButton className="wfx-hover-only wfx-ibtn" iconName="ContactAddOnboarding" size="mini" withBackground type="button" onClick={onAssign} aria-label={assigned ? `Assigned: ${ticketId(assigned.ticket)} is with ${assigned.agent}` : `Assign this insight: ${insight.title}`} />
          </Tip>
          </span>
        </div>
      )}
    </li>
  );
}

/** The approved improvements and how each is doing. */
/** V1 pilot: recommendations that have an answer, newest first, with chips to filter by answer. */
function Reviewed({ items }: { items: Item[] }) {
  const [only, setOnly] = useState<Verdict | 'all'>('all');
  if (!items.length) return <div className="wfx-empty">No feedback yet. Open a recommendation in To review and tell us if it is right for your team.</div>;
  const answer = (item: Item) => feedbackOf(item.record, item.stage)!;
  const shown = only === 'all' ? items : items.filter((item) => answer(item).verdict === only);
  const chips: { id: Verdict | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'yes', label: 'Yes' },
    { id: 'change', label: 'With changes' },
    { id: 'no', label: 'No' },
  ];
  return (
    <>
      <div className="wfx-vchips" role="group" aria-label="Filter by answer">
        {chips.map((chip) => (
          <button key={chip.id} type="button" className="wfx-fchip" aria-pressed={only === chip.id} onClick={() => setOnly(chip.id)}>
            {chip.label} <span className="num">{chip.id === 'all' ? items.length : items.filter((item) => answer(item).verdict === chip.id).length}</span>
          </button>
        ))}
      </div>
      {shown.length ? (
        <ul className="wfx-rows">
          {shown.map((item) => {
            const fb = answer(item);
            return (
              <li key={item.insight.id} className="wfx-row is-reviewed">
                <KindTile insight={item.insight} badge />
                <div className="wfx-mid">
                  <Link to={`/discover/improve/${item.insight.id}`} className="wfx-title">
                    {item.insight.problem}
                  </Link>
                  <p className="wfx-meta">
                    {fb.by} · {dateLabel(fb.at)}
                    {fb.reasons.length ? ` · ${fb.reasons.join(', ')}` : ''}
                  </p>
                </div>
                <span className={`wfx-verdict is-${fb.verdict}`}>{VERDICT_LABEL[fb.verdict]}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="wfx-empty">No recommendations with this answer.</div>
      )}
    </>
  );
}

function Tracking({ items, v1 = false }: { items: Item[]; v1?: boolean }) {
  if (!items.length)
    return (
      <div className="wfx-empty">
        {v1 ? 'Nothing tracked yet. Create a workflow or article from a recommendation, connect it, and it shows up here.' : 'Nothing tracked yet. Create a workflow or article from a recommendation and it shows up here.'}
      </div>
    );
  return (
    <div className="wfx-card wfx-tablewrap is-cards">
      <table className="wfx-table">
        <thead>
          <tr>
            <th>Improvement</th>
            <th>Status</th>
            <th>Last 7 days</th>
            <th>Given back</th>
            <th>{v1 ? 'Connected by' : 'Approved by'}</th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ insight, record, stage, run }) => {
            const peak = Math.max(1, ...(run?.daily ?? [1]));
            return (
              <tr key={insight.id}>
                <td>
                  <Link to={`/discover/improve/${insight.id}`} className="wfx-title">
                    {insight.title}
                  </Link>
                  <small>{FINDER_NAME[finderOf(insight)]} for {insight.worker}</small>
                </td>
                <td>
                  <Pill stage={stage} />
                </td>
                <td>
                  {run ? (
                    <span className="wfx-spark" aria-hidden="true">
                      {run.daily.map((count, i) => (
                        <i key={i} style={{ height: `${Math.max((count / peak) * 100, 8)}%` }} />
                      ))}
                    </span>
                  ) : (
                    <small>Not published yet</small>
                  )}
                </td>
                <td className="num">{run ? <b className="wfx-good">{run.hoursSaved7} h</b> : <small>Not published yet</small>}</td>
                <td>
                  {record.by ?? 'You'}
                  <small>{record.approvedAt ? dateLabel(record.approvedAt) : ''}</small>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Who did what to a recommendation, and when. */
function whoLine({ record, stage }: Item) {
  const by = record.by ?? 'you';
  if (stage === 'dismissed') return `Dismissed by ${by}${record.dismissedAt ? ` · ${dateLabel(record.dismissedAt)}` : ''}`;
  if (stage === 'published' && record.publishedAt) return `${isImproveV1() ? 'Connected' : 'Published'} by ${by} · ${dateLabel(record.publishedAt)}`;
  if ((stage === 'drafting' || stage === 'drafted') && record.approvedAt) return `Approved by ${by} · ${dateLabel(record.approvedAt)}`;
  return '';
}

/** Every weekly run on a timeline, newest first. Title and state, nothing else. */
function History({ all }: { all: Item[] }) {
  return (
    <ol className="wfi-timeline" aria-label="Weekly runs">
      {runs().map((run, index) => (
        <li key={run.daysAgo} className={`wfi-run${run.found.length ? '' : ' is-quiet'}`}>
          <span className="wfi-run-dot" aria-hidden="true" />
          <div className="wfi-run-head">
            <b>{dateLabel(run.at)}</b>
            <span className="wfi-muted">
              {run.found.length ? `${run.found.length} found` : 'Nothing new'}
              {index === 0 ? ' · latest' : ''}
            </span>
          </div>
          {run.found.length ? (
            <ul className="wfi-run-list">
              {run.found.map((found) => {
                const item = all.find((entry) => entry.insight.id === found.id)!;
                return (
                  <li key={found.id}>
                    <Link to={`/discover/improve/${found.id}`} className="wfi-run-item">
                      <b>{found.title}</b>
                      <span className="wfi-muted num">{range(weekRange(found))} h a week</span>
                      {item.stage === 'open' ? <Badge tone="neutral" dot>Expired</Badge> : <Pill stage={item.stage} unread={item.unread} />}
                      <span className="wfi-muted">{whoLine(item)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
