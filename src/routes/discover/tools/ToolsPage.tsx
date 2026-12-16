import { useState } from 'react';
import { Icon, IconButton, Menu, Search, Tag, TextButton } from '@freshworks/dew-components';
import {
  appGroups, cardMatches, workerHasConnector, connectorItems, dispatchStudio, groupCards, groupShownFor, itemNoun, needsToChoose, selectedItems, useStudio, waitingJobs, workerById, workerChoices, appFor,
  type AppCard, type AppGroup, type Need, type WorkerId,
} from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { connectFromWorker } from './workerConnector';
import { useNote } from '../rollout/useNote';
import { AddAppSheet } from './AddAppSheet';
import { ConnectorSheet } from './ConnectorSheet';
import { ToolSheet } from './ToolSheet';
import './tools.css';

/** Adding an app to a category is hidden: the page is one plain list now, with no categories. */
const SHOW_ADD_APP = false;
/** The "Choose an app" banner is hidden: the apps it asks for are no longer listed on this page. */
const SHOW_CHOOSE_BANNER = false;

const nm = (app: string) => app.replace(/^Freshservice (?!AI$|workflows$)(.+)$/, 'Freshservice · $1');
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** A tool is live when nothing more is asked of you: it fills its need, or it is connected. */
const isOn = (card: AppCard) => card.status === 'in-use' || card.status === 'connected';

const Arrow = () => <Icon name="ArrowRight" size="sm" color="currentColor" />;
const Check = () => <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 5" /></svg>;

/**
 * One tool, as a card: its mark, its name with a small tag, and what it does. Nothing else on the
 * face. A live tool wears a tick; one that is waiting for you has a Connect (or Use it) button at the foot. Everything
 * further (which skills use it, how to switch) is a click away in the sheet.
 */
/** Where account-level connections are managed (connected, disconnected). Swap for the account's own Marketplace address. */
const MARKETPLACE_URL = 'https://www.freshworks.com/apps/freshservice/';

function Card({ card, worker, onOpen, onUse, onConnect }: { card: AppCard; worker?: WorkerId; onOpen: (need: Need | null, app: string) => void; onUse: (card: AppCard) => void; onConnect: (card: AppCard) => void }) {
  const state = useStudio();
  const on = isOn(card) || card.status === 'included';
  // What is inside, counted the same way on every card: what this worker may use, or, in the Studio view, everything the connector has.
  const noun = itemNoun(card.app);
  const total = connectorItems(card.app).length;
  const inside = on && total ? (worker ? selectedItems(state, worker, card.app).length : total) : null;
  const count = inside ?? card.actions;
  // On a worker's page, say how many of the connector's tools that worker has, next to how many there are ("0 of 23 tools").
  const of = worker && inside !== null && inside !== total ? `${inside} of ${total}` : count;
  const switchable = Boolean(worker) && card.status === 'connected';
  const enabled = !switchable || workerHasConnector(state, worker!, card.app);
  const actions = !enabled ? 'Off' : count !== null ? `${of} ${count === 1 && of === count ? noun.one : noun.many}` : card.tag;
  // Add covers the two one-step actions. Switching is a choice between apps, so it belongs in the
  // sheet next to the others, never behind a plus that would read as "add another one".
  const add = card.action === 'use' ? 'Use it' : card.action === 'connect' ? 'Connect' : null;
  return (
    <li className={`tl-card is-${card.status}`}>
      <button type="button" className="tl-card-open" onClick={() => onOpen(card.need, card.app)}>
        <span className="tl-sr">Open details for {card.app}</span>
      </button>
      <span className="tl-card-body">
        <span className="tl-card-top">
          <span className="tl-card-mark"><AppMark app={card.app} /></span>
          <span className="tl-card-state">
            {on ? <span className="tl-conn" role="img" aria-label={`${card.app} is connected`}><Check /></span> : card.recommended ? <Tag variant="blue">Recommended</Tag> : null}
            {/* A connection is made once for the whole account, and other workers may use it, so it is not undone here. The menu goes
                to the Marketplace, where it is managed. A worker can still switch a connector off for itself with its own toggle. */}
            {card.status === 'connected' ? (
              <span className="tl-card-more">
                <Menu
                  options={[{ value: 'marketplace', label: 'Go to Marketplace', suffixIcon: 'ArrowSlantUp' }]}
                  onClick={() => window.open(MARKETPLACE_URL, '_blank', 'noopener,noreferrer')}
                  positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
                  aria-label={`More for ${card.app}`}
                  slots={{ trigger: <IconButton size="mini" iconName="MoreVertical" aria-label={`More for ${card.app}`} /> }}
                />
              </span>
            ) : null}
          </span>
        </span>
        <span className="tl-card-name"><b>{nm(card.app)}</b></span>
        <small className="tl-card-about">{card.about}</small>
      </span>
      {/* The foot: what is inside as a pill, and, on a card that opens, the one arrow the pointer brings. */}
      <span className="tl-card-end">
        {/* The one control a waiting tool needs, said in words and at the foot, where the eye ends. It sits above the card's open overlay. */}
        {!on && add ? (
          <span className="tl-card-cta">
            <TextButton variant="secondary" size="mini" type="button" aria-label={`${add}: ${card.app}`} onClick={() => (card.action === 'connect' ? onConnect(card) : onUse(card))}>{add}</TextButton>
          </span>
        ) : null}
        {actions ? <Tag variant="normal">{actions}</Tag> : null}
        <span className="tl-card-go" aria-hidden="true"><Arrow /></span>
      </span>
    </li>
  );
}

