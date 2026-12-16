import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { KNOWLEDGE_STATUS, FRESHNESS, APP_DOCS, KC_WORKSPACES, appDocs, categoryScope, dispatchStudio, getStudioState, jobSummary, kcChosenSpaces, kcSpaceScope, knowledgeReaders, knowledgeSourcesFor, sourceScope } from '../../../lib/studio';
import { KnowledgePage } from './KnowledgePage';

const render = (node: JSX.Element) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
beforeEach(() => dispatchStudio({ type: 'reset' }));

describe('Knowledge sources, per worker', () => {
  it('Ticket Resolver starts as one library: the sources as tabs, a heading, and one list', () => {
    const out = text(render(<KnowledgePage worker="tr" />));
    for (const phrase of ['Add knowledge', 'All knowledge', 'Freshservice', 'Files', 'Fixes and runbooks', 'VPN setup guide.pdf']) expect(out).toContain(phrase);
    // No summary sentence: the tabs and the list already say what is there.
    expect(out).not.toContain('answers from');
    // One row, and only what exists: a place that is not connected yet is not on the page, it is in Add knowledge.
    for (const absent of ['Confluence', 'Google Drive', 'SharePoint', 'Websites', 'Coming soon', 'Connect']) expect(out).not.toContain(absent);
    for (const gone of ['Sources it reads', 'Connect more', 'Read by', 'Upload', 'Public website', 'Notion']) expect(out).not.toContain(gone);
    expect(out).not.toMatch(/AI ready/);
  });

  it('counts the knowledge base in categories, never folders', () => {
    expect(text(render(<KnowledgePage worker="tr" />))).not.toMatch(/\bfolders?\b/i);
    const fs = getStudioState().sources.tr[0]!;
    // Nothing starts as half a category.
    expect(fs.folders.every((group) => group.items.every((item) => item.selected) || group.items.every((item) => !item.selected))).toBe(true);
    expect(categoryScope(fs)).toMatchObject({ categories: 1, items: 227 });
  });

  it('a place appears in the row once it is connected and chosen, as one row, with no count of pages against it, not file by file', () => {
    expect(text(render(<KnowledgePage worker="tr" />))).not.toContain('Confluence');
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    dispatchStudio({ type: 'docPicks', worker: 'tr', app: 'Confluence', ids: ['c-vpn', 'c-mfa', 'c-image', 'c-esc'] });
    const out = text(render(<KnowledgePage worker="tr" />));
    expect(out).toContain('Confluence');
    expect(out).toContain('IT Operations');
    expect(out).not.toContain('4 pages');
    expect(out).toContain('Always current');
    expect(out).not.toContain('VPN troubleshooting runbook');
  });
});

describe('choosing what a worker reads', () => {
  it('adding a source starts with nothing chosen and no skill reading it', () => {
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    const added = getStudioState().sources.tr[1]!;
    expect(added.name).toBe('Confluence');
    expect(sourceScope(added)).toMatchObject({ folders: 0, items: 0 });
    expect(added.readBy).toEqual([]);
    // Connecting chooses nothing: the library lists nothing from it until documents are picked.
    expect(text(render(<KnowledgePage worker="tr" />))).not.toContain('VPN troubleshooting runbook');
  });

  it('ticking a folder counts it; ticking a group ticks every item; a locked group cannot be ticked', () => {
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    dispatchStudio({ type: 'srcItem', worker: 'tr', index: 1, group: 0, item: 0 });
    expect(sourceScope(getStudioState().sources.tr[1]!)).toMatchObject({ folders: 1, items: 84 });
    dispatchStudio({ type: 'srcGroup', worker: 'tr', index: 1, group: 1 });
    expect(sourceScope(getStudioState().sources.tr[1]!).folders).toBe(3);
    dispatchStudio({ type: 'srcGroup', worker: 'tr', index: 0, group: 5 });
    expect(sourceScope(getStudioState().sources.tr[0]!).folders).toBe(3);
  });

  it('a skill that reads a source shows on the Jobs rows as soon as it is switched on, folders or not', () => {
    const before = jobSummary(getStudioState(), 'tr', 0).knowledge;
    dispatchStudio({ type: 'srcRemove', worker: 'tr', index: 0 });
    expect(knowledgeReaders(getStudioState(), 'tr').size).toBe(0);
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Confluence' });
    dispatchStudio({ type: 'srcSkill', worker: 'tr', index: 0, skill: 'tr2' });
    expect(knowledgeReaders(getStudioState(), 'tr').has('tr2')).toBe(true);
    expect(knowledgeSourcesFor(getStudioState(), 'tr', 'tr2').map((entry) => entry.source.app)).toEqual(['Confluence']);
    dispatchStudio({ type: 'srcItem', worker: 'tr', index: 0, group: 0, item: 0 });
    expect(knowledgeReaders(getStudioState(), 'tr').has('tr2')).toBe(true);
    expect(typeof before).toBe('boolean');
  });

  it('content types and permissions toggle, and removing a source removes it for that worker only', () => {
    dispatchStudio({ type: 'srcType', worker: 'tr', index: 0, kind: 2 });
    expect(getStudioState().sources.tr[0]!.contentTypes[2]!.on).toBe(true);
    dispatchStudio({ type: 'srcPerm', worker: 'tr', index: 0 });
    expect(getStudioState().sources.tr[0]!.respectPermissions).toBe(false);
    dispatchStudio({ type: 'srcRemove', worker: 'tr', index: 0 });
    expect(getStudioState().sources.tr).toHaveLength(0);
    expect(getStudioState().sources.kc).toHaveLength(1);
  });
});

