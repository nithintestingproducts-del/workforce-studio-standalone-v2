import { useMemo, useState } from 'react';
import { Checkbox, Modal, Search, TextButton } from '@freshworks/dew-components';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/StateViews';
import { useKc } from './useKc';
import {
  ALWAYS_EXCLUDED, countOf, leavesOf, nextOn, SCOPE_SOURCES, searchTree, selectedOf, selectedTotal, stateOf,
  type ScopeNode, type ScopeSource, type Selection,
} from './scopeTree';
import './kc-scope.css';

export function LockIcon() {
  return (
    <svg className="kst-lock" width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

const ADD_CHOICES = ['Google Drive', 'Confluence', 'SharePoint', 'PDF file'];

type RowProps = {
  node: ScopeNode;
  level: number;
  sel: Selection;
  open: Set<string>;
  visible: Set<string> | null;
  onOpen: (id: string) => void;
  onTick: (node: ScopeNode) => void;
  source?: ScopeSource;
  onToast: (text: string) => void;
};

function Row({ node, level, sel, open, visible, onOpen, onTick, source, onToast }: RowProps) {
  if (visible && !visible.has(node.id)) return null;
  const kids = node.children ?? [];
  const isOpen = open.has(node.id);
  const state = stateOf(node, sel);
  const total = countOf(node);
  const picked = selectedOf(node, sel);
  const countText = kids.length && state === 'mixed' ? `${picked.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}` : total.toLocaleString('en-US');
  return (
    <li className={`kst-item${source ? ' is-source' : ''}`}>
      <div className="kst-row" style={{ ['--lvl' as string]: level }}>
        {kids.length ? (
          <button type="button" className="kst-chev" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} ${node.name}`} onClick={() => onOpen(node.id)}>
            <i aria-hidden="true" />
          </button>
        ) : <span className="kst-chev is-blank" aria-hidden="true" />}
        <Checkbox
          checked={state === 'on'}
          isIndeterminate={state === 'mixed'}
          onChange={() => onTick(node)}
          label={node.name}
          aria-label={`${node.name}, ${countText} items`}
        />
        {source ? (
          <span className="kst-meta">
            <Badge tone={source.status === 'syncing' ? 'info' : 'success'} dot>{source.status === 'syncing' ? 'Syncing' : 'Connected'}</Badge>
            <span>{source.syncLabel}</span>
          </span>
        ) : <span />}
        <span className="kst-count">{countText}</span>
        {source && source.kind === 'external' ? (
          <span className="kst-actions">
            <TextButton variant="link" size="mini" type="button" aria-label={`Re-sync ${node.name}`} onClick={() => onToast('Sync started.')}>Re-sync</TextButton>
            <TextButton variant="link" size="mini" type="button" aria-label={`Remove ${node.name}`} onClick={() => onToast('Removing a source keeps its drafts. Not available in this demo.')}>Remove</TextButton>
          </span>
        ) : <span className="kst-actions" />}
      </div>
      {kids.length && isOpen ? (
        <ul className="kst-list" role="group" aria-label={node.name}>
          {kids.map((child) => (
            <Row key={child.id} node={child} level={level + 1} sel={sel} open={open} visible={visible} onOpen={onOpen} onTick={onTick} onToast={onToast} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/** Every place Knowledge Curator may read, as one tree. Tick a folder, or a whole source. Read-only, always. */
export function KcScopeTree() {
  const { state, dispatch, withUndo } = useKc();
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(['kb']));
  const [adding, setAdding] = useState(false);
  const found = useMemo(() => searchTree(SCOPE_SOURCES, query), [query]);
  const searching = query.trim().length > 0;
  const open = searching ? new Set([...openIds, ...found.open]) : openIds;
  const visible = searching ? found.visible : null;
  const sel = state.kcSel;
  const total = SCOPE_SOURCES.reduce((sum, source) => sum + countOf(source), 0);
  const picked = selectedTotal(sel);
  const nothing = searching && found.visible.size === 0;

  const toggleOpen = (id: string) => setOpenIds((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const tick = (node: ScopeNode) => withUndo({ type: 'kc-scope', ids: leavesOf(node).map((item) => item.id), on: nextOn(node, sel), label: node.name });
  const toast = (text: string) => dispatch({ type: 'toast', text });

  return (
    <section className="kst" id="sec_scope" aria-labelledby="kst-h">
      <h3 id="kst-h" className="kst-sr">What Knowledge Curator may read</h3>
      <div className="ui-card is-raised pad-none kst-card">
        <div className="kst-bar">
          <Search aria-label="Find a folder or source" placeholder="Find a folder or source" value={query} onValueChange={setQuery} onClear={() => setQuery('')} clearLabel="Clear search" />
          <p className="kst-sum" aria-live="polite"><b>{picked.toLocaleString('en-US')}</b> of {total.toLocaleString('en-US')} items selected</p>
          <TextButton variant="secondary" size="default" type="button" onClick={() => setAdding(true)}>Add source</TextButton>
        </div>
        {nothing ? (
          <EmptyState title="Nothing matches" body="Try a shorter word." />
        ) : (
          <ul className="kst-list is-root kst-scroll">
            {SCOPE_SOURCES.map((source) => (
              <Row key={source.id} node={source} level={0} sel={sel} open={open} visible={visible} onOpen={toggleOpen} onTick={tick} source={source} onToast={toast} />
            ))}
          </ul>
        )}
        <p className="kst-excl">
          <LockIcon />
          <span>Always excluded: {ALWAYS_EXCLUDED.join(', ')}.</span>
          <Badge tone="neutral">Locked</Badge>
        </p>
      </div>

      <Modal open={adding} onOpenChange={setAdding}>
        <Modal.Content size="sm">
          <Modal.Header title="Add a source" description="Read-only. You choose what it uses next." />
          <Modal.Body>
            <ul className="kst-add">
              {ADD_CHOICES.map((name) => (
                <li key={name}>
                  <TextButton variant="secondary" size="default" type="button" onClick={() => { setAdding(false); toast(`${name}: connect starts here (demo).`); }}>{name}</TextButton>
                </li>
              ))}
            </ul>
          </Modal.Body>
          <Modal.Footer>
            <TextButton variant="secondary" onClick={() => setAdding(false)}>Cancel</TextButton>
          </Modal.Footer>
        </Modal.Content>
      </Modal>
    </section>
  );
}