/** Tools (SPEC §6): categories down the side, tools as cards. For one worker, or for the whole Studio. */
export function ToolsPage({ worker }: { worker?: WorkerId }) {
  const state = useStudio();
  const { note, toast } = useNote();
  const [sheet, setSheet] = useState<{ need: Need | null; app: string } | { group: AppGroup } | null>(null);
  const [query, setQuery] = useState('');
  const info = worker ? workerById(worker) : null;

  const toChoose = worker ? workerChoices(state, worker).filter((need) => appFor(state, need) === null) : needsToChoose(state);
  const waiting = worker ? waitingJobs(state, worker).length : 0;

  // Two sections only: Service (Freshservice's own) and Other tools (everything you can connect), as one plain list.
  const groups = appGroups.filter((group) => groupShownFor(group, worker));
  const service = groups.filter((group) => group.kind === 'fs').flatMap((group) => groupCards(state, group, worker));
  const seen = new Set<string>();
  // Only the out-of-the-box connectors are listed here. The people, device and chat apps stay in the data for the skills that need them.
  const other = groups.filter((group) => group.kind === 'connector').flatMap((group) => groupCards(state, group, worker)).filter((card) => (seen.has(card.app) ? false : (seen.add(card.app), true)));
  const sections = [
    { id: 'tl-service', title: 'Freshservice', meaning: 'Included with Freshservice, plus the connectors that work best with it.', cards: service.filter((card) => cardMatches(card, query)), group: null as AppGroup | null },
    // What you connected sits first, one level deep and apart from what is still to connect, so the page answers "what is on" at a glance.
    { id: 'tl-on', title: 'Connected', meaning: 'Every worker that needs one of these uses it.', cards: other.filter((card) => isOn(card) && cardMatches(card, query)), group: null as AppGroup | null },
    { id: 'tl-other', title: 'Other connectors', meaning: 'Connect an app once, and every worker that needs it uses it.', cards: other.filter((card) => !isOn(card) && cardMatches(card, query)), group: null as AppGroup | null },
  ];
  const hits = sections.reduce((sum, item) => sum + item.cards.length, 0);
  const searching = query.trim().length > 0;

  const use = (card: AppCard) => {
    if (!card.need) return;
    dispatchStudio({ type: 'choose', need: card.need.id, app: card.app });
    note(`${card.app} now fills ${card.need.name}.`);
  };

  const connect = (app: string) => {
    dispatchStudio({ type: 'chat', app, on: true });
    if (worker) connectFromWorker(worker, app);
    note(`${app} connected. Every skill that can use it has it now.`);
  };


  return (
    <div className="tl-page">
      {info ? null : <header className="tl-head">
        <h1>Connectors</h1>
        <p>Set once for the whole Studio. Pick an app once, and every skill in every worker that needs it uses it.</p>
      </header>}

      <div className="tl-shell">
        {/* The category rail is gone: every tool sits in one full-width page. */}
        <div className="tl-main">
          <div className="tl-main-head">
            <Search
              className="tl-search"
              aria-label="Search connectors"
              placeholder="Search connectors..."
              value={query}
              onValueChange={setQuery}
              shortcutKey="/"
            />
          </div>

          {SHOW_CHOOSE_BANNER && toChoose.length && !searching ? (
            <div className="tl-banner" role="status">
              <p>
                <b>Choose {toChoose.length === 1 ? 'an app' : `${toChoose.length} apps`}{info ? ' to finish' : ''}.</b>{' '}
                {list(toChoose.map((need) => need.name))}.{' '}
                {info ? (waiting ? `${waiting} job${waiting === 1 ? ' waits' : 's wait'} for ${toChoose.length > 1 ? 'them' : 'it'}.` : '') : 'Everything else is included with Freshservice.'}
              </p>
            </div>
          ) : null}

          {sections.map(({ id, title, meaning, cards }) => (cards.length ? (
            <section key={id} className="tl-sec" aria-labelledby={id}>
              <div className="tl-sec-head">
                <div className="tl-sec-head-t">
                  <h3 id={id}>{title}</h3>
                  <p>{meaning}</p>
                </div>
              </div>
              <ul className="tl-grid m-cascade">
                {cards.map((card) => (
                  <Card key={card.app} card={card} worker={worker} onOpen={(need, app) => setSheet({ need, app })} onUse={use} onConnect={(item) => setSheet({ need: item.need, app: item.app })} />
                ))}
              </ul>
            </section>
          ) : null))}

          {hits === 0 ? (
            <div className="tl-empty">
              <p><b>Nothing matches “{query.trim()}”.</b></p>
              <p>Try an app name, or what you need it to do.</p>
              <TextButton variant="secondary" type="button" onClick={() => setQuery('')}>Clear search</TextButton>
            </div>
          ) : null}
        </div>
      </div>

      {sheet && 'app' in sheet && sheet.need?.options ? <ToolSheet need={sheet.need} app={sheet.app} worker={worker} onClose={() => setSheet(null)} onNote={note} /> : null}
      {sheet && 'app' in sheet && !sheet.need?.options ? (
        <ConnectorSheet
          app={sheet.app}
          need={sheet.need}
          worker={worker}
          connected={Boolean(sheet.need?.included) || appGroups.some((group) => group.kind === 'fs' && group.apps.includes(sheet.app)) || Boolean(state.chatConnected[sheet.app])}
          onClose={() => setSheet(null)}
          onNote={note}
          onConnect={connect}
        />
      ) : null}
      {SHOW_ADD_APP && sheet && 'group' in sheet ? <AddAppSheet group={sheet.group} onClose={() => setSheet(null)} onNote={note} /> : null}
      {toast}
    </div>
  );
}
