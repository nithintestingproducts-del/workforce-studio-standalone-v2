import { useState } from 'react';
import { Icon, IconButton, type IconName, Search, SliderPanel, Tag, TextButton, useToast } from '@freshworks/dew-components';
import { Tabs } from '../../../../../components/ui/Tabs';
import { Tip } from '../../../../../components/ui/Tip';
import { ViewSwitch } from '../../../../../components/ui/ViewSwitch';
import assignedIcon from '../../../../../assets/kc/assigned.svg';
import { AssignSlider, FIRST_TICKET, TicketSlider, ticketId, type Assigned } from './KcAssign';
import { KcConflictSlider } from './KcConflictSlider';
import { SourceIcon } from './KcSourceIcon';
import { KcBootstrap } from './KcBootstrap';
import { useKbState } from './kbState';
import { KcEditContent } from './KcEditContent';
import { isExternalEdit } from './kcExternal';
import { REC_LABEL, REC_TABS, ctaFor, kcRecs, type Rec, type RecKind } from './kcRecs';
import type { ReactNode } from 'react';
import './kc-recs.css';

const VARIANT: Record<RecKind, 'blue' | 'green' | 'yellow' | 'gray'> = { new: 'green', edit: 'blue', conflict: 'yellow', duplicate: 'gray' };

/** The progress ring: how many of the curated insights you have acted on. */
function Ring({ done, total }: { done: number; total: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span className="kr-ring" role="img" aria-label={`${done} of ${total} acted on`}>
      <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
        <circle cx="24" cy="24" r={r} className="kr-ring-track" />
        <circle cx="24" cy="24" r={r} className="kr-ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - (total ? done / total : 0))} />
      </svg>
      <b className="num">{done}/{total}</b>
    </span>
  );
}

export type Actions = { onAct: (rec: Rec) => void; onWhy: (rec: Rec) => void; onAssign: (rec: Rec) => void; onTicket: (rec: Rec) => void; onDismiss?: (rec: Rec) => void; assigned: Record<string, Assigned> };

/**
 * The card, built like Automation Architect's: where it lives and what kind it is on top, the insight, what it rests on in one line
 * ("Based on 76 requests | Found 21 Nov"), a hairline, then Review. Review turns blue when the card is hovered, and the hand-on
 * (assign) button shows beside it.  Reasoning stays beside it.
 */
export function RecCard({ rec, onAct, onWhy, onAssign, onTicket, onDismiss, assigned }: { rec: Rec } & Actions) {
  const [hot, setHot] = useState(false);
  const review = () => (isExternalEdit(rec) ? onAct(rec) : onWhy(rec));
  return (
    <li className="kr-card" onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)} onFocus={() => setHot(true)} onBlur={() => setHot(false)}>
      <div className="kr-card-top">
        <SourceIcon source={rec.source} />
        <span className={`kr-tag is-${rec.kind}`}>{REC_LABEL[rec.kind]}</span>
      </div>
      <h4 className="kr-card-t">{rec.title}</h4>
      <p className="kr-card-m">
        <span className="kr-basis">Based on <button type="button" className="kr-req" onClick={review}>{rec.basis} requests</button></span>
        <i className="kr-pipe" aria-hidden="true" />
        <span>{rec.updated}</span>
      </p>
      <RecButtons rec={rec} hot={hot} review={review} {...{ onWhy, onAssign, onTicket, onDismiss, assigned }} />
    </li>
  );
}

