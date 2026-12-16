import { useEffect, useMemo, useState } from 'react';
import { HorizontalTabs, Icon, IconButton, Menu, Modal, RadioGroup, Search, TextButton, Tooltip } from '@freshworks/dew-components';
import {
  APP_DOCS, KC_WORKSPACES, KNOWLEDGE_APPS, appDocPlace, dispatchStudio, getStudioState, categoryScope, useStudio, workerById, workers, type KnowledgeStatus,
  type KnowledgeFile, type WorkerId,
} from '../../../lib/studio';
import { ConnectPresentation } from '../../../components/ConnectPresentation';
import { AppMark } from '../jobs/AppMark';
import { KnowledgeStatusTag } from '../../../components/ui/StatusTag';
import { useNote } from '../rollout/useNote';
import { useConnectedView } from './connectedView';
import { useReferences } from './references';
import { SourceSheet } from './SourceSheet';
import { AddKnowledge } from './AddKnowledge';
import { DocsSheet } from './DocsSheet';
import { FilesSheet } from './FilesSheet';
import './library.css';

/*
  Knowledge, as one library. Everything a worker answers from sits in a single list (Freshservice categories, documents
  from connected apps, and files), with the sources above it as filters. "Add knowledge" is the one way in: drop files,
  or bring something in from a source. Every item has a three-dot menu; nothing needs a separate page to manage.

  Built to grow: a new kind of source (a website, later) is one more tile and one more row type, not a new page.
*/

const APPS = KNOWLEDGE_APPS;
type App = (typeof APPS)[number];
/** `apps` is every connected app (Confluence, Google Drive, SharePoint and any later one) as one tab, with its own source filter beside the search. */
type Filter = 'all' | 'Freshservice' | 'Service Catalog' | 'files' | 'web' | 'apps';

type Row = {
  key: string;
  source: 'Freshservice' | 'Service Catalog' | 'files' | 'web' | App;
  name: string;
  sub: string;
  meta: string;
  when: string;
  status: KnowledgeStatus;
  file?: KnowledgeFile;
  doc?: { app: App; id: string };
  group?: number;
  /** Knowledge Curator: the whole IT Support workspace, in one row. */
  workspace?: true;
};

/** The Note icon from the design, in its soft tile: how a file is drawn everywhere in Knowledge. */
export function NoteMark({ size = 40 }: { size?: number }) {
  return (
    <span className="kn-note" style={{ width: size, height: size }} aria-hidden="true">
      <Icon name="Note" size="md" color="currentColor" />
    </span>
  );
}

/** A file's own icon, from Dew's document types (PDF, Word, Excel, PowerPoint, text), in the same soft tile as every other mark. */
const DOCUTYPE: Record<KnowledgeFile['kind'], string> = { PDF: 'Docutype/Pdf', DOCX: 'Docutype/Docx', XLSX: 'Docutype/Xlsx', PPTX: 'Docutype/Pptx', TXT: 'Docutype/Txt' };
/** One Dew icon colour per kind, so a PDF, a Word file, a sheet and a deck tell apart at a glance. */
const DOCTONE: Record<KnowledgeFile['kind'], string> = { PDF: 'var(--color-icon-semantic-error)', DOCX: 'var(--color-icon-semantic-info)', XLSX: 'var(--color-icon-semantic-success)', PPTX: 'var(--color-icon-semantic-warning)', TXT: 'var(--color-icon-secondary)' };
const KIND_NAME: Record<KnowledgeFile['kind'], string> = { PDF: 'PDF document', DOCX: 'Word document', XLSX: 'Excel spreadsheet', PPTX: 'PowerPoint presentation', TXT: 'Text file' };
export function FileMark({ kind, size = 32 }: { kind: KnowledgeFile['kind']; size?: number }) {
  return (
    <span className="kn-note kn-filemark" style={{ width: size, height: size }} role="img" aria-label={KIND_NAME[kind]} title={KIND_NAME[kind]}>
      <Icon name={DOCUTYPE[kind] as never} size="lg" color={DOCTONE[kind]} />
    </span>
  );
}

/** A website's mark: the globe, in the same soft tile. */
export function WebMark({ size = 32 }: { size?: number }) {
  return <span className="kn-note" style={{ width: size, height: size }} aria-hidden="true"><Icon name="GlobalInternet" size="md" color="currentColor" /></span>;
}

/** What the button says you are choosing: documents from a drive or a site, pages from a wiki. */
const chooseWord = (app: App) => `${APP_DOCS[app]!.place}s`;

