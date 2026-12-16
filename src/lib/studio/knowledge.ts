import { allSkills, appGroups, workerById, workers } from './content';
import type { StudioState } from './model';
import type { KnowledgeGroup, KnowledgeSource, WorkerId } from './types';

/** The sources a worker can read from. Adding one starts with nothing chosen, so nothing is read until someone picks folders. */
type Catalog = { name: string; unit: string; types: string[]; ready: number; fresh: string; folders: { group: string; locked?: boolean; items: [string, number][] }[] };

export const SOURCE_CATALOG: Record<string, Catalog> = {
  Freshservice: { name: 'Freshservice knowledge base', unit: 'articles', types: ['Employee-facing articles', 'Agent-only articles', 'Drafts'], ready: 75, fresh: 'Live', folders: [
    { group: 'Employee help', items: [['Getting started', 34], ['Accounts and passwords', 52], ['VPN and network', 40], ['Devices', 26]] },
    { group: 'Email and collaboration', items: [['Email setup', 31], ['Calendar and meetings', 24], ['Chat and video calls', 17]] },
    { group: 'Fixes and runbooks', items: [['Known fixes', 96], ['Runbooks', 61], ['How-tos', 70]] },
    { group: 'Software', items: [['Approved apps list', 142], ['Install guides', 22]] },
    { group: 'Hardware', items: [['Device catalog', 18], ['Repair guides', 14]] },
    { group: 'Security, HR, Finance', locked: true, items: [['Sensitive articles', 72]] },
  ] },
  // The Freshservice Service Catalog: chosen by category, like the knowledge base. Each category brings all of its catalog items.
  'Freshservice Service Catalog': { name: 'Freshservice Service Catalog', unit: 'items', types: ['Catalog items'], ready: 75, fresh: 'Live', folders: [
    { group: 'Hardware', items: [['Laptops', 12], ['Monitors', 8], ['Keyboards and mice', 9]] },
    { group: 'Software', items: [['Productivity apps', 14], ['Design tools', 7], ['Developer tools', 11]] },
    { group: 'Access and accounts', items: [['Shared drives', 6], ['VPN and remote access', 5], ['Admin rights', 4]] },
    { group: 'Onboarding and offboarding', items: [['New joiner kit', 6], ['Leaver checklist', 5]] },
  ] },
  Confluence: { name: 'Confluence', unit: 'pages', types: ['Pages', 'Attachments', 'Comments'], ready: 66, fresh: 'Synced 1 h ago', folders: [
    { group: 'IT Operations', items: [['Runbooks', 84], ['Architecture', 36], ['On-call notes', 41]] },
    { group: 'Engineering', items: [['Developer guides', 210], ['Release notes', 90]] },
    { group: 'People team', items: [['Policies', 48], ['Benefits', 32]] },
  ] },
  'Google Drive': { name: 'Google Drive', unit: 'files', types: ['Docs', 'PDFs', 'Sheets', 'Slides'], ready: 66, fresh: 'Synced 1 h ago', folders: [
    { group: 'IT', items: [['IT Policies', 28], ['Onboarding packs', 54]] },
    { group: 'Finance', locked: true, items: [['Expense policy', 6], ['Budgets', 40]] },
  ] },
  SharePoint: { name: 'SharePoint', unit: 'documents', types: ['Documents', 'Pages', 'Lists'], ready: 66, fresh: 'Synced 1 h ago', folders: [
    { group: 'IT Policies', items: [['Software policy', 1], ['Hardware standards', 1], ['Acceptable use', 1], ['Shipping and returns policy', 1]] },
    { group: 'New starters', items: [['Onboarding', 54]] },
  ] },
  Box: { name: 'Box', unit: 'files', types: ['Docs', 'PDFs', 'Sheets'], ready: 66, fresh: 'Synced 1 h ago', folders: [
    { group: 'IT', items: [['IT Policies', 22], ['Runbooks', 37]] },
    { group: 'Shared', items: [['Onboarding packs', 18]] },
  ] },
  'Public website': { name: 'Public website', unit: 'pages', types: ['Pages'], ready: 66, fresh: 'Synced 1 h ago', folders: [
    { group: 'help.acme.com', items: [['Help pages', 210]] },
    { group: 'status.acme.com', items: [['Status updates', 30]] },
  ] },
};

