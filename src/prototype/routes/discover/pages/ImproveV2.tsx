import { createPortal } from 'react-dom';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon, Search, TextButton } from '@freshworks/dew-components';
import { Tabs } from '../../../components/ui';
import { DewSelect } from '../../../../components/ui/DewSelect';
import { WORKFLOW_INSIGHTS, finderOf, isArticle, range } from '../improve/workflows/data';
import { fteOf } from '../../../../routes/discover/improve/fte';
import { Pill, type Item } from '../improve/workflows/shared';
import { dateLabel, dismiss, executions, foundAt, restore, resetDemo, stageOf, useTick, useWorkflowStore } from '../improve/workflows/store';
import StudioMetrics from '../../../../routes/discover/improve/StudioMetrics';
import { assignMark, dismissMark, resetMarks, restoreMark, toggleTodo, useImproveMarks } from '../../../../routes/discover/improve/improveLayout';
import { AssignSlider, FIRST_TICKET, ticketId } from '../../../../routes/discover/worker/page/kc/KcAssign';
import assignIcon from '../../../../assets/kc/user.svg';
import assignedIcon from '../../../../assets/kc/assigned.svg';
import { kcRecs, type Rec, type RecKind } from '../../../../routes/discover/worker/page/kc/kcRecs';
import { History } from './ImproveHistory';
import { StepMark } from '../../../../routes/discover/worker/live/overview9/Overview9';
import { aaSteps, type StepIcon } from '../../../../routes/discover/worker/live/overview9/data9';
import '../../../../routes/discover/worker/live/overview9/overview9.css';
import '../../onboarding/shell/shell.css';
import '../improve/insights/insights.css';
import '../improve/insights/prd.css';
import '../improve/workflows/workflows.css';
import './improve-v2.css';

/*
  Improve V2, from the review of V1: a list that scales. One compact row per insight, so ten or more fit on a screen; every row can be
  marked To do (a star) or dismissed without opening it, because setting up a workflow is not something you commit to the moment you
  see it; and Knowledge Curator's recommendations sit in the same list as Automation Architect's, under a Found by filter.
*/

type Tab = 'open' | 'todo' | 'approved' | 'dismissed' | 'history';
const TABS: Tab[] = ['open', 'todo', 'approved', 'dismissed', 'history'];
const LABEL: Record<Tab, string> = { open: 'Open', todo: 'To do', approved: 'Approved', dismissed: 'Dismissed', history: 'History' };
const EMPTY: Record<Exclude<Tab, 'history'>, { title: string; text: string }> = {
  open: { title: 'All caught up', text: 'New ideas arrive after the next run.' },
  todo: { title: 'Nothing marked To do', text: 'Star an insight to keep it here until you are ready to set it up.' },
  approved: { title: 'Nothing approved yet', text: 'Approve an idea and it shows up here, from draft to live.' },
  dismissed: { title: 'Nothing dismissed', text: 'Ideas you dismiss are kept here, and you can restore them any time.' },
};

type Finder = 'all' | 'aa' | 'kc';
const FINDERS: { id: Finder; label: string }[] = [
  { id: 'all', label: 'All workers' },
  { id: 'aa', label: 'Automation Architect' },
  { id: 'kc', label: 'Knowledge Curator' },
];

/** One row of the list, whichever worker found it. */
type Row = {
  key: string;
  finder: Exclude<Finder, 'all'>;
  title: string;
  why: string;
  digit: string;
  avatar: 'hh' | 'sh' | 'kc';
  impact: string;
  impactSub: string;
  found: string;
  foundMs: number;
  stage: 'open' | 'approved' | 'dismissed';
  unread: boolean;
  href: string;
  onDismiss: () => void;
  onRestore: () => void;
  /** The same icon tile and gain as the cards inside Automation Architect. */
  icon: StepIcon;
  gain: string;
  /** The worker that found it, shown before the Digit it is for. */
  finderName: string;
  /** What the assign panel attaches to the ticket. */
  rec: Rec;
  subject: string;
  link: { label: string; icon: string };
};