describe('the source sheet', () => {
  it('shows only folders for all sources: Freshservice uses the workspace layout, others use a generic folder tree', () => {
    const src = readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8');
    expect(src).toContain("const simple = source.app === 'Freshservice' || isCatalog;");
    // All sources now show only folders: no "What to include", "Skills that read it", or "Only share what the person may see" sections.
    for (const heading of ['What to include', 'Skills that read it', 'Only share what the person may see']) expect(src).not.toContain(heading);
  });

  it('the Freshservice knowledge base always shares only what each person may see', () => {
    for (const worker of ['wc', 'tr', 'sh', 'hh', 'kc'] as const) {
      const fs = getStudioState().sources[worker].find((source) => source.app === 'Freshservice');
      if (fs) expect(fs.respectPermissions).toBe(true);
    }
  });
});

describe('Knowledge is the one place sources are chosen', () => {
  it('the source sheets carry no "Every skill follows this" note and no Applies to control', () => {
    const src = readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8');
    for (const gone of ['Every skill follows this.', 'kn-inherit', 'Nothing is set per skill', '<AppliesTo']) expect(src, gone).not.toContain(gone);
  });
});

describe('the Freshservice knowledge base sheet', () => {
  it('is chosen by category alone: a row for each category with its article count, and no folders under it', () => {
    const src = readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8');
    expect(src).toContain('there are no folders to pick from here');
    // Select all stays at the top, under the IT Support header, and a blocked category is not shown.
    expect(src).toContain('Select all {wsCategories.length} categories');
    expect(src).toContain('.filter(({ group }) => !group.locked)');
    const fs = getStudioState().sources.sh.find((source) => source.app === 'Freshservice')!;
    expect(fs.folders.map((group) => group.group)).toEqual(['Employee help', 'Email and collaboration', 'Fixes and runbooks', 'Software', 'Hardware', 'Security, HR, Finance']);
    // The blocked category stays blocked.
    expect(fs.folders[fs.folders.length - 1]!.locked).toBe(true);
  });
});

describe('the Knowledge page foot', () => {
  it('ends with the sources: no line about weak articles', () => {
    const out = text(render(<KnowledgePage worker="tr" />));
    expect(out).not.toContain('Weak articles');
    expect(out).not.toContain('Knowledge Curator can fix them');
  });
});

describe('Freshworker Knowledge', () => {
  it('is the same library the other workers have: its sources as tabs, and the list', () => {
    const out = text(render(<KnowledgePage worker="mc" />));
    for (const phrase of ['Add knowledge', 'All knowledge', 'Freshservice', 'Files']) expect(out).toContain(phrase);
    expect(out).not.toContain('No skill reads it yet');
    expect(getStudioState().sources.mc.map((source) => source.app)).toEqual(['Freshservice']);
    const fs = getStudioState().sources.mc[0]!;
    expect(fs.folders.map((group) => group.group)).toContain('Fixes and runbooks');
  });
});