/** A connected app's card shows this many items, at most. The rest are one tap away in View all. */
const LIMIT = 5;

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** The lock on Knowledge Curator's IT workspace row, with Dew's tooltip saying why. A server render has no document, so it shows the lock alone. */
function LockTip() {
  const why = 'Knowledge Curator reads the whole IT workspace. It cannot be removed or narrowed.';
  const lock = <span className="kl-lock" role="img" aria-label={`Built in. ${why}`} tabIndex={0}><Icon name="Lock" size="sm" color="currentColor" /></span>;
  return typeof document === 'undefined' ? lock : <Tooltip content={why} placement="top">{lock}</Tooltip>;
}

export function KnowledgeLibrary({ worker }: { worker: WorkerId }) {
  const state = useStudio();
  const { note, toast } = useNote();
  const info = workerById(worker);
  const short = info.name;
  const [picked, setFilter] = useState<Filter>('all');
  // Inside Connected apps: all of them, or one.
  const [query, setQuery] = useState('');
  // Connected apps: which cards show their whole list (inside a scroll area) instead of the first five.
  const [view] = useConnectedView();
  // The chip version: which chip is chosen. Until one is, it is the first app that was connected.
  const [chipPick, setChipPick] = useState<App | null>(null);
  const [openApps, setOpenApps] = useState<Set<App>>(new Set());
  const [adding, setAdding] = useState(false);
  const backToAdd = () => { setCategories(false); setCatalogOpen(false); setDocs(null); setFilesOpen(false); setViaAdd(false); setAdding(true); };
  const [categories, setCategories] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [webOpen, setWebOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  // A source opened from Add knowledge has a Back button to the list of sources.
  const [viaAdd, setViaAdd] = useState(false);
  const [docs, setDocs] = useState<{ app: App; place?: string } | null>(null);
  const [connecting, setConnecting] = useState<{ app: App; place?: string } | null>(null);
  // Files that were just added read for a moment before they are ready.
  const [reading, setReading] = useState<string[]>([]);
  // Deleting a file or a website asks first: only for this worker, or for every worker that has it.
  const [deleting, setDeleting] = useState<{ row: Row; scope: 'this' | 'all' } | null>(null);
  const refs = useReferences(worker);
  // The row whose menu is open. Show as references is a switch, so choosing it leaves the menu open; the rest close it.
  const [menuRow, setMenuRow] = useState<string | null>(null);
  useEffect(() => {
    if (!reading.length) return undefined;
    const timer = window.setTimeout(() => setReading([]), 2600);
    return () => window.clearTimeout(timer);
  }, [reading]);

  const sources = state.sources[worker];
  const fsIndex = sources.findIndex((source) => source.app === 'Freshservice');
  const fs = fsIndex >= 0 ? sources[fsIndex]! : null;
  const scIndex = sources.findIndex((source) => source.app === 'Freshservice Service Catalog');
  const sc = scIndex >= 0 && worker !== 'kc' ? sources[scIndex]! : null;
  const webIndex = sources.findIndex((source) => source.app === 'Public website');
  const web = webIndex >= 0 && worker !== 'kc' ? sources[webIndex]! : null;
  const connected = (app: App) => sources.some((source) => source.app === app);
  const picks = (app: App) => state.docPicks[`${worker}:${app}`] ?? [];
  // A file unticked in the Files picker stays there, and is not read, so it is not listed here.
  const [synced, setSynced] = useState<Record<string, string>>({});
  const files = (state.files[worker] ?? []).filter((file) => !(state.filesOff[worker] ?? []).includes(file.id));

  // Everything in one list, in source order: categories, then each app's documents, then files.
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    // Knowledge Curator reads the IT Support knowledge base as one row. Every category is chosen from the start; the Categories button opens the list.
    if (worker === 'kc' && fs) {
      const space = KC_WORKSPACES[0]!;
      const scope = categoryScope(fs);
      out.push({ key: 'ws:it', source: 'Freshservice', name: space.name, sub: `Freshservice knowledge base · ${plural(scope.categories, 'category', 'categories')} connected`, meta: plural(scope.categories, 'category', 'categories'), when: 'Always current', status: 'ready', workspace: true });
    }
    if (worker !== 'kc') fs?.folders.forEach((group, gi) => {
      if (group.locked || !group.items.some((item) => item.selected)) return;
      out.push({ key: `cat:${gi}`, source: 'Freshservice', name: group.group, sub: 'Freshservice knowledge base · Category', meta: '', when: 'Always current', status: 'ready', group: gi });
    });
    // The Service Catalog: chosen by category, the same way as the knowledge base.
    sc?.folders.forEach((group, gi) => {
      if (group.locked || !group.items.some((item) => item.selected)) return;
      out.push({ key: `sc:${gi}`, source: 'Service Catalog', name: group.group, sub: 'Freshservice Service Catalog · Category', meta: '', when: 'Always current', status: 'ready', group: gi });
    });
    for (const app of APPS) {
      if (!connected(app)) continue;
      // A place (a Confluence space, a Drive folder, a SharePoint site) is one row: it brings everything in it.
      for (const place of APP_DOCS[app]!.places) {
        if (!place.docs.length || !place.docs.every((item) => picks(app).includes(item.id))) continue;
        out.push({ key: `doc:${app}:${place.name}`, source: app, name: place.name, sub: `${app} · ${APP_DOCS[app]!.place}`, meta: '', when: 'Always current', status: 'ready', doc: { app, id: place.name } });
      }
    }
    // Websites: one row per site, only the address. What is on it is not listed.
    web?.folders.forEach((group, gi) => {
      if (group.locked || !group.items.some((item) => item.selected)) return;
      const pages = group.items.reduce((sum, item) => sum + (item.selected ? item.count : 0), 0);
      out.push({ key: `web:${group.group}`, source: 'web', name: group.group, sub: 'Website', meta: plural(pages, 'URL'), when: synced[`web:${group.group}`] ?? '2 days ago', status: reading.includes(`web:${group.group}`) ? 'reading' : 'ready', group: gi });
    });
    for (const file of files) out.push({ key: `file:${file.id}`, source: 'files', name: file.name, sub: 'File', meta: `${file.kind} · ${file.size}`, when: file.added, status: reading.includes(file.id) ? 'reading' : 'ready', file });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fs, web, state.docPicks, files, reading, sources, synced]);

  const count = (source: Row['source']) => rows.filter((row) => row.source === source).length;
  const connectedApps = APPS.filter((app) => connected(app));

  // One row, and only what exists: a source joins it the moment it has something in it. Everything else (a place not connected yet, websites later) lives in Add knowledge.
  const chips: { id: Filter; name: string; mark: React.ReactNode; n: number }[] = [
    { id: 'all', name: 'All', mark: null, n: rows.length },
    ...(fs ? [{ id: 'Freshservice' as Filter, name: 'Freshservice', mark: <AppMark app="Freshservice knowledge base" />, n: count('Freshservice') }] : []),
    ...(count('Service Catalog') ? [{ id: 'Service Catalog' as Filter, name: 'Service Catalog', mark: <AppMark app="Freshservice Service Catalog" />, n: count('Service Catalog') }] : []),
    ...(files.length ? [{ id: 'files' as Filter, name: 'Files', mark: <NoteMark size={20} />, n: files.length }] : []),
    ...(count('web') ? [{ id: 'web' as Filter, name: 'Websites', mark: <WebMark size={20} />, n: count('web') }] : []),
    ...(connectedApps.length ? [{ id: 'apps' as Filter, name: 'Connected apps', mark: null, n: connectedApps.length }] : []),
  ];
  // If what was picked is gone (the last file deleted), the list goes back to everything.
  const filter: Filter = chips.some((chip) => chip.id === picked) ? picked : 'all';

  const inFilter = (row: Row) => (filter === 'all' ? true : filter === 'apps' ? (APPS as readonly string[]).includes(row.source) : row.source === filter);
  const shown = rows.filter((row) => inFilter(row) && `${row.name} ${row.sub}`.toLowerCase().includes(query.trim().toLowerCase()));

  /* ---- Actions -------------------------------------------------------------- */
  const deleteFile = (file: KnowledgeFile) => {
    dispatchStudio({ type: 'fileRemove', worker, id: file.id });
    note(`${file.name} deleted.`, () => dispatchStudio({ type: 'fileAdd', worker, files: [file] }));
  };
  const removeDoc = (app: App, place: string) => {
    const before = picks(app);
    const ids = APP_DOCS[app]!.places.find((item) => item.name === place)?.docs.map((item) => item.id) ?? [];
    dispatchStudio({ type: 'docPicks', worker, app, ids: before.filter((item) => !ids.includes(item)) });
    note(`Removed from ${short}.`, () => dispatchStudio({ type: 'docPicks', worker, app, ids: before }));
  };
  const removeCategory = (group: number, name: string) => {
    dispatchStudio({ type: 'srcGroup', worker, index: fsIndex, group });
    note(`${name} removed. ${short} no longer reads it.`, () => dispatchStudio({ type: 'srcGroup', worker, index: fsIndex, group }));
  };
  const removeCatalogCategory = (group: number, name: string) => {
    dispatchStudio({ type: 'srcGroup', worker, index: scIndex, group });
    note(`${name} removed. ${short} no longer reads it.`, () => dispatchStudio({ type: 'srcGroup', worker, index: scIndex, group }));
  };
  const removeSite = (group: number, name: string) => {
    dispatchStudio({ type: 'srcGroup', worker, index: webIndex, group });
    note(`${name} removed. ${short} no longer reads it.`, () => dispatchStudio({ type: 'srcGroup', worker, index: webIndex, group }));
  };
  /** Resync is for websites only: the site's URLs are read again, so its row shows Processing for a moment and its Last updated becomes Just now. */
  const resyncSite = (domain: string) => { setReading((now) => [...now, `web:${domain}`]); setSynced((now) => ({ ...now, [`web:${domain}`]: 'Just now' })); note(`${domain} is syncing again.`); };
  /** The other workers that have a file of this name. */
  const otherFileReaders = (name: string) => workers.filter((w) => w.id !== worker && (state.files[w.id] ?? []).some((file) => file.name === name));
  /** Delete a file for every worker that has it: one undo puts it back for each. */
  const deleteFileEverywhere = (file: KnowledgeFile) => {
    const holders = [worker, ...otherFileReaders(file.name).map((w) => w.id)] as WorkerId[];
    const copies = holders.map((id) => ({ id, file: (getStudioState().files[id] ?? []).find((item) => item.name === file.name)! }));
    dispatchStudio({ type: 'fileRemoveAll', name: file.name });
    note(`${file.name} deleted for ${holders.length === 1 ? short : `${holders.length} workers`}.`, () => copies.forEach((c) => dispatchStudio({ type: 'fileAdd', worker: c.id, files: [c.file] })));
  };
  /** The other workers that read this website right now. */
  const otherReaders = (domain: string) => workers.filter((w) => w.id !== worker && w.id !== 'kc' && state.sources[w.id].some((source) => source.app === 'Public website' && source.folders.some((group) => group.group === domain && group.items.some((item) => item.selected))));
  /** Remove from every worker that reads it: one undo puts it back for each of them. */
  const removeSiteEverywhere = (domain: string) => {
    const holders = [{ id: worker } , ...otherReaders(domain)].map((w) => w.id as WorkerId);
    dispatchStudio({ type: 'webRemoveAll', domain });
    note(`${domain} removed from ${holders.length} workers.`, () => holders.forEach((id) => {
      const index = getStudioState().sources[id].findIndex((source) => source.app === 'Public website');
      const group = getStudioState().sources[id][index]?.folders.findIndex((g) => g.group === domain) ?? -1;
      if (index >= 0 && group >= 0) dispatchStudio({ type: 'srcGroup', worker: id, index, group });
    }));
  };
  /** A place was tapped in Add knowledge: open it to choose, connecting its app first when it is not connected yet. */
  const openSource = (source: 'Freshservice' | 'Service Catalog' | 'files' | 'web' | App, place?: string) => {
    setAdding(false);
    setViaAdd(true);
    if (source === 'Service Catalog') {
      if (sources.findIndex((item) => item.app === 'Freshservice Service Catalog') < 0) dispatchStudio({ type: 'srcAdd', worker, app: 'Freshservice Service Catalog' });
      setCatalogOpen(true);
      return;
    }
    if (source === 'web') {
      // A website needs no sign-in: add it, then choose its pages.
      const index = sources.findIndex((item) => item.app === 'Public website');
      if (index < 0) dispatchStudio({ type: 'srcAdd', worker, app: 'Public website' });
      setWebOpen(true);
      return;
    }
    if (source === 'files') { setFilesOpen(true); return; }
    if (source === 'Freshservice') { setCategories(true); return; }
    if (connected(source)) setDocs({ app: source, place }); else setConnecting({ app: source, place });
  };

  /* ---- Pieces --------------------------------------------------------------- */
  const empty = (): React.ReactNode => {
    if (query.trim()) return <p className="kl-empty">Nothing matches “{query.trim()}”.</p>;
    if (filter === 'Freshservice') return <Prompt text="No categories chosen yet." action="Choose categories" onClick={() => setCategories(true)} />;
    if (filter === 'Service Catalog') return <Prompt text="No categories chosen yet." action="Choose catalog" onClick={() => openSource('Service Catalog')} />;
    if (filter === 'web') return <Prompt text="No websites yet." action="Add a website" onClick={() => setAdding(true)} />;
    if (filter === 'files') return <Prompt text={`No files yet. Drop PDFs and documents, and ${short} reads them straight away.`} action="Choose files" onClick={() => setAdding(true)} />;
    if (filter === 'apps') return <Prompt text="Nothing chosen in your connected apps yet." action="Add knowledge" onClick={() => setAdding(true)} />;
    return <Prompt text={`${short} has nothing to answer from yet.`} action="Add knowledge" onClick={() => setAdding(true)} />;
  };

  /** The menu of a file or a website: references, resync, the learnings, and delete (which asks for this worker or for all). */
  const manage = (file = false) => [
    { value: 'references', label: 'Show as references', description: 'If enabled, this will appear as sources in the response.', prefixIcon: 'BookGuide' as const },
    { value: 'resync', label: 'Resync and learn', prefixIcon: 'Refresh' as const },
    { value: 'learnings', label: 'Download', prefixIcon: 'Download' as const },
    { value: 'delete', label: 'Delete', prefixIcon: 'Delete' as const },
  ].filter((option) => !(file && option.value === 'resync'));

  /** A connector has no file size, so its table drops the Size column; every other list shows a dash where a row has no size. */
  const renderRow = (row: Row, noSize = false) => (
              <div key={row.key} className={`kl-tr${row.status === 'reading' ? ' is-reading' : ''}`} role="row">
                <span className="kl-name" role="cell">
                  {row.source === 'files' ? <FileMark kind={row.file!.kind} /> : row.source === 'web' ? <WebMark /> : <AppMark app={row.source === 'Freshservice' ? 'Freshservice knowledge base' : row.source === 'Service Catalog' ? 'Freshservice Service Catalog' : row.source} />}
                  <span className="kl-name-text"><b title={row.name}>{row.name}</b><small>{row.sub}</small></span>
                </span>
                {noSize ? null : <span className="kl-cell" role="cell">{row.meta || <span className="kl-dash" aria-label="No size">–</span>}</span>}
                <span className="kl-cell" role="cell">{row.when}</span>
                <span className="kl-cell" role="cell"><KnowledgeStatusTag status={row.status} /></span>
                <span className="kl-act" role="cell">
                  {row.workspace ? <span className="kl-locked"><LockTip /></span> : (
                  <Menu
                      aria-label={`Actions for ${row.name}`}
                      open={menuRow === row.key}
                      onOpenChange={(open) => setMenuRow(open ? row.key : null)}
                      closeOnClick={false}
                      popupWidth="auto"
                      classNames={{ popup: `kl-menu${row.file || row.source === 'web' ? ` has-refs${refs.isOn(row.key) ? ' is-refs-on' : ''}` : ''}` }}
                      positioner={{ side: 'bottom', align: 'end', sideOffset: 4 }}
                      options={row.file
                        ? manage(true)
                        : row.doc
                          ? [{ value: 'open', label: `Open in ${row.doc.app}`, prefixIcon: 'NewTab' }, { value: 'remove', label: `Remove from ${short}`, prefixIcon: 'Delete' }]
                          : row.source === 'web'
                            ? manage()
                            : row.workspace
                            ? [{ value: 'choose', label: 'See what it reads', prefixIcon: 'Edit' }]
                            : [{ value: 'choose', label: row.source === 'Service Catalog' ? 'Choose catalog' : 'Choose categories', prefixIcon: 'Edit' }, { value: 'remove', label: `Remove from ${short}`, prefixIcon: 'Delete' }]}
                      onClick={(option) => {
                        if (option.value !== 'references') setMenuRow(null);
                        if (option.value === 'references') { const on = !refs.isOn(row.key); refs.set(row.key, on); note(on ? `${row.name} shows as a source in answers.` : `${row.name} no longer shows as a source.`); }
                        else if (option.value === 'learnings') note(`Downloading what ${short} learned from ${row.name}.`);
                        else if (option.value === 'delete') setDeleting({ row, scope: 'this' });
                        else if (option.value === 'download') note(`Downloading ${row.name}.`);
                        else if (option.value === 'open' && row.doc) note(`Opening ${row.name} in ${row.doc.app}.`);
                        else if (option.value === 'remove' && row.doc) removeDoc(row.doc.app, row.doc.id);
                        else if (option.value === 'resync' && row.source === 'web') resyncSite(row.name);
                        else if (option.value === 'remove' && row.source === 'web' && row.group !== undefined) removeSite(row.group, row.name);
                        else if (option.value === 'remove' && row.source === 'Service Catalog' && row.group !== undefined) removeCatalogCategory(row.group, row.name);
                        else if (option.value === 'remove' && row.group !== undefined) removeCategory(row.group, row.name);
                        else if (option.value === 'choose' && row.source === 'Service Catalog') setCatalogOpen(true);
                        else if (option.value === 'choose') setCategories(true);
                      }}
                      slots={{ trigger: <IconButton size="mini" iconName="MoreHorizontal" aria-label={`Actions for ${row.name}`} /> }}
                    />
  
                  )}
                </span>
              </div>
  );

  /* ---- Connected apps: a card for each app, five items at most, and View all ------------------------------------------ */
  const needle = query.trim().toLowerCase();
  const appItems = (a: App) => rows.filter((row) => row.source === a && `${row.name} ${row.sub}`.toLowerCase().includes(needle));
  const scopeOf = (a: App) => {
    const places = new Set(picks(a).map((id) => appDocPlace(a, id)));
    return places.size ? plural(places.size, APP_DOCS[a]!.place) : 'Nothing chosen yet';
  };
  const flip = <T,>(set: Set<T>, value: T) => { const next = new Set(set); if (next.has(value)) next.delete(value); else next.add(value); return next; };
  const cardApps = connectedApps.filter((a) => !needle || appItems(a).length);
  // Connection order, not catalogue order: the first app connected is the first chip, and the one chosen to begin with.
  const connectionOrder = [...new Set(sources.map((source) => source.app).filter((name): name is App => (APPS as readonly string[]).includes(name)))];
  const chipApp: App | undefined = chipPick && connectionOrder.includes(chipPick) ? chipPick : connectionOrder[0];

  /** One app as a card. In the chip version it shows everything it has (the list scrolls inside); in the cards version, five items and View all. */
  const appCard = (a: App, whole: boolean) => {
    const list = appItems(a);
    const id = `kl-app-${a.replace(/\s+/g, '-').toLowerCase()}`;
    const noun = APP_DOCS[a]!.noun;
    const open = whole || openApps.has(a);
    return (
      <section key={a} className="kl-appcard" id={whole ? `${id}-panel` : undefined} role={whole ? 'tabpanel' : undefined} aria-labelledby={whole ? `${id}-chip` : id}>
        <header className="kl-app-h">
          <AppMark app={a} />
          <span className="kl-app-t"><b id={id}>{a}</b><small>{scopeOf(a)} · {plural(appItems(a).length, noun.one, noun.many)}</small></span>
          <TextButton variant="secondary" type="button" onClick={() => setDocs({ app: a })}>Choose {chooseWord(a)}</TextButton>
        </header>
        {list.length ? (
          <div
            id={`${id}-rows`}
            className={`kl-table kl-appscroll is-nosize${open ? ' is-open' : ''}`}
            role="table"
            aria-label={`${a} knowledge`}
          >
            <div className="kl-tr is-head" role="row">
              <span role="columnheader">Name</span><span role="columnheader">Last updated</span><span role="columnheader">Status</span><span role="columnheader"><span className="kl-sr">Actions</span></span>
            </div>
            {(open ? list : list.slice(0, LIMIT)).map((row, index) => (index >= LIMIT && !whole ? <div key={row.key} className="kl-extra">{renderRow(row, true)}</div> : renderRow(row, true)))}
          </div>
        ) : (
          <p className="kl-empty is-app">{needle ? `Nothing in ${a} matches “${query.trim()}”.` : `Nothing chosen in ${a} yet. ${short} reads only what you choose.`}</p>
        )}
        {list.length > LIMIT && !whole ? (
          <footer className="kl-app-f">
            <TextButton variant="link" size="mini" type="button" suffixIcon={open ? 'ChevronUp' : 'ChevronDown'} aria-expanded={open} aria-controls={`${id}-rows`} onClick={() => setOpenApps((now) => flip(now, a))}>
              {open ? 'Show fewer' : `View all (${list.length})`}
            </TextButton>
            <span>{open ? `All ${list.length} ${noun.many}` : `Showing ${LIMIT} of ${list.length}`}</span>
          </footer>
        ) : null}
      </section>
    );
  };

  const search = <Search className="kl-search" aria-label="Search knowledge" placeholder="Search knowledge" value={query} onValueChange={setQuery} />;
  const appsView = view === 'chips' && chipApp ? (
    <div className="kl-appsview">
      {/* The chips are the filter, so the search sits level with them: one row, chips on the left and search on the right. The tab already says Connected apps. */}
      <h2 id="kl-lib-h" className="kl-sr">Connected apps</h2>
      <div className="kl-chiprow">
        {/* One chip for each connected app, every one in view; they wrap onto a second line instead of hiding behind a menu. */}
        <div className="kl-chips" role="tablist" aria-label="Connected apps">
          {connectionOrder.map((a) => (
            <button key={a} id={`kl-app-${a.replace(/\s+/g, '-').toLowerCase()}-chip`} type="button" role="tab" aria-selected={a === chipApp} aria-controls={`kl-app-${a.replace(/\s+/g, '-').toLowerCase()}-panel`} className={`kl-chip${a === chipApp ? ' is-on' : ''}`} onClick={() => setChipPick(a)}>
              <AppMark app={a} />
              <span>{a}</span>
            </button>
          ))}
        </div>
        {search}
      </div>
      {appCard(chipApp, true)}
    </div>
  ) : (
    <div className="kl-appsview">
      <div className="kl-bar kl-appsbar">
        <h2 id="kl-lib-h">Connected apps<span>{connectedApps.length}</span></h2>
        {search}
      </div>
      {cardApps.length ? <div className="kl-appcards">{cardApps.map((a) => appCard(a, false))}</div> : empty()}
    </div>
  );

  return (
    <div className="kl">
      {/* One row: the sources as Dew tabs (only what exists; a long row folds into More), and the one action at the end. */}
      <div className="kl-top">
        <HorizontalTabs className="kl-tabs" value={filter} onValueChange={(next) => setFilter(next as Filter)}>
          <HorizontalTabs.List aria-label="Filter by source">
            {chips.map((chip) => <HorizontalTabs.Trigger key={chip.id} value={chip.id} badge={chip.n}>{chip.name}</HorizontalTabs.Trigger>)}
          </HorizontalTabs.List>
        </HorizontalTabs>
        <TextButton variant="primary" type="button" prefixIcon="CirclePlus" onClick={() => setAdding(true)}>Add knowledge</TextButton>
      </div>

      {filter === 'apps' ? appsView : <section className="kl-lib" aria-labelledby="kl-lib-h">
        <div className="kl-bar">
          <h2 id="kl-lib-h">{filter === 'all' ? 'All knowledge' : filter === 'files' ? 'Files' : filter === 'web' ? 'Websites' : filter === 'Freshservice' ? 'Freshservice knowledge base' : filter === 'Service Catalog' ? 'Freshservice Service Catalog' : filter}<span>{shown.length}</span></h2>
          <Search className="kl-search" aria-label="Search knowledge" placeholder="Search knowledge" value={query} onValueChange={setQuery} />
          {worker === 'kc' && (filter === 'all' || filter === 'Freshservice') ? <TextButton variant="secondary" type="button" prefixIcon="Lock" onClick={() => { setViaAdd(false); setCategories(true); }}>View categories</TextButton> : null}
          {filter === 'Freshservice' && worker !== 'kc' ? <TextButton variant="secondary" type="button" onClick={() => { setViaAdd(false); setCategories(true); }}>Choose categories</TextButton> : null}
          {filter === 'Service Catalog' ? <TextButton variant="secondary" type="button" onClick={() => { setViaAdd(false); openSource('Service Catalog'); setViaAdd(false); }}>Choose catalog</TextButton> : null}
          {filter === 'files' ? <TextButton variant="secondary" type="button" onClick={() => { setViaAdd(false); setFilesOpen(true); }}>Choose files</TextButton> : null}
          {filter === 'web' ? <TextButton variant="secondary" type="button" onClick={() => { setViaAdd(false); setWebOpen(true); }}>Choose websites</TextButton> : null}
        </div>

        {shown.length ? (
          <div className="kl-table" role="table" aria-label="Knowledge">
            <div className="kl-tr is-head" role="row">
              <span role="columnheader">Name</span>
              <span role="columnheader">Size</span>
              <span role="columnheader">Last updated</span>
              <span role="columnheader">Status</span>
              <span role="columnheader"><span className="kl-sr">Actions</span></span>
            </div>
            {shown.map((row) => renderRow(row))}
          </div>
        ) : empty()}
      </section>}

      {adding ? <AddKnowledge worker={worker} connected={connected} onClose={() => setAdding(false)} onSource={openSource} /> : null}
      {filesOpen ? <FilesSheet worker={worker} onProcessing={(ids) => { if (!ids.length) return; setReading(ids); note(`${plural(ids.length, 'file')} added. ${short} is processing ${ids.length === 1 ? 'it' : 'them'} now.`); }} onClose={() => { setFilesOpen(false); setViaAdd(false); }} onBack={viaAdd ? backToAdd : undefined} onSaved={(n, total) => { backToAdd(); note(`${short} reads ${n} of ${plural(total, 'file')}.`); }} /> : null}
      {webOpen && sources.findIndex((item) => item.app === 'Public website') >= 0 ? <SourceSheet worker={worker} index={sources.findIndex((item) => item.app === 'Public website')} onSiteAdded={(domain) => { setReading((now) => [...now, `web:${domain}`]); note(`${domain} added. ${short} is processing it now.`); }} onClose={() => { setWebOpen(false); setViaAdd(false); }} onBack={viaAdd ? () => { setWebOpen(false); backToAdd(); } : undefined} /> : null}
      {catalogOpen && scIndex >= 0 ? <SourceSheet worker={worker} index={scIndex} onClose={() => { setCatalogOpen(false); setViaAdd(false); }} onBack={viaAdd ? () => { setCatalogOpen(false); backToAdd(); } : undefined} /> : null}
      {categories && fsIndex >= 0 ? <SourceSheet worker={worker} index={fsIndex} readOnly={worker === 'kc'} onClose={() => { setCategories(false); setViaAdd(false); }} onBack={viaAdd ? backToAdd : undefined} /> : null}
      {docs ? <DocsSheet worker={worker} app={docs.app} place={docs.place} onClose={() => { setDocs(null); setViaAdd(false); }} onBack={viaAdd ? backToAdd : undefined} onSaved={(n) => { setDocs(null); setViaAdd(false); setFilter('apps'); note(`${short} now reads ${plural(n, APP_DOCS[docs.app]!.noun.one, APP_DOCS[docs.app]!.noun.many)} from ${docs.app}.`); }} /> : null}
      {connecting ? (
        <ConnectPresentation
          open
          app={connecting.app}
          access={`Read the ${APP_DOCS[connecting.app]!.noun.many} you choose`}
          onOpenChange={(open) => { if (!open) setConnecting(null); }}
          onApprove={() => { const { app, place } = connecting; dispatchStudio({ type: 'srcAdd', worker, app }); setConnecting(null); setDocs({ app, place }); note(`${app} connected. Choose what ${short} reads.`); }}
        />
      ) : null}
      <Modal open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <Modal.Content size="sm">
          {deleting ? (() => {
            const { row, scope } = deleting;
            const isFile = Boolean(row.file);
            const others = isFile ? otherFileReaders(row.name).length : otherReaders(row.name).length;
            const kind = isFile ? 'file' : 'URL';
            return (
              <>
                <Modal.Header title={`Remove or delete ${kind}?`} />
                <Modal.Body>
                  <RadioGroup
                    name="kl-delete-scope"
                    label="Choose an approach"
                    value={scope}
                    onChange={(_, value) => setDeleting({ row, scope: value as 'this' | 'all' })}
                    options={[
                      { value: 'this', label: `Remove ${kind} for ${short}`, helpText: `${short} will no longer learn from it. It stays available to ${others ? (others === 1 ? 'the other worker that uses' : `the ${others} other workers that use`) : 'any other worker that uses'} it.` },
                      { value: 'all', label: `Delete ${kind}, and remove from all workers`, helpText: `It will be permanently deleted and removed from ${others ? `all ${others + 1} workers` : 'every worker'}. Anything learned from it will be lost.` },
                    ]}
                  />
                </Modal.Body>
                <Modal.Footer>
                  <TextButton variant="secondary" type="button" onClick={() => setDeleting(null)}>Cancel</TextButton>
                  <TextButton
                    variant="destructive"
                    type="button"
                    onClick={() => {
                      if (row.file) { if (scope === 'all') deleteFileEverywhere(row.file); else deleteFile(row.file); }
                      else if (row.group !== undefined) { if (scope === 'all') removeSiteEverywhere(row.name); else removeSite(row.group, row.name); }
                      setDeleting(null);
                    }}
                  >
                    {scope === 'all' ? `Delete ${kind}` : `Remove ${kind}`}
                  </TextButton>
                </Modal.Footer>
              </>
            );
          })() : null}
        </Modal.Content>
      </Modal>
      {toast}
    </div>
  );
}

function Prompt({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <div className="kl-prompt">
      <p>{text}</p>
      <TextButton variant="secondary" size="mini" type="button" onClick={onClick}>{action}</TextButton>
    </div>
  );
}