/** Review, the hover actions and assign: the same on a card and on a row. */
function RecButtons({ rec, hot, review, onWhy, onAssign, onTicket, onDismiss, assigned, row = false }: { rec: Rec; hot: boolean; review: () => void; /** On a row the order is Dismiss, Assign, Reasoning, then Review last, so the primary action is the rightmost. */ row?: boolean } & Pick<Actions, 'onWhy' | 'onAssign' | 'onTicket' | 'onDismiss' | 'assigned'>) {
  const mine = assigned[rec.id];
  if (row) {
    return (
      <div className="kr-card-a">
        {onDismiss ? <Tip label="Dismiss"><IconButton className="kr-dismiss kr-hov" iconName="CrossLarge" size="mini" withBackground type="button" aria-label={`Dismiss: ${rec.title}`} onClick={() => onDismiss(rec)} /></Tip> : null}
        {onDismiss ? <i className="kr-div kr-hov" aria-hidden="true" /> : null}
        {mine ? (
          <Tip label={`${ticketId(mine.ticket)} is with ${mine.agent}`}><button type="button" className="kr-assign is-done" aria-label={`${ticketId(mine.ticket)} is with ${mine.agent}. Open the ticket`} onClick={() => onTicket(rec)}><img src={assignedIcon} alt="" width={16} height={16} /></button></Tip>
        ) : (
          <Tip label="Assign to someone"><IconButton className="kr-assign-btn" iconName="ContactAddOnboarding" size="mini" withBackground type="button" aria-label={`Assign “${rec.title}” to someone`} onClick={() => onAssign(rec)} /></Tip>
        )}
        <Tip label="Reasoning"><IconButton className="kr-reason kr-hov" iconName="CircleInfo" size="mini" withBackground type="button" aria-label={`Reasoning: ${rec.title}`} onClick={() => onWhy(rec)} /></Tip>
        <TextButton variant={hot ? 'primary' : 'secondary'} size="mini" suffixIcon="ArrowRight" type="button" aria-label={`Review: ${rec.title}`} onClick={review}>Review</TextButton>
      </div>
    );
  }
  return (
    <div className="kr-card-a">
        <span className="kr-card-b">
          <TextButton variant={hot ? 'primary' : 'secondary'} size="mini" suffixIcon="ArrowRight" type="button" aria-label={`Review: ${rec.title}`} onClick={review}>Review</TextButton>
          {/* At rest only Review shows. Hover or focus reveals Reasoning (an info icon), a pipe and dismiss. */}
          <span className="kr-more">
            <Tip label="Reasoning"><IconButton className="kr-reason" iconName="CircleInfo" size="mini" withBackground type="button" aria-label={`Reasoning: ${rec.title}`} onClick={() => onWhy(rec)} /></Tip>
            {onDismiss ? (<><i className="kr-div" aria-hidden="true" /><Tip label="Dismiss"><IconButton className="kr-dismiss" iconName="CrossLarge" size="mini" withBackground type="button" aria-label={`Dismiss: ${rec.title}`} onClick={() => onDismiss(rec)} /></Tip></>) : null}
          </span>
        </span>
        {mine ? (
          <span className="kr-asg">
            <button type="button" className="kr-assign is-done" aria-label={`${ticketId(mine.ticket)} is with ${mine.agent}. Open the ticket`} onClick={() => onTicket(rec)}><img src={assignedIcon} alt="" width={16} height={16} /></button>
            <span className="kr-asg-pop" role="tooltip">
              <Tag variant="gray">Ticket created</Tag>
              <button type="button" onClick={() => onTicket(rec)}><b>{ticketId(mine.ticket)}</b> {mine.subject}<Icon name="ArrowSlantUp" size="sm" color="currentColor" /></button>
              <small>With {mine.agent} · {mine.workspace}</small>
            </span>
          </span>
        ) : (
          <Tip label="Assign to someone"><IconButton className="kr-assign-btn" iconName="ContactAddOnboarding" size="mini" withBackground type="button" aria-label={`Assign “${rec.title}” to someone`} onClick={() => onAssign(rec)} /></Tip>
        )}
      </div>
  );
}

/** The same insight as a row: the source, the headline and what it rests on, its kind, then the same buttons. */
export function RecRow({ rec, onAct, onWhy, onAssign, onTicket, onDismiss, assigned }: { rec: Rec } & Actions) {
  const [hot, setHot] = useState(false);
  const review = () => (isExternalEdit(rec) ? onAct(rec) : onWhy(rec));
  return (
    <li className="kr-row" onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)} onFocus={() => setHot(true)} onBlur={() => setHot(false)}>
      <SourceIcon source={rec.source} />
      <div className="kr-row-main">
        <h4 className="kr-card-t">{rec.title}</h4>
        <p className="kr-card-m">
          <span className="kr-basis">Based on <button type="button" className="kr-req" onClick={review}>{rec.basis} requests</button></span>
          <i className="kr-pipe" aria-hidden="true" />
          <span>{rec.updated}</span>
        </p>
      </div>
      <span className="kr-row-end">
        <span className={`kr-tag is-${rec.kind}`}>{REC_LABEL[rec.kind]}</span>
        <RecButtons row rec={rec} hot={hot} review={review} {...{ onWhy, onAssign, onTicket, onDismiss, assigned }} />
      </span>
    </li>
  );
}

