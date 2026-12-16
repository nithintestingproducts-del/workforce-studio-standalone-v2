import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, Search } from '@freshworks/dew-components';
import type { TokenTone } from '../model';
import { AppMark } from '../../jobs/AppMark';
import { WORKFLOWS_APP, connectorApps, connectorItems } from '../../../../lib/studio/connectorItems';
import { SOURCE_CATALOG } from '../../../../lib/studio/knowledge';

/*
  The menu behind "/" and the Insert button. Three choices: Knowledge, Connectors and Freshservice. Each opens its own list, with a way back,
  and a connector opens the list of its own tools in the same menu, so a skill names one tool and never a whole connector. Knowledge goes down
  to one article, document or page. One pick closes the menu; type / again for the next. Typing filters everything, and a line at the
  top sends what was typed to the assistant. There is no if / else in the first cut.
*/

export type InsertPick = { type: 'token'; tone: TokenTone; label: string } | { type: 'branch' };

const Spark = () => <svg viewBox="7 7 26 26" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M31.5625 20.2315V19.7704C25.8243 18.6988 21.3016 14.1758 20.231 8.4375H19.77C18.6983 14.1758 14.1756 18.6988 8.4375 19.7695V20.2305C14.1756 21.3012 18.6983 25.8241 19.769 31.5625H20.23C21.3006 25.8241 25.8235 21.3012 31.5614 20.2305L31.5625 20.2315Z" /></svg>;

const PROPERTIES = ['Subject', 'Priority', 'Source', 'Status', 'Category', 'Requester email'];
const TICKET_FIELDS = ['Category', 'Sub-category', 'Group', 'Assignee', 'Impact', 'Urgency', 'Due date', 'Department'];
/** Example articles, documents and pages, so a skill can point at one and not at a whole knowledge base. */
const KB_DOCS: Record<string, string[]> = {
  'Freshservice knowledge base': ['Password reset and identity check', 'Set up MFA on a new phone', 'Request a laptop or monitor', 'Install approved software', 'Connect to office Wi-Fi'],
  Confluence: ['Runbook: VPN outage', 'On-call handover notes', 'Architecture overview', 'Security policy summary'],
  'Google Drive': ['IT policies.pdf', 'Onboarding pack.pdf', 'Device standards.docx', 'Approved apps list.xlsx'],
  'Web pages': ['status.example.com/vpn', 'help.example.com/mfa', 'docs.example.com/laptops'],
};

export type MenuNode = { id: string; label: string; hint?: string; tone: 'data' | 'action' | 'know'; /** The app whose logo leads the row. */ app?: string; icon?: ReactNode; pick?: InsertPick; children?: MenuNode[] };

const leaf = (id: string, label: string, tone: MenuNode['tone'], pick: InsertPick, hint?: string, app?: string): MenuNode => ({ id, label, tone, pick, hint, app });

