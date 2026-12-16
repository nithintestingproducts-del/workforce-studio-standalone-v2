import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Icon, Search, TextButton } from '@freshworks/dew-components';
import type { WorkerId } from '../../../../lib/studio';
import { tok, type TokenTone } from '../model';
import { AppMark } from '../../jobs/AppMark';
import { buildRoot, type MenuNode } from './InsertMenu';

/*
  What opens when a tag in a step is tapped: a small browser for changing it. The tag's place is shown as a chain
  (All › Knowledge › Freshservice knowledge base), and each link in the chain can be tapped to step back up. Below it, one list
  holds whatever is at that level: tap a folder to go in, tap an item to choose it. Search works at every level, and from the top it
  looks through everything. The list scrolls inside the panel, so any number of items fits. Nothing changes until Save.
  The panel opens below the tag when there is room, above it when there is more room there, and is always kept inside the window.
*/

export type TokenHit = { el: HTMLElement; tone: TokenTone; label: string; x: number; y: number; /** Top edge of the tag, for opening above it. */ top?: number };

const KIND: Record<TokenTone, string> = { knowledge: 'Knowledge it reads', connector: 'Connector tool', fs: 'Freshservice use case' };
const SHOW = 100;
const WANT = 440;

type Picked = { tone: TokenTone; label: string };
const isLeafFor = (n: MenuNode, p: Picked) => n.pick?.type === 'token' && n.pick.tone === p.tone && n.pick.label === p.label;

/** The folders above a leaf, from the top. */
function trailTo(nodes: MenuNode[], p: Picked, way: MenuNode[] = []): MenuNode[] | null {
  for (const n of nodes) {
    if (n.children) { const hit = trailTo(n.children, p, [...way, n]); if (hit) return hit; }
    else if (isLeafFor(n, p)) return way;
  }
  return null;
}

/** Every item below these nodes, each with where it sits, for searching from above. */
function flatten(nodes: MenuNode[], way = ''): { node: MenuNode; way: string }[] {
  return nodes.flatMap((n) => (n.children ? flatten(n.children, way ? `${way} › ${n.label}` : n.label) : [{ node: n, way }]));
}

const shownName = (p: Picked) => (p.tone === 'connector' && p.label.includes(' · ') ? p.label.split(' · ').slice(1).join(' · ') : p.label);
const appOf = (p: Picked) => (p.tone === 'connector' && p.label.includes(' · ') ? p.label.split(' · ')[0] : p.tone === 'fs' ? 'Freshservice' : undefined);

