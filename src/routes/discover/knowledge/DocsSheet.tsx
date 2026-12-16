import { useState } from 'react';
import { Search, SliderPanel, TextButton } from '@freshworks/dew-components';
import { APP_DOCS, dispatchStudio, getStudioState, workerById, type AppPlace, type WorkerId } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { Box } from './SourceSheet';

/*
  A connected app, opened: where its knowledge lives (a Confluence space, a Drive folder, a SharePoint site), one row each.
  Tick the places the worker should read: a place brings everything in it, so there is no picking file by file.
  Nothing changes until Save.
*/
const plural = (word: string) => `${word}s`;
export function DocsSheet({ worker, app, place, onClose, onBack, onSaved }: { worker: WorkerId; app: string; /** Opened from Add knowledge: a way back to the other sources. */ onBack?: () => void; /** Open on one place only (a SharePoint site, a Drive folder). Without it, every place shows. */ place?: string; onClose: () => void; onSaved: (count: number) => void }) {
  const entry = APP_DOCS[app]!;
  const short = workerById(worker).name;
  const [chosen, setChosen] = useState<string[]>(() => getStudioState().docPicks[`${worker}:${app}`] ?? []);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const places = entry.places.filter((item) => (!place || item.name === place) && (!q || item.name.toLowerCase().includes(q)));
  const isOn = (item: AppPlace) => item.docs.length > 0 && item.docs.every((doc) => chosen.includes(doc.id));
  const toggle = (item: AppPlace) => setChosen((now) => (isOn(item) ? now.filter((id) => !item.docs.some((doc) => doc.id === id)) : [...new Set([...now, ...item.docs.map((doc) => doc.id)])]));
  const picked = entry.places.filter(isOn).length;
  const total = entry.places.reduce((sum, item) => sum + item.docs.length, 0);
  const allState = picked === 0 ? 'none' : picked === entry.places.length ? 'all' : 'some';
  const toggleAll = () => setChosen(picked === entry.places.length ? [] : entry.places.flatMap((item) => item.docs.map((doc) => doc.id)));
  const save = () => { dispatchStudio({ type: 'docPicks', worker, app, ids: chosen }); onSaved(picked); };

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label={`${app} ${plural(entry.place)}`}>
        <SliderPanel.Content.Heading
          customHeader={(
            <div className="kn-sheet-top">
            {onBack ? <TextButton variant="link" size="mini" type="button" prefixIcon="ArrowLeft" className="kn-sheet-back" aria-label="Back to Add knowledge" onClick={onBack}>Back</TextButton> : null}
            <div className="kn-sheet-head">
              <AppMark app={app} />
              <div>
                <h3>{app}</h3>
                <p>Choose the {plural(entry.place)} {short} reads.</p>
              </div>
            </div>
            </div>
          )}
        />
        <SliderPanel.Content.Body className="kn-sheet-body ds-body">
          <div className="ds-bar">
            <b>{picked} of {entry.places.length} selected</b>
            <Search className="ds-search" aria-label={`Search ${plural(entry.place)}`} placeholder="Search" value={query} onValueChange={setQuery} />
          </div>
          {/* The same layout as the Freshservice knowledge base: one bordered card, a header that selects every place, then a row for each. */}
          <div className="kn-tree kn-ws-tree">
            <div className="kn-ws">
              <button type="button" role="checkbox" aria-checked={allState === 'some' ? 'mixed' : allState === 'all'} className="kn-ws-head" onClick={toggleAll}>
                <Box state={allState} />
                <span className="kn-ws-ic" aria-hidden="true"><AppMark app={app} /></span>
                <span className="kn-ws-t"><b>{app}</b><small>Select all {entry.places.length} {plural(entry.place)}</small></span>
                <small className="kn-ws-n">{total.toLocaleString('en-US')} {entry.noun.many}</small>
              </button>
              <div className="kn-ws-body">
                {places.map((item) => (
                  <div key={item.name} className="kn-cat">
                    <button type="button" role="checkbox" aria-checked={isOn(item)} className="kn-cat-row" onClick={() => toggle(item)}>
                      <Box state={isOn(item) ? 'all' : 'none'} />
                      <b>{item.name}</b>
                      <small>{item.docs.length} {item.docs.length === 1 ? entry.noun.one : entry.noun.many}</small>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {q && !places.length ? <p className="kl-empty">Nothing matches “{query.trim()}”.</p> : null}
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="kn-sheet-foot ds-foot">
          <TextButton variant="secondary" type="button" onClick={onClose}>Cancel</TextButton>
          <TextButton variant="primary" type="button" onClick={save}>Add {plural(entry.place)}</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