export function buildRoot(): MenuNode[] {
  const knowledge: MenuNode[] = Object.entries(KB_DOCS).map(([source, docs]) => ({
    id: `k:${source}`, label: source, tone: 'know' as const, app: source === 'Web pages' ? 'Website' : source, children: docs.map((d) => leaf(`k:${source}:${d}`, d, 'know', { type: 'token', tone: 'knowledge', label: d }, source, source === 'Web pages' ? 'Website' : source)),
  }));
  const connectors: MenuNode[] = connectorApps().filter((app) => !app.startsWith('Freshservice') && app !== 'FS Service Catalog').map((app) => ({
    id: `c:${app}`, label: app, app, tone: 'action' as const,
    children: connectorItems(app).map((item) => leaf(`c:${app}:${item.id}`, item.name, 'action', { type: 'token', tone: 'connector', label: `${app} · ${item.name}` }, item.kind === 'act' ? 'Changes something' : 'Reads something', app)),
  })).filter((n) => n.children!.length);
  const catalog = SOURCE_CATALOG['Freshservice Service Catalog']!;
  const freshservice: MenuNode[] = [
    { id: 'f:props', label: 'Requested properties', tone: 'data', children: PROPERTIES.map((p) => leaf(`f:props:${p}`, p, 'data', { type: 'token', tone: 'fs', label: p })) },
    { id: 'f:fields', label: 'Ticket fields', tone: 'data', children: TICKET_FIELDS.map((p) => leaf(`f:fields:${p}`, p, 'data', { type: 'token', tone: 'fs', label: p })) },
    { id: 'f:flows', label: 'Workflows', tone: 'action', children: connectorItems(WORKFLOWS_APP).map((w) => leaf(`f:flows:${w.id}`, w.name, 'action', { type: 'token', tone: 'fs', label: w.name })) },
    { id: 'f:catalog', label: 'Service catalog', tone: 'data', children: catalog.folders.flatMap((g) => g.items.map(([name]) => leaf(`f:catalog:${g.group}:${name}`, name, 'data', { type: 'token', tone: 'fs', label: name }, g.group))) },
    { id: 'f:conn', label: 'Default connectors', tone: 'action', children: connectorItems('Freshservice').map((t) => leaf(`f:conn:${t.id}`, t.name, 'action', { type: 'token', tone: 'connector', label: `Freshservice · ${t.name}` }, t.kind === 'act' ? 'Changes something' : 'Reads something')) },
  ];
  return [
    { id: 'knowledge', label: 'Knowledge', tone: 'know', children: knowledge },
    { id: 'connectors', label: 'Connectors', tone: 'action', children: connectors },
    { id: 'freshservice', label: 'Freshservice', app: 'Freshservice', tone: 'data', children: freshservice.map((g) => ({ ...g, app: 'Freshservice', children: g.children!.map((c) => ({ ...c, app: 'Freshservice' })) })) },
  ];
}

const Back = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>;
const Tick = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>;

type Row = { key: string; label: ReactNode; app?: string; icon?: ReactNode; tone?: string; chevron?: boolean; checked?: boolean; run: () => void };

const TOP_ICON: Record<string, ReactNode> = { knowledge: <Icon name="BookGuide" size="sm" color="currentColor" />, connectors: <Icon name="ConnectChannels" size="sm" color="currentColor" />, freshservice: <Icon name="Tickets" size="sm" color="currentColor" /> };