describe('Knowledge Curator workspaces', () => {
  it('has four Freshservice workspaces, each with its own categories and folders', () => {
    expect(KC_WORKSPACES.map((space) => space.name)).toEqual(['IT Support', 'HR', 'Facilities', 'Finance']);
    for (const space of KC_WORKSPACES.slice(1)) expect(space.groups!.length, space.name).toBeGreaterThan(1);
  });

  it('choosing a folder in one workspace adds that workspace, and only its own folders count', () => {
    const fs = () => getStudioState().sources.kc.find((source) => source.app === 'Freshservice')!;
    const hr = KC_WORKSPACES[1]!;
    expect(kcChosenSpaces(getStudioState(), fs()).map((space) => space.name)).toEqual(['IT Support']);
    dispatchStudio({ type: 'kcSpaceGroup', space: 'HR', group: 0 });
    expect(kcSpaceScope(getStudioState(), fs(), hr)).toMatchObject({ folders: 3, items: 74 });
    expect(kcSpaceScope(getStudioState(), fs(), KC_WORKSPACES[2]!).folders).toBe(0);
    dispatchStudio({ type: 'kcSpaceItem', space: 'HR', group: 0, item: 0 });
    expect(kcSpaceScope(getStudioState(), fs(), hr).folders).toBe(2);
    expect(kcChosenSpaces(getStudioState(), fs()).map((space) => space.name)).toEqual(['IT Support', 'HR']);
  });

  it('the Knowledge page is the same library as every worker, with only IT Support offered, chosen from the start', () => {
    const out = text(render(<KnowledgePage worker="kc" />));
    // One row for the IT Support workspace; HR, Facilities and Finance are not offered.
    for (const phrase of ['All knowledge', 'Add knowledge', 'IT Support', 'Freshservice knowledge base ·', 'categories connected', 'View categories']) expect(out).toContain(phrase);
    for (const gone of ['Facilities', 'Finance', 'Knowledge it keeps current', 'Connect more', 'See what it reads', 'Choose categories']) expect(out).not.toContain(gone);
  });
});

