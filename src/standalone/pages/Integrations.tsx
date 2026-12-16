import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TextButton } from '@freshworks/dew-components';
import { AppMark } from '../../routes/discover/jobs/AppMark';
import { useNote } from '../../routes/discover/rollout/useNote';
import { DewSelect } from '../../components/ui/DewSelect';
import { PageHeader } from '../../components/ui';
import { Tabs } from '../../components/ui/Tabs';
import '../../routes/discover/tools/tools.css';
import { helpdeskById, ARTICLE_COUNT } from '../data';
import { ACTION_SUBS, DIGIT_NAME, GROUPS, SHORT_LINE, type GroupId, type Integration } from '../integrations/data';
import { DisconnectDialog } from '../integrations/Disconnect';
import { IntegrationPanel } from '../integrations/Panel';
import { countBadge } from '../integrations/parts';
import { MiniCard, type MiniTag } from '../ui/MiniCard';
import { allIntegrations, findIntegration, integrationStore, isConnected, useIntegrations } from '../integrations/store';
import '../integrations/integrations.css';

type TabId = 'all' | GroupId;
type Filter = 'all' | 'connected' | 'not' | 'attention' | 'recommended';
type Sort = 'recommended' | 'az';


function Section({ title, line, children, action }: { title: string; line?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="tl-sec ia-sec-block">
      <div className="tl-sec-head">
        <div className="tl-sec-head-t"><h3>{title}</h3>{line ? <p>{line}</p> : null}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Integrations, after the "UI content for standalone Workforce Studio" spec, built on Studio's Connectors page: six tabs, one card, one panel. */
export default function Integrations() {
  const navigate = useNavigate();
  const { s, setup, status } = useIntegrations();
  const { note, toast } = useNote();
  const [tab, setTab] = useState<TabId>('all');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('recommended');
  const [open, setOpen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);

  // "/" jumps to search, as in Studio.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || /input|textarea|select/i.test(t.tagName) || t.isContentEditable) return;
      e.preventDefault();
      document.querySelector<HTMLInputElement>('.ia-search input')?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const apps = allIntegrations(s);
  const helpdeskName = setup.helpdesk ? helpdeskById(setup.helpdesk).name : null;
  const inGroup = (g: GroupId) => apps.filter((a) => a.group === g);
  const connected = (a: Integration) => isConnected(status(a.id));
  const isRec = (a: Integration) => Boolean(a.recommended) && !connected(a);
  const sorted = (list: Integration[]) => [...list].sort((a, b) => (sort === 'recommended' ? Number(isRec(b)) - Number(isRec(a)) : 0) || a.name.localeCompare(b.name));

  const toast$ = (m: string, undo?: () => void) => note(m, undo);
  const goHelpdesk = () => { setTab('helpdesk'); setQuery(''); };

  /** The card, kept minimal: one status tag, one count or Recommended tag, one muted line, and the actions in the ⋮ menu. */
  const users = (a: Integration, verb: 'Used by' | 'Unlocks') => {
    const names = (Object.keys(a.skills) as (keyof typeof DIGIT_NAME)[]).map((d) => DIGIT_NAME[d]);
    if (!names.length) return 'Not used by any Digit yet';
    return names.length > 2 ? `${verb} ${names.length} Digits` : `${verb} ${names.join(' and ')}`;
  };
  const cardOf = (a: Integration, showGroup = false) => {
    const st = status(a.id);
    const on = isConnected(st);
    const statusTag: MiniTag = st === 'attention' ? { label: 'Needs attention', dot: 'amber' }
      : st === 'syncing' ? { label: 'Syncing', dot: 'blue' }
      : st === 'failed' ? { label: 'Sync failed', dot: 'red' }
      : st === 'review' ? { label: 'Waiting for review', dot: 'amber' }
      : st === 'fix' ? { label: 'Needs a fix', dot: 'red' }
      : st === 'blocked' ? { label: 'Blocked', dot: 'red' }
      : on ? { label: 'Connected', dot: 'green' }
      : a.flow === 'request' ? { label: 'On request', dot: 'gray' }
      : { label: 'Not connected', dot: 'gray' };
    const second: MiniTag | null = isRec(a) ? { label: 'Recommended', variant: 'blue' } : showGroup ? { label: GROUPS.find((g) => g.id === a.group)!.label } : (() => { const c = countBadge(a); return c ? { label: c } : null; })();
    let meta: string;
    if (a.group === 'custom') meta = `${a.custom!.host} · Added by ${a.custom!.addedBy}`;
    else if (a.id === 'helpcenter' && !on) meta = helpdeskName ? `${ARTICLE_COUNT} articles found in ${helpdeskName}` : 'Connect a helpdesk to import it';
    else if (a.id === 'portal' && !helpdeskName) meta = 'Available after you connect a helpdesk';
    else if (st === 'attention') meta = 'Sign-in expired 2 hours ago';
    else if (a.flow === 'request') meta = 'We connect this one with you';
    else if (!on && a.group === 'helpdesk' && helpdeskName) meta = `Disconnect ${helpdeskName} to connect another`;
    else if (isRec(a)) meta = `Would resolve ${a.recommended!.tickets} more tickets`;
    else meta = users(a, on ? 'Used by' : 'Unlocks');
    const needsHelpdesk = (a.id === 'helpcenter' || a.id === 'portal') && !helpdeskName;
    const menu = a.group === 'custom' ? (on ? undefined : [{ value: 'open', label: 'View details' }])
      : st === 'attention' ? [{ value: 'reconnect', label: 'Reconnect' }, { value: 'disconnect', label: 'Disconnect' }]
      : on ? [{ value: 'signin', label: 'Sign in again' }, { value: 'disconnect', label: 'Disconnect' }]
      : a.flow === 'request' ? [{ value: 'request', label: 'Request access' }]
      : needsHelpdesk ? [{ value: 'helpdesk', label: 'Connect helpdesk' }]
      : [{ value: 'open', label: a.id === 'helpcenter' ? 'Allow' : 'Connect' }];
    const onMenu = (v: string) => {
      if (v === 'disconnect') setLeaving(a.id);
      else if (v === 'reconnect' || v === 'signin') { integrationStore.setStatus(a.id, 'connected'); toast$(`${a.name} reconnected.`); }
      else if (v === 'request') toast$('Request sent to your admins.');
      else if (v === 'helpdesk') goHelpdesk();
      else setOpen(a.id);
    };
    return (
      <MiniCard key={a.id} mark={<AppMark app={a.name} />} title={a.name} tags={[statusTag, ...(second ? [second] : [])]} meta={meta} menu={menu} onMenu={onMenu}
        label={`Open details for ${a.name}`} onOpen={() => (needsHelpdesk ? goHelpdesk() : setOpen(a.id))} />
    );
  };
  const grid = (list: Integration[], showGroup = false) => <ul className="mc-grid">{list.map((a) => cardOf(a, showGroup))}</ul>;

  const disconnect = (id: string) => {
    const app = findIntegration(s, id)!;
    const before = status(id);
    integrationStore.setStatus(id, 'off');
    setLeaving(null);
    setOpen(null);
    toast$(`${app.name} disconnected. Skills that used it no longer do.`, () => integrationStore.setStatus(id, before === 'attention' ? 'attention' : 'connected'));
  };

  const counts = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g.id, apps.filter((a) => a.group === g.id).length])) as Record<GroupId, number>, [apps]);
  const tabs = [
    { id: 'all', label: `All (${apps.length})` },
    ...GROUPS.map((g) => ({ id: g.id, label: `${g.label} (${counts[g.id]})` })),
  ];

  const q = query.trim().toLowerCase();
  const results = q ? apps.filter((a) => `${a.name} ${a.about} ${Object.values(a.skills).flat().join(' ')}`.toLowerCase().includes(q)) : [];
  const attention = apps.filter((a) => status(a.id) === 'attention');
  const recommended = apps.filter(isRec);
  const anyConnected = apps.some(connected);

  const body = () => {
    if (q) {
      return results.length
        ? <Section title={`Results (${results.length})`}>{grid(results, true)}</Section>
        : <div className="ia-empty"><p className="ia-empty-t">Nothing matches “{query.trim()}”.</p><p>Try an app name, or what you need it to do.</p><TextButton variant="secondary" type="button" onClick={() => setQuery('')}>Clear search</TextButton></div>;
    }
    if (tab === 'all') {
      if (filter !== 'all') {
        const match = (a: Integration) => (filter === 'connected' ? connected(a) : filter === 'not' ? !connected(a) : filter === 'attention' ? status(a.id) === 'attention' : isRec(a));
        const list = sorted(apps.filter(match));
        return list.length ? <Section title={`${list.length} ${list.length === 1 ? 'integration' : 'integrations'}`}>{grid(list, true)}</Section>
          : <div className="ia-empty"><p className="ia-empty-t">Nothing here yet</p><p>No integrations have this status.</p><TextButton variant="secondary" type="button" onClick={() => setFilter('all')}>Show all</TextButton></div>;
      }
      return (
        <>
          {attention.length ? (
            <section className="ia-attention" role="status">
              <p className="ia-attention-t">{attention.length === 1 ? 'One integration needs attention' : `${attention.length} integrations need attention`}</p>
              {attention.map((a) => (
                <div key={a.id} className="ia-attention-row">
                  <AppMark app={a.name} />
                  <p>{a.name} expired 2 hours ago. Ticket Resolver still reads tickets, but 4 password resets went to people.</p>
                  <TextButton variant="primary" size="mini" type="button" onClick={() => { integrationStore.setStatus(a.id, 'connected'); toast$(`${a.name} reconnected.`); }}>Reconnect</TextButton>
                </div>
              ))}
            </section>
          ) : null}
          {recommended.length ? (
            <Section title="Recommended" line="Ranked by how many more tickets each would resolve in your last test run.">
              <ul className="mc-grid">
                {[...recommended].sort((a, b) => b.recommended!.tickets - a.recommended!.tickets).map((a) => (
                  <MiniCard key={a.id} mark={<AppMark app={a.name} />} title={a.name} tags={[{ label: 'Recommended', variant: 'blue' }, { label: `${a.recommended!.tickets} more tickets` }]}
                    meta={a.recommended!.title} menu={[{ value: 'open', label: a.recommended!.button }]} onMenu={() => setOpen(a.id)}
                    label={`${a.recommended!.button}`} onOpen={() => setOpen(a.id)} />
                ))}
              </ul>
            </Section>
          ) : null}
          {anyConnected ? (
            <Section title="Connected" line={connectedLine(apps.filter(connected).length)}>{grid(sorted(apps.filter(connected)).sort((a, b) => GROUPS.findIndex((g) => g.id === a.group) - GROUPS.findIndex((g) => g.id === b.group)), true)}</Section>
          ) : (
            <div className="ia-empty is-start">
              <p className="ia-empty-t">Nothing connected yet</p>
              <p>Start with your helpdesk so your Digits can read and resolve tickets. Then add Slack or Teams so employees can reach them.</p>
              <TextButton variant="primary" type="button" onClick={goHelpdesk}>Connect helpdesk</TextButton>
            </div>
          )}
          <Section title="Browse by group">
            <ul className="ia-groups">
              {GROUPS.map((g) => {
                const list = inGroup(g.id);
                const on = list.filter(connected).length;
                return (
                  <li key={g.id}>
                    <button type="button" className="ia-group-row" onClick={() => setTab(g.id)}>
                      <span><b>{g.label}</b><small>{SHORT_LINE[g.id]}</small></span>
                      <span className="ia-group-count">{on} connected{g.id === 'custom' ? '' : `, ${list.length - on} available`}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6" /></svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>
        </>
      );
    }
    const list = inGroup(tab);
    const on = sorted(list.filter(connected));
    const off = sorted(list.filter((a) => !connected(a)));
    if (tab === 'helpdesk') {
      return (
        <>
          {!helpdeskName ? <p className="ia-callout">Connect a helpdesk first. Digits read and resolve tickets there. Everything else on this page can wait until a Digit needs it.</p> : null}
          {on.length ? <Section title="Connected" line={connectedLine(on.length)}>{grid(on)}</Section> : null}
          <Section title="Available" line={GROUPS.find((g) => g.id === 'helpdesk')!.line}>{grid(off)}</Section>
          <p className="ia-foot"><button type="button" className="sa-link" onClick={() => toast$("Thanks. We'll ask which helpdesk you use.")}>Using a different helpdesk? Tell us which one.</button></p>
        </>
      );
    }
    if (tab === 'knowledge') {
      const rec = off.filter(isRec);
      return (
        <>
          {on.length ? <Section title="Connected" line={connectedLine(on.length)}>{grid(on)}</Section> : null}
          {rec.length ? <Section title="Recommended" line="Ranked by how many more tickets each would resolve.">{grid(rec)}</Section> : null}
          <Section title="Available" line={GROUPS.find((g) => g.id === 'knowledge')!.line}>{grid(off.filter((a) => !isRec(a)))}</Section>
        </>
      );
    }
    if (tab === 'channels') {
      return (
        <>
          {on.length ? <Section title="Connected" line={connectedLine(on.length)}>{grid(on)}</Section> : null}
          <Section title="Available" line={GROUPS.find((g) => g.id === 'channels')!.line}>{grid(off)}</Section>
        </>
      );
    }
    if (tab === 'actions') {
      return (
        <>
          {ACTION_SUBS.map((sub) => {
            const items = list.filter((a) => a.sub === sub.id);
            return <Section key={sub.id} title={sub.label} line={sub.line}>{grid([...sorted(items.filter(connected)), ...sorted(items.filter((a) => !connected(a)))])}</Section>;
          })}
          <p className="ia-foot"><button type="button" className="sa-link" onClick={() => navigate('/standalone/integrations/custom')}>Using something we don't list? Add a custom integration.</button></p>
        </>
      );
    }
    // Custom
    if (!list.length) {
      return (
        <div className="ia-empty is-start">
          <p className="ia-empty-t">No custom integrations yet</p>
          <p>Add your own MCP server so Digits can use your internal tools. Your IT security team reviews it before it goes live.</p>
          <TextButton variant="primary" type="button" onClick={() => navigate('/standalone/integrations/custom')}>Add custom integration</TextButton>
        </div>
      );
    }
    const approved = list.filter((a) => status(a.id) === 'approved');
    const waiting = list.filter((a) => status(a.id) !== 'approved');
    const customGrid = (items: Integration[]) => grid(items);
    return (
      <>
        {approved.length ? <Section title="Connected" line={connectedLine(approved.length)}>{customGrid(approved)}</Section> : null}
        {waiting.length ? <Section title="Waiting for review" line="Your IT security team reviews each one before Digits can use it.">{customGrid(waiting)}</Section> : null}
      </>
    );
  };

  const opened = open ? findIntegration(s, open) : null;
  const leavingApp = leaving ? findIntegration(s, leaving) : null;
  /** eesel's section lines: how many are in, and what the rest are for. */
  const connectedLine = (n: number) => `${n} ${n === 1 ? 'integration' : 'integrations'} connected for your Digits.`;

  return (
    <div className="ia-page">
      <PageHeader
        title="Integrations"
        lede="Connect your helpdesk, knowledge and apps once. Every Digit that needs one uses it."
        actions={<TextButton variant="primary" type="button" prefixIcon="Plus" onClick={() => navigate('/standalone/integrations/custom')}>Add custom integration</TextButton>}
      />
      <div className="ia-bar">
        <Search className="ia-search" aria-label="Search integrations" placeholder="Search integrations..." value={query} onValueChange={setQuery} />
        {tab === 'all' && !q ? (
          <div className="ia-filters">
            <DewSelect className="ia-select" label="Status" value={filter} onChange={(v) => setFilter(v as Filter)} options={[{ value: 'all', label: 'Status: All' }, { value: 'connected', label: 'Connected' }, { value: 'not', label: 'Not connected' }, { value: 'attention', label: 'Needs attention' }, { value: 'recommended', label: 'Recommended' }]} />
            <DewSelect className="ia-select" label="Sort" value={sort} onChange={(v) => setSort(v as Sort)} options={[{ value: 'recommended', label: 'Recommended first' }, { value: 'az', label: 'A to Z' }]} />
          </div>
        ) : null}
      </div>
      {q ? null : <Tabs label="Integration groups" value={tab} onChange={(id) => setTab(id as TabId)} items={tabs} />}
      <div className="ia-body">{body()}</div>

      {opened ? (
        <IntegrationPanel
          app={opened}
          blockedBy={opened.group === 'helpdesk' && helpdeskName && setup.helpdesk !== opened.id ? helpdeskName : null}
          onClose={() => setOpen(null)}
          onDisconnect={() => setLeaving(opened.id)}
          onNote={(m) => toast$(m)}
        />
      ) : null}
      {leavingApp ? <DisconnectDialog app={leavingApp} onCancel={() => setLeaving(null)} onConfirm={() => disconnect(leavingApp.id)} /> : null}
      {toast}
    </div>
  );
}