export function InsertMenu({ x, y, placement, onPick, onAsk, onClose, selected }: {
  x: number; y: number; placement: 'below' | 'above'; onPick: (pick: InsertPick) => void; onAsk: (text: string) => void; onClose: () => void; /** A leaf that is already chosen, ticked in its list. */ selected?: string;
}) {
  const root = useMemo(buildRoot, []);
  const [path, setPath] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ left: x, top: placement === 'below' ? y : undefined, bottom: placement === 'above' ? window.innerHeight - y : undefined, visibility: 'hidden' });

  // The list being shown: the root, or the children of the node at the end of the path.
  const trail: MenuNode[] = []; let level = root;
  for (const id of path) { const next = level.find((n) => n.id === id); if (!next?.children) break; trail.push(next); level = next.children; }
  const here = trail[trail.length - 1];

  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const width = el.offsetWidth; const left = Math.max(8, Math.min(x, window.innerWidth - width - 8));
    setPos({ left, ...(placement === 'below' ? { top: Math.min(y + 6, window.innerHeight - el.offsetHeight - 8) } : { bottom: window.innerHeight - y + 6 }) });
  }, [x, y, placement, path, query]);
  useEffect(() => { const el = box.current?.querySelector('input'); if (el) (el as HTMLInputElement).focus(); }, [path]);
  useEffect(() => {
    const away = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) onClose(); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const back = () => { setPath((p) => p.slice(0, -1)); setQuery(''); };

  const rows: Row[] = useMemo(() => {
    const out: Row[] = [];
    const open = (node: MenuNode, trailIds: string[]) => () => { setPath(trailIds); setQuery(''); void node; };
    const leafRow = (node: MenuNode, hint?: string): Row => ({ key: node.id, label: hint ? <>{node.label}<small>{hint}</small></> : node.label, app: node.app, tone: node.tone, checked: node.label === selected, run: () => onPick(node.pick!) });
    if (q && !here) {
      // Searching from the top looks through every list, and says where each match lives.
      const walk = (nodes: MenuNode[], way: string) => nodes.forEach((n) => { if (n.children) walk(n.children, way ? `${way} · ${n.label}` : n.label); else if (`${way} ${n.label}`.toLowerCase().includes(q)) out.push(leafRow(n, way)); });
      walk(root, '');
      out.push({ key: 'ask', label: <>Ask the assistant: “{query.trim()}”</>, tone: 'ai', icon: <Spark />, run: () => onAsk(query.trim()) });
      return out;
    }
    level.filter((n) => !q || n.label.toLowerCase().includes(q)).forEach((n) => {
      if (n.children) out.push({ key: n.id, label: n.label, app: path.length ? n.app : undefined, tone: n.tone, icon: path.length ? undefined : TOP_ICON[n.id], chevron: true, run: open(n, [...path, n.id]) });
      else out.push(leafRow(n, n.hint));
    });
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, q, query, selected, onPick, onAsk, root]);

  useEffect(() => { setActive(0); }, [q, path]);

  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); if (path.length) back(); else onClose(); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => Math.min(rows.length - 1, i + 1)); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (event.key === 'Enter') { event.preventDefault(); if (rows[active]) rows[active]!.run(); else if (query.trim()) onAsk(query.trim()); }
    else if (event.key === 'Backspace' && !query && path.length) { event.preventDefault(); back(); }
  };

  const title = trail.map((n) => n.label).join(' / ');
  return (
    <div ref={box} className="pr-menu" style={pos} role="dialog" aria-label={title || 'Insert'} onKeyDown={onKey} onMouseDown={(event) => { if ((event.target as HTMLElement).tagName !== 'INPUT') event.preventDefault(); }}>
      <div className="pr-menu-search">
        {here ? <button type="button" className="pr-menu-back" aria-label="Back" onClick={back}><Back />{title}</button> : null}
        <Search className="pr-menu-find" value={query} onValueChange={setQuery} placeholder={here ? `Search ${here.label.toLowerCase()}` : 'Search knowledge, connectors and Freshservice, or ask'} aria-label="Search or ask" />
      </div>
      <ul className="pr-menu-list" role="listbox">
        {rows.map((row, i) => (
          <li key={row.key} role="presentation">
            <button type="button" role="option" aria-selected={i === active} className={`pr-menu-row${i === active ? ' is-active' : ''}${row.checked ? ' is-checked' : ''}`} onMouseEnter={() => setActive(i)} onClick={row.run}>
              {row.app ? <AppMark app={row.app} /> : row.icon ? <span className={`pr-menu-ic is-${row.tone}`}>{row.icon}</span> : null}
              <span className="pr-menu-l">{row.label}</span>
              {row.checked ? <Tick /> : null}
              {row.chevron ? <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5" /></svg> : null}
            </button>
          </li>
        ))}
        {!rows.length ? <li className="pr-menu-none">Nothing matches. Press Enter to ask the assistant.</li> : null}
      </ul>
    </div>
  );
}

/** The other choices in the same list as a tag, so a tag can be changed to its neighbour: the same connector's other tools, the same source's other documents. */
export function alternativesFor(tone: TokenTone, label: string): { title: string; app?: string; options: { label: string; value: string; hint?: string }[] } | null {
  const find = (nodes: MenuNode[], parent?: MenuNode): { title: string; app?: string; options: { label: string; value: string; hint?: string }[] } | null => {
    for (const n of nodes) {
      if (n.children) { const hit = find(n.children, n); if (hit) return hit; }
      else if (n.pick && n.pick.type === 'token' && n.pick.tone === tone && n.pick.label === label && parent) {
        return { title: parent.label, app: parent.app, options: (parent.children ?? []).filter((c) => c.pick && c.pick.type === 'token').map((c) => ({ label: c.label, value: (c.pick as Extract<InsertPick, { type: 'token' }>).label, hint: c.hint })) };
      }
    }
    return null;
  };
  return find(buildRoot());
}