describe('the knowledge library', () => {
  it('adds and deletes files for one worker without touching another', () => {
    const before = getStudioState().files.tr!.length;
    const shBefore = getStudioState().files.sh!.length;
    dispatchStudio({ type: 'fileAdd', worker: 'tr', files: [{ id: 'new1', name: 'Offboarding checklist.pdf', kind: 'PDF', size: '1.4 MB', added: 'just now', by: 'Nithin' }] });
    expect(getStudioState().files.tr).toHaveLength(before + 1);
    expect(getStudioState().files.tr![0]!.name).toBe('Offboarding checklist.pdf');
    expect(getStudioState().files.sh).toHaveLength(shBefore);
    expect(text(render(<KnowledgePage worker="tr" />))).toContain('Offboarding checklist.pdf');
    dispatchStudio({ type: 'fileRemove', worker: 'tr', id: 'new1' });
    expect(getStudioState().files.tr).toHaveLength(before);
    expect(text(render(<KnowledgePage worker="tr" />))).not.toContain('Offboarding checklist.pdf');
  });

  it('has the one way in, Add knowledge, with every source as a card and no drop zone; files come in through the Files picker', () => {
    const src = readFileSync(new URL('./AddKnowledge.tsx', import.meta.url), 'utf8');
    for (const phrase of ['Add knowledge', 'Read your public help pages', 'Cancel']) expect(src).toContain(phrase);
    for (const gone of ['Drop files here', 'browse', 'Coming soon', 'ak-drop']) expect(src).not.toContain(gone);
    const files = readFileSync(new URL('./FilesSheet.tsx', import.meta.url), 'utf8');
    for (const phrase of ['Add new file', 'Add files', 'Cancel']) expect(files).toContain(phrase);
    // The sheets say what pressing the button does, instead of Done.
    expect(readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8')).toContain("'Add categories'");
    expect(readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8')).not.toContain('>Done<');
    // Every row has a three-dot menu, and a file's offers Delete.
    const lib = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
    expect(lib).toContain("label: 'Delete'");
    expect(lib).toContain('aria-label={`Actions for ${row.name}`}');
  });

  it('keeps the table on the page, and Add knowledge is a slider of plain cards: open when connected, Connect when not', () => {
    const lib = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
    expect(lib).toContain('role="table"');
    expect(lib).not.toContain('kl-cards');
    const add = readFileSync(new URL('./AddKnowledge.tsx', import.meta.url), 'utf8');
    expect(add).toContain('<SliderPanel');
    expect(add).not.toContain('<Modal');
    // One card each for the Freshservice knowledge base, the three apps, Files and Website; the metadata says what is selected.
    for (const phrase of ["'Freshservice knowledge base'", 'categories', 'selected', "name: 'Files'", "name: 'Website'", 'Not connected', '>Connect</TextButton>']) expect(add).toContain(phrase);
    // The card border is the light Dew one.
    expect(readFileSync(new URL('./library.css', import.meta.url), 'utf8')).toContain('border-color: var(--color-boundary-border-mildest)');
    expect(add).not.toContain('ak-places');
    // Files open their own picker, and Save returns to the slider.
    const files = readFileSync(new URL('./FilesSheet.tsx', import.meta.url), 'utf8');
    expect(files).toContain('type: \'filesOff\'');
    expect(lib).toContain('<FilesSheet');
    expect(lib).toContain('onSaved={(n, total) => { backToAdd();');
    // A source opened from the slider has a Back to it above its title, in every sheet: a Dew link button, not an icon.
    for (const sheet of ['SourceSheet.tsx', 'DocsSheet.tsx', 'FilesSheet.tsx']) {
      const src = readFileSync(new URL(`./${sheet}`, import.meta.url), 'utf8');
      expect(src, sheet).toContain('<TextButton variant="link" size="mini"');
      expect(src, sheet).toContain('aria-label="Back to Add knowledge"');
      expect(src, sheet).not.toContain('kn-back');
    }
    // The cards are Dew Cards, in the order Freshservice knowledge base, Service Catalog, Website, then Files and the apps.
    expect(add).toContain('<Card ');
    const order = ["id: 'fs'", "id: 'sc'", "id: 'web'", "id: 'files'", '...APPS.map'].map((needle) => add.indexOf(needle));
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(order.every((i) => i > 0)).toBe(true);
    expect(lib).toContain('onBack={viaAdd ? backToAdd : undefined}');
    // The same library serves Knowledge Curator.
    expect(text(render(<KnowledgePage worker="kc" />))).toContain('Add knowledge');
  });

  it('a file left unticked in the Files picker is not read, and is not listed', () => {
    const before = getStudioState().files.tr!;
    dispatchStudio({ type: 'filesOff', worker: 'tr', ids: [before[0]!.id] });
    const out = text(render(<KnowledgePage worker="tr" />));
    expect(out).not.toContain(before[0]!.name);
    expect(out).toContain(before[1]!.name);
    dispatchStudio({ type: 'filesOff', worker: 'tr', ids: [] });
    expect(text(render(<KnowledgePage worker="tr" />))).toContain(before[0]!.name);
  });

  it('every connected app lists its documents by place, and only the ones picked are read', () => {
    for (const app of ['Confluence', 'Google Drive', 'SharePoint']) {
      expect(APP_DOCS[app]!.places.length, app).toBeGreaterThan(1);
      expect(appDocs(app).length, app).toBeGreaterThan(4);
    }
    expect(appDocs('Confluence').map((item) => item.id)).toContain('c-vpn');
  });
});

describe('knowledge statuses', () => {
  it('has one meaning each, as a Dew Tag, and never says Live', () => {
    expect(Object.keys(KNOWLEDGE_STATUS)).toEqual(['ready', 'reading', 'failed']);
    expect(KNOWLEDGE_STATUS.ready).toMatchObject({ label: 'Ready', variant: 'green' });
    expect(KNOWLEDGE_STATUS.reading).toMatchObject({ label: 'Processing…', variant: 'yellow' });
    expect(KNOWLEDGE_STATUS.failed.variant).toBe('red');
    // "Live" means a worker is deployed. For knowledge, how fresh it is goes in Updated.
    expect(FRESHNESS(getStudioState().sources.tr[0]!)).toBe('Always current');
    const lib = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
    expect(lib).toContain('<KnowledgeStatusTag status={row.status} />');
    expect(lib).not.toMatch(/'live'|'synced'/);
    // Every row in the library reads Ready, and a file added just now reads Processing… until it settles.
    const out = text(render(<KnowledgePage worker="tr" />));
    expect(out).toContain('Ready');
    for (const gone of ['Live', 'Synced']) expect(out).not.toContain(gone);
  });
});

describe('Size: a connector has none, and a row without one shows a dash', () => {
  it("a connected app's table has no Size column; the All list shows a dash where a row has no size", () => {
    const lib = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
    expect(lib).toContain('kl-table kl-appscroll is-nosize');
    const head = lib.slice(lib.indexOf('is-nosize'), lib.indexOf('is-nosize') + 900);
    expect(head).not.toContain('>Size<');
    expect(text(render(<KnowledgePage worker="tr" />))).toContain('–');
    expect(render(<KnowledgePage worker="tr" />)).toContain('class="kl-dash"');
  });
});

describe('the library: file icons, categories as size, websites', () => {
  it('draws each file with its own Dew document icon, and puts no count against a category or the catalog', () => {
    const html = render(<KnowledgePage worker="tr" />);
    for (const label of ['PDF document', 'Word document', 'Excel spreadsheet', 'PowerPoint presentation']) expect(html).toContain(`aria-label="${label}"`);
    const out = text(html);
    expect(out).not.toMatch(/1 category/);
    expect(out).not.toMatch(/\d articles?/);
  });
  it('a website is one row by its address, and joins the list as Processing until it is ready', () => {
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Public website' });
    dispatchStudio({ type: 'webAdd', worker: 'tr', domain: 'docs.acme.com' });
    dispatchStudio({ type: 'webAdd', worker: 'tr', domain: 'docs.acme.com' });
    const web = getStudioState().sources.tr.find((source) => source.app === 'Public website')!;
    expect(web.folders.filter((group) => group.group === 'docs.acme.com')).toHaveLength(1);
    const out = text(render(<KnowledgePage worker="tr" />));
    expect(out).toContain('docs.acme.com');
    expect(out).toContain('Websites');
    expect(out).not.toContain('Help pages');
    expect(out).not.toContain('Status updates');
  });
  it('the sheets put search and one white secondary button together: Add new file, Add new website', () => {
    const files = readFileSync(new URL('./FilesSheet.tsx', import.meta.url), 'utf8');
    const source = readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8');
    expect(files).toContain('Add new file');
    expect(files).not.toContain('Upload files</TextButton>');
    expect(source).toContain('Add new website');
    for (const f of [files, source]) expect(f).toMatch(/className="ds-tools"[\s\S]*variant="secondary" type="button"/);
  });
});

describe('Add new website, inside the same slider', () => {
  const sheet = readFileSync(new URL('./SourceSheet.tsx', import.meta.url), 'utf8');
  it('opens an Add websites view with Add more, then returns to the list with the new sites ticked and Start adding as the next step', () => {
    expect(sheet).toContain('<h3>Add websites</h3>');
    expect(sheet).toContain('>Add more</TextButton>');
    expect(sheet).toContain("setDrafts((now) => [...now, ''])");
    // The sites join the list ticked, marked New, and are only processed when Start adding is pressed.
    expect(sheet).toContain('<Tag variant="blue">New</Tag>');
    expect(sheet).toContain('>Start adding</TextButton>');
    expect(sheet).toMatch(/startAdding = \(\) => \{[^}]*onSiteAdded/);
    expect(sheet).not.toContain('className="kn-addsite"');
  });
});

describe('Add new file, inside the same slider', () => {
  const sheet = readFileSync(new URL('./FilesSheet.tsx', import.meta.url), 'utf8');
  it('opens an Add files view: a drop zone with Browse at the top, then the files other workers read, to tick and add', () => {
    expect(sheet).toContain('<h3>Add files</h3>');
    expect(sheet).toContain('Drag and drop files here');
    expect(sheet).toContain('>Browse files</TextButton>');
    expect(sheet).toContain('onDrop=');
    expect(sheet).toContain('From other digital workers');
    // The files are already added when this button shows, so it saves them: it does not say "Start adding".
    expect(sheet).toContain('>Save</TextButton>');
    expect(sheet).not.toContain('Start adding</TextButton>');
    expect(sheet).toMatch(/startAdding = \(\) => \{[\s\S]*?onProcessing\(/);
  });
  it('offers only files this worker does not have, once each, from the others', () => {
    const state = getStudioState();
    const mine = new Set(state.files.tr!.map((file) => file.id));
    const others = new Set(Object.entries(state.files).filter(([id]) => id !== 'tr').flatMap(([, list]) => list.filter((file) => !mine.has(file.id)).map((file) => file.id)));
    expect([...others].sort()).toEqual(['aup', 'handbook', 'licence', 'returns', 'vendors', 'warranty']);
  });
});

describe('Knowledge tabs: connected apps are one tab', () => {
  const src = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('./library.css', import.meta.url), 'utf8');
  it('has one Connected apps tab, not a tab for each app, with a card of its own for every connected app', () => {
    expect(src).toContain("name: 'Connected apps'");
    expect(src).not.toMatch(/APPS\.filter\(\(app\) => connected\(app\)\)\.map\(\(app\) => \(\{ id: app as Filter/);
    expect(src).toContain('className="kl-appcard"');
    expect(src).toContain('Choose {chooseWord(a)}');
  });
  it('counts apps, not items: the tab and the heading say how many apps are connected', () => {
    expect(src).toContain("name: 'Connected apps', mark: null, n: connectedApps.length");
    expect(src).toContain('Connected apps<span>{connectedApps.length}</span>');
  });
  it('shows five items at most in a card; View all opens the rest in place, flowing with the page, and only Choose opens the slider', () => {
    expect(src).toContain('const LIMIT = 5');
    expect(src).toContain('`View all (${list.length})`');
    expect(src).toContain("'Show fewer'");
    expect(src).toContain('aria-expanded={open}');
    expect(src).toMatch(/aria-controls=\{`\$\{id\}-rows`\}\s+onClick=\{\(\) => setOpenApps/);
    expect(src).not.toMatch(/View all[^\n]*setDocs/);
    const css = readFileSync(new URL('./library.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/\.kl-appscroll\.is-open \{[^}]*(max-height|overflow-y)/);
  });
  it('connects an app from Knowledge the same way as from Connectors: a presentation, then Connect, then its content', () => {
    expect(src).toContain('<ConnectPresentation');
    expect(src).not.toContain('<ConnectFlow');
    const part = readFileSync(new URL('../../../components/ConnectPresentation.tsx', import.meta.url), 'utf8');
    expect(part).toContain('This is just a presentation.');
    expect(part).toContain('the current Marketplace experience');
    // Connectors open the same presentation: Under Discussion is the only layout, the Marketplace listing is gone.
    expect(readFileSync(new URL('../tools/ConnectorSheet.tsx', import.meta.url), 'utf8')).not.toContain('<ListingBody');
    expect(readFileSync(new URL('./AddSource.tsx', import.meta.url), 'utf8')).toContain('<ConnectPresentation');
  });
  it('says Choose with the app\'s own place word (spaces, folders, sites), never file by file', () => {
    expect(src).toContain('const chooseWord = (app: App) => `${APP_DOCS[app]!.place}s`;');
    expect(readFileSync(new URL('./DocsSheet.tsx', import.meta.url), 'utf8')).not.toContain('ds-place-head');
  });
  it('keeps the tabs together on the left with an even gap, never stretched', () => {
    expect(css).toMatch(/\.kl-tabs \[role='tablist'\] \{ justify-content: flex-start; gap: var\(--spacing-300\)/);
  });
});

describe('Connected apps, chip version', () => {
  const src = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
  it('shows the chip version to begin with for every worker, keeps the cards version to compare, and names them in the demo card', async () => {
    const { CONNECTED_VIEW_LABEL } = await import('./connectedView');
    expect(CONNECTED_VIEW_LABEL).toEqual({ chips: 'Chip version', cards: 'Cards' });
    expect(readFileSync(new URL('../nav/StateCard.tsx', import.meta.url), 'utf8')).toContain('CONNECTED_VIEW_LABEL');
    expect(src).toContain('<div className="kl-appcards">{cardApps.map((a) => appCard(a, false))}</div>');
    expect(readFileSync(new URL('./connectedView.ts', import.meta.url), 'utf8')).toContain("getItem(KEY) === 'cards' ? 'cards' : 'chips'");
  });
  it('puts the search on the same row as the chips', () => {
    expect(src).toContain('<div className="kl-chiprow">');
    expect(readFileSync(new URL('./library.css', import.meta.url), 'utf8')).toMatch(/\.kl-chiprow \{ display: flex; flex-wrap: wrap/);
  });
  it('shows one chip for each connected app, in the order they were connected, with the first one chosen to begin with', () => {
    expect(src).toContain('role="tablist" aria-label="Connected apps"');
    expect(src).toContain('connectionOrder.map((a) =>');
    expect(src).toContain('const chipApp: App | undefined = chipPick && connectionOrder.includes(chipPick) ? chipPick : connectionOrder[0]');
  });
  it('shows everything for the chosen app in its card, and is the Figma pill: 32px, hairline, fully round', () => {
    expect(src).toContain('appCard(chipApp, true)');
    const css = readFileSync(new URL('./library.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.kl-chip \{[^}]*min-height: 32px[^}]*border-radius: var\(--border-radius-circular/);
    expect(css).toMatch(/\.kl-chips \{ display: flex; flex-wrap: wrap/);
  });
});

describe('Knowledge page changes: files, websites, the Service Catalog', () => {
  const lib = readFileSync(new URL('./KnowledgeLibrary.tsx', import.meta.url), 'utf8');
  const sheet = readFileSync(new URL('./FilesSheet.tsx', import.meta.url), 'utf8');

  it('files do not say who added them', () => {
    expect(text(render(<KnowledgePage worker="tr" />))).not.toContain('Added by');
    expect(sheet).not.toContain('by ${file.by}');
  });

  it('a website row can be resynced, and removed from this worker or, when others read it too, from all of them', () => {
    // Files and websites share one menu: references, resync, the learnings, and delete. Resync is for websites only, so a file's menu leaves it out.
    expect(lib).toContain("filter((option) => !(file && option.value === 'resync'))");
    for (const item of ["label: 'Show as references'", "label: 'Resync and learn'", "label: 'Download'", "label: 'Delete'"]) expect(lib).toContain(item);
    expect(lib).toContain('If enabled, this will appear as sources in the response.');
    expect(lib).toContain('Delete ${kind}, and remove from all workers');
    for (const worker of ['tr', 'sh'] as const) {
      dispatchStudio({ type: 'srcAdd', worker, app: 'Public website' });
      dispatchStudio({ type: 'webAdd', worker, domain: 'help.example.com' });
    }
    const reads = (worker: 'tr' | 'sh') => getStudioState().sources[worker].find((s) => s.app === 'Public website')!.folders.find((g) => g.group === 'help.example.com')!.items.some((i) => i.selected);
    expect(reads('tr') && reads('sh')).toBe(true);
    dispatchStudio({ type: 'webRemoveAll', domain: 'help.example.com' });
    expect(reads('tr') || reads('sh')).toBe(false);
  });

  it('the Service Catalog is a source of its own, chosen by category, and joins Add knowledge after the knowledge base', () => {
    const add = readFileSync(new URL('./AddKnowledge.tsx', import.meta.url), 'utf8');
    expect(add.indexOf("id: 'fs'")).toBeLessThan(add.indexOf("id: 'sc'"));
    expect(add.indexOf("id: 'sc'")).toBeLessThan(add.indexOf("id: 'files'"));
    dispatchStudio({ type: 'srcAdd', worker: 'tr', app: 'Freshservice Service Catalog' });
    const index = getStudioState().sources.tr.findIndex((s) => s.app === 'Freshservice Service Catalog');
    expect(index).toBeGreaterThan(0);
    expect(categoryScope(getStudioState().sources.tr[index]!).categories).toBe(0);
    dispatchStudio({ type: 'srcGroup', worker: 'tr', index, group: 0 });
    expect(categoryScope(getStudioState().sources.tr[index]!).categories).toBe(1);
    expect(text(render(<KnowledgePage worker="tr" />))).toContain('Freshservice Service Catalog · Category');
  });
});

describe('Knowledge menu: files and websites', () => {
  it('deleting a file everywhere removes it from every worker that has it, and for this worker only removes just that one', () => {
    const file = { id: 'f1', name: 'Policy.pdf', kind: 'pdf', size: '1 MB', added: 'today' } as never;
    for (const worker of ['tr', 'sh'] as const) dispatchStudio({ type: 'fileAdd', worker, files: [{ ...(file as object), id: `f1-${worker}` } as never] });
    dispatchStudio({ type: 'fileRemove', worker: 'tr', id: 'f1-tr' });
    expect(getStudioState().files.sh?.some((f) => f.name === 'Policy.pdf')).toBe(true);
    dispatchStudio({ type: 'fileAdd', worker: 'tr', files: [{ ...(file as object), id: 'f1-tr' } as never] });
    dispatchStudio({ type: 'fileRemoveAll', name: 'Policy.pdf' });
    for (const worker of ['tr', 'sh'] as const) expect(getStudioState().files[worker]?.some((f) => f.name === 'Policy.pdf') ?? false).toBe(false);
  });
});