/** The order the "Add a source" list shows them in. Notion is gone: its entry is out of the catalog, so it cannot be added. */
export const SOURCE_APPS = ['Freshservice', 'Confluence', 'Google Drive', 'SharePoint', 'Public website'] as const;

/**
 * Connect once on Tools and every skill that can use it has it. A knowledge connector (the key) is read like a source (the value, a
 * catalog entry) by every skill that reads knowledge; any other connected connector is an app the Freshservice workflows MCP can reach.
 */
export const KNOWLEDGE_CONNECTORS: Record<string, string> = { 'Google Drive': 'Google Drive', Atlassian: 'Confluence', Box: 'Box' };

/** The catalog apps (Google Drive, Confluence, Box) whose connector is connected, in the order they appear on Tools. */
export const connectedKnowledge = (state: StudioState): string[] =>
  Object.entries(KNOWLEDGE_CONNECTORS).filter(([connector]) => state.chatConnected[connector]).map(([, app]) => app);

/** The connected connectors that are not knowledge: the apps Freshservice workflows can reach besides Freshservice itself. */
export const connectedFlowApps = (state: StudioState): string[] =>
  appGroups.filter((group) => group.kind === 'connector').flatMap((group) => group.apps).filter((app) => state.chatConnected[app] && !KNOWLEDGE_CONNECTORS[app]);

/** A fresh source from the catalog, with nothing chosen yet. */
export function newSource(app: string): KnowledgeSource {
  const entry = SOURCE_CATALOG[app]!;
  return {
    app, name: entry.name, unit: entry.unit,
    folders: entry.folders.map((group) => ({ group: group.group, locked: Boolean(group.locked), items: group.items.map(([name, count]) => ({ name, count, selected: false })) })),
    contentTypes: entry.types.map((name, index) => ({ name, on: index === 0 })),
    readBy: [], respectPermissions: true, aiReady: entry.ready,
  };
}

/**
 * A copy of every worker's sources, so the Studio can change them without touching the content. The Freshservice knowledge base is
 * chosen by category alone (Knowledge Curator keeps its workspaces and folders), so for the other workers a category the content
 * had part chosen starts whole: nothing is ever half a category.
 */
export const initialSources = (): Record<WorkerId, KnowledgeSource[]> =>
  Object.fromEntries(workers.map((worker) => {
    const sources = structuredClone(worker.knowledge) as KnowledgeSource[];
    if (worker.id !== 'kc') {
      for (const source of sources) {
        if (source.app !== 'Freshservice') continue;
        for (const group of source.folders) if (!group.locked && group.items.some((item) => item.selected)) for (const item of group.items) item.selected = true;
      }
    }
    return [worker.id, sources];
  })) as Record<WorkerId, KnowledgeSource[]>;

/**
 * How big the Freshservice knowledge base is: every article in every folder, and how many of those sit in locked
 * folders (Security, HR and Finance), which no worker reads. Freshworker shows this as its knowledge, and nothing more.
 */
export function kbAmount(): { articles: number; sensitive: number } {
  const source = workers.flatMap((worker) => worker.knowledge).find((item) => item.app === 'Freshservice');
  const folders = source?.folders ?? [];
  const count = (locked: boolean) => folders.filter((group) => group.locked === locked).reduce((sum, group) => sum + group.items.reduce((n, item) => n + item.count, 0), 0);
  return { articles: count(false) + count(true), sensitive: count(true) };
}

/**
 * Knowledge Curator's Freshservice workspaces, each with its own categories and folders. IT Support is the knowledge base the
 * other workers read (`groups: null` means it uses the source's own folders). HR, Facilities and Finance are example data.
 */
