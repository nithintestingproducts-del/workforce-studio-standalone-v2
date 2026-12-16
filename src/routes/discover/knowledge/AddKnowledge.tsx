import { Card, Icon, SliderPanel, TextButton } from '@freshworks/dew-components';
import { APP_DOCS, CURRENT_USER, categoryScope, sourceScope, KNOWLEDGE_APPS as APPS, useStudio, workerById, type KnowledgeFile, type WorkerId } from '../../../lib/studio';
import { AppMark } from '../jobs/AppMark';
import { NoteMark } from './KnowledgeLibrary';

/*
  Add knowledge: the one way in, in a slider. Every place knowledge can come from is one Dew Card, in order: the Freshservice
  knowledge base, the Service Catalog, Website, then Files and each app. A card that is connected opens its own picker (a second slider, with a
  Back link); one that is not connected has a Connect button. Files come in through the Files picker, not a drop zone.
*/

const KIND: Record<string, KnowledgeFile['kind']> = { pdf: 'PDF', doc: 'DOCX', docx: 'DOCX', xls: 'XLSX', xlsx: 'XLSX', csv: 'XLSX', ppt: 'PPTX', pptx: 'PPTX', txt: 'TXT', md: 'TXT' };
export const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md';
const size = (bytes: number) => (bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** A dropped or chosen file, as the worker will read it. Only its name, type and size are kept: nothing leaves the page. */
export const asKnowledge = (file: File, i: number): KnowledgeFile => ({
  id: `up-${Date.now()}-${i}`,
  name: file.name,
  kind: KIND[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? 'PDF',
  size: size(file.size),
  added: 'just now',
  by: CURRENT_USER,
});

export function AddKnowledge({ worker, connected, onClose, onSource }: {
  worker: WorkerId;
  connected: (app: (typeof APPS)[number]) => boolean;
  onClose: () => void;
  /** A source was tapped: the Freshservice knowledge base, or an app with the place inside it that was tapped. */
  onSource: (source: 'Freshservice' | 'Service Catalog' | 'files' | 'web' | (typeof APPS)[number], place?: string) => void;
}) {
  const short = workerById(worker).name;
  const state = useStudio();
  const files = state.files[worker] ?? [];

  const fs = state.sources[worker].find((source) => source.app === 'Freshservice');
  const categories = fs ? categoryScope(fs).categories : 0;
  const sc = state.sources[worker].find((source) => source.app === 'Freshservice Service Catalog');
  const catalogs = sc ? categoryScope(sc).categories : 0;
  const web = state.sources[worker].find((source) => source.app === 'Public website');
  const webScope = web ? sourceScope(web) : { folders: 0 };
  const readFiles = files.filter((file) => !(state.filesOff[worker] ?? []).includes(file.id)).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const cards: { id: string; name: string; meta: string; mark: React.ReactNode; open?: () => void; connect?: () => void; soon?: boolean }[] = [
    { id: 'fs', name: 'Freshservice knowledge base', mark: <AppMark app="Freshservice knowledge base" />, meta: categories ? `${plural(categories, 'category', 'categories')} selected` : 'Choose categories', open: () => onSource('Freshservice') },
    // Knowledge Curator keeps your own articles current, so it does not read the Service Catalog.
    ...(worker === 'kc' ? [] : [{ id: 'sc', name: 'Freshservice Service Catalog', mark: <AppMark app="Freshservice Service Catalog" />, meta: catalogs ? `${plural(catalogs, 'category', 'categories')} selected` : 'Choose catalog', open: () => onSource('Service Catalog') }]),
    // Knowledge Curator keeps your own articles current, so it does not read a public website.
    ...(worker === 'kc' ? [] : [{ id: 'web', name: 'Website', mark: <span className="ak-web" aria-hidden="true"><Icon name="GlobalInternet" size="sm" color="currentColor" /></span>, meta: web ? `${plural(webScope.folders, 'site', 'sites')} selected` : 'Read your public help pages', open: () => onSource('web') }]),
    { id: 'files', name: 'Files', mark: <NoteMark size={32} />, meta: files.length ? `${readFiles} of ${plural(files.length, 'file', 'files')} selected` : 'Choose files', open: () => onSource('files') },
    ...APPS.map((app) => {
      const picked = state.docPicks[`${worker}:${app}`] ?? [];
      const n = APP_DOCS[app]!.places.filter((place) => place.docs.length > 0 && place.docs.every((doc) => picked.includes(doc.id))).length;
      return connected(app)
        ? { id: app, name: app, mark: <AppMark app={app} />, meta: n ? `${plural(n, APP_DOCS[app]!.place, `${APP_DOCS[app]!.place}s`)} selected` : `Choose ${APP_DOCS[app]!.place}s`, open: () => onSource(app) }
        : { id: app, name: app, mark: <AppMark app={app} />, meta: 'Not connected', connect: () => onSource(app) };
    }),
  ];

  return (
    <SliderPanel open onOpenChange={(open) => { if (!open) onClose(); }}>
      <SliderPanel.Content size="lg" placement="right" portalTarget={document.body} onClose={onClose} aria-label="Add knowledge">
        <SliderPanel.Content.Heading customHeader={<div className="kn-sheet-head ak-head"><div><h3>Add knowledge</h3><p>{short} reads it as soon as it is added, and every skill that reads knowledge can use it.</p></div></div>} />
        <SliderPanel.Content.Body className="ak-body">
          {/* Every place is one plain card the same way: connected ones open, the ones that are not connected say Connect. */}
          <ul className="ak-sources" aria-label="Sources">
            {cards.map((card) => (
              <li key={card.id}>
                {/* A Dew Card: a button when it opens something, a plain card with a Connect button when it does not. */}
                {card.open ? (
                  <Card as="button" type="button" variant="outlined" padding="md" interactive className="ak-card" onClick={card.open}>
                    <span className="ak-src-mark">{card.mark}</span>
                    <span className="ak-src-text"><b>{card.name}</b><small className="ak-state is-on">{card.meta}</small></span>
                    <Icon name="ChevronRight" size="sm" color="currentColor" />
                  </Card>
                ) : (
                  <Card variant="outlined" padding="md" className={`ak-card dew-static${card.soon ? ' is-soon' : ''}`}>
                    <span className="ak-src-mark">{card.mark}</span>
                    <span className="ak-src-text"><b>{card.name}</b><small className={`ak-state is-${card.soon ? 'soon' : 'off'}`}>{card.meta}</small></span>
                    {card.connect ? <TextButton variant="secondary" size="mini" type="button" aria-label={`Connect ${card.name}`} onClick={card.connect}>Connect</TextButton> : null}
                  </Card>
                )}
              </li>
            ))}
          </ul>
        </SliderPanel.Content.Body>
        <SliderPanel.Content.Footer className="kn-sheet-foot ds-foot">
          <TextButton variant="secondary" type="button" onClick={onClose}>Cancel</TextButton>
          <TextButton variant="primary" type="button" onClick={onClose}>Add knowledge</TextButton>
        </SliderPanel.Content.Footer>
      </SliderPanel.Content>
    </SliderPanel>
  );
}
