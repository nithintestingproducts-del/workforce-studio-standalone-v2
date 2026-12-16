/* The AI Assistant search: a full-screen sheet over the app. Results come in as you type, grouped into tabs. When enough tickets
   match, an AI Overview computed from them leads the page. A follow-up typed under it opens a chat with the overview as its first
   answer and the follow-up streaming in after it, on the chat page (/discover/ask/:chatId). */
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Icon, IconButton, Tag, TextButton } from '@freshworks/dew-components';
import studioMark from '../../../assets/discover/studio-mark.svg';
import { Markdown } from '../overview-ai/ask/Blocks';
import { createChat } from '../ask-chat/chats';
import { useReducedMotion } from '../../onboarding/motion';
import SmoothChart from './SmoothChart';
import { SEARCH_STARTERS, overviewReply, raisedAgo, search, type Overview, type SearchResult } from './searchEngine';
import type { SearchTicket, TicketStatus } from './searchData';
import '../overview-ai/ask/ask.css';
import './search.css';

type TabId = 'all' | 'tickets' | 'workflows' | 'agents' | 'topics' | 'insights';

const STATUS_TAG: Record<TicketStatus, 'red' | 'yellow' | 'green' | 'gray'> = { Open: 'red', 'In progress': 'red', Pending: 'yellow', Resolved: 'green', Closed: 'gray' };
const initials = (name: string) => name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
const fmt = (n: number) => n.toLocaleString('en-US');

/** Waits for typing to pause before searching, so the overview is not recomputed on every key. */
function useSettled(value: string, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return settled;
}

const Sparkle = ({ size = 20 }: { size?: number }) => (
  <svg className="srch-sparkle" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d="M12 2.5c.5 4.9 4.6 9 9.5 9.5-4.9.5-9 4.6-9.5 9.5-.5-4.9-4.6-9-9.5-9.5 4.9-.5 9-4.6 9.5-9.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

/* ---------- AI Overview ---------- */

function OverviewCard({ overview, onFollowUp, onContinue }: { overview: Overview; onFollowUp: (q: string) => void; onContinue: () => void }) {
  const reduced = !!useReducedMotion();
  /* A short beat while it "computes", so a new overview reads as a new answer. */
  const [ready, setReady] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    const t = window.setTimeout(() => setReady(true), 420);
    return () => window.clearTimeout(t);
  }, [reduced]);
  const [value, setValue] = useState('');
  const submit = (e: FormEvent) => { e.preventDefault(); const q = value.trim(); if (q) onFollowUp(q); };
  const q = overview.parsed.raw.trim();

  return (
    <section className="srch-ai" aria-labelledby="srch-ai-h" aria-busy={!ready}>
      <header className="srch-ai-head">
        <span className="srch-ai-mark"><img src={studioMark} alt="" width={20} height={20} /></span>
        <h2 id="srch-ai-h">AI Overview</h2>
        <small>Computed from your data</small>
      </header>
      {!ready ? (
        <div className="ask-building" aria-hidden="true"><span /><span /><span /></div>
      ) : (
        <div className="srch-ai-body">
          <div className="srch-ai-text"><Markdown src={overview.md} /></div>
          <section className="srch-chart" aria-label={overview.title}>
            <header><h3>{overview.title}</h3><small>Computed from your data</small></header>
            <SmoothChart labels={overview.stats.labels} values={overview.stats.perDay} label={overview.title} />
          </section>
          <p className="srch-basis">{overview.basis}</p>
        </div>
      )}
      <form className="srch-follow" onSubmit={submit}>
        <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={`Ask a follow-up about “${q}”...`} aria-label={`Ask a follow-up about ${q}`} />
        <button type="submit" aria-label="Ask" disabled={!value.trim()}><Icon name="Send" size="sm" /></button>
      </form>
      <p className="srch-hint">
        Press Enter to ask, or{' '}
        <button type="button" className="srch-link" onClick={onContinue}>continue in Freddy AI <span aria-hidden="true">→</span></button>
      </p>
    </section>
  );
}

/* ---------- Result rows ---------- */

function TicketItem({ t }: { t: SearchTicket }) {
  return (
    <li className="srch-row">
      <Avatar size="sm" name={t.agent} initials={initials(t.agent)} initialsLength={2} colorVariant="info" />
      <div className="srch-row-main">
        <p className="srch-row-title">{t.topic} ticket <span>#{t.id}</span></p>
        <p className="srch-row-sub">Raised {raisedAgo(t.hoursAgo)} · {t.priority} priority{t.escalated ? ' · Escalated' : ''}</p>
        <p className="srch-row-subject">{t.subject}</p>
      </div>
      <dl className="srch-meta">
        <dt>Agent</dt><dd>{t.agent}</dd>
        <dt>Status</dt><dd><Tag variant={STATUS_TAG[t.status]}>{t.status}</Tag></dd>
        <dt>Topic</dt><dd>{t.topic}</dd>
      </dl>
    </li>
  );
}