export type KcSpace = { name: string; icon: 'Workspace/IT' | 'Workspace/HR' | 'Workspace/Facilities' | 'Workspace/Finance'; about: string; groups: { group: string; items: [string, number][] }[] | null };
export const KC_WORKSPACES: KcSpace[] = [
  { name: 'IT Support', icon: 'Workspace/IT', about: 'Everything employees ask IT about', groups: null },
  { name: 'HR', icon: 'Workspace/HR', about: 'Joining, pay, leave and policies', groups: [
    { group: 'Employee lifecycle', items: [['Onboarding', 38], ['Offboarding', 22], ['Transfers and promotions', 14]] },
    { group: 'Benefits and pay', items: [['Benefits', 31], ['Payroll questions', 27], ['Leave and time off', 24]] },
    { group: 'Policies', items: [['Employee handbook', 18], ['Code of conduct', 9]] },
  ] },
  { name: 'Facilities', icon: 'Workspace/Facilities', about: 'Offices, desks, access and travel', groups: [
    { group: 'Workplace', items: [['Desk booking', 12], ['Parking', 8], ['Office access and badges', 15]] },
    { group: 'Maintenance', items: [['Repairs', 17], ['Cleaning', 6]] },
    { group: 'Travel and events', items: [['Business travel', 11], ['Events and rooms', 9]] },
  ] },
  { name: 'Finance', icon: 'Workspace/Finance', about: 'Expenses, purchasing and invoices', groups: [
    { group: 'Expenses', items: [['Expense claims', 26], ['Corporate cards', 14]] },
    { group: 'Procurement', items: [['Purchase requests', 21], ['Vendors', 12]] },
    { group: 'Accounting', items: [['Invoices', 15], ['Budgets', 10]] },
  ] },
];

/** A folder's key inside a workspace: its category and its place there. */
export const kcSpaceKey = (group: number, item: number) => `${group}:${item}`;

/** One workspace's categories and folders, ticked or not. IT Support reads them from the source; the rest from the Studio's choices. */
export function kcSpaceGroups(state: StudioState, source: KnowledgeSource, space: KcSpace): { group: string; gi: number; items: { name: string; count: number; selected: boolean }[] }[] {
  if (!space.groups) return source.folders.map((group, gi) => ({ group: group.group, gi, items: group.items, locked: group.locked })).filter((group) => !group.locked);
  const chosen = state.kcSpaces[space.name] ?? [];
  return space.groups.map((group, gi) => ({ group: group.group, gi, items: group.items.map(([name, count], ii) => ({ name, count, selected: chosen.includes(kcSpaceKey(gi, ii)) })) }));
}

/** How much of one workspace is chosen. */
export function kcSpaceScope(state: StudioState, source: KnowledgeSource, space: KcSpace): { folders: number; items: number; total: number; categories: number } {
  const groups = kcSpaceGroups(state, source, space);
  const all = groups.flatMap((group) => group.items);
  const chosen = all.filter((item) => item.selected);
  return { folders: chosen.length, items: chosen.reduce((sum, item) => sum + item.count, 0), total: all.reduce((sum, item) => sum + item.count, 0), categories: groups.length };
}

/** The workspaces with anything chosen, by name. */
export const kcChosenSpaces = (state: StudioState, source: KnowledgeSource) => KC_WORKSPACES.filter((space) => kcSpaceScope(state, source, space).folders > 0);

export const FRESHNESS = (source: KnowledgeSource) => (source.app === 'Freshservice' || source.app === 'Freshservice Service Catalog' ? 'Always current' : 'Synced 1 h ago');

/** What is chosen in one source: folders, items, and the unit it counts in. */
export function sourceScope(source: KnowledgeSource): { folders: number; items: number; names: string[] } {
  const chosen = source.folders.flatMap((group) => (group.locked ? [] : group.items.filter((item) => item.selected)));
  return { folders: chosen.length, items: chosen.reduce((sum, item) => sum + item.count, 0), names: chosen.map((item) => item.name) };
}
/**
 * The one meaning of a knowledge status, wherever it is shown. It answers a single question: can the agent answer from this now?
 * How fresh something is does not belong here; that is the Updated column ("Always current", "Updated 2 days ago").
 * "Live" is not used for knowledge at all: it means a worker is deployed to employees, and nothing else.
 */
export type KnowledgeStatus = 'ready' | 'reading' | 'failed';
export const KNOWLEDGE_STATUS: Record<KnowledgeStatus, { label: string; means: string; variant: 'green' | 'yellow' | 'red' }> = {
  ready: { label: 'Ready', means: 'The agent can answer from it now.', variant: 'green' },
  reading: { label: 'Processing…', means: 'Being processed. The agent can’t use it yet.', variant: 'yellow' },
  failed: { label: 'Couldn’t read', means: 'Something stopped it being read. Open it to fix it.', variant: 'red' },
};

