import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Conversation, { Composer, type SavedTurn } from './ask/Conversation';
import { createChat, saveTurns, useChats } from '../ask-chat/chats';
import { motion } from 'motion/react';
import { ChatsPanel, ConversationsToggle } from '../ask-chat/ChatsSheet';
import { EASE_OUT, useReducedMotion } from '../../onboarding/motion';
import { chatAnswer } from '../search/searchEngine';
import { DW_METRICS, HUMAN_METRICS, SUMMARY, UPDATED, VIEWER, type Attention, type Metric } from './data';
import MyDashboard, { DashboardCopilot } from './dashboard/MyDashboard';
import { BlockToolsContext, type BlockTools } from './ask/blockContext';
import { addWidget, hasWidget } from './dashboard/store';
import { DragHandle, usePersistedOrder, useReorder } from './dashboard/reorder';
import { METAS, opportunity, recordOf } from '../../../prototype/routes/discover/improve/insights/prd';
import { readRecents, recentMeta, SHOWN } from './recents';
import './overview-live.css';
import './dashboard/dashboard.css';
import './ask/ask.css';

/** A quiet trend line with a soft fill under it and an end dot. It spans the card and is only a hint, so it stays grey-blue. */
export function Sparkline({ points, label }: { points: number[]; label: string }) {
  const W = 96;
  const H = 32;
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = hi - lo || 1;
  const x = (i: number) => 3 + (i / (points.length - 1)) * (W - 9);
  const y = (n: number) => 4 + (1 - (n - lo) / span) * (H - 9);
  const d = points.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(' ');
  return (
    <svg className="ovl-spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <path d={`${d} L${x(points.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`} className="ovl-area" />
      <path d={d} className="ovl-line" vectorEffect="non-scaling-stroke" />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1]!)} r="2.5" className="ovl-dot" />
    </svg>
  );
}

function MetricCard({ metric, group }: { metric: Metric; group: string }) {
  const verdict = metric.good == null ? '' : metric.good ? ' is-good' : ' is-bad';
  return (
    <li className="ovl-metric" data-pick={`${group} · ${metric.label}`}>
      <Link to="/discover/monitor" className="ovl-metric-link" aria-label={`${metric.label}, ${metric.value}${metric.delta ? `, ${metric.delta}` : ''}. Open Monitor`}>
        <small>{metric.label}</small>
        <strong>{metric.value}{metric.unit ? <span className="ovl-unit"> {metric.unit}</span> : null}</strong>
        {metric.delta ? <em className={`ovl-delta${verdict}`}><span aria-hidden="true">{metric.up ? '↗' : '↘'}</span> {metric.delta}</em> : null}
        {metric.points ? <Sparkline points={metric.points} label={`${metric.label}, the last 14 days`} /> : null}
      </Link>
    </li>
  );
}

const ICON = {
  clock: <path d="M10 5.5V10l3 1.8M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z" />,
  bolt: <path d="M11 3 5 11h4l-1 6 6-8h-4l1-6Z" />,
  doc: <path d="M5.5 3h6L15 6.5V17H5.5V3ZM11.5 3v3.5H15M8 10.5h4.5M8 13.5h4.5" />,
  user: <path d="M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4.5 16.5a5.5 5.5 0 0 1 11 0" />,
};

/** One row of Needs attention. A row with `ask` opens Concierge on the tickets behind it; a row with `to` opens that page. */
function AttentionRow({ item, onAsk }: { item: Attention; onAsk: (q: string) => void }) {
  const body = (
    <>
      <span className={`ovl-ico is-${item.tone}`}><svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[item.icon]}</svg></span>
      <span className="ovl-attncopy"><b>{item.title}</b></span>
      <span className={`ovl-pill is-${item.tone}`}>{item.badge}</span>
      <span className="ovl-chev" aria-hidden="true">›</span>
    </>
  );
  return (
    <li data-pick={item.title}>
      {item.ask
        ? <button type="button" className="ovl-row" onClick={() => onAsk(item.ask!)}>{body}</button>
        : <Link className="ovl-row" to={item.to ?? IMPROVE_HREF}>{body}</Link>}
    </li>
  );
}