function Group({ icon, title, count, more, children }: { icon: ReactNode; title: string; count: number; more?: { label: string; onClick: () => void }; children: ReactNode }) {
  return (
    <section className="srch-group" aria-label={title}>
      <header className="srch-group-head">
        <span className="srch-group-ico" aria-hidden="true">{icon}</span>
        <h2>{title}</h2>
        <span className="srch-count">{fmt(count)}</span>
        {more && <button type="button" className="srch-link srch-more" onClick={more.onClick}>{more.label}</button>}
      </header>
      <ul className="srch-list">{children}</ul>
    </section>
  );
}

const TicketGlyph = <Icon name="Tickets" size="sm" />;
const FlowGlyph = <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="3" width="5" height="4" rx="1" /><rect x="12.5" y="13" width="5" height="4" rx="1" /><path d="M5 7v3.5a2 2 0 0 0 2 2h8V13" /></svg>;
const PeopleGlyph = <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="8" cy="7" r="3" /><path d="M2.5 16.5a5.5 5.5 0 0 1 11 0M13.5 4.2a3 3 0 0 1 0 5.6M15.5 12.4a5.4 5.4 0 0 1 2 4.1" /></svg>;
const TopicGlyph = <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M3 3h6.5L17 10.5 10.5 17 3 9.5V3Z" /><circle cx="6.5" cy="6.5" r="1.2" /></svg>;
const InsightGlyph = <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 15l4-5 3 3 6-8" /><path d="M12 5h4v4" /></svg>;

const PAGE = 20;

/* ---------- The sheet ---------- */