/** A file a worker reads. Example data: the set of files that is already there. */
export type KnowledgeFile = { id: string; name: string; kind: 'PDF' | 'DOCX' | 'XLSX' | 'PPTX' | 'TXT'; size: string; added: string; by: string };
export const SAMPLE_FILES: readonly KnowledgeFile[] = [
  { id: 'vpn', name: 'VPN setup guide.pdf', kind: 'PDF', size: '2.4 MB', added: '3 days ago', by: 'Nithin' },
  { id: 'joiner', name: 'New joiner IT checklist.docx', kind: 'DOCX', size: '184 KB', added: '1 week ago', by: 'Daniel Okafor' },
  { id: 'software', name: 'Approved software list 2026.xlsx', kind: 'XLSX', size: '96 KB', added: '2 weeks ago', by: 'Marcus Lee' },
  { id: 'laptop', name: 'Laptop refresh policy.pdf', kind: 'PDF', size: '1.1 MB', added: '3 weeks ago', by: 'Daniel Okafor' },
  { id: 'mfa', name: 'MFA reset runbook.pdf', kind: 'PDF', size: '640 KB', added: '1 month ago', by: 'Marcus Lee' },
  { id: 'deck', name: 'IT onboarding deck.pptx', kind: 'PPTX', size: '5.3 MB', added: '1 month ago', by: 'Nithin' },
];

/** A document in a connected app (a Confluence page, a Drive doc, a SharePoint file). Example data. */
export type AppDoc = { id: string; name: string; kind: 'Page' | 'Doc' | 'Sheet' | 'PDF' | 'Slides'; updated: string; by: string };
/** Where documents live in each app: spaces in Confluence, folders in Google Drive, sites in SharePoint. */
export type AppPlace = { name: string; docs: AppDoc[] };

const doc = (id: string, name: string, kind: AppDoc['kind'], updated: string, by: string): AppDoc => ({ id, name, kind, updated, by });

/** The documents each app offers. Example data: real names an IT team keeps, so the picker has something true to choose. */
export const APP_DOCS: Record<string, { noun: { one: string; many: string }; place: string; places: AppPlace[] }> = {
  Confluence: { noun: { one: 'page', many: 'pages' }, place: 'space', places: [
    { name: 'IT Operations', docs: [doc('c-vpn', 'VPN troubleshooting runbook', 'Page', '2 days ago', 'Marcus Lee'), doc('c-mfa', 'MFA reset steps', 'Page', '5 days ago', 'Nithin'), doc('c-image', 'Laptop imaging guide', 'Page', '1 week ago', 'Daniel Okafor'), doc('c-esc', 'Incident escalation matrix', 'Page', '3 weeks ago', 'Marcus Lee')] },
    { name: 'Service Desk', docs: [doc('c-pw', 'Password policy FAQ', 'Page', '4 days ago', 'Priya Nair'), doc('c-mail', 'Shared mailbox requests', 'Page', '2 weeks ago', 'Daniel Okafor'), doc('c-print', 'Printer setup by office', 'Page', '1 month ago', 'Priya Nair')] },
    { name: 'Engineering', docs: [doc('c-gh', 'GitHub access requests', 'Page', '6 days ago', 'Lucas Moreau'), doc('c-dev', 'Developer laptop setup', 'Page', '2 weeks ago', 'Lucas Moreau')] },
  ] },
  'Google Drive': { noun: { one: 'file', many: 'files' }, place: 'folder', places: [
    { name: 'IT Shared', docs: [doc('g-hw', 'Hardware catalog 2026', 'Sheet', '3 days ago', 'Daniel Okafor'), doc('g-sw', 'Software approval process', 'Doc', '1 week ago', 'Marcus Lee'), doc('g-remote', 'Remote work setup checklist', 'Doc', '2 weeks ago', 'Nithin')] },
    { name: 'Onboarding', docs: [doc('g-hire', 'New hire IT guide', 'Slides', '1 week ago', 'Priya Nair'), doc('g-day1', 'First-day access checklist', 'Doc', '3 weeks ago', 'Priya Nair')] },
  ] },
  SharePoint: { noun: { one: 'file', many: 'files' }, place: 'site', places: [
    { name: 'IT Policies', docs: [doc('s-aup', 'Acceptable use policy', 'PDF', '1 month ago', 'Marcus Lee'), doc('s-data', 'Data classification standard', 'PDF', '2 months ago', 'Marcus Lee'), doc('s-byod', 'Bring your own device policy', 'Doc', '3 weeks ago', 'Daniel Okafor')] },
    { name: 'Complaints', docs: [doc('s-cmp', 'Complaint handling steps', 'PDF', '1 week ago', 'Priya Nair'), doc('s-esc', 'Escalation matrix for complaints', 'Doc', '3 weeks ago', 'Sara Lindqvist'), doc('s-cmpt', 'Complaint log template', 'Sheet', '1 month ago', 'Priya Nair')] },
    { name: 'Facilities', docs: [doc('s-wifi', 'Office Wi-Fi guide', 'Doc', '2 weeks ago', 'Sara Lindqvist'), doc('s-av', 'Meeting room AV guide', 'PDF', '1 month ago', 'Sara Lindqvist')] },
  ] },
};
/** The apps a worker can bring knowledge in from, beside the Freshservice knowledge base and files. */
export const KNOWLEDGE_APPS = ['Confluence', 'Google Drive', 'SharePoint'] as const;
export const appDocs = (app: string): AppDoc[] => APP_DOCS[app]?.places.flatMap((place) => place.docs) ?? [];
export const appDocPlace = (app: string, id: string) => APP_DOCS[app]?.places.find((place) => place.docs.some((item) => item.id === id))?.name ?? '';

