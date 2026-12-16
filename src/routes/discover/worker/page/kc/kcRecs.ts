import { EXTERNAL_EDITS, isExternalEdit, type RecChange } from './kcExternal';
import { BASE, GROUPS, NEW_ARTICLES, UPDATED_ARTICLES, type ArticleGroup, type SuggestedArticle } from './kcSuggestions';

/*
  Knowledge Curator's Recommendations, in employee-experience words. The content is the base product's own suggestions
  (see kcSuggestions.ts): new articles, updates, conflicts and duplicates. Each card links to its real article there.
*/

export type RecKind = 'new' | 'edit' | 'conflict' | 'duplicate';
export type RecSource = 'Freshservice' | 'Confluence' | 'Google Drive' | 'SharePoint';

export const REC_LABEL: Record<RecKind, string> = { new: 'New', edit: 'Edit', conflict: 'Conflict', duplicate: 'Duplicate' };
export const REC_TABS: { id: RecKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'edit', label: 'Edit' },
  { id: 'conflict', label: 'Conflicts' },
  { id: 'duplicate', label: 'Duplicates' },
];
export const isConflictKind = (kind: RecKind) => kind === 'conflict' || kind === 'duplicate';

/** The primary button on a card. Every one goes to the base product: the exact article for new and edit content, the insight for conflicts and duplicates. */
export const REC_CTA: Record<RecKind, string> = { new: 'Go to article', edit: 'Go to article', conflict: 'View conflicts', duplicate: 'Compare' };
/** An edit to a document outside Freshservice is reviewed in Studio, so its button says so. */
export const ctaFor = (rec: Pick<Rec, 'kind' | 'source'>) => (isExternalEdit(rec) ? 'Review content' : REC_CTA[rec.kind]);

export type Rec = {
  id: string;
  kind: RecKind;
  title: string;
  /** Requests from employees behind it. */
  basis: number;
  updated: string;
  /** The letter: what it noticed, why it matters, and what changes. */
  what: string;
  why: string;
  changes: string[];
  /** New content: what to look at before publishing. */
  suggestions: string[];
  /** What the article is about, in the base product's words. */
  blurb: string;
  folder: string;
  /** Edit content: what comes out, and why. */
  removals: { text: string; reason: string }[];
  /** Conflict and duplicate: the articles involved. */
  articles: string[];
  curated: boolean;
  /** Where the article lives. The card shows its icon. */
  source: RecSource;
  /** Edit content in an app outside Freshservice: the changes to review, one by one. */
  edits?: RecChange[];
  /** The real article in the base product. */
  url: string;
  /** Conflict and duplicate: the group to compare. */
  group?: ArticleGroup;
};

const found = (date: string) => `Found ${date.replace(/, \d{4}$/, '')}`;
/** “Remove the Wi-Fi range step. None of the 14 tickets…” → the part to take out, and the reason. */
const REMOVE = /^(remove|drop|replace)\b/i;
const split = (line: string) => { const at = line.indexOf('. '); return at < 0 ? { text: line.replace(/\.$/, ''), reason: '' } : { text: line.slice(0, at), reason: line.slice(at + 2) }; };

function fromArticle(kind: 'new' | 'edit', item: SuggestedArticle, id: string, curated: boolean): Rec {
  const removals = kind === 'edit' ? item.summary.filter((line) => REMOVE.test(line)).map(split) : [];
  const changes = item.summary.filter((line) => !(kind === 'edit' && REMOVE.test(line)));
  const outside = kind === 'edit' ? EXTERNAL_EDITS[item.title] : undefined;
  return {
    id, kind, curated, source: outside?.source ?? 'Freshservice', edits: outside?.changes, basis: item.tickets, updated: found(item.date),
    title: kind === 'new' ? item.title : `Update “${item.title}”`,
    blurb: item.blurb, folder: item.folder,
    suggestions: kind === 'new' ? item.summary : [],
    what: kind === 'new'
      ? `Knowledge Curator read the resolved tickets, saw the same question answered by hand again and again, and drafted “${item.title}”.`
      : `Knowledge Curator compared “${item.title}” with the resolved tickets and found ${item.summary.length} ${item.summary.length === 1 ? 'change' : 'changes'} to make.`,
    why: kind === 'new'
      ? `${item.tickets} requests from employees were answered by hand because no article covers this.`
      : `${item.tickets} recent requests show the article no longer matches what people are told to do.`,
    changes: kind === 'new' ? [`A new draft article is added to ${item.folder}`, 'It stays a draft until you publish it'] : changes.length ? changes : ['Nothing else changes in the article.'],
    removals, articles: [],
    url: item.href ? `${BASE.replace('/knowledge-base', '')}${item.href}` : `${BASE}/kc-suggestions/${kind === 'new' ? 'new' : 'updates'}`,
  };
}

function fromGroup(group: ArticleGroup, curated: boolean): Rec {
  const keep = group.articles.find((article) => article.keep)!;
  return {
    id: `grp-${group.id}`, kind: group.kind, curated, source: 'Freshservice', basis: group.tickets, updated: found('Oct 21, 2026'),
    title: group.title, what: group.summary, blurb: '', folder: keep.folder, suggestions: [],
    why: group.kind === 'conflict'
      ? 'When articles disagree, people follow whichever one they find first, and many follow the wrong one.'
      : 'Two copies drift apart over time. One article is easier to keep right.',
    changes: group.kind === 'conflict'
      ? [`“${keep.name}” stays as the source of truth`, 'The articles that disagree are deleted or changed to match']
      : [`“${keep.name}” is kept, with the useful parts of the others merged in`, 'The articles merged into it move to trash'],
    removals: [], articles: group.articles.map((article) => article.name), group,
    /** The insight in the base product, where it can be acted on. */
    url: `${BASE}/kc-suggestions/${group.kind === 'conflict' ? 'conflicts' : 'duplicates'}`,
  };
}

/** The three curated insights come first, then everything else the base product is holding. */
export function kcRecs(): Rec[] {
  const news = NEW_ARTICLES.map((item, index) => fromArticle('new', item, `new-${index}`, index === 0));
  const edits = UPDATED_ARTICLES.map((item, index) => fromArticle('edit', item, `edit-${index}`, index === 0));
  const groups = GROUPS.map((group, index) => fromGroup(group, index === 0 && group.kind === 'conflict'));
  const all = [...news, ...edits, ...groups];
  return [...all.filter((rec) => rec.curated), ...all.filter((rec) => !rec.curated)];
}