export function TokenDetail({ hit, onClose }: { hit: TokenHit; worker: WorkerId; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const root = useMemo(buildRoot, []);
  const start: Picked = { tone: hit.tone, label: hit.label };
  const [picked, setPicked] = useState<Picked>(start);
  const [path, setPath] = useState<string[]>(() => (trailTo(root, start) ?? []).map((n) => n.id));
  const [query, setQuery] = useState('');
  const [style, setStyle] = useState<CSSProperties>({ left: hit.x, top: hit.y + 8, visibility: 'hidden' });

  // The folders along the chain, and the list at its end.
  const trail: MenuNode[] = [];
  let level = root;
  for (const id of path) { const next = level.find((n) => n.id === id); if (!next?.children) break; trail.push(next); level = next.children; }

  const q = query.trim().toLowerCase();
  const rows = useMemo(() => {
    if (!q) return level.map((node) => ({ node, way: '' }));
    return flatten(level, trail.map((n) => n.label).join(' › ')).filter(({ node, way }) => `${way} ${node.label}`.toLowerCase().includes(q));
  }, [level, q]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const down = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) onClose(); };
    const key = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [onClose]);

  // Placement: below the tag if it fits, above if there is more room there, and never off the window. The list takes the height that is left.
  useLayoutEffect(() => {
    const vh = window.innerHeight; const vw = window.innerWidth; const gap = 8; const edge = 12;
    const below = vh - hit.y - gap - edge; const above = (hit.top ?? hit.y) - gap - edge;
    const width = Math.min(380, vw - edge * 2);
    const left = Math.max(edge, Math.min(hit.x, vw - width - edge));
    if (below >= Math.min(WANT, 320) || below >= above) {
      setStyle({ left, width, top: hit.y + gap, maxHeight: Math.max(240, Math.min(WANT, below)) });
    } else if (above >= 240) {
      setStyle({ left, width, bottom: vh - (hit.top ?? hit.y) + gap, maxHeight: Math.min(WANT, above) });
    } else {
      setStyle({ left, width, top: edge, maxHeight: vh - edge * 2 });
    }
  }, [hit.x, hit.y, hit.top]);

  const changed = picked.tone !== start.tone || picked.label !== start.label;
  const goUp = (to: number) => { setPath(path.slice(0, to)); setQuery(''); };
  const enter = (node: MenuNode, way: string) => {
    // From a search result, jump to where the item sits.
    if (way || query) { const trailIds = trailTo(root, { tone: (node.pick as { tone: TokenTone }).tone, label: (node.pick as { label: string }).label }); if (trailIds) setPath(trailIds.map((n) => n.id)); }
  };

  const save = () => {
    const line = hit.el.closest('.pr-line');
    const holder = document.createElement('template');
    holder.innerHTML = tok(picked.tone, picked.label);
    const next = holder.content.firstElementChild;
    if (next) hit.el.replaceWith(next);
    line?.dispatchEvent(new Event('input', { bubbles: true }));
    onClose();
  };

  const mark = appOf(picked);
  return (
    <div ref={box} className="pr-chain" style={style} role="dialog" aria-label={`${KIND[picked.tone]}: ${shownName(picked)}`}>
      <header className="pr-chain-head">
        <p className="pr-detail-k">{KIND[picked.tone]}</p>
        <h3 className="pr-chain-name">{mark ? <AppMark app={mark} /> : null}<span>{shownName(picked)}</span></h3>
      </header>

      <nav className="pr-chain-trail" aria-label="Where it is">
        <button type="button" className="pr-chain-crumb" onClick={() => goUp(0)} aria-current={trail.length === 0 ? 'location' : undefined}>All</button>
        {trail.map((n, i) => (
          <span key={n.id} className="pr-chain-seg">
            <Icon name="ChevronRight" size="sm" color="var(--color-icon-secondary)" />
            <button type="button" className="pr-chain-crumb" onClick={() => goUp(i + 1)} aria-current={i === trail.length - 1 ? 'location' : undefined}>{n.label}</button>
          </span>
        ))}
      </nav>

      <div className="pr-chain-find"><Search aria-label="Search this list" placeholder={trail.length ? `Search ${trail[trail.length - 1]!.label.toLowerCase()}` : 'Search everything'} value={query} onValueChange={setQuery} /></div>

      <ul className="pr-chain-list" role="listbox" aria-label="Choices">
        {rows.slice(0, SHOW).map(({ node, way }) => {
          const on = node.children ? false : isLeafFor(node, picked);
          return (
            <li key={node.id}>
              <button
                type="button"
                role="option"
                aria-selected={on}
                className={`pr-chain-row${on ? ' is-on' : ''}`}
                onClick={() => {
                  if (node.children) { setPath([...path, node.id]); setQuery(''); }
                  else if (node.pick?.type === 'token') { setPicked({ tone: node.pick.tone, label: node.pick.label }); if (way || query) enter(node, way); }
                }}
              >
                {node.app ? <AppMark app={node.app} /> : null}
                <span className="pr-chain-l">{node.label}{way ? <small>{way}</small> : node.hint ? <small>{node.hint}</small> : null}</span>
                {node.children ? <span className="pr-chain-n num">{node.children.length}</span> : null}
                {node.children ? <Icon name="ChevronRight" size="sm" color="currentColor" /> : on ? <Icon name="Check" size="sm" color="currentColor" /> : null}
              </button>
            </li>
          );
        })}
        {!rows.length ? <li className="pr-chain-none">Nothing matches “{query.trim()}”.</li> : null}
        {rows.length > SHOW ? <li className="pr-chain-none">{rows.length - SHOW} more. Type to narrow the list.</li> : null}
      </ul>

      <footer className="pr-chain-foot">
        <TextButton variant="secondary" size="default" type="button" onClick={onClose}>Cancel</TextButton>
        <TextButton variant="primary" size="default" type="button" disabled={!changed} onClick={save}>Save</TextButton>
      </footer>
    </div>
  );
}