/** One group of Needs attention. */
function AttentionList({ items, onAsk }: { items: Attention[]; onAsk: (q: string) => void }) {
  return <ul className="ovl-attn">{items.map((item) => <AttentionRow key={item.id} item={item} onAsk={onAsk} />)}</ul>;
}

const IMPROVE_HREF = '/discover/improve';

/** Proactive insights: good news and trends Concierge spotted without being asked. Each opens Monitor. */
const PROACTIVE = [
  { id: 'sla-compliance', text: 'Resolution SLA Compliance reached 90.63% in the week starting Nov 01, 2026', to: '/discover/monitor', value: '↗ +1.4 pts vs last week' },
];
const MAX_ATTENTION = 2;

/** Needs attention is the top of Improve: the highest-scoring insights still new, each opening its own insight. */
function topAttention(): Attention[] {
  return METAS
    .filter((meta) => recordOf(meta.insight.id).status === 'new')
    .sort((a, b) => b.ice - a.ice)
    .slice(0, MAX_ATTENTION)
    .map(({ insight }) => ({
      id: insight.id,
      title: insight.fix,
      detail: insight.line,
      badge: `Save ~${opportunity(insight).agentHours.toLocaleString('en-US')} hrs a month`,
      tone: 'info' as const,
      icon: 'bolt' as const,
      to: `${IMPROVE_HREF}/${insight.id}`,
    }));
}

/** Charts, tiles and tables in an answer offer "Add to My dashboard". */
const CHAT_TOOLS: BlockTools = { add: addWidget, has: hasWidget };

const SECTION_LABEL = { summary: 'Summary', attention: 'Needs attention', week: 'This week', dashboard: 'My dashboard' } as const;
type SectionId = keyof typeof SECTION_LABEL;
const SECTION_IDS: SectionId[] = ['summary', 'attention', 'week', 'dashboard'];

const fmt = (n: number) => n.toLocaleString('en-US');