export default function SearchOverlay({ initial, onClose }: { initial: string; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initial);
  const settled = useSettled(query, 250);
  const result: SearchResult = useMemo(() => search(settled), [settled]);
  const [tab, setTab] = useState<TabId>('all');
  const [shown, setShown] = useState(PAGE);
  const input = useRef<HTMLInputElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => { input.current?.focus(); }, []);
  /* A new search starts on All results, at the top. */
  useEffect(() => { setTab('all'); setShown(PAGE); sheet.current?.querySelector('.srch-body')?.scrollTo(0, 0); }, [settled]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
    /* Keep Tab inside the sheet. */
    if (e.key === 'Tab' && sheet.current) {
      const items = [...sheet.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])')];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  };

  const openChat = (pending?: string) => {
    const o = result.overview;
    const id = createChat(o ? { turns: [{ question: result.query.trim(), reply: overviewReply(o) }], pending } : { pending: pending ?? result.query.trim() });
    onClose();
    navigate(`/discover/analyse?chat=${id}`, { state: { showChats: true } });
  };
  const searchFor = (q: string) => { setQuery(q); input.current?.focus(); };

  const counts: Record<TabId, number> = {
    all: result.tickets.length + result.workflows.length + result.agents.length + result.topics.length + result.insights.length,
    tickets: result.tickets.length, workflows: result.workflows.length, agents: result.agents.length, topics: result.topics.length, insights: result.insights.length,
  };
  const TABS: { id: TabId; label: string }[] = [
    { id: 'all', label: 'All results' }, { id: 'tickets', label: 'Tickets' }, { id: 'workflows', label: 'Workflows' },
    { id: 'agents', label: 'Agents' }, { id: 'topics', label: 'Topics' }, { id: 'insights', label: 'Insights' },
  ];
  const tabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const live = TABS.filter((t) => t.id === 'all' || counts[t.id] > 0);
    const at = live.findIndex((t) => t.id === TABS[index]!.id);
    const next = e.key === 'ArrowRight' ? (at + 1) % live.length : e.key === 'ArrowLeft' ? (at - 1 + live.length) % live.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(live[next]!.id);
    e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-tab="${live[next]!.id}"]`)?.focus();
  };

  const has = settled.trim().length > 0;
  const pending = query !== settled;
  const all = tab === 'all';
  const tickets = all ? result.tickets.slice(0, 5) : result.tickets.slice(0, shown);

  return (
    <div className="srch" role="dialog" aria-modal="true" aria-label="AI Assistant search" ref={sheet} onKeyDown={onKeyDown}>
      <header className="srch-top">
        <h1>AI Assistant</h1>
        <form className="srch-field" role="search" onSubmit={(e) => { e.preventDefault(); setQuery((q) => q.trim()); }}>
          <span className="srch-badge"><Sparkle size={16} /></span>
          <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tickets, workflows and agents, or ask a question..." aria-label="Search or ask" />
          <span className="srch-field-tools">
            {query && <IconButton iconName="CrossMedium" size="mini" withBackground={false} aria-label="Clear search" onClick={() => searchFor('')} />}
            <kbd className="srch-enter" aria-hidden="true">Enter ↵</kbd>
          </span>
        </form>
        <span />
      </header>

      <div className="srch-body">
        <div className="srch-col" aria-busy={pending}>
          <div className="srch-tabsrow">
            {has ? (
              <div className="srch-tabs" role="tablist" aria-label="Result types">
                {TABS.map((t, i) => {
                  const off = t.id !== 'all' && counts[t.id] === 0;
                  return (
                    <button key={t.id} type="button" role="tab" data-tab={t.id} className="srch-tab" aria-selected={tab === t.id} disabled={off}
                      tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)} onKeyDown={(e) => tabKey(e, i)}>
                      {t.label} <em>{fmt(counts[t.id])}</em>
                    </button>
                  );
                })}
              </div>
            ) : <p className="srch-try">Try one of these</p>}
            <span className="srch-close">
              <kbd>Esc</kbd>
              <IconButton iconName="CrossMedium" size="mini" withBackground={false} aria-label="Close search" onClick={onClose} />
            </span>
          </div>

          {!has && (
            <div className="srch-starters">
              {SEARCH_STARTERS.map((s) => <TextButton key={s} variant="secondary" size="mini" onClick={() => searchFor(s)}>{s}</TextButton>)}
            </div>
          )}

          {has && counts.all === 0 && (
            <div className="srch-empty">
              <p><b>No results for “{settled.trim()}”</b></p>
              <p>Try a topic, an agent or a ticket number, or ask the AI Assistant instead.</p>
              <TextButton variant="secondary" size="mini" suffixIcon="ArrowRight" onClick={() => openChat()}>Ask the AI Assistant</TextButton>
            </div>
          )}

          {has && all && result.overview && (
            <OverviewCard key={settled} overview={result.overview} onFollowUp={(q) => openChat(q)} onContinue={() => openChat()} />
          )}

          {has && (all || tab === 'tickets') && result.tickets.length > 0 && (
            <Group icon={TicketGlyph} title={result.ticketsTitle} count={result.tickets.length}
              more={all && result.tickets.length > 5 ? { label: `Show all ${fmt(result.tickets.length)}`, onClick: () => setTab('tickets') } : undefined}>
              {tickets.map((t) => <TicketItem key={t.id} t={t} />)}
              {!all && shown < result.tickets.length && (
                <li className="srch-row-more"><TextButton variant="secondary" size="mini" onClick={() => setShown((s) => s + PAGE)}>Show {Math.min(PAGE, result.tickets.length - shown)} more</TextButton></li>
              )}
            </Group>
          )}

          {has && (all || tab === 'workflows') && result.workflows.length > 0 && (
            <Group icon={FlowGlyph} title="Workflows" count={result.workflows.length}>
              {result.workflows.map((w) => (
                <li key={w.id} className="srch-row is-simple">
                  <span className="srch-row-ico" aria-hidden="true">{FlowGlyph}</span>
                  <div className="srch-row-main"><p className="srch-row-title">{w.name}</p><p className="srch-row-sub">{w.detail}</p></div>
                  <Tag variant="normal">{w.topic}</Tag>
                </li>
              ))}
            </Group>
          )}

          {has && (all || tab === 'agents') && result.agents.length > 0 && (
            <Group icon={PeopleGlyph} title="Agents" count={result.agents.length}>
              {result.agents.map((a) => (
                <li key={a.name} className="srch-row is-simple">
                  <Avatar size="sm" name={a.name} initials={initials(a.name)} initialsLength={2} colorVariant="info" />
                  <div className="srch-row-main"><p className="srch-row-title">{a.name}</p><p className="srch-row-sub">{fmt(a.tickets)} tickets in the last 30 days · {fmt(a.open)} open</p></div>
                </li>
              ))}
            </Group>
          )}

          {has && (all || tab === 'topics') && result.topics.length > 0 && (
            <Group icon={TopicGlyph} title="Topics" count={result.topics.length}>
              {result.topics.map((t) => (
                <li key={t.topic} className="srch-row is-simple">
                  <span className="srch-row-ico" aria-hidden="true">{TopicGlyph}</span>
                  <div className="srch-row-main">
                    <p className="srch-row-title">{t.topic}</p>
                    <p className="srch-row-sub">{fmt(t.tickets)} tickets in the last 30 days{t.change === null ? '' : ` · ${t.change >= 0 ? 'up' : 'down'} ${fmt(Math.abs(t.change))}% on last period`}</p>
                  </div>
                </li>
              ))}
            </Group>
          )}

          {has && (all || tab === 'insights') && result.insights.length > 0 && (
            <Group icon={InsightGlyph} title="Insights" count={result.insights.length}>
              {result.insights.map((i) => (
                <li key={i.id} className="srch-row is-simple">
                  <span className={`srch-row-ico is-${i.tone}`} aria-hidden="true">{InsightGlyph}</span>
                  <div className="srch-row-main"><p className="srch-row-title">{i.title}</p><p className="srch-row-sub">{i.detail}</p></div>
                </li>
              ))}
            </Group>
          )}
        </div>
      </div>
    </div>
  );
}