/** “Add the macOS driver path. Agents kept writing it into tickets.” → what, and why. */
const reason = (line: string) => { const at = line.indexOf('. '); return at < 0 ? { text: line.replace(/\.$/, ''), why: '' } : { text: line.slice(0, at), why: line.slice(at + 2) }; };
const ADDING = /^(add|explain|name|include)\b/i;
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** One sentence of outcome for an edit, from its own changes: what comes out, what goes in, and one example of what is new. */
function editOutcome(rec: Rec): string {
  const added = rec.changes.filter((line) => ADDING.test(line)).map((line) => reason(line).text);
  const tidy = rec.changes.filter((line) => !ADDING.test(line)).map((line) => reason(line).text);
  const out = rec.removals.length;
  const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
  const example = added[0] ? added[0].replace(ADDING, '').trim() : '';
  const adds = added.length ? `${out ? 'puts' : 'adds'} ${n(added.length, 'new line', 'new lines')} in${example ? `, such as ${example}` : ''}` : '';
  const tidies = tidy.length ? `${tidy.length === 1 ? 'tidies 1 line' : `tidies ${tidy.length} lines`}${tidy[0] && !added.length ? `, for example: ${lowerFirst(tidy[0])}` : ''}` : '';
  const parts = [out ? `takes out ${n(out, 'outdated line', 'outdated lines')}` : '', adds, tidies].filter(Boolean);
  const body = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0] ?? 'makes a small change';
  return `${body.charAt(0).toUpperCase()}${body.slice(1)}.${out ? ' The rest of the article stays as it is.' : ' Nothing is taken out.'}`;
}

/**
 * One edit, in one place. It is one of two kinds: it takes lines out and puts new ones in, or it only adds. The summary says which,
 * then every change is its own card with its reason.
 */
