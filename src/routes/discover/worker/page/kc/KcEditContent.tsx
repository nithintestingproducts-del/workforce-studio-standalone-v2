import { useState } from 'react';
import { Icon, IconButton, TextButton, useToast } from '@freshworks/dew-components';
import { SourceIcon } from './KcSourceIcon';
import { CHANGE_LABEL, type ChangeKind, type RecChange } from './kcExternal';
import type { Rec } from './kcRecs';
import './kc-edit.css';

const NAME: Record<string, string> = { Confluence: 'Confluence', 'Google Drive': 'Google Drive', SharePoint: 'Microsoft SharePoint' };
const ICON: Record<ChangeKind, 'CirclePlus' | 'CircleMinus' | 'Edit'> = { add: 'CirclePlus', remove: 'CircleMinus', edit: 'Edit' };
/** The title is "Update “Name”": the page says Edit content, then the article. */
const articleName = (rec: Rec) => rec.title.replace(/^Update “|”$/g, '');

function Change({ change, index, open, onToggle, onCopy }: { change: RecChange; index: number; open: boolean; onToggle: () => void; onCopy: () => void }) {
  return (
    <section className={`ke-change${open ? ' is-open' : ''}`} aria-label={`Change ${index + 1}`}>
      <header className="ke-change-h">
        <h4>Change {index + 1}</h4>
        <IconButton size="default" withBackground iconName={open ? 'ChevronUp' : 'ChevronDown'} aria-expanded={open} aria-label={`${open ? 'Collapse' : 'Expand'} change ${index + 1}`} onClick={onToggle} />
      </header>
      {open ? (
        <div className="ke-change-b">
          <div className={`ke-edit is-${change.kind}`}>
            <p className="ke-edit-k"><span className="ke-edit-ic"><Icon name={ICON[change.kind]} size="md" color="currentColor" /></span>{CHANGE_LABEL[change.kind]}</p>
            <p className="ke-edit-t"><mark>{change.text}</mark></p>
            <div className="ke-edit-a"><TextButton variant="secondary" size="mini" prefixIcon="Copy" type="button" onClick={onCopy}>Copy</TextButton></div>
          </div>
          <div className="ke-why">
            <p className="ke-why-h"><Icon name="AiResponse" size="md" color="currentColor" />Reasoning</p>
            <p className="ke-why-t">{change.reason}</p>
            <p className="ke-why-n">Suggestion based on <b>{change.tickets} tickets</b></p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Edit content, for an article in an app we cannot edit in place (Figma 49819:166147): the article and where it lives, then one card per
 * change. Each says what to add, remove or edit, with a Copy button, and the reasoning behind it with how many tickets it rests on.
 */
export function KcEditContent({ rec, onBack }: { rec: Rec; onBack: () => void }) {
  const { addSuccessToast } = useToast();
  const changes = rec.edits ?? [];
  const [shut, setShut] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setShut((now) => { const next = new Set(now); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const copy = (change: RecChange) => {
    try { void navigator.clipboard?.writeText(change.text); } catch { /* the toast still says what was meant */ }
    addSuccessToast({ message: 'Copied. Paste it into the document.', autoClose: true, timeout: 3000 });
  };
  return (
    <div className="ke-page" aria-label={`Edit content: ${articleName(rec)}`}>
      <header className="ke-head">
        <IconButton size="default" withBackground iconName="ArrowLeft" aria-label="Back to recommendations" onClick={onBack} />
        <div className="ke-head-t">
          <h3>Edit content - {articleName(rec)}</h3>
          <div className="ke-head-m">
            <span className="ke-source"><SourceIcon source={rec.source} className="ke-src" />{NAME[rec.source] ?? rec.source}</span>
            <TextButton variant="link" size="mini" suffixIcon="ArrowSlantUp" type="button" onClick={() => window.open(rec.url, '_blank', 'noopener,noreferrer')}>Go to document</TextButton>
          </div>
        </div>
      </header>
      <p className="ke-lead">{changes.length} {changes.length === 1 ? 'change' : 'changes'} to make in the document itself. Nothing is changed until you make them.</p>
      <div className="ke-list">
        {changes.map((change, index) => (
          <Change key={change.id} change={change} index={index} open={!shut.has(change.id)} onToggle={() => toggle(change.id)} onCopy={() => copy(change)} />
        ))}
      </div>
    </div>
  );
}