const KC_KIND: Record<RecKind, string> = { new: 'New article', edit: 'Article edit', conflict: 'Content conflict', duplicate: 'Duplicate' };
/** "Found Oct 19" in Knowledge Curator's words, as the date the list shows everywhere else ("19 Oct"). */
const kcDate = (updated: string) => {
  const ms = Date.parse(`${updated.replace(/^Found\s+/i, '')} 2026`);
  return { ms: Number.isNaN(ms) ? 0 : ms, label: Number.isNaN(ms) ? updated.replace(/^Found\s+/i, '') : dateLabel(ms) };
};
/** How many of Knowledge Curator's recommendations join the list: enough to see the page with ten insights. */
const KC_IN_LIST = 5;

export function ImproveV2({ banner }: { banner?: ReactNode }) {
  const recordOf = useWorkflowStore();
  const marks = useImproveMarks();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [who, setWho] = useState<Finder>(() => (FINDERS.some((f) => f.id === params.get('who')) ? (params.get('who') as Finder) : 'all'));
  const [query, setQuery] = useState('');
  // Search starts as a small icon and opens into a field when tapped; it stays open while it holds a word.
  const [searching, setSearching] = useState(false);
  const [assigning, setAssigning] = useState<Row | null>(null);
  const asked = params.get('tab') as Tab | null;
  const tab: Tab = asked && TABS.includes(asked) ? asked : 'open';
  const setTab = (next: Tab) => setParams(next === 'open' ? {} : { tab: next }, { replace: true });

  const [start] = useState(Date.now());
  const drafting = WORKFLOW_INSIGHTS.some((insight) => stageOf(recordOf(insight.id)) === 'drafting');
  const at = Math.max(start, useTick(drafting, 500));

  // Automation Architect's workflow insights, as History reads them too.
  const items: Item[] = WORKFLOW_INSIGHTS.map((insight) => {
    const record = recordOf(insight.id);
    const stage = stageOf(record, at);
    return { insight, record, stage, unread: stage === 'open' && !record.readAt, run: stage === 'published' ? executions(insight, record, at) : null };
  });
  const steps = aaSteps();
  const aaRows: Row[] = items.filter(({ insight }) => finderOf(insight) === 'aa' && !isArticle(insight)).map(({ insight, stage, unread }) => ({
    icon: steps.find((step) => step.id === insight.id)?.icon ?? { kind: 'worker', id: 'aa' },
    finderName: 'Automation Architect',
    rec: { id: insight.id, kind: 'new', title: insight.title, basis: Math.round(insight.perMonth), url: `/discover/improve/${insight.id}` } as unknown as Rec,
    subject: `Workflow recommendation: ${insight.title}`,
    link: { label: 'View recommendation', icon: 'Route' },
    gain: `+${(steps.find((step) => step.id === insight.id)?.fte ?? 0).toFixed(1)} FTE`,
    key: `aa:${insight.id}`,
    finder: 'aa',
    title: insight.title,
    why: insight.short,
    digit: insight.worker,
    avatar: insight.worker === 'Hardware Handler' ? 'hh' : 'sh',
    impact: `${range(fteOf(insight), 1)} FTE`,
    impactSub: `${Math.round(insight.perMonth).toLocaleString('en-US')} tickets a month`,
    found: dateLabel(foundAt(insight)),
    foundMs: foundAt(insight),
    stage: stage === 'dismissed' ? 'dismissed' : stage === 'open' ? 'open' : 'approved',
    unread,
    href: `/discover/improve/${insight.id}`,
    onDismiss: () => dismiss(insight.id),
    onRestore: () => restore(insight.id),
  }));
  const kcRows: Row[] = kcRecs().slice(0, KC_IN_LIST).map((rec) => {
    const key = `kc:${rec.id}`;
    const date = kcDate(rec.updated);
    return {
      key,
      icon: { kind: 'dew', name: 'Article' },
      finderName: 'Knowledge Curator',
      rec,
      subject: `Knowledge Content Recommendation: ${rec.title.replace(/^Update “|”$/g, '')}`,
      link: { label: 'View article', icon: 'Article' },
      gain: `${rec.basis} requests`,
      finder: 'kc',
      title: rec.title,
      why: rec.what,
      digit: 'Knowledge Curator',
      avatar: 'kc',
      impact: `${rec.basis} requests`,
      impactSub: KC_KIND[rec.kind],
      found: date.label,
      foundMs: date.ms,
      stage: marks.dismissed.includes(key) ? 'dismissed' : 'open',
      unread: false,
      href: '/discover/agents/curator/improve',
      onDismiss: () => dismissMark(key),
      onRestore: () => restoreMark(key),
    };
  });

  const everyRow = [...aaRows, ...kcRows];
  const forWho = everyRow.filter((row) => who === 'all' || row.finder === who);
  const needle = query.trim().toLowerCase();
  const matching = needle ? forWho.filter((row) => `${row.title} ${row.why} ${row.digit}`.toLowerCase().includes(needle)) : forWho;
  // New first, then the newest found: one order that reads the same for both workers, whatever unit their impact is in.
  const ordered = [...matching].sort((a, b) => Number(b.unread) - Number(a.unread) || b.foundMs - a.foundMs);
  const isTodo = (row: Row) => marks.todo.includes(row.key) && row.stage !== 'dismissed';
  const inTab: Record<Exclude<Tab, 'history'>, Row[]> = {
    open: ordered.filter((row) => row.stage === 'open'),
    todo: ordered.filter(isTodo),
    approved: ordered.filter((row) => row.stage === 'approved'),
    dismissed: ordered.filter((row) => row.stage === 'dismissed'),
  };
  const counts: Record<Tab, number | null> = { open: inTab.open.length, todo: inTab.todo.length, approved: inTab.approved.length, dismissed: inTab.dismissed.length, history: null };
  const shown = tab === 'history' ? [] : inTab[tab];
  const openCount = everyRow.filter((row) => row.stage === 'open').length;

  return (
    <div className="dsc-home dsc-studio-home dsc-im-page dsc-prd-page dsc-im4 wfi-page iv2">
      <header className="dsc-prd-hero">
        <div>
          <h1>Improve</h1>
          <p className="dsc-in-muted">What your Digital Workers found in your tickets.</p>
        </div>
      </header>

      {banner}

      <StudioMetrics review={openCount} />

      <div className="iv2-bar">
        <div className="iv2-tabs">
        <Tabs
          label="Status"
          value={tab}
          onChange={(id) => setTab(id as Tab)}
          items={TABS.map((id) => ({ id, label: LABEL[id], badge: counts[id] === null ? null : { label: String(counts[id]) } }))}
        />
        </div>
        <div className="iv2-tools">
          {searching || query ? (
            <Search className="iv2-search" aria-label="Search insights" placeholder="Search insights" value={query} onValueChange={setQuery} autoFocus onBlur={() => { if (!query.trim()) setSearching(false); }} />
          ) : (
            <button type="button" className="iv2-search-btn" aria-label="Search insights" title="Search insights" onClick={() => setSearching(true)}>
              <Icon name="Search" size="sm" color="currentColor" />
            </button>
          )}
          <label className="iv2-filter">
            <span>Filter by</span>
            <DewSelect className="iv2-filter-select" label="Filter by" value={who} onChange={(id) => setWho(id as Finder)} options={FINDERS.map((f) => ({ value: f.id, label: f.id === 'all' ? 'All' : f.label }))} />
          </label>
        </div>
      </div>

      {tab === 'history' ? (
        <History all={items} />
      ) : shown.length ? (
        // The cards from Automation Architect's own Recommendations page: icon tile, title, one line of why, the action and what it gives back.
        // Each also carries a star for To do and Dismiss, so the list can be worked through without opening every card.
        <div className="o9">
          <ul className="o9-ideas iv2-cards" aria-label={`${LABEL[tab]} insights`}>
            {shown.map((row) => {
              const todo = marks.todo.includes(row.key);
              const assigned = marks.assigned[row.key];
              return (
                <li key={row.key} className={`iv2-card is-${row.stage}`}>
                  <div className="iv2-card-top">
                    <StepMark icon={row.icon} />
                    {row.stage === 'approved' ? <Pill stage="drafted" /> : null}
                    {row.stage === 'dismissed' ? null : (
                      <span className="iv2-icons">
                        {assigned ? (
                          <span className="iv2-icon is-on" role="img" title={`${ticketId(assigned.ticket)} is with ${assigned.agent}`} aria-label={`Assigned: ${ticketId(assigned.ticket)} is with ${assigned.agent}`}><img src={assignedIcon} alt="" width={16} height={16} /></span>
                        ) : (
                          <button type="button" className="iv2-icon iv2-hover" aria-label={`Assign to someone: ${row.title}`} title="Assign to someone" onClick={() => setAssigning(row)}><img src={assignIcon} alt="" width={16} height={16} /></button>
                        )}
                        <button type="button" className={`iv2-icon iv2-star${todo ? ' is-on' : ' iv2-hover'}`} aria-pressed={todo} aria-label={`${todo ? 'Remove from' : 'Mark as'} To do: ${row.title}`} title={todo ? 'Remove from To do' : 'Mark as To do'} onClick={() => toggleTodo(row.key)}>
                          <Icon name={todo ? 'FavouriteStarFill' : 'FavouriteStar'} size="sm" color="currentColor" />
                        </button>
                      </span>
                    )}
                  </div>
                  <b className="o9-idea-t"><Link to={row.href}>{row.title}</Link></b>
                  <p className="o9-idea-w" title={row.why}>{row.why}</p>
                  <p className="iv2-meta" title={row.finder === 'aa' ? `Found by ${row.finderName} for ${row.digit}` : `Found by ${row.finderName}`}>
                    {/* In words, not marks: which Digit the fix is for, and when it was found. */}
                    <span>{row.finder === 'aa' ? `For ${row.digit}` : 'For your knowledge base'}</span>
                    <span aria-hidden="true">·</span><span className="num">{row.found}</span>
                  </p>
                  <div className="o9-idea-f">
                    <span className="iv2-card-act">
                      {row.stage === 'dismissed' ? (
                        <TextButton variant="secondary" size="mini" type="button" onClick={row.onRestore}>Restore</TextButton>
                      ) : (
                        <>
                          <TextButton variant="secondary" size="mini" type="button" onClick={() => navigate(row.href)} aria-label={`${row.stage === 'approved' ? 'Open' : 'Review fix'}: ${row.title}`}>{row.stage === 'approved' ? 'Open' : 'Review fix'}</TextButton>
                          {row.stage === 'open' ? <span className="iv2-hover"><TextButton variant="link" size="mini" type="button" onClick={row.onDismiss} aria-label={`Dismiss ${row.title}`}>Dismiss</TextButton></span> : null}
                        </>
                      )}
                    </span>
                    <span className={row.finder === 'aa' ? 'o9-gain num' : 'o9-note num'}>{row.gain}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="iv2-empty">
          <b>{needle ? `No insights match “${query.trim()}”` : EMPTY[tab].title}</b>
          <p>{needle ? 'Try another word, or clear the search.' : EMPTY[tab].text}</p>
        </div>
      )}

      {assigning ? (
        <AssignSlider
          rec={assigning.rec}
          subject={assigning.subject}
          link={assigning.link}
          note={assigning.finder === 'aa' ? 'Hey, can you take a look at this workflow suggested by AI?' : undefined}
          onClose={() => setAssigning(null)}
          onAssigned={(info) => { assignMark(assigning.key, { ...info, ticket: FIRST_TICKET + Object.keys(marks.assigned).length }); setAssigning(null); }}
        />
      ) : null}

      <p className="wfi-foot">Estimates: tickets × handling time. Knowledge Curator counts the employee requests behind each recommendation.</p>

      {createPortal(
        <button
          type="button"
          className="wfi-reset"
          onClick={() => { resetDemo(); resetMarks(); }}
          // The demo's own Reset, styled exactly as on V1 (a prototype control, not part of the product).
          style={{ position: 'fixed', right: 16, bottom: 68, zIndex: 2147483000, display: 'inline-flex', alignItems: 'center', gap: 6, height: 36, padding: '0 14px', border: 0, borderRadius: 99, font: '600 13px/1 system-ui, sans-serif', background: '#111827', color: '#fff', boxShadow: '0 4px 16px rgb(0 0 0 / 0.3)', cursor: 'pointer' }}
        >
          Reset
        </button>,
        document.body,
      )}
    </div>
  );
}