function EditChanges({ rec }: { rec: Rec }) {
  const out = rec.removals.map((item) => ({ ...item, why: item.reason, id: 'out' as const }));
  const added = rec.changes.filter((line) => ADDING.test(line)).map((line) => ({ ...reason(line), id: 'in' as const }));
  const tidy = rec.changes.filter((line) => !ADDING.test(line)).map((line) => ({ ...reason(line), id: 'tidy' as const }));
  const replacing = out.length > 0;
  const lines = (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}`;
  const cards = [...out, ...added, ...tidy];
  const META = { out: { tag: 'Taking out' }, in: { tag: 'Adding' }, tidy: { tag: 'Tidying up' } };
  return (
    <Part icon="Edit" tone="success" title="What I’m changing in the article">
      <div className="kw-edit">
        <div className={`kw-kind is-${replacing ? 'replace' : 'add'}`}>
          <div>
            <b>{replacing ? 'Replacing part of the article' : 'Adding to the article'}</b>
            <p>{replacing
              ? `${lines(out.length)} come out and ${lines(added.length + tidy.length)} go in. The rest of the article stays as it is.`
              : `${lines(added.length + tidy.length)} go in. Nothing is taken out.`}</p>
          </div>
          <span className="kw-kind-n">
            {replacing ? <em className="is-out num">− {out.length}</em> : null}
            <em className="is-in num">+ {added.length + tidy.length}</em>
          </span>
        </div>
        <ul className="kw-cards">
          {cards.map((card) => (
            <li key={`${card.id}-${card.text}`} className={`kw-chg is-${card.id}`}>
              <div>
                <small>{META[card.id].tag}</small>
                <b>{card.text}</b>
                {card.why ? <span>{card.why}</span> : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Part>
  );
}

/** One part of the story in the Why slider: a Dew icon in a soft circle, a heading, and the words. No boxes; hairlines between. */
function Part({ icon, tone, title, children }: { icon: IconName; tone: 'brand' | 'warning' | 'success' | 'danger'; title: string; children: ReactNode }) {
  return (
    <section className="kw-part">
      <span className={`kw-ic is-${tone}`} aria-hidden="true"><Icon name={icon} size="md" color="currentColor" /></span>
      <div className="kw-b"><h4>{title}</h4>{children}</div>
    </section>
  );
}

/** See reasoning. Read top to bottom: what the insight is, how much it rests on, what Knowledge Curator did and why, what changes, and that you decide. */
function WhySlider({ rec, onClose, onAct, onDismiss }: { rec: Rec; onClose: () => void; onAct: (rec: Rec) => void; onDismiss: (rec: Rec) => void }) {
  const people = Math.max(2, Math.round(rec.basis * 0.6));
  return (
    <SliderPanel open onOpenChange={(next) => { if (!next) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`Reasoning: ${rec.title}`}>
        <SliderPanel.Content.Body className="kw">
          <header className="kw-top">
            <Tag variant={VARIANT[rec.kind]}>{REC_LABEL[rec.kind]}</Tag>
            <h3 className="kw-t">{rec.title}</h3>
            <p className="kw-meta"><SourceIcon source={rec.source} /><span>{rec.folder}</span><i aria-hidden="true" /><span>{rec.updated}</span></p>
            {rec.kind === 'edit' ? (
              <aside className="kw-about" aria-label="What this edit does">
                <span className="kw-about-ic" aria-hidden="true"><Icon name="Edit" size="md" color="currentColor" /></span>
                <div>
                  <small>What this edit does</small>
                  <p>{editOutcome(rec)}</p>
                  {rec.blurb ? <em><b>About this article:</b> {rec.blurb}</em> : null}
                </div>
              </aside>
            ) : rec.blurb ? (
              <aside className="kw-about" aria-label="What the draft covers">
                <span className="kw-about-ic" aria-hidden="true"><Icon name="Article" size="md" color="currentColor" /></span>
                <div>
                  <small>What the draft covers</small>
                  <p>{rec.blurb}</p>
                  <em>This is the summary the article will carry. It is written from how your team solved these requests.</em>
                </div>
              </aside>
            ) : null}
          </header>

          <dl className="kw-stats" aria-label="What it rests on">
            <div><dt>Requests</dt><dd className="num">{rec.basis}</dd></div>
            <div><dt>Employees</dt><dd className="num">~{people}</dd></div>
            <div><dt>Looked at</dt><dd className="num">30 days</dd></div>
          </dl>

          <Part icon="MagicWand" tone="brand" title="What Knowledge Curator did"><p>{rec.what}</p></Part>
          <Part icon="TargetGoal" tone="warning" title="Why it matters"><p>{rec.why}</p></Part>
          {rec.kind === 'edit' ? <EditChanges rec={rec} /> : (
            <Part icon="Edit" tone="success" title="What changes">
              <ul className="kw-list">{rec.changes.map((line) => <li key={line}><Icon name="Check" size="sm" color="currentColor" />{line}</li>)}</ul>
            </Part>
          )}
          {rec.suggestions.length ? (
            <Part icon="BulbIdea" tone="brand" title="Worth a look before you publish">
              <ul className="kw-list is-plain">{rec.suggestions.map((line) => <li key={line}>{line}</li>)}</ul>
            </Part>
          ) : null}
          {rec.articles.length ? (
            <Part icon="Files" tone="warning" title={rec.kind === 'duplicate' ? 'Where the duplicates are' : 'The articles that disagree'}>
              <ul className="kw-list is-plain">{rec.articles.map((name) => <li key={name}>{name}</li>)}</ul>
            </Part>
          ) : null}

          <aside className="kw-control">
            <Icon name="Lock" size="md" color="currentColor" />
            <p><b>You stay in control.</b> Nothing is published or changed until you approve it.</p>
          </aside>
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="kr-sl-f">
          <TextButton variant="secondary" type="button" onClick={() => onDismiss(rec)}>Not relevant</TextButton>
          <TextButton variant="primary" type="button" suffixIcon="ArrowSlantUp" onClick={() => onAct(rec)}>{ctaFor(rec)}</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}

/**
 * Knowledge Curator's Recommendations. Two parts: the curated insights to act on first, and every available insight below.
 * The main button opens the article in the base product (or the comparison, for conflicts and duplicates); See reasoning opens the reasoning; an edit to a document outside Freshservice opens its own Edit content page.
 * Acting on one is local to the page (example data).
 */
export function KcInsights() {
  const [kb] = useKbState();
  return kb === 'bootstrapping' ? <KcBootstrap /> : <KcGoodKb />;
}

/** Good KB: the customer already has a good knowledge base, so the page recommends what to add, edit, merge or fix. */
function KcGoodKb() {
  const { addSuccessToast } = useToast();
  const [kind, setKind] = useState<RecKind | 'all'>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'card' | 'rows'>('card');
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [acted, setActed] = useState<Set<string>>(new Set());
  const [why, setWhy] = useState<Rec | null>(null);
  const [assigning, setAssigning] = useState<Rec | null>(null);
  const [assigned, setAssigned] = useState<Record<string, Assigned>>({});
  const [ticket, setTicket] = useState<Rec | null>(null);
  const [reviewing, setReviewing] = useState<Rec | null>(null);

  const all = kcRecs();
  const curated = all.filter((rec) => rec.curated);
  const available = all.filter((rec) => !rec.curated && !gone.has(rec.id));
  const needle = query.trim().toLowerCase();
  const shown = available.filter((rec) => (kind === 'all' || rec.kind === kind) && (!needle || rec.title.toLowerCase().includes(needle)));
  const count = (id: RecKind | 'all') => available.filter((rec) => id === 'all' || rec.kind === id).length;
  const curatedLeft = curated.filter((rec) => !gone.has(rec.id));
  const doneCount = curated.filter((rec) => acted.has(rec.id)).length;

  const dismiss = (rec: Rec) => { setGone((now) => new Set(now).add(rec.id)); setWhy(null); };
  /** The main button: always the base product. New and edit content open the exact article; conflicts and duplicates open the insight, where it can be acted on. */
  const act = (rec: Rec) => {
    setWhy(null);
    // A document outside Freshservice cannot be edited in the base product, so its changes are reviewed here.
    if (isExternalEdit(rec)) { setReviewing(rec); setActed((now) => new Set(now).add(rec.id)); return; }
    window.open(rec.url, '_blank', 'noopener,noreferrer');
    setActed((now) => new Set(now).add(rec.id));
  };
  const assignTo = (rec: Rec) => setAssigning(rec);
  const done = (rec: Rec, info: Omit<Assigned, 'ticket'>) => {
    const next: Assigned = { ...info, ticket: FIRST_TICKET + Object.keys(assigned).length };
    setAssigned((now) => ({ ...now, [rec.id]: next }));
    setAssigning(null);
    addSuccessToast({ message: 'Ticket created for the insight.', linkText: 'View ticket', onLinkClick: () => setTicket(rec), autoClose: true, timeout: 8000 });
  };
  const actions: Actions = { onAct: act, onWhy: setWhy, onAssign: assignTo, onTicket: setTicket, onDismiss: dismiss, assigned };

  if (reviewing) return <KcEditContent rec={reviewing} onBack={() => setReviewing(null)} />;

  return (
    <div className="dsc-home dsc-studio-home kr-page" aria-label="Knowledge Curator recommendations">
      <section className="kr-cur" aria-labelledby="kr-cur-t">
        <header className="kr-head">
          <div>
            <h3 id="kr-cur-t" className="kr-h">Curated Insights for you</h3>
            <p className="kr-lead">What Knowledge Curator learned from the requests your employees sent.</p>
          </div>
          <Ring done={doneCount} total={curated.length} />
        </header>
        {curatedLeft.length ? (
          <ul className="kr-grid">{curatedLeft.map((rec) => <RecCard key={rec.id} rec={rec} {...actions} />)}</ul>
        ) : (
          <p className="kr-empty">You have been through the curated insights.</p>
        )}
      </section>

      <section className="kr-avail" aria-labelledby="kr-av-t">
        <header className="kr-head">
          <div>
            <h3 id="kr-av-t" className="kr-h">Available insights <span className="kr-n num">{available.length}</span></h3>
            <p className="kr-lead">New content, edits, conflicts and duplicates it found.</p>
          </div>
          <div className="kr-tools">
            <Search className="kr-search" aria-label="Search insights" placeholder="Search insights" value={query} onValueChange={setQuery} />
            <ViewSwitch value={view === 'card' ? 'cards' : 'rows'} onChange={(next) => setView(next === 'cards' ? 'card' : 'rows')} />
          </div>
        </header>
        <Tabs
          label="Filter insights by kind"
          value={kind}
          onChange={(id) => setKind(id as RecKind | 'all')}
          items={REC_TABS.map((tab) => ({ id: tab.id, label: tab.label, badge: count(tab.id) ? { label: String(count(tab.id)) } : null }))}
        />
        {shown.length === 0 ? (
          <p className="kr-empty">{needle ? `No insights match “${query.trim()}”.` : 'Nothing waiting here.'}</p>
        ) : view === 'card' ? (
          <ul className="kr-grid">{shown.map((rec) => <RecCard key={rec.id} rec={rec} {...actions} />)}</ul>
        ) : (
          <ul className="kr-rows">{shown.map((rec) => <RecRow key={rec.id} rec={rec} {...actions} />)}</ul>
        )}
      </section>

      {assigning ? <AssignSlider rec={assigning} onClose={() => setAssigning(null)} onAssigned={(info) => done(assigning, info)} /> : null}
      {ticket && assigned[ticket.id] ? <TicketSlider rec={ticket} assigned={assigned[ticket.id]!} onClose={() => setTicket(null)} /> : null}
      {why?.group ? <KcConflictSlider key={why.id} rec={why} onClose={() => setWhy(null)} /> : null}
      {why && !why.group ? <WhySlider rec={why} onClose={() => setWhy(null)} onAct={act} onDismiss={dismiss} /> : null}
    </div>
  );
}