export default function OverviewLive() {
  const attention = topAttention();
  /* The open conversation is in the address (?chat=<id>), so Back, reload and the search's follow-ups all land on it. */
  const [params, setParams] = useSearchParams();
  const chats = useChats();
  const chat = chats.find((c) => c.id === params.get('chat'));
  const [listOpen, setListOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const closeCopilot = useCallback(() => setCopilotOpen(false), []);
  /* Arriving from a search follow-up opens the chat history beside the answer; it stays open until the person closes it. */
  const location = useLocation();
  useEffect(() => {
    if ((location.state as { showChats?: boolean } | null)?.showChats) setListOpen(true);
  }, [location.key, location.state]);

  const openChat = useCallback((id: string | null) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (id) next.set('chat', id); else next.delete('chat');
    return next;
  }), [setParams]);
  /* Every question starts a saved conversation and opens it right here. */
  const start = (q: string) => openChat(createChat({ pending: q }));
  const chatId = chat?.id;
  const save = useCallback((turns: SavedTurn[]) => { if (chatId) saveTurns(chatId, turns); }, [chatId]);

  const [recents] = useState(() => readRecents().slice(0, SHOWN).map((r) => ({ ...r, kind: recentMeta(r.path.split('?')[0]!)?.kind })));
  const reduce = useReducedMotion();
  const [sectionOrder, moveSection] = usePersistedOrder('dsc.overview.sections.v1', SECTION_IDS);
  const sectionDrag = useReorder(moveSection);

  /* The Conversations panel is a column beside the page, so opening it pushes the page over. The page slides to its new place
     (a position-only layout animation, so it moves by transform and its text never stretches). */
  const frame = (page: ReactNode) => (
    <div className="ovl-frame">
      <ChatsPanel open={listOpen} chats={chats} current={chat?.id} onOpen={(id) => openChat(id)} onNew={() => openChat(null)} />
      <motion.div className="ovl-stage" layout={reduce ? false : 'position'} transition={{ duration: 0.26, ease: EASE_OUT }}>
        <div className="ovl-tools"><ConversationsToggle open={listOpen} onToggle={() => setListOpen((o) => !o)} /></div>
        {page}
      </motion.div>
      <DashboardCopilot open={copilotOpen} onClose={closeCopilot} />
    </div>
  );

  /* Asking turns the Overview into the conversation; Back returns to the page as it was. */
  if (chat) {
    return frame(
      <div className="ovl is-asking">
        <BlockToolsContext.Provider value={CHAT_TOOLS}>
          <Conversation key={chat.id} history={chat.turns} first={chat.pending} respond={chatAnswer} onSave={save}
          onExit={() => openChat(null)} />
        </BlockToolsContext.Provider>
      </div>,
    );
  }

  const sections: Record<SectionId, ReactNode> = {
    summary: (
      <section className="ovl-summary" aria-label="Summary" data-pick="Summary">
          <span className="ovl-summary-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 3h8L19 7.5V21H6.5V3Z" /><path d="M14.5 3v4.5H19M9.5 12h6M9.5 15.5h6M9.5 8.5H12" /></svg>
          </span>
          <div className="ovl-summary-copy">
            <p className="ovl-summary-h">{SUMMARY.lead} your Digits have created <b>{fmt(SUMMARY.hours)} hrs</b> of digital capacity, the equivalent of <b>{SUMMARY.fte} FTEs</b>.</p>
            <div className="ovl-summary-foot">
              <p className="ovl-summary-sub"><b>{fmt(SUMMARY.soloHours)} hrs</b> saved autonomously · <b>{fmt(SUMMARY.assistHours)} hrs</b> saved assisting human agents</p>
              <time className="ovl-summary-time">Updated {UPDATED}</time>
            </div>
          </div>
        </section>
    ),
    attention: (
      <section className="ovl-card" aria-labelledby="ovl-attn" data-pick="Needs attention">
          <div className="ovl-cardhead">
            <h2 id="ovl-attn">Needs attention <span className="ovl-count">{attention.length}</span></h2>
            <Link to={IMPROVE_HREF}>View all</Link>
          </div>
          <ul className="ovl-attn" aria-label="Proactive insights">
            {PROACTIVE.map((p) => (
              <li key={p.id}>
                <Link className="ovl-row" to={p.to}>
                  <span className="ovl-ico is-insight"><svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON.clock}</svg></span>
                  <span className="ovl-attncopy"><b>{p.text}</b></span>
                  <span className="ovl-pill is-info">{p.value}</span>
                  <span className="ovl-chev" aria-hidden="true">›</span>
                </Link>
              </li>
            ))}
          </ul>
          <AttentionList items={attention} onAsk={start} />
        </section>
    ),
    week: (
      <section className="ovl-week" aria-labelledby="ovl-week">
          <div data-pick="This week by Digital Workers">
            <div className="ovl-cardhead"><h2 id="ovl-week">This week by Digit Workers <small>vs the 7 days before</small></h2><Link to="/discover/monitor/live">Monitor live →</Link></div>
            <ul className="ovl-metrics">{DW_METRICS.map((m) => <MetricCard key={m.id} metric={m} group="Digital Workers" />)}</ul>
          </div>
          <div data-pick="This week by Humans">
            <div className="ovl-cardhead"><h2 id="ovl-week-humans">This week by Humans <small>vs the 7 days before</small></h2></div>
            <ul className="ovl-metrics" aria-labelledby="ovl-week-humans">{HUMAN_METRICS.map((m) => <MetricCard key={m.id} metric={m} group="Humans" />)}</ul>
          </div>
        </section>
    ),
    dashboard: <MyDashboard onAdd={() => setCopilotOpen(true)} />,
  };

  return frame(
    <div className="ovl">
      <header className="ovl-hero">
        <h1>{VIEWER.greeting}, {VIEWER.name}.</h1>
        {recents.length ? (
          <nav className="ovl-status" aria-label="Recently visited pages">
            <span className="ovl-status-label">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 5.5V10l3 1.8M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z" /></svg>
              Recently visited
            </span>
            {recents.map((r) => <Link key={r.label} to={r.path}>{r.label}{r.kind ? <span className="ovl-status-kind">{r.kind}</span> : null}</Link>)}
          </nav>
        ) : null}
      </header>

      <Composer variant="hero" onSend={start} placeholder="Ask anything about your tickets, SLA, CSAT or the Digits..." />

      {sectionOrder.map((id, i) => (
        <div key={id} className="ovl-sort" {...sectionDrag.item(i)}>
          <DragHandle {...sectionDrag.handle(i, SECTION_LABEL[id as SectionId])} />
          {sections[id as SectionId]}
        </div>
      ))}

    </div>
  );
}