/** Files only some workers hold, so "files from other digital workers" has something real to offer. Example data. */
const OWN_FILES: Partial<Record<WorkerId, KnowledgeFile[]>> = {
  wc: [
    { id: 'handbook', name: 'Employee handbook 2026.pdf', kind: 'PDF', size: '3.2 MB', added: '4 days ago', by: 'Priya Ramesh' },
    { id: 'aup', name: 'Acceptable use policy.docx', kind: 'DOCX', size: '210 KB', added: '2 weeks ago', by: 'Daniel Okafor' },
  ],
  sh: [
    { id: 'licence', name: 'Software licence request policy.pdf', kind: 'PDF', size: '780 KB', added: '5 days ago', by: 'Marcus Lee' },
    { id: 'vendors', name: 'Approved vendors.xlsx', kind: 'XLSX', size: '142 KB', added: '3 weeks ago', by: 'Marcus Lee' },
  ],
  hh: [
    { id: 'warranty', name: 'Hardware warranty guide.pdf', kind: 'PDF', size: '1.8 MB', added: '1 week ago', by: 'Nithin' },
    { id: 'returns', name: 'Device return checklist.docx', kind: 'DOCX', size: '96 KB', added: '1 month ago', by: 'Daniel Okafor' },
  ],
};

/** Every worker that reads knowledge starts with the shared files, and a few of its own. Knowledge Curator keeps articles, not files. */
export const initialFiles = (): Record<WorkerId, KnowledgeFile[]> =>
  Object.fromEntries(workers.map((worker) => [worker.id, worker.id === 'kc' ? [] : [...SAMPLE_FILES, ...(OWN_FILES[worker.id] ?? [])].map((file) => ({ ...file }))])) as Record<WorkerId, KnowledgeFile[]>;

/** What is chosen in a source that is chosen by category alone (the Freshservice knowledge base): categories, and the articles in them. */
export function categoryScope(source: KnowledgeSource): { categories: number; items: number; total: number } {
  const open = source.folders.filter((group) => !group.locked);
  const chosen = open.filter((group) => group.items.some((item) => item.selected));
  const count = (groups: KnowledgeGroup[], only: boolean) => groups.reduce((sum, group) => sum + group.items.reduce((n, item) => n + (!only || item.selected ? item.count : 0), 0), 0);
  return { categories: chosen.length, items: count(open, true), total: count(open, false) };
}
export const unitOf = (source: KnowledgeSource, count: number) => (count === 1 ? source.unit.replace(/s$/, '') : source.unit);
export const groupState = (group: KnowledgeGroup): 'all' | 'some' | 'none' => (group.items.every((item) => item.selected) ? 'all' : group.items.some((item) => item.selected) ? 'some' : 'none');

/** The skills a worker's sources may be read by: the ones its content lists, with their job. */
export function readerCandidates(worker: WorkerId): { id: string; name: string; job: string }[] {
  return workerById(worker).knowledgeSkillCandidates.flatMap((id) => {
    const entry = allSkills.find((item) => item.skill.id === id);
    return entry ? [{ id, name: entry.skill.name, job: workerById(entry.worker).jobs[entry.job]!.name }] : [];
  });
}
